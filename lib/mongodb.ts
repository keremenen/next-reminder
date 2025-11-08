import mongoose, { Connection } from 'mongoose';

/**
 * Global type declaration for cached mongoose connection
 * This prevents TypeScript errors when accessing global.mongoose
 */
declare global {
  // eslint-disable-next-line no-var
  var mongoose: {
    conn: Connection | null;
    promise: Promise<Connection> | null;
  };
}

// Read MongoDB URI from environment variables
const MONGODB_URI = process.env.MONGODB_URI as string;

// Validate that MONGODB_URI is defined
if (!MONGODB_URI) {
  throw new Error(
    'Please define the MONGODB_URI environment variable inside .env file'
  );
}

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections from growing exponentially
 * during API Route usage.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

/**
 * Establishes and caches a connection to MongoDB using Mongoose
 *
 * @returns {Promise<Connection>} A promise that resolves to the Mongoose connection
 *
 * @example
 * ```typescript
 * import connectToDatabase from '@/lib/mongodb';
 *
 * const db = await connectToDatabase();
 * const User = db.model('User', userSchema);
 * ```
 */
async function connectToDatabase(): Promise<Connection> {
  // Return existing connection if available
  if (cached.conn) {
    return cached.conn;
  }

  // If no promise exists, create a new connection
  if (!cached.promise) {
    const options = {
      bufferCommands: false, // Disable mongoose buffering
      maxPoolSize: 10, // Maximum number of connections in the connection pool
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds instead of 30 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
    };

    // Create connection and store the promise
    cached.promise = mongoose
      .createConnection(MONGODB_URI, options)
      .asPromise();
  }

  try {
    // Wait for the connection to be established
    cached.conn = await cached.promise;
  } catch (error) {
    // Reset the cached promise on error to allow retry on next call
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectToDatabase;