const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: ['Flush Door', 'Flush Door Thickness', 'Laminate', 'Adhesive', 'B.T.C', 'Machinery', 'Grinder Paper', 'Hardware']
  },
  itemName: String,
  size: String,
  thickness: String,
  code: String,
  color: String,
  brand: String,
  grit: String,
  status: String,
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

inventorySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('inventories', inventorySchema);
