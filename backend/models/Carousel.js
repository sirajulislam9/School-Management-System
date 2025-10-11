const mongoose = require('mongoose');

const carouselSchema = new mongoose.Schema({
  title: { type: String, required: true },
  image: { type: String, required: true }, // filename
  text: { type: String, required: true },
  cssClass: { type: String, default: '' }, // for styling
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Carousel', carouselSchema);