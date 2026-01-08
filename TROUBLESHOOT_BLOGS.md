# 🚨 Troubleshooting Missing Blog Suggestions

If you are not seeing suggestions when typing, it is likely due to one of these reasons:

## 1. Data Missing in Database (Most Likely)
You need to import the blog posts into your Supabase database. The search feature queries the `blog_posts` table, which might be empty.

### How to Fix:
1.  Go to the [Supabase Dashboard](https://supabase.com/dashboard).
2.  Open the **SQL Editor**.
3.  Copy the contents of `database/import-blogs.sql` (from your project).
4.  Paste it into the SQL Editor and click **RUN**.
5.  This will create the tables and insert 5 sample blog posts.

## 2. Missing Environment Variables
Even though I added a fallback, it is best practice to add your Supabase keys to Vercel.

### How to Fix:
1.  Go to your Vercel Project Settings -> Environment Variables.
2.  Ensure you have added:
    - `SUPABASE_URL`
    - `SUPABASE_ANON_KEY`
    - `SUPABASE_SERVICE_ROLE_KEY`
3.  Redeploy if needed (although my latest fix should handle this).

## 3. Typo in Search
The search requires at least **2 characters**.
Try searching for words that exist in the import script, such as:
- "Hiring"
- "Guide"
- "Future"
- "2025"

## ✅ My Recent Fix
I just pushed a code update (Commit `790eff01`) that hardcodes the public API key as a fallback. This ensures that even if your Vercel environment variables are missing, the API tries to connect using the default key.

**Please run the SQL import script first!**
