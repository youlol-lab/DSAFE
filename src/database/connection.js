const mongoose = require('mongoose');
const config = require('../config');

/**
 * Connect to MongoDB with proper error handling
 * @returns {Promise<boolean>} true if connected, false otherwise
 */
async function connectDB() {
  // Check if MongoDB URI is configured
  if (!config.mongoUri) {
    console.error('❌ MONGODB_URI environment variable is not set');
    console.error('   Please configure MONGODB_URI in your environment variables');
    process.exit(1);
  }

  try {
    console.log('🔄 Connecting to MongoDB...');

    await mongoose.connect(config.mongoUri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      w: 'majority'
    });

    console.log('✅ Connected to MongoDB');
    return true;
  } catch (error) {
    console.error('❌ MongoDB Connection Failed');
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error(`Error: ${error.message}`);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // Provide helpful error messages
    if (error.message.includes('ECONNREFUSED')) {
      console.error('\n⚠️  Connection refused. Check if MongoDB is running and accessible.');
    } else if (error.message.includes('authentication failed')) {
      console.error('\n⚠️  Authentication failed. Verify your MongoDB credentials in MONGODB_URI.');
    } else if (error.message.includes('ENOTFOUND')) {
      console.error('\n⚠️  Host not found. Check the MongoDB server address in MONGODB_URI.');
    }

    console.error('\nThe bot cannot start without a MongoDB connection.');
    process.exit(1);
  }
}

/**
 * Disconnect from MongoDB gracefully
 */
async function disconnectDB() {
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
      console.log('✅ Disconnected from MongoDB');
    }
  } catch (error) {
    console.error('Error disconnecting from MongoDB:', error.message);
  }
}

module.exports = { connectDB, disconnectDB };

