import { type NextFunction, type Request, type Response } from "express";
import * as tweetService from "../services/tweet.service.js";
import { resolveTier } from "../config/tiers.js";

import { readDefaults } from '../services/defaultTemplate.js';

export async function fetchTweet(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tier = await resolveTier({ isGuest: req.isGuest, userId: req.userId });
    const [result, templateDefaults] = await Promise.all([
      tweetService.processConversation(req.body.url, tier, req.isGuest ? req.userId : undefined),
      readDefaults(req.userId!, !!req.isGuest),
    ]);
    const nodes = result.nodes.slice(result.defaultRange.start, result.defaultRange.end + 1);
    const kind = nodes.length > 1
      ? (nodes.every(n => n.author.handle.toLowerCase() === nodes[0].author.handle.toLowerCase()) ? 'thread' : 'reply')
      : (nodes[0]?.quotedTweet && result.limits.quoteDepth > 0 ? 'quote' : 'original');
    res.json({ ...result, defaultTemplate: templateDefaults[kind], templateDefaults });
  } catch (err) {
    next(err);
  }
}