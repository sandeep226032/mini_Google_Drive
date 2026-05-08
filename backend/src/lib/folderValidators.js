import Joi from 'joi';

export const createFolderSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  parentFolderId: Joi.string().hex().length(24).optional()
});
