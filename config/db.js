const mongoose = require('mongoose');

async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri || uri.includes('<username>')) throw new Error('Set MONGODB_URI in .env before starting the application.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return mongoose.connection;
}
module.exports = { connectDatabase };
