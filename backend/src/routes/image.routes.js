import { Router } from 'express';
import * as imageController from '../controllers/image.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import upload from '../utils/multer.js';

const router = Router();

router.use(protect);

// Use upload.single('image') to handle the multipart/form-data
router.post('/upload', upload.single('image'), imageController.uploadImage);
router.get('/folder/:folderId', imageController.getImagesByFolder);

export default router;
