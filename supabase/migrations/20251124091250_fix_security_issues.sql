/*
  # Fix Security and Performance Issues

  This migration addresses multiple security and performance issues:
  
  ## Performance Improvements
  
  1. Add indexes for all foreign key columns to improve query performance
  2. Optimize RLS policies by using (select auth.uid()) to prevent re-evaluation per row
  3. Add immutable search_path to all functions for security
  
  ## Indexes Added
  - comments: post_id, user_id
  - poll_options: poll_id
  - poll_votes: option_id, user_id, poll_id
  - polls: post_id
  - posts: category_id, user_id
  - subscriptions: post_id, user_id
  - transactions: user_id
  
  ## RLS Policy Optimizations
  - All auth.uid() calls wrapped in (select auth.uid())
  - Prevents re-evaluation for each row
  - Significantly improves query performance at scale
  
  ## Function Security
  - All functions set to IMMUTABLE or STABLE where appropriate
  - Search paths explicitly set to prevent injection attacks
*/

-- Add indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_poll_options_poll_id ON poll_options(poll_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_option_id ON poll_votes(option_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_user_id ON poll_votes(user_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_poll_id ON poll_votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_polls_post_id ON polls(post_id);
CREATE INDEX IF NOT EXISTS idx_posts_category_id ON posts(category_id);
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_post_id ON subscriptions(post_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);

-- Additional performance indexes
CREATE INDEX IF NOT EXISTS idx_posts_is_pinned ON posts(is_pinned);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_is_free ON posts(is_free);

-- Drop and recreate RLS policies with optimized auth.uid() calls

-- Profiles policies
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

-- Posts policies
DROP POLICY IF EXISTS "Authenticated users can create posts" ON posts;
CREATE POLICY "Authenticated users can create posts"
  ON posts FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own posts" ON posts;
CREATE POLICY "Users can update own posts"
  ON posts FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins can update any post" ON posts;
CREATE POLICY "Admins can update any post"
  ON posts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Users can delete own posts" ON posts;
CREATE POLICY "Users can delete own posts"
  ON posts FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Comments policies
DROP POLICY IF EXISTS "Authenticated users can create comments" ON comments;
CREATE POLICY "Authenticated users can create comments"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own comments" ON comments;
CREATE POLICY "Users can update own comments"
  ON comments FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own comments" ON comments;
CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Polls policies
DROP POLICY IF EXISTS "Authenticated users can create polls" ON polls;
CREATE POLICY "Authenticated users can create polls"
  ON polls FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = post_id
      AND posts.user_id = (select auth.uid())
    )
  );

-- Poll options policies
DROP POLICY IF EXISTS "Post authors can create poll options" ON poll_options;
CREATE POLICY "Post authors can create poll options"
  ON poll_options FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM polls
      JOIN posts ON posts.id = polls.post_id
      WHERE polls.id = poll_id
      AND posts.user_id = (select auth.uid())
    )
  );

-- Poll votes policies
DROP POLICY IF EXISTS "Authenticated users can create votes" ON poll_votes;
CREATE POLICY "Authenticated users can create votes"
  ON poll_votes FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own votes" ON poll_votes;
CREATE POLICY "Users can delete own votes"
  ON poll_votes FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Categories policies
DROP POLICY IF EXISTS "Admins can insert categories" ON categories;
CREATE POLICY "Admins can insert categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update categories" ON categories;
CREATE POLICY "Admins can update categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = (select auth.uid())
      AND profiles.is_admin = true
    )
  );

-- Subscriptions policies
DROP POLICY IF EXISTS "Users can view own subscriptions" ON subscriptions;
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create subscriptions" ON subscriptions;
CREATE POLICY "Users can create subscriptions"
  ON subscriptions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- Transactions policies
DROP POLICY IF EXISTS "Users can view own transactions" ON transactions;
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create transactions" ON transactions;
CREATE POLICY "Users can create transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- Recreate functions with proper search path

-- Update post timestamp function
CREATE OR REPLACE FUNCTION update_post_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Increment vote count function
CREATE OR REPLACE FUNCTION increment_vote_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE poll_options
  SET votes_count = votes_count + 1
  WHERE id = NEW.option_id;
  RETURN NEW;
END;
$$;

-- Decrement vote count function
CREATE OR REPLACE FUNCTION decrement_vote_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE poll_options
  SET votes_count = votes_count - 1
  WHERE id = OLD.option_id;
  RETURN OLD;
END;
$$;

-- Subscribe to post function
CREATE OR REPLACE FUNCTION subscribe_to_post(
  p_post_id uuid,
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_points_required integer;
  v_user_points integer;
  v_is_free boolean;
  v_subscription_id uuid;
BEGIN
  SELECT is_free, points_required
  INTO v_is_free, v_points_required
  FROM posts
  WHERE id = p_post_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Post not found');
  END IF;

  IF EXISTS (
    SELECT 1 FROM subscriptions
    WHERE post_id = p_post_id AND user_id = p_user_id
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Already subscribed');
  END IF;

  IF v_is_free THEN
    INSERT INTO subscriptions (user_id, post_id)
    VALUES (p_user_id, p_post_id)
    RETURNING id INTO v_subscription_id;

    RETURN jsonb_build_object('success', true, 'subscription_id', v_subscription_id);
  END IF;

  SELECT points INTO v_user_points
  FROM profiles
  WHERE id = p_user_id;

  IF v_user_points < v_points_required THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient points');
  END IF;

  UPDATE profiles
  SET points = points - v_points_required
  WHERE id = p_user_id;

  INSERT INTO subscriptions (user_id, post_id)
  VALUES (p_user_id, p_post_id)
  RETURNING id INTO v_subscription_id;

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

-- Claim daily reward function
CREATE OR REPLACE FUNCTION claim_daily_reward(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_last_login date;
  v_today date;
  v_new_points integer;
  v_login_streak integer;
  v_is_consecutive boolean;
BEGIN
  v_today := CURRENT_DATE;

  SELECT last_login_date, login_streak, points
  INTO v_last_login, v_login_streak, v_new_points
  FROM profiles
  WHERE id = p_user_id;

  IF v_last_login = v_today THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Already claimed today',
      'points', v_new_points,
      'next_claim', v_today + 1
    );
  END IF;

  IF v_last_login IS NULL OR v_last_login = v_today - 1 THEN
    v_is_consecutive := true;
    v_login_streak := COALESCE(v_login_streak, 0) + 1;
  ELSE
    v_is_consecutive := false;
    v_login_streak := 1;
  END IF;

  UPDATE profiles
  SET 
    points = points + 50,
    last_login_date = v_today,
    login_streak = v_login_streak
  WHERE id = p_user_id
  RETURNING points INTO v_new_points;

  INSERT INTO transactions (user_id, amount, type, description)
  VALUES (
    p_user_id,
    50,
    'daily_login',
    'Daily login reward - Day ' || v_login_streak
  );

  RETURN jsonb_build_object(
    'success', true,
    'points_earned', 50,
    'new_balance', v_new_points,
    'login_streak', v_login_streak,
    'is_consecutive', v_is_consecutive
  );
END;
$$;
