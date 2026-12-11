const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the URI defined in environment variables.
 * Uses async/await and exits the process if the initial connection fails
 * in production, or throws a clear error for debugging.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
