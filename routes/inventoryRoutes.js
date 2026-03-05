const express = require('express');
const Inventory = require('../models/Inventory');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * @route   POST /api/inventory/add
 * @desc    Add inventory item
 * @access  Private (InventoryManager, SuperAdmin)
 */
router.post('/add', protect, authorize('InventoryManager', 'SuperAdmin'), async (req, res) => {
  try {
    const { category, itemName, size, thickness, code, color, brand, grit, status, quantity } = req.body;

    if (!category || quantity === undefined || quantity === null) {
      return res.status(400).json({
        success: false,
        message: 'Please provide category and quantity.'
      });
    }

    const inventory = await Inventory.create({
      category,
      itemName,
      size,
      thickness,
      code,
      color,
      brand,
      grit,
      status,
      quantity
    });

    return res.status(201).json({
      success: true,
      message: 'Inventory item added successfully.',
      data: { inventory }
    });
  } catch (error) {
    console.error('Add Inventory Error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation Error',
        errors: messages
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error while adding inventory.'
    });
  }
});

/**
 * @route   GET /api/inventory
 * @desc    Get all inventory items
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    const inventories = await Inventory.find().sort({ category: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Inventory items retrieved successfully.',
      data: { inventories }
    });
  } catch (error) {
    console.error('Get Inventory Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while retrieving inventory.'
    });
  }
});

module.exports = router;
