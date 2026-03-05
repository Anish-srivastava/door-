const express = require('express');
const Order = require('../models/Order');
const upload = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * Validate GST number (15 alphanumeric characters)
 */
function validateGST(gst) {
  if (!gst) return true; // Optional
  return /^[0-9A-Z]{15}$/.test(gst);
}

/**
 * Validate mobile number (10 digits, not all zeros)
 */
function validateMobile(mobile) {
  if (!mobile) return false;
  return /^[0-9]{10}$/.test(mobile) && mobile !== '0000000000';
}

/**
 * @route   POST /api/orders
 * @desc    Create a new order with file uploads and area calculation
 * @access  Private (SalesExecutive, FactoryAdmin, SuperAdmin)
 */
router.post('/', protect, authorize('SalesExecutive', 'FactoryAdmin', 'SuperAdmin'), upload.any(), async (req, res) => {
  try {
    console.log('\n=== 📥 POST /api/orders REQUEST ===');
    
    const {
      customerType,
      customerName,
      gstNumber,
      mobileNumber,
      primaryEmail,
      billingAddress,
      deliveryAddress,
      city,
      state,
      pincode,
      pocName,
      pocDesignation,
      pocPhone,
      pocEmail,
      ratePerUnit,
      doorsJson
    } = req.body;

    // Parse doors JSON
    let doors = [];
    try {
      doors = JSON.parse(doorsJson || '[]');
    } catch (e) {
      return res.status(400).json({
        success: false,
        message: 'Invalid door specifications format'
      });
    }

    // Validation errors
    const errors = [];

    // Validate customer name
    if (!customerName || customerName.trim() === '') {
      errors.push('Customer name is required');
    }

    // Validate mobile number
    if (!validateMobile(mobileNumber)) {
      errors.push('Mobile number must be 10 digits (not all zeros)');
    }

    // Validate GST if provided
    if (gstNumber && !validateGST(gstNumber)) {
      errors.push('GST number must be 15 alphanumeric characters');
    }

    // Validate doors
    if (!doors || doors.length === 0) {
      errors.push('At least one door specification is required');
    }

    // Validate rate per unit
    const rate = parseFloat(ratePerUnit);
    if (isNaN(rate) || rate < 0) {
      errors.push('Rate per unit must be a valid positive number');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors
      });
    }

    console.log('📋 Order Details:');
    console.log('  Customer:', customerName);
    console.log('  Mobile:', mobileNumber);
    console.log('  GST:', gstNumber || 'Not provided');
    console.log('  Doors:', doors.length);
    console.log('  Rate:', rate);

    // Process doors and calculate areas
    let totalArea = 0;
    const processedDoors = doors.map((door, index) => {
      const length = parseFloat(door.length) || 0;
      const breadth = parseFloat(door.breadth) || 0;
      const thickness = parseFloat(door.thickness) || 0;

      if (length <= 0 || breadth <= 0 || thickness <= 0) {
        throw new Error(`Door ${index + 1}: Invalid dimensions`);
      }

      const area = length * breadth;
      totalArea += area;

      // Find file for this door if uploaded
      let fileUrl = null;
      let fileName = null;
      if (req.files && req.files.length > 0) {
        const doorFile = req.files.find(f => f.fieldname === `door_${index}_file`);
        if (doorFile) {
          fileUrl = `/uploads/${doorFile.filename}`;
          fileName = doorFile.originalname;
        }
      }

      return {
        length,
        breadth,
        thickness,
        area,
        fileUrl,
        fileName
      };
    });

    // Calculate total amount
    const totalAmount = totalArea * rate;

    // Create order object
    const orderData = {
      orderId: 'ORD-' + Date.now(),
      customerType: customerType || 'Direct Customer',
      customerName: customerName.trim(),
      gstNumber: gstNumber || null,
      mobileNumber: mobileNumber.trim(),
      primaryEmail: primaryEmail || null,
      billingAddress: billingAddress || null,
      deliveryAddress: deliveryAddress || null,
      city: city || null,
      state: state || null,
      pincode: pincode || null,
      pocName: pocName || null,
      pocDesignation: pocDesignation || null,
      pocPhone: pocPhone || null,
      pocEmail: pocEmail || null,
      doors: processedDoors,
      ratePerUnit: rate,
      totalArea,
      totalAmount,
      status: 'PENDING_APPROVAL',
      createdBy: req.user._id
    };

    console.log('📝 Saving order to MongoDB...');

    // Save to MongoDB
    const order = await Order.create(orderData);

    console.log('✅ Order saved successfully!');
    console.log('Order ID:', order.orderId);
    console.log('Total Area:', totalArea, 'cm²');
    console.log('Total Amount:', totalAmount);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        orderId: order.orderId,
        mongoId: order._id,
        totalArea,
        totalAmount,
        status: 'PENDING_APPROVAL'
      }
    });

  } catch (error) {
    console.error('❌ Create Order Error:', error);

    res.status(500).json({
      success: false,
      message: error.message || 'Server error creating order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/orders
 * @desc    Get all orders
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: { orders }
    });
  } catch (error) {
    console.error('Get Orders Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching orders.'
    });
  }
});

/**
 * @route   GET /api/orders/:id
 * @desc    Get order by ID
 * @access  Private
 */
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    res.status(200).json({
      success: true,
      data: { order }
    });
  } catch (error) {
    console.error('Get Order By ID Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching order.'
    });
  }
});

/**
 * @route   PUT /api/orders/:id
 * @desc    Update order
 * @access  Private (SalesExecutive, FactoryAdmin, SuperAdmin)
 */
router.put('/:id', protect, authorize('SalesExecutive', 'FactoryAdmin', 'SuperAdmin'), async (req, res) => {
  try {
    const { items, totalAmount, status } = req.body;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { items, totalAmount, status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order updated successfully.',
      data: { order }
    });
  } catch (error) {
    console.error('Update Order Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating order.'
    });
  }
});

module.exports = router;
