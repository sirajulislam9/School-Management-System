const mongoose = require('mongoose');

const heroSliderSchema = new mongoose.Schema({
  image: { type: String, required: true }, // filename
  title: { type: String, required: true },
  text: { type: String, required: true },
  buttons: [{
    text: { type: String, required: true },
    link: { type: String, required: true },
    cssClass: { type: String, default: '' }
  }],
  cssClass: { type: String, default: '' }, // for the slide container
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('HeroSlider', heroSliderSchema);