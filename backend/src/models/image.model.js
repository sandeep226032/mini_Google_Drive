import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Image name is required"],
      trim: true,
      maxlength: [200, "Image name cannot exceed 200 characters"],
    },

    // ─── Ownership & Location ─────────────────────────────────────────────────

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Image must have an uploader"],
      index: true,
    },

    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      required: [true, "Image must belong to a folder"],
      index: true, // indexed for: "give me all images in this folder"
    },

    // ─── Storage Fields ───────────────────────────────────────────────────────

    // storageKey is the permanent internal key in your storage provider (S3 / Cloudinary)
    // Example S3 key: "uploads/userId/folderId/uuid-filename.jpg"
    // This is what you use to DELETE or MOVE the file from storage
    // Never lose this — even if the public URL changes, the key stays the same
    storageKey: {
      type: String,
      required: [true, "Storage key is required"],
      unique: true, // each file has a unique key in storage
    },

    // imageLink is the public URL to display/download the image
    // For S3: a pre-signed URL or public bucket URL
    // For Cloudinary: the delivery URL
    // This can change (e.g. if you regenerate signed URLs), storageKey never changes
    imageLink: {
      type: String,
      required: [true, "Image URL is required"],
    },

    // ─── File Metadata ────────────────────────────────────────────────────────

    // MIME type of the file — e.g. "image/jpeg", "image/png", "image/webp"
    // Used to: validate uploads, render correct previews, set Content-Type headers
    mimeType: {
      type: String,
      required: [true, "MIME type is required"],
      enum: {
        values: ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/svg+xml"],
        message: "{VALUE} is not a supported image type",
      },
    },

    // File size in bytes
    // Used to: show "2.4 MB" in UI, enforce per-user storage quotas
    size: {
      type: Number,
      required: [true, "File size is required"],
      min: [1, "File size must be greater than 0"],
    },

    // Original filename as uploaded by the user (before any renaming or sanitization)
    // Useful for showing "originally uploaded as X" or for downloads
    originalName: {
      type: String,
      trim: true,
      default: null,
    },

    // ─── Soft Delete ──────────────────────────────────────────────────────────

    // Same soft-delete pattern as Folder — isDeleted:true moves to trash
    // Permanently deleting: (1) set isDeleted:true → (2) delete from storage using storageKey → (3) deleteOne()
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // auto-adds createdAt and updatedAt
  }
);

// ─── Compound Indexes ─────────────────────────────────────────────────────────

// Most common query: "give me all active images in this folder"
imageSchema.index({ folderId: 1, isDeleted: 1 });

// "give me all images uploaded by this user" (storage usage page)
imageSchema.index({ uploadedBy: 1, isDeleted: 1 });

// For sorting images by upload time within a folder
imageSchema.index({ folderId: 1, createdAt: -1 });

// ─── Virtual Fields ───────────────────────────────────────────────────────────

// Virtual: returns size in human-readable format (e.g. "2.4 MB")
// Not stored in DB — computed on the fly when accessed
// Usage: image.sizeFormatted → "2.4 MB"
imageSchema.virtual("sizeFormatted").get(function () {
  const bytes = this.size;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
});

// ─── Instance Methods ─────────────────────────────────────────────────────────

// Soft delete this image
// NOTE: This only marks it deleted in DB — you still need to delete from storage separately
// Usage: await image.softDelete()
imageSchema.methods.softDelete = async function () {
  this.isDeleted = true;
  this.deletedAt = new Date();
  return await this.save();
};

// ─── Static Methods ───────────────────────────────────────────────────────────

// Get all active images inside a specific folder
// Usage: const images = await Image.getByFolder(folderId)
imageSchema.statics.getByFolder = function (folderId) {
  return this.find({ folderId, isDeleted: false }).sort({ createdAt: -1 });
};

// Get total storage used by a user (in bytes)
// Usage: const { totalSize } = await Image.getStorageUsed(userId)
imageSchema.statics.getStorageUsed = function (userId) {
  return this.aggregate([
    { $match: { uploadedBy: new mongoose.Types.ObjectId(userId), isDeleted: false } },
    { $group: { _id: null, totalSize: { $sum: "$size" } } },
  ]);
};

// Bulk soft-delete all images in a folder (called when a folder is deleted)
// Usage: await Image.softDeleteByFolder(folderId)
imageSchema.statics.softDeleteByFolder = function (folderId) {
  return this.updateMany(
    { folderId, isDeleted: false },
    { isDeleted: true, deletedAt: new Date() }
  );
};

export const Image = mongoose.model("Image", imageSchema);


