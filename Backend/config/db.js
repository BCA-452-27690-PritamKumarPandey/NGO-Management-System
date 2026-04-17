import mongoose from "mongoose";

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error("❌ MONGO_URI is not set. Please add your MongoDB Atlas connection string to the environment.");
    process.exit(1);
  }

  // Warn if using a localhost URI instead of an Atlas cluster
  if (/localhost|127\.0\.0\.1/.test(uri)) {
    console.warn(
      "⚠️ Detected a localhost MongoDB URI. For production and shared environments, switch to a MongoDB Atlas cluster URI (mongodb+srv://...)."
    );
  }

  try {
    // Mongoose v8: no need to pass useNewUrlParser/useUnifiedTopology
    await mongoose.connect(uri);
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ Error connecting to MongoDB:", err.message);
    process.exit(1);
  }
};

export default connectDB;
