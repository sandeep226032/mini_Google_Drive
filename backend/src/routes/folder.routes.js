import { Router } from 'express';
import * as folderController from '../controllers/folder.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// All folder routes require authentication
router.use(protect);

router.post('/', folderController.createFolder);
router.get('/roots', folderController.getRootFolders);
router.get('/:id/children', folderController.getFolderContents);
router.delete('/:id', folderController.deleteFolder);

export default router;
