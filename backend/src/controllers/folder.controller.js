import * as folderService from '../services/folder.service.js';
import { catchAsync } from '../lib/catchAsync.js';
import { createFolderSchema } from '../lib/folderValidators.js';
import { AppError } from '../lib/appError.js';

export const createFolder = catchAsync(async (req, res, next) => {
    console.log("hello reaching here ")
  const { error, value } = createFolderSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }
console.log('CONTROLLER HIT', req.body, req.user);  
  const folder = await folderService.createFolder(
    req.user._id,
    value.name,
    value.parentFolderId
  );

  res.status(201).json({
    success: true,
    message: 'Folder created successfully',
    data: folder
  });
});

export const getRootFolders = catchAsync(async (req, res, next) => {
  const folders = await folderService.getRootFolders(req.user._id);

  res.status(200).json({
    success: true,
    data: folders
  });
});

export const getFolderContents = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const folders = await folderService.getFolderContent(req.user._id, id);

  res.status(200).json({
    success: true,
    data: folders
  });
});

export const deleteFolder = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const result = await folderService.deleteFolderRecursive(req.user._id, id);

  res.status(200).json({
    success: true,
    message: `Folder and ${result.deletedCount - 1} sub-items deleted successfully`,
    data: result
  });
});
