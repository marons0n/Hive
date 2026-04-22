-- Add expoPushToken columns used by the app for push notifications.

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "expoPushToken" TEXT;
ALTER TABLE "pending_users" ADD COLUMN IF NOT EXISTS "expoPushToken" TEXT;
