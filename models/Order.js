const mongoose = require('mongoose');

/**
 * Order Schema for Smart Door ERP
 * Updated with GST, mobile validation, file uploads, area calculation
 */
const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => 'ORD-' + Date.now()
    },

    customerName: {
      type: String,
      required: true
    },

    customerType: {
      type: String,
      enum: ['Direct Customer', 'Dealer', 'Builder', 'Franchise'],
      default: 'Direct Customer'
    },

    gstNumber: {
      type: String,
      default: null,
      validate: {
        validator: function(v) {
          if (!v) return true; // Optional
          return /^[0-9A-Z]{15}$/.test(v);
        },
        message: 'GST number must be 15 alphanumeric characters'
      }
    },

    mobileNumber: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          // Must be exactly 10 digits, can start with 0, but not all zeros
          return /^[0-9]{10}$/.test(v) && v !== '0000000000';
        },
        message: 'Mobile must be 10 digits (not all zeros)'
      }
    },

    primaryEmail: String,

    billingAddress: String,

    deliveryAddress: String,

    city: String,

    state: String,

    pincode: String,

    pocName: String,

    pocDesignation: String,

    pocPhone: String,

    pocEmail: String,

    doors: [
      {
        length: {
          type: Number,
          required: true
        },
        breadth: {
          type: Number,
          required: true
        },
        thickness: {
          type: Number,
          required: true
        },
        area: {
          type: Number,
          required: true
        },
        fileUrl: String,
        fileName: String
      }
    ],

    ratePerUnit: {
      type: Number,
      required: true,
      min: 0
    },

    totalArea: {
      type: Number,
      required: true,
      default: 0
    },

    totalAmount: {
      type: Number,
      required: true,
      default: 0
    },

    status: {
      type: String,
      enum: ['CREATED', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'IN_PRODUCTION', 'COMPLETED'],
      default: 'PENDING_APPROVAL',
      index: true
    },

    rejectionReason: String,

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },

    approvedAt: Date,

    expectedDeliveryDate: Date,

    notes: String,

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'orders'
  }
);

// Index for faster queries
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customerName: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
