/*
  # Add Subscription Model and Categories

  This migration adds a subscription-based content system with categories.

  ## New Tables

  ### `categories`
  - `id` (uuid, primary key) - Category identifier
  - `name` (text) - Category name (e.g., "量化交易討論")
  - `slug` (text, unique) - URL-friendly identifier
  - `description` (text) - Category description
  - `order` (integer) - Display order
  - `created_at` (timestamptz) - Creation timestamp

  ### `subscriptions`
  - `id` (uuid, primary key) - Subscription identifier
  - `user_id` (uuid) - Subscriber reference
  - `post_id` (uuid) - Subscribed post reference
  - `created_at` (timestamptz) - Subscription timestamp
  - Unique constraint on (user_id, post_id)

  ### `transactions`
  - `id` (uuid, primary key) - Transaction identifier
  - `user_id` (uuid) - User reference
  - `amount` (integer) - Points amount
  - `type` (text) - Transaction type (purchase, subscribe, refund)
  - `description` (text) - Transaction description
  - `created_at` (timestamptz) - Transaction timestamp

  ## Modified Tables

  ### `profiles`
  - Add `points` (integer) - User's available points balance

  ### `posts`
  - Add `category_id` (uuid) - Category reference
  - Add `is_free` (boolean) - Free or paid content
  - Add `points_required` (integer) - Points needed to subscribe

  ## Security

  - RLS enabled on all new tables
  - Authenticated users can view categories
  - Users can view own subscriptions and transactions
  - Users can create subscriptions if they have enough points
  - Admin users can manage categories

  ## Important Notes

  1. Points are deducted when subscribing to paid posts
  2. Free posts (is_free = true) don't require subscription
  3. Post authors can always view their own posts
  4. Subscriptions are permanent once purchased
  5. Default categories are created for quantitative trading, futures, and crypto
*/

-- Add points to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'points'
  ) THEN
    ALTER TABLE profiles ADD COLUMN points integer DEFAULT 0;
  END IF;
END $$;

-- Add category_id, is_free, and points_required to posts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'posts' AND column_name = 'category_id'
  ) THEN
    ALTER TABLE posts ADD COLUMN category_id uuid;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'posts' AND column_name = 'is_free'
  ) THEN
    ALTER TABLE posts ADD COLUMN is_free boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'posts' AND column_name = 'points_required'
  ) THEN
    ALTER TABLE posts ADD COLUMN points_required integer DEFAULT 0;
  END IF;
END $$;

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL,
  "order" integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, post_id)
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  amount integer NOT NULL,
  type text NOT NULL CHECK (type IN ('purchase', 'subscribe', 'refund')),
  description text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Add foreign key for category_id in posts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'posts_category_id_fkey'
  ) THEN
    ALTER TABLE posts ADD CONSTRAINT posts_category_id_fkey
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Insert default categories
INSERT INTO categories (name, slug, description, "order")
VALUES
  ('量化交易討論', 'quantitative-trading', '演算法交易、量化策略、回測分析等專業討論', 1),
  ('期貨交易討論', 'futures-trading', '海外期貨市場分析、交易心得、技術指標討論', 2),
  ('加密貨幣討論', 'cryptocurrency', '加密貨幣市場趨勢、區塊鏈技術、數位資產交易', 3)
ON CONFLICT (slug) DO NOTHING;

-- RLS Policies for categories
CREATE POLICY "Anyone can view categories"
  ON categories FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- RLS Policies for subscriptions
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create subscriptions"
  ON subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for transactions
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Function to handle post subscription with points deduction
CREATE OR REPLACE FUNCTION subscribe_to_post(
  p_post_id uuid,
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_points_required integer;
  v_user_points integer;
  v_is_free boolean;
  v_subscription_id uuid;
BEGIN
  -- Get post details
  SELECT is_free, points_required
  INTO v_is_free, v_points_required
  FROM posts
  WHERE id = p_post_id;

  -- Check if post exists
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Post not found');
  END IF;

  -- Check if already subscribed
  IF EXISTS (
    SELECT 1 FROM subscriptions
    WHERE post_id = p_post_id AND user_id = p_user_id
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Already subscribed');
  END IF;

  -- If free post, just create subscription
  IF v_is_free THEN
    INSERT INTO subscriptions (user_id, post_id)
    VALUES (p_user_id, p_post_id)
    RETURNING id INTO v_subscription_id;

    RETURN jsonb_build_object('success', true, 'subscription_id', v_subscription_id);
  END IF;

  -- Get user points
  SELECT points INTO v_user_points
  FROM profiles
  WHERE id = p_user_id;

  -- Check if user has enough points
  IF v_user_points < v_points_required THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient points');
  END IF;

  -- Deduct points
  UPDATE profiles
  SET points = points - v_points_required
  WHERE id = p_user_id;

  -- Create subscription
  INSERT INTO subscriptions (user_id, post_id)
  VALUES (p_user_id, p_post_id)
  RETURNING id INTO v_subscription_id;

  -- Record transaction
  INSERT INTO transactions (user_id, amount, type, description)
  VALUES (
    p_user_id,
    -v_points_required,
    'subscribe',
    'Subscribed to post: ' || p_post_id
  );

  RETURN jsonb_build_object('success', true, 'subscription_id', v_subscription_id);
END;
$$;

-- Function to purchase points
CREATE OR REPLACE FUNCTION purchase_points(
  p_user_id uuid,
  p_amount integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_transaction_id uuid;
BEGIN
  -- Add points to user
  UPDATE profiles
  SET points = points + p_amount
  WHERE id = p_user_id;

  -- Record transaction
  INSERT INTO transactions (user_id, amount, type, description)
  VALUES (
    p_user_id,
    p_amount,
    'purchase',
    'Purchased ' || p_amount || ' points'
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object('success', true, 'transaction_id', v_transaction_id);
END;
$$;
