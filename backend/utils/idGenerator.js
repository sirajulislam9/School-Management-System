const Teacher = require('../models/Teacher');
const Parent = require('../models/Parent');
const Librarian = require('../models/Librarian');
const TransportAdmin = require('../models/TransportAdmin');

function generateRandomChars() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const selected = [];
  for (let i = 0; i < 4; i++) {
    selected.push(chars[Math.floor(Math.random() * chars.length)]);
  }
  return selected.join('');
}

async function generateUniqueTeacherId() {
  let id;
  let exists = true;
  while (exists) {
    id = `JUFM-${generateRandomChars()}`;
    const teacher = await Teacher.findOne({ teacherId: id });
    exists = !!teacher;
  }
  return id;
}

async function generateUniqueParentId() {
  let id;
  let exists = true;
  while (exists) {
    id = `PA-${generateRandomChars()}`;
    const parent = await Parent.findOne({ parentId: id });
    exists = !!parent;
  }
  return id;
}

async function generateUniqueLibrarianCode() {
  let code;
  let exists = true;
  while (exists) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    code = 'LIB-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const librarian = await Librarian.findOne({ librarianCode: code });
    exists = !!librarian;
  }
  return code;
}

async function generateUniqueTransportAdminCode() {
  let code;
  let exists = true;
  while (exists) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    code = 'TRA-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const transportAdmin = await TransportAdmin.findOne({ transportAdminCode: code });
    exists = !!transportAdmin;
  }
  return code;
}

module.exports = {
  generateUniqueTeacherId,
  generateUniqueParentId,
  generateUniqueLibrarianCode,
  generateUniqueTransportAdminCode
};