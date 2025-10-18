const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String },
  permissions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Permission' }],
  hierarchy: { type: Number, required: true, default: 0 }, // Higher number = higher privilege
}, { timestamps: true });

module.exports = mongoose.model('Role', roleSchema);