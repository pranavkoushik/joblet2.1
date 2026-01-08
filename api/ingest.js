const fetch = require('node-fetch');
const xml2js = require('xml2js');
// Import Supabase client. Depending on where this file is running (Vercel vs Local server folder), path might vary.
// Vercel structure creates lambdas.
// Note: api/ingest.js is usually for serverless.
// If running locally via `node index.js` which points to `server/index.js`, we need to see what `server/ingest.js` does.
// Assuming this file is `api/ingest.js`, let's make it work for Supabase.

const { createClient } = require('@supabase/supabase-js');

// Simple inline client creation for Vercel environment where relative paths can be tricky
const supabaseUrl = process.env.SUPABASE_URL || 'https://tfbjiyknoagcxjzeoqzw.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const XML_URL = 'https://joveo-e30ca98e.s3-accelerate.amazonaws.com/6072781b/80b07119-aab8-48e0-9606-d04b031cb0cb.xml';

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    console.log('🚀 Starting Job Ingestion (Supabase)...');

    try {
        // 1. Fetch XML
        console.log('Fetching XML feed...');
        const response = await fetch(XML_URL);
        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        const text = await response.text();

        // 2. Parse XML
        console.log('Parsing XML...');
        const parser = new xml2js.Parser({ explicitArray: false });
        const result = await parser.parseStringPromise(text);

        const jobs = Array.isArray(result.source?.job) ? result.source.job :
            (Array.isArray(result.jobs?.job) ? result.jobs.job : []);

        console.log(`Found ${jobs.length} jobs to process.`);

        if (jobs.length === 0) {
            return res.status(200).json({ message: 'No jobs found in XML.' });
        }

        // 3. Batch Write to Supabase
        const batchSize = 100; // Supabase handles batches well, 100-500 is safe
        let totalProcessed = 0;
        let batch = [];

        // Note: For Vercel timeouts, ensure this doesn't run too long.
        // Supabase is faster than Firestore, but 50k jobs is still a lot.
        // We might want to cap it for Vercel or assume this runs locally.
        const MAX_JOBS = 50000;

        for (const [index, rawJob] of jobs.entries()) {
            if (totalProcessed >= MAX_JOBS) break;

            const id = rawJob.referencenumber || rawJob.id || `job-${index}`;
            const title = rawJob.title || 'No Title';
            const location = [rawJob.city, rawJob.state, rawJob.country].filter(Boolean).join(', ') || 'Remote';

            // Salary Parsing
            let salaryMin = null, salaryMax = null;
            if (rawJob.salary) {
                const match = rawJob.salary.toString().match(/(\d+)/g);
                if (match) {
                    salaryMin = parseFloat(match[0]);
                    salaryMax = parseFloat(match[1]) || salaryMin;
                }
            }

            const jobData = {
                id: id,
                title: title,
                company: rawJob.company || 'Unknown',
                location: location,
                description: rawJob.description || '',
                url: rawJob.url || '',
                date: rawJob.date ? new Date(rawJob.date) : new Date(),
                salaryMin: salaryMin,
                salaryMax: salaryMax,
                jobType: rawJob.jobtype || null,
                industry: rawJob.category || null,
                remote: (rawJob.jobtype?.toLowerCase().includes('remote') || location.toLowerCase().includes('remote')),
                sourceRef: rawJob.referencenumber || null,
                updatedAt: new Date()
            };

            batch.push(jobData);
            totalProcessed++;

            if (batch.length >= batchSize) {
                const { error } = await supabase.from('jobs').upsert(batch);
                if (error) {
                    console.error('Batch Insert Error:', error);
                }
                batch = [];
            }
        }

        if (batch.length > 0) {
            const { error } = await supabase.from('jobs').upsert(batch);
            if (error) console.error('Final Batch Insert Error:', error);
        }

        console.log('✅ Ingestion Complete!');
        res.status(200).json({
            success: true,
            message: `Ingested ${totalProcessed} jobs via Supabase.`,
            totalFound: jobs.length
        });

    } catch (error) {
        console.error('❌ Ingestion Failed:', error);
        res.status(500).json({ error: error.message });
    }
};
