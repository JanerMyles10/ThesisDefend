const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Product = require("../model/product");
const Review = require("../model/Review"); 
const multer = require("multer");
const path = require("path");

// --- MULTER CONFIGURATION ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../uploads")); 
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname)); 
  }
});
const upload = multer({ storage });

// ==================================================
// 1. GET ALL PRODUCTS (With Shop Name, Reviews & Customization)
// ==================================================
router.get("/", async (req, res) => {
  try {
    const ownerId = req.query.ownerId; 
    const matchStage = ownerId ? { ownerId: new mongoose.Types.ObjectId(ownerId) } : {};

    const products = await Product.aggregate([
      { $match: matchStage },

      // Join with Shop
      {
        $lookup: {
          from: "shop", // Ensure this matches your collection name in MongoDB
          localField: "ownerId",
          foreignField: "ownerId",
          as: "shopData"
        }
      },
      { $unwind: { path: "$shopData", preserveNullAndEmptyArrays: true } },

      // Join with Reviews
      {
        $lookup: {
          from: "reviews",
          localField: "_id",
          foreignField: "productId",
          as: "reviews"
        }
      },

      // Select fields
      {
        $project: {
          _id: 1,
          name: 1,
          price: 1,
          description: 1,
          imageUrl: 1,
          ownerId: 1,
          createdAt: 1,
          isCustomizable: 1, // ✅ Included so frontend can see it
          shopName: { $ifNull: ["$shopData.shopName", "Unknown Shop"] },
          isBoosted: { $ifNull: ["$shopData.isBoosted", false] }, 
          reviews: 1
        }
      },
      { $sort: { isBoosted: -1, createdAt: -1 } }
    ]);

    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================================================
// 2. ADD NEW PRODUCT
// ==================================================
router.post("/", upload.single("image"), async (req, res) => {
  try {
    const { name, price, description, ownerId, isCustomizable } = req.body;
    if (!ownerId) return res.status(400).json({ message: "Owner ID required" });

    const newProduct = new Product({
      name,
      price,
      description,
      ownerId: new mongoose.Types.ObjectId(ownerId),
      // ✅ FormData sends booleans as strings "true"/"false"
      isCustomizable: isCustomizable === 'true', 
      imageUrl: req.file ? `http://localhost:5000/uploads/${req.file.filename}` : "" 
    });

    await newProduct.save();
    res.status(201).json(newProduct);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ==================================================
// 3. ADD REVIEW
// ==================================================
router.post("/review", async (req, res) => {
  const { productId, shopName, rating, comment, user } = req.body;
  try {
    const newReview = new Review({
      productId,
      shopName,
      user: user || "Guest",
      rating: Number(rating),
      comment,
      date: new Date()
    });
    await newReview.save();
    res.status(200).json({ message: "Review added!", review: newReview });
  } catch (err) {
    res.status(500).json({ message: "Error adding review" });
  }
});

// ==================================================
// 4. UPDATE PRODUCT (PUT)
// ==================================================
router.put("/:id", upload.single("image"), async (req, res) => {
  try {
    const { name, price, description, isCustomizable } = req.body;
    const productId = req.params.id;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    // Update fields if provided
    if (name) product.name = name;
    if (price) product.price = price;
    if (description) product.description = description;
    
    // ✅ Allow updating the customization status
    if (isCustomizable !== undefined) {
      product.isCustomizable = isCustomizable === 'true';
    }

    // Update image ONLY if a new one is uploaded
    if (req.file) {
      product.imageUrl = `http://localhost:5000/uploads/${req.file.filename}`;
    }

    await product.save();
    res.json({ message: "Product updated successfully", product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating product" });
  }
});

// ==================================================
// 5. DELETE PRODUCT
// ==================================================
router.delete("/:id", async (req, res) => {
  try {
    const productId = req.params.id;
    const deletedProduct = await Product.findByIdAndDelete(productId);
    
    if (!deletedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error deleting product" });
  }
});

// ==================================================
// 6. COUNT PRODUCTS
// ==================================================
router.get('/count/:sellerId', async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments({
      ownerId: req.params.sellerId
    });

    res.json({ totalProducts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to count products' });
  }
});

module.exports = router;