if (!process.env.VERCEL && process.env.NODE_ENV !== 'production') {
  try {
    require('dns').setServers(['8.8.8.8', '8.8.4.4']);
  } catch (e) {}
}

const mongoose = require('mongoose');

let cached = global._mongooseCache;
if (!cached) {
  cached = global._mongooseCache = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const mongoUri =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fyp_management';

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 6000,
        connectTimeoutMS: 6000,
        maxPoolSize: 10,
        minPoolSize: 1,
        bufferCommands: false,
      })
      .then((conn) => {
        console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
        return conn;
      })
      .catch((error) => {
        cached.promise = null;
        console.error(`[Database Error] ${error.message}`);
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

module.exports = connectDB;
