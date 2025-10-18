const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
  // Profile fields
  profileImage: { type: String }, // Base64 encoded image
  phone: { type: String },
  address: { type: String },
  bio: { type: String },
  // Student specific fields
  enrolledClasses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Class' }],
  // Teacher specific fields
  teachingClasses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Class' }],
  // Permissions override (for fine-grained control)
  additionalPermissions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Permission' }],
  deniedPermissions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Permission' }],
}, { timestamps: true });

// Virtual for role name
userSchema.virtual('roleName').get(async function() {
  if (this.role && typeof this.role === 'object') {
    return this.role.name;
  }
  const Role = mongoose.model('Role');
  const role = await Role.findById(this.role);
  return role ? role.name : null;
});

// Method to check if user has permission
userSchema.methods.hasPermission = async function(resource, action) {
  const Role = mongoose.model('Role');
  const Permission = mongoose.model('Permission');

  // Get user's role
  const role = await Role.findById(this.role).populate('permissions');
  if (!role) return false;

  // Check if permission is denied
  const deniedPerm = await Permission.findOne({ resource, action });
  if (deniedPerm && this.deniedPermissions.includes(deniedPerm._id)) {
    return false;
  }

  // Check additional permissions
  const additionalPerm = await Permission.findOne({ resource, action });
  if (additionalPerm && this.additionalPermissions.includes(additionalPerm._id)) {
    return true;
  }

  // Check role permissions
  return role.permissions.some(perm => perm.resource === resource && perm.action === action);
};

module.exports = mongoose.model('User', userSchema);