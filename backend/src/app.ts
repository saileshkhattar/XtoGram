import express, { type Application } from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import tweetRoutes from "./routes/tweet.route.js";
import userTemplateRoutes from './routes/userTemplate.route.js';
import accountRoutes from './routes/account.route.js';
import deletionRoutes from './routes/accountDeletion.route.js';
import { requireAuth } from "./middleware/requireAuth.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function createApp(): Application {
  const app = express();
  app.set("trust proxy", 1);
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ status: "ok" });
  });

  app.use("/auth", authRoutes);
  app.use("/delete-account", deletionRoutes);

  // Everything under /api requires a valid access token from here down.
  app.use("/api", requireAuth, tweetRoutes);
  app.use('/api/user-templates', userTemplateRoutes);
  app.use('/api/account', accountRoutes);

  app.use(errorHandler);
  return app;
}
