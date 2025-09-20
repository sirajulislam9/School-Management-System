const Teacher = require('../models/Teacher');

function generateRandomChars() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const selected = [];
  for (let i = 0; i < 4; i++) {
    selected.push(chars[Math.floor(Math.random() * chars.length)]);
  }
  return selected.join('-');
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

module.exports = { generateUniqueTeacherId };