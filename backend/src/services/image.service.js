import * as imageRepository from '../repository/image.repository.js';
import * as folderRepository from '../repository/folder.repository.js';
import { AppError } from '../lib/appError.js';

export const uploadImage = async (userId, folderId, file) => {
  // 1. Check if folder exists and belongs to user
  const folder = await folderRepository.findById(folderId);
  if (!folder || folder.isDeleted) {
    throw new AppError('Target folder not found', 404);
  }
  if (folder.userId.toString() !== userId.toString()) {
    throw new AppError('Unauthorized: You do not own this folder', 403);
  }

  // 2. Prepare image data
  const imageData = {
    name: file.originalname,
    originalName: file.originalname,
    uploadedBy: userId,
    folderId: folderId,
    storageKey: file.filename, // This is the public_id in Cloudinary
    imageLink: file.path,       // This is the secure_url in Cloudinary
    mimeType: file.mimetype,
    size: file.size
  };

  // 3. Save to database
  const image = await imageRepository.createImage(imageData);

  // 4. Update folder sizes (bubble up)
  await imageRepository.updateFolderSize(folderId, file.size);

  return image;
};

export const getFolderImages = async (userId, folderId) => {
  // Verify folder ownership
  const folder = await folderRepository.findById(folderId);
  if (!folder || folder.isDeleted) {
    throw new AppError('Folder not found', 404);
  }
  if (folder.userId.toString() !== userId.toString()) {
    throw new AppError('Unauthorized access', 403);
  }

  return await imageRepository.findByFolderId(userId, folderId);
};
