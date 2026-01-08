# Joblet.ai - Deployment Guide

## 🚀 Deploying to Vercel

### Prerequisites
- GitHub account
- Vercel account (sign up at [vercel.com](https://vercel.com))
- Supabase account with your database set up

### Step 1: Push to GitHub

```bash
# Add all changes
git add .

# Commit changes
git commit -m "Production ready: Added suggestions API endpoints"

# Push to GitHub
git push origin main
```

### Step 2: Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New Project"
3. Import your GitHub repository
4. Configure your project:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### Step 3: Configure Environment Variables

In your Vercel project settings, add the following environment variables:

#### Frontend Variables (VITE_*)
```
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_firebase_measurement_id
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

#### Backend API Variables
```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Step 4: Deploy

Click "Deploy" and Vercel will automatically build and deploy your application.

## 📋 Available API Endpoints

Once deployed, your API will be available at:

- `GET /api/jobs` - Job listings with filtering and pagination
- `GET /api/jobs/count` - Total job count
- `GET /api/suggestions` - Job title autocomplete suggestions
- `GET /api/job-autocomplete` - Alias for suggestions
- `GET /api/location-suggestions` - Location autocomplete suggestions
- `GET /api/location-autocomplete` - Alias for location suggestions
- `GET /api/blog-suggestions` - Blog post autocomplete suggestions
- `GET /api/blog-autocomplete` - Alias for blog suggestions
- `GET /api/blogs` - Blog posts listing

## 🔧 Local Development

### Running the Full Stack Locally

```bash
# Install dependencies
npm install

# Run both frontend and backend
npm run dev:local
```

This will start:
- Frontend dev server on `http://localhost:5173`
- Backend API server on `http://localhost:5000`

### Running Frontend Only

```bash
npm run dev
```

### Running Backend API Only

```bash
npm run dev:api
```

## 🗄️ Database Setup

Ensure your Supabase database has the following indexes for optimal performance:

```sql
-- Index for job title search (used by suggestions API)
CREATE INDEX IF NOT EXISTS idx_jobs_title_trgm ON jobs USING gin (title gin_trgm_ops);

-- Index for location search
CREATE INDEX IF NOT EXISTS idx_jobs_location_trgm ON jobs USING gin (location gin_trgm_ops);

-- Index for created_at (used for pagination)
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs (created_at DESC);

-- Index for industry filtering
CREATE INDEX IF NOT EXISTS idx_jobs_industry ON jobs (industry);
```

## 🔍 Troubleshooting

### Suggestions Not Working

If autocomplete suggestions aren't appearing:

1. Check that the `SUPABASE_SERVICE_ROLE_KEY` is set in Vercel environment variables
2. Verify the database indexes are created
3. Check Vercel function logs for errors

### API Routes Not Found

If you get 404 errors on API routes:

1. Ensure `vercel.json` is properly configured
2. Check that all API files are in the `/api` directory
3. Redeploy the application

## 📝 Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anonymous key (public) |
| `SUPABASE_URL` | Yes | Supabase project URL (for API) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (private) |
| `VITE_FIREBASE_*` | Optional | Firebase configuration for analytics |

## 🎯 Production Checklist

- [ ] All environment variables configured in Vercel
- [ ] Database indexes created in Supabase
- [ ] `.env` file not committed to Git
- [ ] Build succeeds locally with `npm run build`
- [ ] All API endpoints tested
- [ ] CORS headers properly configured
- [ ] Error handling implemented

## 📚 Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Vite Documentation](https://vitejs.dev/)
- [Supabase Documentation](https://supabase.com/docs)
