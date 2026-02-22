const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const User = require('../model/User'); // Ensure your User model exists

// --- MULTER CONFIG FOR PROFILE PICTURES ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, '../profileuploads'); // 🟢 Your specific folder
  },
  filename: (req, file, cb) => {
    // Save as: timestamp-originalName
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

// --- 1. GET PROFILE ---
router.get('/profile/:email', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- 2. UPDATE PROFILE (With Image) ---
router.put('/update', upload.single('profilePic'), async (req, res) => {
  try {
    const { email, fullName, phoneNumber, address, bio } = req.body;

    // Find the user by email
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    // Update text fields
    user.fullName = fullName || user.fullName;
    user.phoneNumber = phoneNumber || user.phoneNumber;
    user.address = address || user.address;
    user.bio = bio || user.bio;

    // Update image if a new file was uploaded
    if (req.file) {
      // Create the URL (adjust port if not 5000)
      user.profilePicUrl = `http://localhost:5000/profileuploads/${req.file.filename}`;
    }

    await user.save();
    res.json({ message: "Profile updated!", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;