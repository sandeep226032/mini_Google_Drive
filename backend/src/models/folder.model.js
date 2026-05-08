import mongoose from "mongoose";

const folderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Folder name is required"],
      trim: true,
      minlength: [1, "Folder name cannot be empty"],
      maxlength: [100, "Folder name cannot exceed 100 characters"],
    },

    // ─── Ownership ───────────────────────────────────────────────────────────

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Folder must belong to a user"],
      index: true, // indexed because almost every query filters by userId
    },

    // ─── Tree Structure ───────────────────────────────────────────────────────

    parentFolderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      default: null, // null means this is a root-level folder
      index: true,   // indexed for fast "give me all children of this folder" queries
    },

    isRoot: {
      type: Boolean,
      default: true,
      index: true,
    },

    path: {
      type: String,
      required: [true, "Path is required"],
      index: true,
    },

    // How deep this folder is from root (root = 0, child = 1, grandchild = 2 ...)
    depth: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Depth cannot be negative"],
    },

    // ─── Soft Delete ──────────────────────────────────────────────────────────

    isDeleted: {
      type: Boolean,
      default: false,
      index: true, // indexed because every normal query appends isDeleted: false
    },

    deletedAt: {
      type: Date,
      default: null, // set to Date.now() when isDeleted is flipped to true
    },

    size: {
      type: Number,
      default: 0, // size in bytes
    },
  },
  {
    timestamps: true, // auto-adds createdAt and updatedAt
  }
);

// ─── Compound Indexes ─────────────────────────────────────────────────────────

// Most common query: "give me all active root folders for this user" (dashboard load)
folderSchema.index({ userId: 1, isRoot: 1, isDeleted: 1 });

// "give me all active children of this folder" (opening a folder)
folderSchema.index({ parentFolderId: 1, isDeleted: 1 });

// Unique folder name within the same parent for the same user
// Prevents two folders named "Design" inside the same parent
folderSchema.index(
  { userId: 1, parentFolderId: 1, name: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }, // only enforce uniqueness on non-deleted folders
  }
);

// ─── Instance Methods ─────────────────────────────────────────────────────────

// Soft delete this folder (does NOT cascade — handle cascade in your service layer)
// Usage: await folder.softDelete()
folderSchema.methods.softDelete = async function () {
  this.isDeleted = true;
  this.deletedAt = new Date();
  return await this.save();
};

// Restore a soft-deleted folder
// Usage: await folder.restore()
folderSchema.methods.restore = async function () {
  this.isDeleted = false;
  this.deletedAt = null;
  return await this.save();
};

// ─── Static Methods ───────────────────────────────────────────────────────────

// Get all folders in a subtree (the folder itself + all nested descendants)
// Uses the materialized path for a single-query fetch — no recursion needed
// Usage: const subtree = await Folder.getSubtree(folder)
folderSchema.statics.getSubtree = function (folder) {
  return this.find({
    path: { $regex: `^${folder.path}` },
    isDeleted: false,
  });
};

// Get root folders for a user (dashboard query)
// Usage: const roots = await Folder.getRootFolders(userId)
folderSchema.statics.getRootFolders = function (userId) {
  return this.find({ userId, isRoot: true, isDeleted: false }).sort({
    createdAt: -1,
  });
};

// Get direct children of a folder
// Usage: const children = await Folder.getChildren(folderId)
folderSchema.statics.getChildren = function (folderId) {
  return this.find({ parentFolderId: folderId, isDeleted: false }).sort({
    createdAt: -1,
  });
};

export const Folder = mongoose.model("Folder", folderSchema);
export default Folder;


