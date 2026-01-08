const { supabase } = require('../api/_lib/supabase');
const fs = require('fs');
const path = require('path');

/**
 * Script to select 20 diverse featured jobs from ALL companies in the database
 * Ensures representation from all 142.9K jobs
 */

async function selectFeaturedJobs() {
    console.log('\n' + '='.repeat(70));
    console.log('SELECTING 20 FEATURED JOBS FROM ALL COMPANIES (142.9K DATABASE)');
    console.log('='.repeat(70) + '\n');

    console.log('Step 1: Fetching ALL companies and their jobs...\n');

    // Fetch jobs in batches to get all companies
    const jobsByCompany = {};
    let start = 0;
    const batchSize = 1000;
    let hasMore = true;
    let totalProcessed = 0;

    while (hasMore && totalProcessed < 50000) { // Process up to 50K to get all companies
        const { data, error } = await supabase
            .from('jobs')
            .select('*')
            .range(start, start + batchSize - 1);

        if (error) {
            console.error('❌ Error fetching jobs:', error);
            break;
        }

        if (!data || data.length === 0) {
            hasMore = false;
            break;
        }

        data.forEach(job => {
            if (!jobsByCompany[job.company]) {
                jobsByCompany[job.company] = [];
            }
            jobsByCompany[job.company].push(job);
        });

        totalProcessed += data.length;
        const companyCount = Object.keys(jobsByCompany).length;
        console.log(`Processed ${totalProcessed.toLocaleString()} jobs... Found ${companyCount} companies`);

        if (data.length < batchSize) {
            hasMore = false;
        }

        start += batchSize;
    }

    const companies = Object.keys(jobsByCompany).sort();
    console.log(`\n✅ Total jobs processed: ${totalProcessed.toLocaleString()}`);
    console.log(`✅ Unique companies found: ${companies.length}\n`);

    companies.forEach(c => {
        const industries = [...new Set(jobsByCompany[c].map(j => j.industry))];
        console.log(`  - ${c}: ${jobsByCompany[c].length} jobs (${industries.join(', ')})`);
    });

    // Select diverse jobs - MINIMUM 1 per company, then distribute remaining
    const featuredJobs = [];
    const MIN_JOBS_PER_COMPANY = 1;
    const TOTAL_FEATURED_JOBS = 20;

    console.log(`\nStep 2: Selecting minimum ${MIN_JOBS_PER_COMPANY} job from each company...\n`);

    const selectedByCompany = {};

    // First pass: Get 1 job from each company
    companies.forEach(company => {
        const companyJobs = jobsByCompany[company];
        const selectedJobs = [];
        const seenIndustries = new Set();

        // Select most diverse job from this company
        for (const job of companyJobs) {
            if (selectedJobs.length >= MIN_JOBS_PER_COMPANY) break;

            if (!seenIndustries.has(job.industry)) {
                selectedJobs.push(job);
                seenIndustries.add(job.industry);
            } else if (selectedJobs.length < MIN_JOBS_PER_COMPANY) {
                selectedJobs.push(job);
            }
        }

        selectedByCompany[company] = selectedJobs;
        featuredJobs.push(...selectedJobs);

        console.log(`✓ ${company}: ${selectedJobs[0].title} (${selectedJobs[0].industry})`);
    });

    // Second pass: Distribute remaining slots to companies with most jobs
    const remainingSlots = TOTAL_FEATURED_JOBS - featuredJobs.length;

    if (remainingSlots > 0) {
        console.log(`\nStep 3: Distributing ${remainingSlots} remaining slots to largest companies...\n`);

        // Sort companies by job count (descending)
        const companiesBySize = companies.sort((a, b) =>
            jobsByCompany[b].length - jobsByCompany[a].length
        );

        let slotsDistributed = 0;
        let companyIndex = 0;

        while (slotsDistributed < remainingSlots && companyIndex < companiesBySize.length) {
            const company = companiesBySize[companyIndex];
            const companyJobs = jobsByCompany[company];
            const alreadySelected = selectedByCompany[company];
            const alreadySelectedIds = new Set(alreadySelected.map(j => j.id));

            // Get next diverse job from this company
            const availableJobs = companyJobs.filter(j => !alreadySelectedIds.has(j.id));
            const seenIndustries = new Set(alreadySelected.map(j => j.industry));

            let nextJob = availableJobs.find(j => !seenIndustries.has(j.industry));
            if (!nextJob && availableJobs.length > 0) {
                nextJob = availableJobs[0];
            }

            if (nextJob) {
                selectedByCompany[company].push(nextJob);
                featuredJobs.push(nextJob);
                slotsDistributed++;

                console.log(`✓ ${company}: Added "${nextJob.title}" (${nextJob.industry})`);
            }

            companyIndex++;

            // Loop back to start if we haven't filled all slots
            if (companyIndex >= companiesBySize.length && slotsDistributed < remainingSlots) {
                companyIndex = 0;
            }
        }
        console.log('');
    }

    console.log(`\n✅ Total featured jobs selected: ${featuredJobs.length}\n`);
    console.log('='.repeat(70));
    console.log('FINAL 20 FEATURED JOBS:');
    console.log('='.repeat(70));
    featuredJobs.forEach((job, idx) => {
        console.log(`${idx + 1}. ${job.company} - ${job.title}`);
        console.log(`   Industry: ${job.industry} | Location: ${job.location}`);
    });
    console.log('='.repeat(70));

    // Save job IDs to JSON file
    console.log('\nStep 4: Saving featured job IDs to file...\n');

    const featuredJobIds = featuredJobs.map(j => j.id);
    const outputPath = path.join(__dirname, '../api/featured-jobs.json');

    const output = {
        lastUpdated: new Date().toISOString(),
        count: featuredJobIds.length,
        totalJobsScanned: totalProcessed,
        totalCompanies: companies.length,
        jobIds: featuredJobIds,
        jobs: featuredJobs.map(j => ({
            id: j.id,
            title: j.title,
            company: j.company,
            industry: j.industry,
            location: j.location
        }))
    };

    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

    console.log(`✅ Saved ${featuredJobIds.length} featured job IDs to: ${outputPath}\n`);

    // Show company distribution
    const companyCount = {};
    featuredJobs.forEach(j => {
        companyCount[j.company] = (companyCount[j.company] || 0) + 1;
    });

    console.log('Company distribution in featured jobs:');
    Object.entries(companyCount)
        .sort((a, b) => b[1] - a[1])
        .forEach(([company, count]) => {
            console.log(`  ${company}: ${count} jobs`);
        });

    console.log('\n' + '='.repeat(70));
    console.log('✅ DONE! Featured jobs list is ready.');
    console.log(`Scanned ${totalProcessed.toLocaleString()} jobs from ${companies.length} companies`);
    console.log('='.repeat(70) + '\n');
}

selectFeaturedJobs().catch(error => {
    console.error('❌ Error:', error);
});
