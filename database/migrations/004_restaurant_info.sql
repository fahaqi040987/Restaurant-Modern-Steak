-- Migration: Restaurant Info and Operating Hours Tables
-- Description: Add tables for public website restaurant information
--
-- LEGACY / SUPERSEDED — kept for the migration history, reduced to an
-- existence-guarded compatibility shim.
--
-- 001_create_restaurant_info.sql and 002_create_operating_hours.sql already
-- create both tables, using the newer shape (map_latitude / map_longitude, and
-- operating_hours.restaurant_info_id as a NOT NULL FK), and
-- database/init/02_seed_data.sql already seeds them.
--
-- This file predates both and used to abort the migration pipeline on any
-- modern schema, because CREATE TABLE IF NOT EXISTS always no-opped while the
-- statements that followed assumed the legacy shape:
--   ERROR: column "latitude" of relation "restaurant_info" does not exist
-- With ON_ERROR_STOP that kills the rest of the file. Every statement below is
-- therefore guarded, so the file is a no-op on a schema that already has these
-- tables and still works on a database created before 001/002 existed.

-- Only create the legacy shapes when this file is the first to touch the DB.
DO $$
BEGIN
    IF to_regclass('public.restaurant_info') IS NULL THEN
        CREATE TABLE restaurant_info (
            id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            name VARCHAR(255) NOT NULL DEFAULT 'Steak Kenangan',
            tagline VARCHAR(255) DEFAULT 'Premium Indonesian Steakhouse',
            description TEXT,
            address VARCHAR(500),
            city VARCHAR(100),
            postal_code VARCHAR(20),
            phone VARCHAR(50),
            email VARCHAR(100),
            whatsapp VARCHAR(50),
            latitude DECIMAL(10, 8),
            longitude DECIMAL(11, 8),
            logo_url VARCHAR(500),
            hero_image_url VARCHAR(500),
            facebook_url VARCHAR(255),
            instagram_url VARCHAR(255),
            twitter_url VARCHAR(255),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
    END IF;

    IF to_regclass('public.operating_hours') IS NULL THEN
        CREATE TABLE operating_hours (
            id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
            open_time TIME NOT NULL,
            close_time TIME NOT NULL,
            is_closed BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(day_of_week)
        );
    END IF;
END $$;

-- Seed default restaurant info — legacy shape only (no `latitude` column means
-- the table came from 001/init and is already seeded there).
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'restaurant_info'
          AND column_name = 'latitude'
    ) AND NOT EXISTS (SELECT 1 FROM restaurant_info) THEN
        INSERT INTO restaurant_info (
            name,
            tagline,
            description,
            address,
            city,
            postal_code,
            phone,
            email,
            whatsapp,
            latitude,
            longitude,
            instagram_url
        ) VALUES (
            'Steak Kenangan',
            'Premium Indonesian Steakhouse',
            'Steak Kenangan adalah restoran steakhouse premium yang menggabungkan cita rasa Indonesia dengan kualitas daging internasional terbaik. Kami menghadirkan pengalaman bersantap yang tak terlupakan dengan menu signature seperti Rendang Wagyu Steak dan Sate Wagyu Premium.',
            'Jl. Sudirman No. 123',
            'Jakarta Selatan',
            '12190',
            '+62 21 1234 5678',
            'info@steakkenangan.id',
            '+62 812 3456 7890',
            -6.2088,
            106.8456,
            'https://instagram.com/steakkenangan'
        ) ON CONFLICT DO NOTHING;
    END IF;
END $$;

-- Seed default operating hours (Monday to Sunday).
-- operating_hours.restaurant_info_id is NOT NULL in the modern shape, so the
-- column list depends on whether this file created the legacy table.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM operating_hours) THEN
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'operating_hours'
              AND column_name = 'restaurant_info_id'
        ) THEN
            INSERT INTO operating_hours (restaurant_info_id, day_of_week, open_time, close_time, is_closed)
            SELECT r.id, d.day_of_week, d.open_time::time, d.close_time::time, FALSE
            FROM restaurant_info r
            CROSS JOIN (VALUES
                (0, '11:00:00', '22:00:00'), -- Sunday
                (1, '11:00:00', '22:00:00'), -- Monday
                (2, '11:00:00', '22:00:00'), -- Tuesday
                (3, '11:00:00', '22:00:00'), -- Wednesday
                (4, '11:00:00', '22:00:00'), -- Thursday
                (5, '11:00:00', '23:00:00'), -- Friday
                (6, '11:00:00', '23:00:00')  -- Saturday
            ) AS d(day_of_week, open_time, close_time)
            ON CONFLICT DO NOTHING;
        ELSE
            INSERT INTO operating_hours (day_of_week, open_time, close_time, is_closed) VALUES
                (0, '11:00:00', '22:00:00', FALSE), -- Sunday
                (1, '11:00:00', '22:00:00', FALSE), -- Monday
                (2, '11:00:00', '22:00:00', FALSE), -- Tuesday
                (3, '11:00:00', '22:00:00', FALSE), -- Wednesday
                (4, '11:00:00', '22:00:00', FALSE), -- Thursday
                (5, '11:00:00', '23:00:00', FALSE), -- Friday
                (6, '11:00:00', '23:00:00', FALSE)  -- Saturday
            ON CONFLICT (day_of_week) DO NOTHING;
        END IF;
    END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_operating_hours_day ON operating_hours(day_of_week);

-- Add updated_at trigger for restaurant_info
CREATE OR REPLACE FUNCTION update_restaurant_info_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_restaurant_info_updated_at ON restaurant_info;
CREATE TRIGGER trigger_restaurant_info_updated_at
    BEFORE UPDATE ON restaurant_info
    FOR EACH ROW
    EXECUTE FUNCTION update_restaurant_info_updated_at();

-- Add updated_at trigger for operating_hours
CREATE OR REPLACE FUNCTION update_operating_hours_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_operating_hours_updated_at ON operating_hours;
CREATE TRIGGER trigger_operating_hours_updated_at
    BEFORE UPDATE ON operating_hours
    FOR EACH ROW
    EXECUTE FUNCTION update_operating_hours_updated_at();
