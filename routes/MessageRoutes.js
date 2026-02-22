const express = require('express');
const router = express.Router();
const Message = require('../model/Message');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ======================
// MULTER FILE STORAGE
// ======================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = './uploads/messages';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({ storage });

// ======================
// SEND TEXT MESSAGE
// ======================
router.post('/send', async (req, res) => {
  try {
    const { senderId, senderName, receiverId, productId, productName, imageUrl, shopName, messageBody } = req.body;

    const newMessage = new Message({
      senderId,
      senderName,
      receiverId,
      productId,
      productName,
      imageUrl,
      messageBody,
      shopName,
      isRead: false
    });

    const savedMessage = await newMessage.save();
    res.status(200).json(savedMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ======================
// SEND FILE MESSAGE
// ======================
router.post('/send-file', upload.single('file'), async (req, res) => {
  try {
    const { senderId, receiverId, shopName, messageBody } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    const newMessage = new Message({
      senderId,
      receiverId,
      shopName,
      messageBody: messageBody || '📎 File sent',
      fileUrl: `/uploads/messages/${file.filename}`,
      fileName: file.originalname,
      fileType: file.mimetype,
      isRead: false
    });

    const savedMessage = await newMessage.save();
    res.status(200).json({ message: 'File sent', fileUrl: newMessage.fileUrl, fileName: newMessage.fileName });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ======================
// GET USER CONVERSATIONS
// ======================
router.get('/my-conversations/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const messages = await Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }]
    }).sort({ timestamp: -1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// GET CHAT HISTORY BETWEEN TWO USERS
// ======================
router.get('/chat/:userId/:otherId', async (req, res) => {
  try {
    const { userId, otherId } = req.params;
    const messages = await Message.find({
      $or: [
        { senderId: userId, receiverId: otherId },
        { senderId: otherId, receiverId: userId }
      ]
    }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// GET UNREAD COUNT
// ======================
router.get('/unread-count/:userId', async (req, res) => {
  try {
    const count = await Message.countDocuments({
      receiverId: req.params.userId,
      isRead: false
    });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================
// MARK MESSAGES AS READ
// ======================
router.put('/mark-read/:userId/:otherId', async (req, res) => {
  try {
    const { userId, otherId } = req.params;
    await Message.updateMany(
      { senderId: otherId, receiverId: userId, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router; // ✅ Must export router directly
