import { Image } from '../models/image.model.js';
import { Folder } from '../models/folder.model.js';

export const createImage = async (imageData) => {
  return await Image.create(imageData);
};

export const findByFolderId = async (userId, folderId) => {
  return await Image.find({ uploadedBy: userId, folderId, isDeleted: false });
};

export const findById = async (id) => {
  return await Image.findById(id);
};

export const updateFolderSize = async (folderId, sizeDelta) => {
  // Update the folder and all parents in its path
  const folder = await Folder.findById(folderId);
  if (!folder) return;

  // folder.path example: "/67bd...9f/67bd...a0"
  const parentIds = folder.path.split('/').filter(id => id !== '');
  
  // Important: We need to include the folder itself in the size update too!
  // If parentIds already contains folderId (as it usually does in materialized path /parent/self),
  // this is fine. If not, we should ensure it's there.
  if (!parentIds.includes(folderId.toString())) {
    parentIds.push(folderId.toString());
  }
  
  return await Folder.updateMany(
    { _id: { $in: parentIds } },
    { $inc: { size: sizeDelta } }
  );
};
