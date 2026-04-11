import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

try {
  const conn = await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  console.log('OK', conn.connection.host);
  await mongoose.disconnect();
} catch (err) {
  console.error('ERR', err.message);
  process.exit(1);
}
