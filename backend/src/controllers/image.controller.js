import * as imageService from '../services/image.service.js';
import { catchAsync } from '../lib/catchAsync.js';
import { AppError } from '../lib/appError.js';

export const uploadImage = catchAsync(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please provide an image file', 400));
  }

  const { folderId } = req.body;
  if (!folderId) {
    return next(new AppError('folderId is required in request body', 400));
  }

  const image = await imageService.uploadImage(
    req.user._id,
    folderId,
    req.file
  );

  res.status(201).json({
    success: true,
    message: 'Image uploaded successfully',
    data: image
  });
});

export const getImagesByFolder = catchAsync(async (req, res, next) => {
  const { folderId } = req.params;
  
  const images = await imageService.getFolderImages(req.user._id, folderId);

  res.status(200).json({
    success: true,
    data: images
  });
});
