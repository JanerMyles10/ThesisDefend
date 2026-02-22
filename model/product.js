const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  description: { type: String },
  imageUrl: { type: String },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  isCustomizable: { type: Boolean, default: false }, 
  
  reviews: [
    {
      user: String,
      rating: Number,
      comment: String,
      date: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true }); // Adding timestamps helps with sorting

module.exports = mongoose.model('Product', productSchema);