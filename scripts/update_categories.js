const { supabase } = require('../server/supabase');
const { categorizeJob } = require('../server/categorize');

async function updateJobCategories() {
    console.log('🚀 Starting Category Update...');

    try {
        let from = 0;
        let limit = 1000;
        let totalUpdated = 0;

        while (true) {
            console.log(`Fetching jobs ${from} to ${from + limit}...`);
            const { data: jobs, error } = await supabase
                .from('jobs')
                .select('id, title, company')
                .range(from, from + limit - 1);

            if (error) {
                console.error('❌ Error fetching jobs:', error);
                break;
            }

            if (!jobs || jobs.length === 0) {
                break;
            }

            console.log(`Processing ${jobs.length} jobs in batches...`);

            const batchSize = 100;
            for (let i = 0; i < jobs.length; i += batchSize) {
                const batchJobs = jobs.slice(i, i + batchSize);
                const updates = batchJobs.map(job => ({
                    id: job.id,
                    industry: categorizeJob(job.title, job.company),
                    // We only want to update industry, so we only provide id and industry
                }));

                const { error: upsertError } = await supabase
                    .from('jobs')
                    .upsert(updates, { onConflict: 'id' });

                if (upsertError) {
                    console.error(`❌ Batch Upsert Error:`, upsertError);
                } else {
                    process.stdout.write('.'); // Progress indicator
                }
            }
            console.log('\n');

            totalUpdated += jobs.length;
            if (jobs.length < limit) break;
            from += limit;
        }

        console.log(`\n✅ Finished! Updated ${totalUpdated} jobs.`);
    } catch (err) {
        console.error('❌ Fatal error:', err);
    }
}

updateJobCategories();
