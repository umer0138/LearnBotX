import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Store the memory server instance globally so it doesn't get garbage collected
let mongoServer = null;

const connectDB = async () => {
    try {
        console.log('🔄 Attempting to connect to MongoDB Atlas...');
        
        // Check if we should skip MongoDB and go straight to in-memory
        if (process.env.USE_MEMORY_DB === 'true') {
            console.log('⚠️  USE_MEMORY_DB=true detected - skipping MongoDB Atlas');
            throw new Error('IN_MEMORY_MODE');
        }
        
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 8000, // 8 second timeout for MongoDB
            connectTimeoutMS: 8000,
            socketTimeoutMS: 8000,
            family: 4, // Force IPv4
        });
        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        if (error.message !== 'IN_MEMORY_MODE') {
            console.error(`❌ MongoDB Connection Error: ${error.message}`);
        }
        
        // Use Memory Server if requested or if Atlas fails
        if (process.env.USE_MEMORY_DB === 'true' || error.message.includes('IN_MEMORY_MODE')) {
            console.log('\n⚠️  Setting up local In-Memory Database...');
            try {
                mongoServer = await MongoMemoryServer.create();
                const memoryUri = mongoServer.getUri();
                
                // Disconnect any existing connections first
                if (mongoose.connection.readyState !== 0) {
                    await mongoose.disconnect();
                }
                
                await mongoose.connect(memoryUri, {
                    serverSelectionTimeoutMS: 10000,
                    socketTimeoutMS: 45000,
                    connectTimeoutMS: 10000
                });
                console.log('✅ Local In-Memory Database Connected Successfully!');
                console.log('💡 Note: Data is saved temporarily for this session only.');
                console.log(`📊 Memory DB URI: ${memoryUri}`);
                return; // Success, exit
            } catch (memError) {
                console.error('❌ Failed to start In-Memory Database:', memError);
                process.exit(1);
            }
        } else {
            console.log('\n❌ ERROR: Could not connect to MongoDB Atlas.');
            console.log('💡 To use a genuine database:');
            console.log('   1. Check your MONGODB_URI in server/.env');
            console.log('   2. Ensure your IP is whitelisted in MongoDB Atlas');
            console.log('💡 To use temporary memory storage (no persistence):');
            console.log('   Set USE_MEMORY_DB=true in your .env file\n');
            process.exit(1);
        }
    }
};

export default connectDB;
