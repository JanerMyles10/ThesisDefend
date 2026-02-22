const express = require('express');
const router = express.Router();
const Cart = require('../model/cart');

// ➕ ADD TO CART: Updates quantity if item exists, otherwise creates new
router.post('/add', async (req, res) => {
  try {
    const { userEmail, productId, quantity } = req.body;

    // 🟢 The logic MUST include userEmail to keep carts separate
    let item = await Cart.findOne({ userEmail, productId });

    if (item) {
      item.quantity += Number(quantity || 1);
      await item.save();
      return res.status(200).json(item);
    } else {
      const newItem = new Cart(req.body);
      const savedItem = await newItem.save();
      return res.status(201).json(savedItem);
    }
  } catch (err) {
    // If this returns "E11000 duplicate key error", 
    // it confirms you still have that index from Step 1!
    res.status(500).json({ message: "Error", error: err.message });
  }
});

// 🔍 GET CART BY EMAIL
router.get('/:email', async (req, res) => {
  try {
    const items = await Cart.find({ userEmail: req.params.email }).sort({ addedAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch cart", error: err.message });
  }
});

// ❌ REMOVE FROM CART
router.delete('/remove/:id', async (req, res) => {
  try {
    await Cart.findByIdAndDelete(req.params.id);
    res.json({ message: "Item removed" });
  } catch (err) {
    res.status(500).json({ message: "Failed to remove item" });
  }
});

module.exports = router;