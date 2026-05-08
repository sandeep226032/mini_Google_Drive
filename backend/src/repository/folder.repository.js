import Folder from '../models/folder.model.js';

export const create = async (folderData) => {
  return await Folder.create(folderData);
};

export const findById = async (id) => {
  return await Folder.findById(id);
};

export const findRootsByUserId = async (userId) => {
  return await Folder.find({ userId, isRoot: true, isDeleted: false });
};

export const findChildren = async (userId, parentFolderId) => {
  return await Folder.find({ userId, parentFolderId, isDeleted: false });
};

export const findByPathPrefix = async (pathPrefix) => {
  return await Folder.find({ 
    path: { $regex: `^${pathPrefix}` }, 
    isDeleted: false 
  });
};

export const softDeleteMany = async (ids) => {
  return await Folder.updateMany(
    { _id: { $in: ids } },
    { 
      $set: { 
        isDeleted: true, 
        deletedAt: new Date() 
      } 
    }
  );
};
