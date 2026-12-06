-- Migration: Add manual status tracking to dining tables
-- Feature: Clarify table status (available/occupied/reserved/maintenance)
-- Date: 2026-09-20
--
-- `status` holds the MANUAL out-of-service state set by staff
-- (reserved / maintenance). Occupancy itself stays order-driven via
-- is_occupied. Effective status shown in the UI:
--   maintenance > reserved > occupied (is_occupied) > available
-- `status_note` explains WHY a table is reserved or under maintenance.

ALTER TABLE dining_tables
ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'available';

-- Existence-guarded: 0001_overrated_outlaw_kid.sql (drizzle) adds the same
-- constraint, and a bare ADD fails with
-- `constraint "dining_tables_status_check" ... already exists`.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'dining_tables'::regclass
          AND conname = 'dining_tables_status_check'
    ) THEN
        ALTER TABLE dining_tables
        ADD CONSTRAINT dining_tables_status_check
        CHECK (status IN ('available', 'reserved', 'maintenance'));
    END IF;
END $$;

ALTER TABLE dining_tables
ADD COLUMN IF NOT EXISTS status_note VARCHAR(200);

COMMENT ON COLUMN dining_tables.status IS 'Manual state: available, reserved or maintenance. Occupancy is tracked separately by is_occupied.';
COMMENT ON COLUMN dining_tables.status_note IS 'Reason for the reserved/maintenance state (shown as indicator in the UI).';
