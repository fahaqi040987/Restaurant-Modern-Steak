-- Migration: Allow the 'user_approval_pending' notification type
--
-- Regression: auth-google.ts (createApprovalNotification) inserts a
-- notification with type = 'user_approval_pending' to every active admin when
-- someone signs in with Google SSO for the first time. The
-- notifications_type_check constraint (database/init/03_system_settings.sql,
-- last replaced by 20260531_update_notifications_type.sql) only allows
-- 'order_update', 'low_stock', 'payment', 'system_alert', 'daily_report',
-- 'user_approved' and 'user_rejected', so the insert raised
--   new row for relation "notifications" violates check constraint
--   "notifications_type_check"
-- That error is swallowed by the handler's try/catch, so admins silently never
-- received the "New user awaiting approval" notification.
--
-- The dev database was created out-of-band (without this constraint), which is
-- why the drift went unnoticed there.
--
-- Idempotent: safe to re-run.

ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'order_update',
    'low_stock',
    'payment',
    'system_alert',
    'daily_report',
    'user_approved',
    'user_rejected',
    'user_approval_pending'
  ));
