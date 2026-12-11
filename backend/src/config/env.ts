import dotenv from "dotenv";
dotenv.config();

const required = [
  "MONGO_URI",
  "JWT_ACCESS_SECRET",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "APP_SCHEME",
  "GOOGLE_CLIENT_ID",
  "TWITTER_API_KEY",
] as const;

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var: ${key}`);
  }
}

function getRequiredEnv(key: (typeof required)[number]): string {
  return process.env[key] as string;
}

const dailyFetchLimit = Number(process.env.DAILY_FETCH_LIMIT ?? 50);
if (!Number.isSafeInteger(dailyFetchLimit) || dailyFetchLimit < 1) {
  throw new Error("DAILY_FETCH_LIMIT must be a positive integer");
}

const origin = process.env.PUBLIC_API_ORIGIN || process.env.RENDER_EXTERNAL_URL;
if (origin && new URL(origin).protocol !== 'https:') throw new Error('Public API origin must use HTTPS');

export const env = {
  publicOrigin: origin ? new URL(origin).origin : undefined,
  dailyFetchLimit,
  port: Number(process.env.PORT || 3000),
  mongoUri: getRequiredEnv("MONGO_URI"),
  jwtAccessSecret: getRequiredEnv("JWT_ACCESS_SECRET"),
  twitterApiKey: getRequiredEnv("TWITTER_API_KEY"),
  resendApiKey: getRequiredEnv("RESEND_API_KEY"),
  emailFrom: getRequiredEnv("EMAIL_FROM"),
  appScheme: getRequiredEnv("APP_SCHEME"),
  googleClientId: getRequiredEnv("GOOGLE_CLIENT_ID"),
  twitterCallDelayMs: Number(process.env.TWITTER_CALL_DELAY_MS ?? 5500),
  accessTokenTtl: "15m",
  guestTokenTtl: "30d",
  guestFreeGenerations: 5,
  refreshTokenTtlDays: 30,
} as const;
