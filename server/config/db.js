import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const connectDB = async () => {
    try {
        console.log('🔄 Attempting to connect to MongoDB Atlas...');
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 15000, // Increased timeout
            socketTimeoutMS: 45000,
            family: 4, // Force IPv4
        });
        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`❌ MongoDB Atlas Connection Failed: ${error.message}`);
        
        // Only use Memory Server if explicitly requested via environment variable
        if (process.env.USE_MEMORY_DB === 'true') {
            console.log('\n⚠️  Setting up local In-Memory Database as requested (USE_MEMORY_DB=true)');
            try {
                const mongoServer = await MongoMemoryServer.create();
                const memoryUri = mongoServer.getUri();
                
                await mongoose.connect(memoryUri, {
                    serverSelectionTimeoutMS: 5000,
                });
                console.log('✅ Local In-Memory Database Connected Successfully!');
                console.log('💡 Note: Data is saved temporarily for this session.');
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
