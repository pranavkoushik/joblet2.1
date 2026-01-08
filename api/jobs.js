const { createClient } = require('@supabase/supabase-js');

/**
 * GET /api/jobs
 * Serverless function for job listing with filtering
 */
module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        // Initialize Supabase client inside handler to prevent crashes if env vars are missing
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

        if (!supabaseUrl || !supabaseKey) {
            console.error('Missing Supabase credentials');
            return res.status(500).json({
                success: false,
                error: { message: 'Server configuration error: Missing Supabase credentials' }
            });
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        if (req.method === 'POST') {
            if (!req.body) {
                return res.status(400).json({
                    success: false,
                    error: { message: 'Request body is missing' }
                });
            }

            const { data, error } = await supabase
                .from('jobs')
                .insert([req.body])
                .select()
                .single();

            if (error) {
                console.error('Supabase Insert Error:', error);
                return res.status(400).json({
                    success: false,
                    error: { message: error.message, details: error }
                });
            }

            res.status(200).json({
                success: true,
                data: data
            });
            return;
        }

        const limit = parseInt(req.query.limit) || 20;
        const cursorId = req.query.cursor;
        const sortOrder = req.query.sort === 'oldest' ? true : false;

        // Start with a clean query
        let query = supabase
            .from('jobs')
            .select('*');

        // Apply Filters FIRST (before sorting/limiting for better index usage)
        if (req.query.industry || req.query.category) {
            const industries = (req.query.industry || req.query.category).split(',');
            if (industries.length === 1) {
                query = query.eq('industry', industries[0]);
            } else {
                query = query.in('industry', industries);
            }
        }

        if (req.query.keyword) {
            const keyword = req.query.keyword;
            query = query.ilike('title', `%${keyword}%`);
        }

        if (req.query.location) {
            query = query.ilike('location', `%${req.query.location}%`);
        }

        if (req.query.jobType) {
            const jobTypes = req.query.jobType.split(',');
            // Search in both title and jobType fields for better matching
            const orConditions = jobTypes.flatMap(jt => {
                const searchTerm = jt.toLowerCase().replace(' ', '-'); // "Full time" -> "full-time"
                return [
                    `jobType.ilike.%${jt}%`,
                    `jobType.ilike.%${searchTerm}%`,
                    `title.ilike.%${jt}%`,
                    `title.ilike.%${searchTerm}%`
                ];
            }).join(',');
            query = query.or(orConditions);
        }

        if (req.query.experience) {
            const exp = req.query.experience.toLowerCase();
            if (exp.includes('0-1')) {
                query = query.or('title.ilike.%junior%,title.ilike.%entry%,title.ilike.%intern%,title.ilike.%trainee%,title.ilike.%apprentice%');
            } else if (exp.includes('2-5')) {
                // Approximate mid-level by looking for associate or excluding senior/lead/manager if possible, 
                // but supabase OR syntax is limited. We'll search for common mid-level indicators.
                query = query.or('title.ilike.%associate%,title.ilike.%staff%,title.ilike.%analyst%,title.ilike.%coordinator%');
            } else if (exp.includes('5-7')) {
                query = query.or('title.ilike.%senior%,title.ilike.%sr.%');
            } else if (exp.includes('7-10')) {
                query = query.or('title.ilike.%lead%,title.ilike.%principal%,title.ilike.%manager%,title.ilike.%architect%');
            } else if (exp.includes('10+')) {
                query = query.or('title.ilike.%director%,title.ilike.%vp%,title.ilike.%head%,title.ilike.%chief%,title.ilike.%exec%');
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

        // Cursor Logic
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

        // Check if any filters are applied
        const hasFilters = !!(
            req.query.industry || req.query.category || req.query.keyword ||
            req.query.location || req.query.jobType || req.query.experience ||
            req.query.remote !== undefined || req.query.minSalary ||
            req.query.maxSalary || req.query.date
        );

        // Apply Sorting and Pagination LAST
        if (req.query.sort === 'featured' && !cursorId && !hasFilters) {
            // First page with "featured" sort AND NO FILTERS: Use curated list of diverse jobs
            try {
                const featuredJobsData = require('./featured-jobs.json');
                const featuredJobIds = featuredJobsData.jobIds || [];

                if (featuredJobIds.length > 0) {
                    // Fetch jobs by the featured IDs
                    query = supabase
                        .from('jobs')
                        .select('*')
                        .in('id', featuredJobIds);
                } else {
                    // Fallback if featured list is empty
                    query = query.order('title', { ascending: true }).limit(limit);
                }
            } catch (error) {
                console.error('Error loading featured jobs:', error);
                // Fallback to alphabetical sorting
                query = query.order('title', { ascending: true }).limit(limit);
            }
        } else if (req.query.sort === 'featured') {
            // Featured sort WITH FILTERS or subsequent pages: Use alphabetical order
            query = query.order('title', { ascending: true }).limit(limit);
        } else {
            query = query.order('created_at', { ascending: sortOrder }).limit(limit);
        }

        // Execute query
        const { data: rawJobs, error } = await query;

        if (error) throw error;

        // Transform data to match frontend format
        const jobs = rawJobs.map(job => {
            const title = (job.title || '').toLowerCase();
            const rawJobType = (job.jobType || '').toLowerCase();

            // Derive employment types
            const employmentType = [];
            if (job.remote) employmentType.push('Remote');
            if (title.includes('hybrid')) employmentType.push('Hybrid');
            if (title.includes('in-office') || title.includes('on-site')) employmentType.push('In office');
            if (employmentType.length === 0) employmentType.push('On-site');

            // Derive work schedule
            const workSchedule = [];
            if (rawJobType.includes('full-time') || title.includes('full time') || title.includes('full-time')) workSchedule.push('Full time');
            if (rawJobType.includes('part-time') || title.includes('part time') || title.includes('part-time')) workSchedule.push('Part time');
            if (rawJobType.includes('contract') || title.includes('contract')) workSchedule.push('Contract');
            if (rawJobType.includes('intern') || title.includes('internship')) workSchedule.push('Internship');
            if (workSchedule.length === 0) workSchedule.push('Full time');

            // Derive experience level
            let experienceLevel = 'Mid level';
            if (title.includes('senior') || title.includes('lead') || title.includes('principal')) experienceLevel = 'Senior level';
            if (title.includes('junior') || title.includes('entry')) experienceLevel = 'Entry level';
            if (title.includes('intern')) experienceLevel = 'Internship';

            return {
                id: job.id,
                title: job.title || 'No Title',
                company: {
                    name: job.company || 'Unknown Company',
                    logo: job.image || undefined,
                    industry: job.industry || undefined
                },
                location: job.location || 'Remote',
                category: job.industry || 'Others',
                salaryMin: job.salaryMin || undefined,
                salaryMax: job.salaryMax || undefined,
                workSchedule,
                employmentType,
                experienceLevel,
                description: job.description || '',
                companyDetails: {
                    logo: job.image || undefined,
                    industry: job.industry || undefined
                },
                createdAt: job.date || job.created_at || new Date().toISOString(),
                applyUrl: job.url || '',
                tags: []
            };
        });

        // Determine next cursor
        const nextCursor = jobs.length === limit ? jobs[jobs.length - 1].id : null;

        res.status(200).json({
            success: true,
            data: {
                jobs,
                pagination: {
                    total: 142937,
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
};
