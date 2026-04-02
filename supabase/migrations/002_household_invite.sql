-- supabase/migrations/002_household_invite.sql
ALTER TABLE households
  ADD COLUMN invite_code uuid UNIQUE NOT NULL DEFAULT gen_random_uuid();
