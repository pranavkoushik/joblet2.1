
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.migration' });

const NEW_PROJECT_URL = 'https://dbhrbfrtsrxqckqrhgvz.supabase.co';
const NEW_SERVICE_KEY = process.env.NEW_SERVICE_KEY;

if (!NEW_SERVICE_KEY) {
    console.error('❌ Error: Missing NEW_SERVICE_KEY in .env.migration');
    process.exit(1);
}

const supabase = createClient(NEW_PROJECT_URL, NEW_SERVICE_KEY);

// Conservative batch sizes to avoid Bad Request (URI too long)
const DELETE_BATCH_SIZE = 50;
const FETCH_BATCH_SIZE = 5000;
const ANALYSIS_CHUNK_LIMIT = 50000; // Analyze 50k items at a time

async function deduplicateJobs() {
    console.log('🚀 Starting Deduplication Process (Safe Mode)...');

    let loopCount = 0;
    const MAX_LOOPS = 100;

    while (loopCount < MAX_LOOPS) {
        loopCount++;
        console.log(`\n� Cycle ${loopCount}...`);

        // 1. Get exact count
        const { count: totalCount, error: countError } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true });

        if (countError) {
            console.error('❌ Error getting count:', countError.message);
            break;
        }

        console.log(`📊 DB Total: ${totalCount}`);

        // Target is approx 151,550. Allow small buffer.
        if (totalCount <= 152000) {
            console.log('✅ Final count reached (~151.5k). Stopping.');
            break;
        }

        // 2. Fetch chunk
        const allJobs = [];
        console.log('📥 Fetching chunk for analysis...');

        for (let i = 0; i < ANALYSIS_CHUNK_LIMIT && i < totalCount; i += FETCH_BATCH_SIZE) {
            const { data: jobs, error } = await supabase
                .from('jobs')
                .select('job_id, job_title, posted_date, company_id')
                .range(i, i + FETCH_BATCH_SIZE - 1); // 0-4999

            if (error) {
                console.error('Fetch error:', error.message);
                break; // Try to process what we have
            }
            if (!jobs || jobs.length === 0) break;

            allJobs.push(...jobs);
            process.stdout.write(`\r   Fetched ${allJobs.length}`);
        }
        console.log('\n   Fetch complete.');

        if (allJobs.length === 0) {
            console.log('⚠ No jobs fetched. Retrying...');
            await sleep(2000);
            continue;
        }

        // 3. Find Duplicates
        // We use a Map to track "first seen" ID for each signature.
        // Actually, we want to keep ONE and delete others.
        // Since we don't have created_at here easily (to keep oldest), 
        // we'll just keep the first one we encountered in order (which is arbitrary but effective for exact duplicates).

        const jobSignatures = new Set();
        const duplicateIds = [];

        allJobs.forEach(job => {
            const dateStr = job.posted_date ? new Date(job.posted_date).toISOString().split('T')[0] : 'no-time';
            // Signature: Title + Company + Date
            const signature = `${job.job_title}|${job.company_id}|${dateStr}`;

            if (jobSignatures.has(signature)) {
                duplicateIds.push(job.job_id); // This is a duplicate!
            } else {
                jobSignatures.add(signature); // This is the unique one we keep
            }
        });

        console.log(`🔍 Found ${duplicateIds.length} duplicates in this chunk.`);

        if (duplicateIds.length === 0) {
            console.log('✨ No duplicates in this chunk. Skipping to next offset logic?');
            // If we fetched the top 50k and found no duplicates, but total > 151k,
            // it means the duplicates are deeper in the DB or our logic is flawed.
            // But usually duplicates are distributed.
            // We'll break for now to avoid infinite loops if we can't find them.
            // Or we could shuffle?
            console.log('   Stopping for safety.');
            break;
        }

        // 4. Delete
        let deleted = 0;
        console.log('🗑️ Deleting...');

        for (let j = 0; j < duplicateIds.length; j += DELETE_BATCH_SIZE) {
            const batch = duplicateIds.slice(j, j + DELETE_BATCH_SIZE);

            const { error: delError } = await supabase
                .from('jobs')
                .delete()
                .in('job_id', batch);

            if (delError) {
                console.error(`   ❌ Delete failed (batch ${j}): ${delError.message}`);
                // Often caused by URL length. Retrying this batch 1-by-1 might be slow.
                // We'll just skip and retry next loop.
            } else {
                deleted += batch.length;
                process.stdout.write(`\r   Deleted ${deleted}/${duplicateIds.length}`);
            }
            // Delay is critical
            await sleep(100);
        }
        console.log(`\n✅ Cycle complete. Removed ${deleted} rows.`);
        await sleep(1000);
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

deduplicateJobs();
