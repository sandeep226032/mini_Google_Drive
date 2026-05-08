import * as folderRepository from '../repository/folder.repository.js';
import { AppError } from '../lib/appError.js';
import mongoose from 'mongoose';

export const createFolder = async (userId, name, parentFolderId) => {
  let depth = 0;
  let isRoot = true;
  let parentPath = '';

  // 1. If nesting, check if parent exists and belongs to user
  if (parentFolderId) {
    const parent = await folderRepository.findById(parentFolderId);
    if (!parent || parent.isDeleted) {
      throw new AppError('Parent folder not found', 404);
    }
    if (parent.userId.toString() !== userId.toString()) {
      throw new AppError('Unauthorized: You do not own the parent folder', 403);
    }
    
    // Prevent excessive nesting (e.g., max depth 10)
    if (parent.depth >= 10) {
      throw new AppError('Maximum folder depth reached', 400);
    }

    depth = parent.depth + 1;
    isRoot = false;
    parentPath = parent.path;
  }
 console.log('SERVICE HIT', { userId, name, parentFolderId }); 
  // 2. Create the folder structure
  try {
    const folderId = new mongoose.Types.ObjectId();
    const folderPath = parentPath ? `${parentPath}/${folderId}` : `/${folderId}`;
    
    console.log('About to create folder with data:', {
  _id: folderId,
  userId,
  name,
  parentFolderId: parentFolderId || null,
  isRoot,
  depth,
  path: folderPath
});

    return await folderRepository.create({
      _id: folderId,
      userId,
      name,
      parentFolderId: parentFolderId || null,
      isRoot,
      depth,
      path: folderPath
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('A folder with this name already exists in this location', 400);
    }
    throw err;
  }
};

export const getRootFolders = async (userId) => {
  return await folderRepository.findRootsByUserId(userId);
};

export const getFolderContent = async (userId, parentFolderId) => {
  // Verify parent exists and is owned by user
  const parent = await folderRepository.findById(parentFolderId);
  if (!parent || parent.isDeleted) {
    throw new AppError('Folder not found', 404);
  }
  if (parent.userId.toString() !== userId.toString()) {
    throw new AppError('Unauthorized access', 403);
  }

  return await folderRepository.findChildren(userId, parentFolderId);
};

export const deleteFolderRecursive = async (userId, folderId) => {
  const folder = await folderRepository.findById(folderId);
  if (!folder || folder.isDeleted) {
    throw new AppError('Folder not found', 404);
  }
  if (folder.userId.toString() !== userId.toString()) {
    throw new AppError('Unauthorized access', 403);
  }

  // Find all descendants using the materialized path
  const subtree = await folderRepository.findByPathPrefix(folder.path);
  const idsToDelete = subtree.map(f => f._id);

  await folderRepository.softDeleteMany(idsToDelete);
  return { deletedCount: idsToDelete.length };
};
