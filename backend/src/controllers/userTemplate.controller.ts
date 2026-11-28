import { type NextFunction, type Request, type Response } from 'express';
import { UserTemplate } from '../models/UserTemplate.js';

function ensureMember(req: Request, res: Response): string | null {
  if (!req.userId || req.isGuest) { res.status(403).json({ error: 'Sign in to save templates.' }); return null; }
  return req.userId;
}

export async function listUserTemplates(req: Request, res: Response, next: NextFunction): Promise<void> {
  const ownerId = ensureMember(req, res); if (!ownerId) return;
  try { res.json(await UserTemplate.find({ ownerId }).sort({ updatedAt: -1 }).lean()); } catch (error) { next(error); }
}

export async function createUserTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const ownerId = ensureMember(req, res); if (!ownerId) return;
  try {
    const count = await UserTemplate.countDocuments({ ownerId });
    if (count >= 30) { res.status(409).json({ error: 'You can save up to 30 templates.' }); return; }
    const created = await UserTemplate.create({ ownerId, name: req.body.name, snapshot: req.body.snapshot });
    res.status(201).json(created);
  } catch (error: unknown) {
    if ((error as { code?: number }).code === 11000) { res.status(409).json({ error: 'A template already has that name.' }); return; }
    next(error);
  }
}

export async function deleteUserTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const ownerId = ensureMember(req, res); if (!ownerId) return;
  try {
    const deleted = await UserTemplate.findOneAndDelete({ _id: req.params.id, ownerId });
    if (!deleted) { res.status(404).json({ error: 'Template not found.' }); return; }
    res.status(204).end();
  } catch (error) { next(error); }
}

export async function updateUserTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const ownerId = ensureMember(req, res); if (!ownerId) return;
  try {
    const updated = await UserTemplate.findOneAndUpdate({ _id: req.params.id, ownerId }, { snapshot: req.body.snapshot }, { new: true });
    if (!updated) { res.status(404).json({ error: 'Template not found.' }); return; }
    res.json(updated);
  } catch (error) { next(error); }
}
