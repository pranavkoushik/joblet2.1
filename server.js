const fs = require('fs');
const path = require('path');

// Try to load .env explicitly
const envPath = path.resolve(__dirname, '.env');
if (fs.existsSync(envPath)) {
    try {
        require('dotenv').config({ path: envPath });
        console.log('✅ Loaded .env file');
    } catch (e) {
        console.warn('⚠️ Found .env but failed to load dotenv:', e.message);
    }
} else {
    console.warn('⚠️ No .env file found. Ensure SUPABASE_URL and keys are set.');
}

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

// Enable CORS for local development
app.use(cors());
app.use(express.json());

// Import API routes
const jobsHandler = require('./api/jobs');
const countHandler = require('./api/jobs/count');
const suggestionsHandler = require('./api/suggestions');
const locationSuggestionsHandler = require('./api/location-suggestions');
const blogSuggestionsHandler = require('./api/blog-suggestions');
const blogsHandler = require('./api/blogs');

// API Routes
app.all('/api/jobs', async (req, res) => {
    await jobsHandler(req, res);
});

app.get('/api/jobs/count', async (req, res) => {
    await countHandler(req, res);
});

app.get('/api/suggestions', async (req, res) => {
    await suggestionsHandler(req, res);
});

app.get('/api/job-autocomplete', async (req, res) => {
    await suggestionsHandler(req, res);
});

app.get('/api/location-suggestions', async (req, res) => {
    await locationSuggestionsHandler(req, res);
});

app.get('/api/location-autocomplete', async (req, res) => {
    await locationSuggestionsHandler(req, res);
});

app.get('/api/blog-autocomplete', async (req, res) => {
    await blogSuggestionsHandler(req, res);
});

app.get('/api/blogs', async (req, res) => {
    await blogsHandler(req, res);
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Local API server is running' });
});


app.listen(PORT, () => {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`🚀 Local API Server running on http://localhost:${PORT}`);
    console.log(`${'='.repeat(70)}`);
    console.log(`\nAvailable endpoints:`);
    console.log(`  - GET /api/jobs`);
    console.log(`  - GET /api/jobs/count`);
    console.log(`  - GET /api/suggestions`);
    console.log(`  - GET /api/job-autocomplete`);
    console.log(`  - GET /api/location-suggestions`);
    console.log(`  - GET /api/location-autocomplete`);
    console.log(`  - GET /api/blog-autocomplete`);
    console.log(`  - GET /api/blogs`);
    console.log(`  - GET /api/health`);
    console.log(`\n${'='.repeat(70)}\n`);
});
