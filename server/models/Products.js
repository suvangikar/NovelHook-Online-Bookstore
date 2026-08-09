const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  photo: String,
  author: String,
  description: String,
  price: String,
  genre: { type: String, required: true }, // Added genre field
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Products', productSchema);