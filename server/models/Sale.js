const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
  date: { type: String, required: true }, // e.g. "2024-06-14"
  total: { type: Number, required: true }
});

module.exports = mongoose.model('Sale', saleSchema);