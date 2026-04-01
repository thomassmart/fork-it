-- supabase/migrations/001_initial.sql

CREATE TABLE households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL
);

CREATE TABLE users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  household_id uuid REFERENCES households(id),
  email text NOT NULL,
  name text NOT NULL DEFAULT ''
);

CREATE TABLE recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  source_url text,
  source_type text NOT NULL DEFAULT 'manual'
    CHECK (source_type IN ('instagram','youtube','tiktok','web','manual')),
  image_url text,
  servings int NOT NULL DEFAULT 4,
  prep_mins int NOT NULL DEFAULT 0,
  cook_mins int NOT NULL DEFAULT 0,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT '',
  notes text,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  sort_order int NOT NULL DEFAULT 0,
  description text NOT NULL,
  duration_secs int
);

CREATE TABLE meal_plan_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  date date NOT NULL,
  slot text NOT NULL CHECK (slot IN ('breakfast','lunch','dinner','snack')),
  recipe_id uuid REFERENCES recipes(id) ON DELETE SET NULL,
  note text,
  CONSTRAINT at_least_one_content CHECK (recipe_id IS NOT NULL OR note IS NOT NULL)
);

-- Enable RLS
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plan_entries ENABLE ROW LEVEL SECURITY;

-- Helper: current user's household
CREATE OR REPLACE FUNCTION get_my_household_id()
RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT household_id FROM users WHERE id = auth.uid()
$$;

-- Policies
CREATE POLICY "view own household" ON households
  FOR SELECT USING (id = get_my_household_id());

CREATE POLICY "view household members" ON users
  FOR SELECT USING (household_id = get_my_household_id());
CREATE POLICY "update own user" ON users
  FOR UPDATE USING (id = auth.uid());
CREATE POLICY "insert own user" ON users
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "household recipes" ON recipes
  FOR ALL USING (household_id = get_my_household_id());

CREATE POLICY "household ingredients" ON ingredients
  FOR ALL USING (
    recipe_id IN (SELECT id FROM recipes WHERE household_id = get_my_household_id())
  );

CREATE POLICY "household steps" ON steps
  FOR ALL USING (
    recipe_id IN (SELECT id FROM recipes WHERE household_id = get_my_household_id())
  );

CREATE POLICY "household meal plan" ON meal_plan_entries
  FOR ALL USING (household_id = get_my_household_id());
