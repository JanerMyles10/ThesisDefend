const mongoose = require('mongoose');

const CartSchema = new mongoose.Schema({
  userEmail: { type: String, required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  ownerId: { type: String, required: true }, // The Seller's ID
  name: { type: String, required: true },
  price: { type: Number, required: true },
  imageUrl: String,
  shopName: String,
  quantity: { type: Number, default: 1 },
  customNote: String,
  addedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Cart', CartSchema);