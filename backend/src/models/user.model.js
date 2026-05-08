import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // creates a unique index automatically
      lowercase: true, // always store email in lowercase
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // never returned in queries by default — must explicitly do .select("+password")
      maxlength: [100, "Password too long"]
    },

    refreshToken: {
      type: String,
      default: null,
      select: false, // sensitive — excluded from all queries by default
    },

    isActive: {
      type: Boolean,
      default: true, // set to false for soft account deactivation instead of deleting the user
    },

    profilePicture: {
      type: String,
      default: null, // URL to profile image (S3 / Cloudinary link)
    },
    tokenVersion: {
     type: Number,
      default: 0
   }
  },
  {
    timestamps: true, // auto-adds createdAt and updatedAt fields — no need to define manually
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Email is already indexed via unique:true above
// Add this index if you frequently query active users
userSchema.index({ isActive: 1 });

// ─── Pre-save Hook ────────────────────────────────────────────────────────────

// Automatically hash password before saving
// Only runs if the password field was actually modified (avoids re-hashing on other updates)
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ─── Instance Methods ─────────────────────────────────────────────────────────

// Compare entered password with hashed password in DB
// Usage: const isMatch = await user.comparePassword(enteredPassword)
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// ─── Static Methods ───────────────────────────────────────────────────────────

// Find user by email and include password (for login flow)
// Usage: const user = await User.findByEmailWithPassword(email)
userSchema.statics.findByEmailWithPassword = function (email) {
  return this.findOne({ email }).select("+password");
};

export const User = mongoose.model("User", userSchema);


