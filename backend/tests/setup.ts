import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

// Make Google sign-in verification exercisable in tests (the library itself is mocked per-suite).
process.env.GOOGLE_CLIENT_ID ??= "test-google-client-id.apps.googleusercontent.com";
process.env.NOWPAYMENTS_IPN_SECRET ??= "test-ipn-secret";

// A replica set is required for Mongoose transactions (used by the booking engine).
let replset: MongoMemoryReplSet;

beforeAll(async () => {
  replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
  await mongoose.connect(replset.getUri(), { dbName: "fastbooking_test" });
}, 60000);

afterEach(async () => {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await replset.stop();
});
