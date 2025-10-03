const mongoose = require('mongoose');
const Parent = require('./models/Parent');
const { generateUniqueParentId } = require('./utils/idGenerator');
require('dotenv').config();

async function updateExistingParents() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const parents = await Parent.find({ parentId: { $exists: false } });

    console.log(`Found ${parents.length} parents without parentId`);

    for (const parent of parents) {
      const parentId = await generateUniqueParentId();
      parent.parentId = parentId;
      await parent.save();
      console.log(`Updated parent ${parent.name} with parentId: ${parentId}`);
    }

    console.log('All parents updated successfully');
  } catch (error) {
    console.error('Error updating parents:', error);
  } finally {
    await mongoose.disconnect();
  }
}

updateExistingParents();