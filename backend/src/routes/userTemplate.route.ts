import { Router } from 'express';
import { createUserTemplate, deleteUserTemplate, listUserTemplates, updateUserTemplate } from '../controllers/userTemplate.controller.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { createUserTemplateSchema, updateUserTemplateSchema } from '../validators/userTemplate.validator.js';

import { readDefault, writeDefault } from '../services/defaultTemplate.js';

const router = Router();
router.get('/default', async (req, res, next) => {
  try { res.json(await readDefault(req.userId!, !!req.isGuest, req.query.kind)); } catch (error) { next(error); }
});
router.put('/default', async (req, res, next) => {
  try {
    await writeDefault(req.userId!, !!req.isGuest, req.body?.key, req.body?.kind);
    res.status(204).end();
  } catch (error) { next(error); }
});
router.get('/', listUserTemplates);
router.post('/', validateRequest(createUserTemplateSchema), createUserTemplate);
router.put('/:id', validateRequest(updateUserTemplateSchema), updateUserTemplate);
router.delete('/:id', deleteUserTemplate);
export default router;
