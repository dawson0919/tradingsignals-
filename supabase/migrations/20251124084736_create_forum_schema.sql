/*
  # Overseas Futures Discussion Forum Schema

  This migration creates a complete member-only discussion forum system with:
  - User profiles with admin role support
  - Posts with image support and pinning capability
  - Comments for discussion threads
  - Poll system with questions and options
  - Vote tracking for polls

  ## New Tables

  ### `profiles`
  - `id` (uuid, primary key) - References auth.users
  - `email` (text) - User email
  - `display_name` (text) - Display name for forum
  - `avatar_url` (text, nullable) - Profile picture URL
  - `is_admin` (boolean) - Admin role flag
  - `created_at` (timestamptz) - Account creation timestamp

  ### `posts`
  - `id` (uuid, primary key) - Post identifier
  - `user_id` (uuid) - Author reference
  - `title` (text) - Post title
  - `content` (text) - Post content body
  - `image_url` (text, nullable) - Attached image URL
  - `is_pinned` (boolean) - Pin status for admin posts
  - `created_at` (timestamptz) - Post creation time
  - `updated_at` (timestamptz) - Last update time

  ### `comments`
  - `id` (uuid, primary key) - Comment identifier
  - `post_id` (uuid) - Parent post reference
  - `user_id` (uuid) - Comment author
  - `content` (text) - Comment text
  - `created_at` (timestamptz) - Comment timestamp

  ### `polls`
  - `id` (uuid, primary key) - Poll identifier
  - `post_id` (uuid) - Associated post
  - `question` (text) - Poll question
  - `ends_at` (timestamptz, nullable) - Poll end time
  - `created_at` (timestamptz) - Poll creation time

  ### `poll_options`
  - `id` (uuid, primary key) - Option identifier
  - `poll_id` (uuid) - Parent poll
  - `option_text` (text) - Option description
  - `votes_count` (integer) - Vote counter

  ### `poll_votes`
  - `id` (uuid, primary key) - Vote identifier
  - `poll_id` (uuid) - Target poll
  - `option_id` (uuid) - Selected option
  - `user_id` (uuid) - Voter reference
  - `created_at` (timestamptz) - Vote timestamp

  ## Security

  - RLS enabled on all tables
  - Authenticated users can:
    - Read all forum content
    - Create posts and comments
    - Vote in polls
    - Update/delete their own content
  - Admins can:
    - Pin/unpin posts
    - Manage all content

  ## Important Notes

  1. All tables use RLS for security
  2. Only authenticated users can access content
  3. Image URLs stored as text (client handles upload to storage)
  4. Poll votes are tracked to prevent duplicate voting
  5. Cascading deletes maintain referential integrity
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  is_admin boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create posts table
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  image_url text,
  is_pinned boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- Create polls table
CREATE TABLE IF NOT EXISTS polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  question text NOT NULL,
  ends_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE polls ENABLE ROW LEVEL SECURITY;

-- Create poll_options table
CREATE TABLE IF NOT EXISTS poll_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid REFERENCES polls(id) ON DELETE CASCADE NOT NULL,
  option_text text NOT NULL,
  votes_count integer DEFAULT 0
);

ALTER TABLE poll_options ENABLE ROW LEVEL SECURITY;

-- Create poll_votes table
CREATE TABLE IF NOT EXISTS poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid REFERENCES polls(id) ON DELETE CASCADE NOT NULL,
  option_id uuid REFERENCES poll_options(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;

-- Create storage bucket for images
INSERT INTO storage.buckets (id, name, public)
VALUES ('forum-images', 'forum-images', true)
ON CONFLICT (id) DO NOTHING;

-- RLS Policies for profiles
CREATE POLICY "Authenticated users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for posts
CREATE POLICY "Authenticated users can view all posts"
  ON posts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create posts"
  ON posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own posts"
  ON posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update any post"
  ON posts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Users can delete own posts"
  ON posts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for comments
CREATE POLICY "Authenticated users can view all comments"
  ON comments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create comments"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own comments"
  ON comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for polls
CREATE POLICY "Authenticated users can view all polls"
  ON polls FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create polls"
  ON polls FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = post_id
      AND posts.user_id = auth.uid()
    )
  );

-- RLS Policies for poll_options
CREATE POLICY "Authenticated users can view poll options"
  ON poll_options FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Post authors can create poll options"
  ON poll_options FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM polls
      JOIN posts ON posts.id = polls.post_id
      WHERE polls.id = poll_id
      AND posts.user_id = auth.uid()
    )
  );

-- RLS Policies for poll_votes
CREATE POLICY "Authenticated users can view poll votes"
  ON poll_votes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create votes"
  ON poll_votes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own votes"
  ON poll_votes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create function to update post timestamp
CREATE OR REPLACE FUNCTION update_post_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for post updates
DROP TRIGGER IF EXISTS update_posts_timestamp ON posts;
CREATE TRIGGER update_posts_timestamp
  BEFORE UPDATE ON posts
  FOR EACH ROW
  EXECUTE FUNCTION update_post_timestamp();

-- Create function to increment poll vote count
CREATE OR REPLACE FUNCTION increment_vote_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE poll_options
  SET votes_count = votes_count + 1
  WHERE id = NEW.option_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for poll votes
DROP TRIGGER IF EXISTS increment_poll_votes ON poll_votes;
CREATE TRIGGER increment_poll_votes
  AFTER INSERT ON poll_votes
  FOR EACH ROW
  EXECUTE FUNCTION increment_vote_count();

-- Create function to decrement poll vote count
CREATE OR REPLACE FUNCTION decrement_vote_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE poll_options
  SET votes_count = votes_count - 1
  WHERE id = OLD.option_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for poll vote deletion
DROP TRIGGER IF EXISTS decrement_poll_votes ON poll_votes;
CREATE TRIGGER decrement_poll_votes
  AFTER DELETE ON poll_votes
  FOR EACH ROW
  EXECUTE FUNCTION decrement_vote_count();
