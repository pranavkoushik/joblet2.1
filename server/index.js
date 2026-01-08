const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });
const { supabase } = require('./supabase');
const { generateJobTags } = require('./tags');
const { ingestJobs } = require('./ingest');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Root Route
app.get('/', (req, res) => {
    res.send('Joblet Backend is Running! 🚀 <br> API endpoints: /api/jobs, /api/health');
});

// Health Check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
});

// Trigger Ingestion Manually
app.post('/api/jobs/sync', async (req, res) => {
    try {
        ingestJobs(); // Run in background
        res.json({ message: 'Ingestion started in background' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get total job count
app.get('/api/jobs/count', async (req, res) => {
    try {
        const { count, error } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true });

        if (error) throw error;

        res.json({
            success: true,
            data: { total: count || 0 }
        });
    } catch (error) {
        console.error('Count Error:', error);
        res.status(500).json({
            success: false,
            error: { message: 'Failed to get job count', details: error.message }
        });
    }
});

/**
 * GET /api/jobs
 * Cursor-based Pagination with Supabase
 */
app.get('/api/jobs', async (req, res) => {
    try {
        console.log('Incoming /api/jobs request:', req.query);
        const limit = parseInt(req.query.limit) || 20;
        const cursorId = req.query.cursor;
        const sortOrder = req.query.sort === 'oldest' ? true : false; // true = asc, false = desc

        // Start with a clean query
        let query = supabase
            .from('jobs')
            .select('*');

        // Apply Filters FIRST (before sorting/limiting for better index usage)
        if (req.query.industry || req.query.category) {
            const industries = (req.query.industry || req.query.category).split(',');
            if (industries.length === 1) {
                // Exact match on normalized industry column
                query = query.eq('industry', industries[0]);
            } else {
                query = query.in('industry', industries);
            }
        }

        if (req.query.keyword) {
            const keyword = req.query.keyword;
            // Use ilike for keywords - this is still heavy but necessary for search
            query = query.or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%,company.ilike.%${keyword}%`);
        }

        if (req.query.location) {
            query = query.ilike('location', `%${req.query.location}%`);
        }

        if (req.query.jobType) {
            const jobTypes = req.query.jobType.split(',');
            const orConditions = jobTypes.map(jt => `jobType.ilike.%${jt.replace(' ', '%')}%`).join(',');
            query = query.or(orConditions);
        }

        if (req.query.experience) {
            const exp = req.query.experience.toLowerCase();
            if (exp.includes('0-2') || exp.includes('entry') || exp.includes('junior')) {
                query = query.or('title.ilike.%junior%,title.ilike.%entry%,title.ilike.%intern%,title.ilike.%trainee%');
            } else if (exp.includes('5-') || exp.includes('senior') || exp.includes('lead')) {
                query = query.or('title.ilike.%senior%,title.ilike.%lead%,title.ilike.%principal%,title.ilike.%expert%');
            } else if (exp.includes('10+') || exp.includes('manager') || exp.includes('director')) {
                query = query.or('title.ilike.%manager%,title.ilike.%director%,title.ilike.%head%,title.ilike.%vp%');
            }
        }

        if (req.query.remote !== undefined) {
            query = query.eq('remote', req.query.remote === 'true');
        }

        if (req.query.minSalary) {
            query = query.gte('salaryMin', parseInt(req.query.minSalary));
        }

        if (req.query.maxSalary) {
            query = query.lte('salaryMax', parseInt(req.query.maxSalary));
        }

        if (req.query.date) {
            query = query.gte('date', req.query.date);
        }

        // Cursor Logic (apply before sorting)
        if (cursorId) {
            const { data: cursorJob } = await supabase
                .from('jobs')
                .select('created_at')
                .eq('id', cursorId)
                .single();

            if (cursorJob) {
                if (sortOrder) {
                    query = query.gt('created_at', cursorJob.created_at);
                } else {
                    query = query.lt('created_at', cursorJob.created_at);
                }
            }
        }

        // Apply Sorting and Pagination LAST
        query = query.order('created_at', { ascending: sortOrder }).limit(limit);

        // Execute query
        const { data: rawJobs, error } = await query;

        if (error) throw error;

        // Transform Supabase data to match frontend Job interface
        const jobs = rawJobs.map(job => {
            const title = (job.title || '').toLowerCase();
            const rawJobType = (job.jobType || '').toLowerCase();

            // Derive employment types
            const employmentType = [];
            if (job.remote || title.includes('remote') || rawJobType.includes('remote')) {
                employmentType.push('Remote');
            } else if (title.includes('hybrid') || rawJobType.includes('hybrid')) {
                employmentType.push('Hybrid');
            } else {
                employmentType.push('In office');
            }

            // Derive work schedule
            const workSchedule = [];
            if (title.includes('full-time') || title.includes('full time') || rawJobType.includes('full')) {
                workSchedule.push('Full time');
            }
            if (title.includes('part-time') || title.includes('part time') || rawJobType.includes('part')) {
                workSchedule.push('Part time');
            }
            if (title.includes('intern') || rawJobType.includes('intern')) {
                workSchedule.push('Internship');
            }
            if (title.includes('contract') || rawJobType.includes('contract')) {
                workSchedule.push('Contract');
            }
            if (workSchedule.length === 0) {
                workSchedule.push(job.jobType || 'Full-time');
            }

            return {
                id: job.id,
                title: job.title || 'No Title',
                slug: job.id,
                description: job.description || '',
                requirements: '',
                responsibilities: '',
                role: job.title || 'No Title',
                category: job.industry || 'General',
                location: job.location || 'Remote',
                isRemote: job.remote || false,
                workSchedule,
                employmentType,
                experienceLevel: title.includes('senior') ? 'Senior' : (title.includes('junior') ? 'Junior' : 'Not specified'),
                salaryMin: job.salaryMin || 0,
                salaryMax: job.salaryMax || 0,
                salaryType: 'yearly',
                status: 'active',
                company: {
                    id: job.company || 'unknown',
                    name: job.company || 'Unknown Company',
                    logo: job.image || undefined,
                    industry: job.industry || undefined
                },
                createdAt: job.date || job.createdAt || new Date().toISOString(),
                applyUrl: job.url || '',
                tags: generateJobTags(job)
            };
        });

        // Determine next cursor
        const nextCursor = jobs.length === limit ? jobs[jobs.length - 1].id : null;

        res.json({
            success: true,
            data: {
                jobs,
                pagination: {
                    total: 142937, // Return total jobs as a placeholder since we removed filteredCount
                    nextCursor,
                    hasMore: jobs.length === limit
                }
            }
        });

    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({
            success: false,
            error: { message: 'Internal Server Error', details: error.message }
        });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
