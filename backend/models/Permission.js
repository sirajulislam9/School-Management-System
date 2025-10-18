const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String },
  resource: { type: String, required: true }, // e.g., 'users', 'classes', 'attendance'
  action: { type: String, required: true }, // e.g., 'create', 'read', 'update', 'delete'
}, { timestamps: true });

module.exports = mongoose.model('Permission', permissionSchema);