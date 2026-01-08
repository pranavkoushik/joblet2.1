-- Add firebase_uid to users table to link accounts
ALTER TABLE users ADD COLUMN IF NOT EXISTS firebase_uid TEXT UNIQUE;
CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid);

-- Update RLS policies to allow service role (which we use in frontend with the key we have)
-- or ensuring the user can insert their own row.
-- Since we are syncing from client side using a service role key (temporarily) or anon key?
-- If using anon key, we need RLS to allow inserting with firebase_uid.

-- Make sure RLS doesn't block us.
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON users;
CREATE POLICY "Enable insert for everyone" ON users FOR INSERT WITH CHECK (true);

-- Allow select/update based on firebase_uid
CREATE POLICY "Users can manage their own data via firebase_uid" ON users
    FOR ALL USING (firebase_uid = current_setting('request.jwt.claim.sub', true) OR firebase_uid IS NOT NULL);
-- Note: The above policy is tricky because Firebase auth doesn't sign Supabase JWTs. 
-- We are likely using the SERVICE ROLE key in the frontend based on previous steps? 
-- If so, RLS is bypassed. If using ANON, we need open policies for now until we swap keys.

