import dotenv from "dotenv";
dotenv.config();

/** Centralized, typed access to environment configuration. */
export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGODB_URI ?? "",
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  resendFrom: process.env.RESEND_FROM ?? "FastBooking <bookings@laxmikant.space>",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
  // NOWPayments crypto gateway (sandbox: https://api-sandbox.nowpayments.io/v1)
  nowpaymentsApiKey: process.env.NOWPAYMENTS_API_KEY ?? "",
  nowpaymentsIpnSecret: process.env.NOWPAYMENTS_IPN_SECRET ?? "",
  nowpaymentsApiUrl: (process.env.NOWPAYMENTS_API_URL ?? "https://api.nowpayments.io/v1").replace(/\/+$/, ""),
  // Crypto invoices are priced in USD (NOWPayments estimates USD pairs far more reliably than INR).
  usdInrRate: Number(process.env.USD_INR_RATE ?? 88),
  apiPublicUrl: (process.env.API_PUBLIC_URL ?? "https://fastbooking-api.laxmikant.space").replace(/\/+$/, ""),
  publicWebUrl: process.env.PUBLIC_WEB_URL ?? "http://localhost:3000",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  reservationTtlMinutes: Number(process.env.RESERVATION_TTL_MINUTES ?? 10),
} as const;

export const isTest = env.nodeEnv === "test";
