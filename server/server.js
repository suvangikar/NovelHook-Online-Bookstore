const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');

// Models
const Products = require('./models/Products');
const User = require('./models/User');
const Customer = require('./models/Customer');
const Sale = require('./models/Sale');
const Contact = require('./models/Contact');
const News = require('./models/News');
const Cart = require('./models/Cart');
const Order = require('./models/Order');

const app = express();
const PORT = 6005;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- JWT Auth Middleware ---
function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "No token provided" });
  const token = authHeader.split(' ')[1];
  jwt.verify(token, "novelhook_secret", (err, decoded) => {
    if (err) return res.status(401).json({ message: "Invalid token" });
    req.userId = decoded.id;
    next();
  });
}

// --- Register/Login (with JWT) ---
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exist = await User.findOne({ email });
    if (exist) return res.status(400).json({ message: "Email already exists" });
    const hash = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hash });
    await user.save();
    res.json({ message: "Registration successful!" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    // Admin shortcut
    if (email === "admin" && password === "admin") {
      return res.json({ message: "Admin login successful!" });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid credentials" });
    const token = jwt.sign({ id: user._id }, "novelhook_secret", { expiresIn: "7d" });
    res.json({ message: "Login successful!", user, token });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Multer setup for product uploads
const productStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const productUpload = multer({ storage: productStorage });

// Multer setup for news photo uploads
const newsStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './uploads/news/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const newsUpload = multer({ storage: newsStorage });

// MongoDB connection
mongoose.connect('mongodb://127.0.0.1:27017/harsh', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// --- Cart Routes ---

// Get user's cart
app.get('/api/cart', auth, async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.userId }).populate('items.product');
    if (!cart) cart = await Cart.create({ user: req.userId, items: [] });
    res.json({ cart: cart.items });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Add/update product in cart
app.post('/api/cart', auth, async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) cart = await Cart.create({ user: req.userId, items: [] });
    const itemIndex = cart.items.findIndex(item => item.product.toString() === productId);
    if (itemIndex > -1) {
      cart.items[itemIndex].quantity += quantity || 1;
    } else {
      cart.items.push({ product: productId, quantity: quantity || 1 });
    }
    await cart.save();
    await cart.populate('items.product');
    res.json({ cart: cart.items });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Remove product from cart
app.delete('/api/cart/:productId', auth, async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) return res.status(404).json({ message: "Cart not found" });
    cart.items = cart.items.filter(item => item.product.toString() !== req.params.productId);
    await cart.save();
    await cart.populate('items.product');
    res.json({ cart: cart.items });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Clear cart
app.delete('/api/cart/clear', auth, async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) return res.status(404).json({ message: "Cart not found" });
    cart.items = [];
    await cart.save();
    res.json({ message: "Cart cleared" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// --- Product Routes ---

// Add product (now includes genre)
app.post('/api/admin/products', productUpload.single('photo'), async (req, res) => {
  try {
    const { name, author, description, price, genre } = req.body;
    if (!name || !author || !description || !price || !genre || !req.file) {
      return res.status(400).json({ message: "All fields including photo and genre are required." });
    }
    const photo = req.file.filename;
    const product = new Products({ name, photo, author, description, price, genre });
    await product.save();
    res.json({ message: 'Product added', product });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Edit product (PUT) - allows editing without requiring a new photo
app.put('/api/admin/products/:id', productUpload.single('photo'), async (req, res) => {
  try {
    const { name, author, description, price, genre } = req.body;
    if (!name || !author || !description || !price || !genre) {
      return res.status(400).json({ message: "All fields except photo are required." });
    }
    const updateData = { name, author, description, price, genre };
    if (req.file) {
      updateData.photo = req.file.filename;
    }
    const product = await Products.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json({ message: "Product updated!", product });
  } catch (err) {
    res.status(400).json({ message: err.message || "Error updating product." });
  }
});

// Get all products
app.get('/api/admin/products', async (req, res) => {
  try {
    const products = await Products.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete product
app.delete('/api/admin/products/:id', async (req, res) => {
  try {
    await Products.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Customer Routes ---

// Get all customers
app.get('/api/customers', async (req, res) => {
  try {
    const customers = await Customer.find();
    res.json(customers);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add customer (optional)
app.post('/api/customers', async (req, res) => {
  try {
    const { name, email } = req.body;
    const customer = new Customer({ name, email });
    await customer.save();
    res.json({ message: 'Customer added', customer });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Sales Routes ---

// Get all sales (from orders, for sales overview)
app.get('/api/admin/sales', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: 1 });
    // Map to { date, total }
    const sales = orders.map(order => ({
      date: order.createdAt.toISOString().split('T')[0],
      total: order.total
    }));
    res.json(sales);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Contact/Inquiries Routes ---

// Submit contact form
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    const contact = new Contact({ name, email, phone, subject, message });
    await contact.save();
    res.json({ message: "Inquiry submitted successfully!" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Get all inquiries for admin
app.get('/api/admin/inquiries', async (req, res) => {
  try {
    const inquiries = await Contact.find().sort({ createdAt: -1 });
    res.json(inquiries);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- News Routes ---

// Add news with photo, author, and date
app.post('/api/news', newsUpload.single('photo'), async (req, res) => {
  try {
    const { title, content, author } = req.body;
    const photo = req.file ? req.file.filename : "";
    const news = new News({ title, content, author, photo });
    await news.save();
    res.json({ message: 'News added!', news });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all news
app.get('/api/news', async (req, res) => {
  try {
    const news = await News.find().sort({ createdAt: -1 });
    res.json(news);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove news
app.delete('/api/news/:id', async (req, res) => {
  try {
    await News.findByIdAndDelete(req.params.id);
    res.json({ message: 'News removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Edit news
app.put('/api/news/:id', newsUpload.single('photo'), async (req, res) => {
  try {
    const { title, content, author } = req.body;
    const update = { title, content, author };
    if (req.file) update.photo = req.file.filename;
    const news = await News.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json({ message: 'News updated!', news });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Order Routes ---

// Place order
app.post('/api/order', auth, async (req, res) => {
  try {
    const { name, email, address, phone, note, cart: items, total } = req.body;
    const order = new Order({
      user: req.userId,
      name,
      email,
      address,
      phone,
      note,
      items,
      total,
      status: 'Placed',
      createdAt: new Date(),
    });
    await order.save();
    // Optionally clear cart here as well
    let cart = await Cart.findOne({ user: req.userId });
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    res.json({ success: true, orderId: order._id });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Get all orders for admin
app.get('/api/admin/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Search Route ---

app.get('/api/search', async (req, res) => {
  const q = req.query.q || "";
  try {
    const products = await Products.find({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { author: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } }
      ]
    });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Start Server ---
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});