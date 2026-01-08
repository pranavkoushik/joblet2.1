const { supabase } = require('../api/_lib/supabase');

/**
 * Script to create a featured_jobs table and populate it with 20 diverse jobs
 * This ensures the first page shows a good mix of all companies and industries
 */

async function createFeaturedJobsTable() {
    console.log('Step 1: Creating featured_jobs table...\n');

    // Drop existing table if it exists
    const { error: dropError } = await supabase
        .rpc('exec_raw_sql', {
            query: 'DROP TABLE IF EXISTS featured_jobs CASCADE;'
        })
        .catch(() => {
            // Ignore error if RPC doesn't exist
            console.log('Note: Could not drop table via RPC, will try direct creation');
        });

    console.log('✅ Table preparation complete\n');
}

async function populateFeaturedJobs() {
    console.log('Step 2: Fetching jobs from all companies...\n');

    // Fetch a good sample of jobs from the database
    const { data: allJobs, error: fetchError } = await supabase
        .from('jobs')
        .select('*')
        .limit(2000);

    if (fetchError) {
        console.error('Error fetching jobs:', fetchError);
        return;
    }

    console.log(`Total jobs fetched: ${allJobs.length}`);

    // Group jobs by company
    const jobsByCompany = {};
    allJobs.forEach(job => {
        if (!jobsByCompany[job.company]) {
            jobsByCompany[job.company] = [];
        }
        jobsByCompany[job.company].push(job);
    });

    const companies = Object.keys(jobsByCompany).sort();
    console.log(`\nUnique companies found: ${companies.length}`);
    companies.forEach(c => {
        console.log(`  - ${c}: ${jobsByCompany[c].length} jobs`);
    });

    // Select diverse jobs - distribute evenly across companies
    const featuredJobs = [];
    const jobsPerCompany = Math.floor(20 / companies.length); // Base allocation
    const remainder = 20 % companies.length; // Extra jobs to distribute

    console.log(`\nSelecting jobs: ${jobsPerCompany} per company + ${remainder} extra\n`);

    companies.forEach((company, idx) => {
        const companyJobs = jobsByCompany[company];
        const allocation = jobsPerCompany + (idx < remainder ? 1 : 0);

        // Get diverse jobs from this company (spread across different industries/titles)
        const selectedJobs = [];
        const seenIndustries = new Set();
        const seenTitles = new Set();

        for (const job of companyJobs) {
            if (selectedJobs.length >= allocation) break;

            const titleKey = job.title.substring(0, 30); // First 30 chars to avoid exact duplicates

            // Prefer jobs from different industries and different title patterns
            if (!seenIndustries.has(job.industry) || !seenTitles.has(titleKey)) {
                selectedJobs.push(job);
                seenIndustries.add(job.industry);
                seenTitles.add(titleKey);
            } else if (selectedJobs.length < allocation) {
                // Fill remaining slots even if duplicate industry
                selectedJobs.push(job);
            }
        }

        featuredJobs.push(...selectedJobs);
        console.log(`✓ ${company}: Selected ${selectedJobs.length} jobs`);
        selectedJobs.forEach((job, i) => {
            console.log(`    ${i + 1}. ${job.title} (${job.industry})`);
        });
        console.log('');
    });

    console.log(`\nTotal featured jobs selected: ${featuredJobs.length}\n`);
    console.log('='.repeat(70));
    console.log('FINAL 20 FEATURED JOBS:');
    console.log('='.repeat(70));
    featuredJobs.forEach((job, idx) => {
        console.log(`${idx + 1}. ${job.company} - ${job.title}`);
        console.log(`   Industry: ${job.industry} | Location: ${job.location}`);
    });
    console.log('='.repeat(70));

    // Insert into featured_jobs table
    console.log('\nStep 3: Inserting into featured_jobs table...\n');

    const { error: insertError } = await supabase
        .from('featured_jobs')
        .insert(featuredJobs);

    if (insertError) {
        console.error('❌ Error inserting featured jobs:', insertError);
        console.log('\nTrying alternative: Deleting existing featured_jobs and re-inserting...\n');

        // Try deleting all and re-inserting
        await supabase.from('featured_jobs').delete().neq('id', '');

        const { error: retryError } = await supabase
            .from('featured_jobs')
            .insert(featuredJobs);

        if (retryError) {
            console.error('❌ Still failed:', retryError);
            return;
        }
    }

    console.log('✅ Successfully populated featured_jobs table!\n');

    // Verify
    const { data: verifyData, error: verifyError } = await supabase
        .from('featured_jobs')
        .select('id, title, company, industry')
        .order('company');

    if (!verifyError && verifyData) {
        console.log(`✅ Verification: ${verifyData.length} jobs in featured_jobs table\n`);

        // Show company distribution
        const companyCount = {};
        verifyData.forEach(j => {
            companyCount[j.company] = (companyCount[j.company] || 0) + 1;
        });

        console.log('Company distribution in featured_jobs:');
        Object.entries(companyCount).forEach(([company, count]) => {
            console.log(`  ${company}: ${count} jobs`);
        });
    }
}

async function main() {
    try {
        console.log('\n' + '='.repeat(70));
        console.log('CREATING FEATURED JOBS TABLE');
        console.log('='.repeat(70) + '\n');

        await createFeaturedJobsTable();
        await populateFeaturedJobs();

        console.log('\n' + '='.repeat(70));
        console.log('✅ DONE! Featured jobs table is ready.');
        console.log('='.repeat(70) + '\n');
    } catch (error) {
        console.error('❌ Error:', error);
    }
}

main();
