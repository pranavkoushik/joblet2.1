const { supabase } = require('../api/_lib/supabase');
const fs = require('fs');

async function checkCompanies() {
    let output = '';
    const log = (msg) => {
        console.log(msg);
        output += msg + '\n';
    };

    log('Fetching all companies from database...\n');

    // Fetch MORE jobs to get all companies
    const { data: allJobs, error } = await supabase
        .from('jobs')
        .select('company, industry, title, location, id')
        .range(0, 50000);

    if (error) {
        console.error('Error fetching jobs:', error);
        return;
    }

    log(`Jobs fetched: ${allJobs.length}\n`);

    // Get unique companies
    const uniqueCompanies = [...new Set(allJobs.map(j => j.company))].sort();

    log(`Total unique companies: ${uniqueCompanies.length}\n`);
    log('All companies:');
    log('='.repeat(60));

    const companyData = {};

    uniqueCompanies.forEach((company, i) => {
        const companyJobs = allJobs.filter(j => j.company === company);
        const industries = [...new Set(companyJobs.map(j => j.industry))];
        companyData[company] = {
            count: companyJobs.length,
            industries: industries,
            jobs: companyJobs
        };
        log(`${i + 1}. ${company}`);
        log(`   Jobs: ${companyJobs.length}`);
        log(`   Industries: ${industries.join(', ')}`);
        log('');
    });

    log('='.repeat(60));

    // Show sample jobs from each company
    log('\n\nSample jobs from each company:');
    log('='.repeat(60));

    for (const company of uniqueCompanies) {
        const companyJobs = companyData[company].jobs;
        log(`\n${company}:`);

        // Show up to 10 diverse jobs
        const sampleJobs = companyJobs.slice(0, 10);
        sampleJobs.forEach((job, idx) => {
            log(`  ${idx + 1}. ${job.title} (${job.industry}) - ${job.location}`);
        });
    }

    // Save to file
    fs.writeFileSync('company-analysis.txt', output);
    log('\n\n✅ Output saved to company-analysis.txt');

    // Return company data for further processing
    return companyData;
}

checkCompanies();
