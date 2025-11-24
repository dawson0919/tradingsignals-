/*
  # Add Daily Login Rewards System

  This migration adds a daily login reward system where users earn 50 points per day.

  ## Modified Tables

  ### `profiles`
  - Add `last_login_date` (date) - Last date user logged in
  - Add `login_streak` (integer) - Current consecutive login streak

  ## New Functions

  ### `claim_daily_reward()`
  - Checks if user has already claimed reward today
  - Awards 50 points if eligible
  - Updates last_login_date and login_streak
  - Returns success status and new points balance

  ## Important Notes

  1. Users can only claim once per calendar day
  2. Each daily login grants 50 points automatically
  3. Login streak tracks consecutive days (for future gamification)
  4. Points purchase transactions are removed
*/

-- Add last_login_date and login_streak to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_login_date'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_login_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'login_streak'
  ) THEN
    ALTER TABLE profiles ADD COLUMN login_streak integer DEFAULT 0;
  END IF;
END $$;

-- Function to claim daily login reward
CREATE OR REPLACE FUNCTION claim_daily_reward(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_last_login date;
  v_today date;
  v_new_points integer;
  v_login_streak integer;
  v_is_consecutive boolean;
BEGIN
  v_today := CURRENT_DATE;

  -- Get user's last login date and current streak
  SELECT last_login_date, login_streak, points
  INTO v_last_login, v_login_streak, v_new_points
  FROM profiles
  WHERE id = p_user_id;

  -- Check if already claimed today
  IF v_last_login = v_today THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Already claimed today',
      'points', v_new_points,
      'next_claim', v_today + 1
    );
  END IF;

  -- Check if login is consecutive (yesterday or first time)
  IF v_last_login IS NULL OR v_last_login = v_today - 1 THEN
    v_is_consecutive := true;
    v_login_streak := COALESCE(v_login_streak, 0) + 1;
  ELSE
    v_is_consecutive := false;
    v_login_streak := 1;
  END IF;

  -- Award 50 points
  UPDATE profiles
  SET 
    points = points + 50,
    last_login_date = v_today,
    login_streak = v_login_streak
  WHERE id = p_user_id
  RETURNING points INTO v_new_points;

  -- Record transaction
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

-- Update transaction type check to include daily_login
DO $$
BEGIN
  ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_type_check;
  ALTER TABLE transactions ADD CONSTRAINT transactions_type_check 
    CHECK (type IN ('purchase', 'subscribe', 'refund', 'daily_login'));
END $$;

-- Drop the purchase_points function as it's no longer needed
DROP FUNCTION IF EXISTS purchase_points(uuid, integer);
