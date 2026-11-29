import mongoose from 'mongoose';

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/auth-first';

/**
 * Connect Mongoose to MongoDB. The database name "auth-first" is baked into
 * the URI string (or overridden via MONGO_URI env var).
 *
 * Returns the mongoose connection so callers can await it.
 */
export async function connectMongoose() {
  const uri = process.env.MONGO_URI || DEFAULT_URI;

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () =>
    console.log(`[Mongoose] Connected → ${mongoose.connection.db.databaseName}`)
  );
  mongoose.connection.on('error', (err) =>
    console.error('[Mongoose] Connection error:', err)
  );
  mongoose.connection.on('disconnected', () =>
    console.warn('[Mongoose] Disconnected from MongoDB')
  );

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });

  return mongoose.connection;
}

export { mongoose };
