const { supabase } = require('../api/_lib/supabase');

/**
 * Fetch ALL unique companies from the entire 142.9K jobs database
 */

async function getAllCompanies() {
    console.log('Fetching ALL unique companies from 142.9K jobs database...\n');

    const allCompanies = new Set();
    const companyJobCounts = {};

    let start = 0;
    const batchSize = 1000;
    let hasMore = true;
    let totalProcessed = 0;

    while (hasMore) {
        const { data, error } = await supabase
            .from('jobs')
            .select('company, industry')
            .range(start, start + batchSize - 1);

        if (error) {
            console.error('Error:', error);
            break;
        }

        if (!data || data.length === 0) {
            hasMore = false;
            break;
        }

        data.forEach(j => {
            allCompanies.add(j.company);
            if (!companyJobCounts[j.company]) {
                companyJobCounts[j.company] = { count: 0, industries: new Set() };
            }
            companyJobCounts[j.company].count++;
            if (j.industry) {
                companyJobCounts[j.company].industries.add(j.industry);
            }
        });

        totalProcessed += data.length;
        console.log(`Processed ${totalProcessed.toLocaleString()} jobs... Found ${allCompanies.size} unique companies`);

        if (data.length < batchSize) {
            hasMore = false;
        }

        start += batchSize;
    }

    console.log('\n' + '='.repeat(70));
    console.log(`TOTAL JOBS PROCESSED: ${totalProcessed.toLocaleString()}`);
    console.log(`TOTAL UNIQUE COMPANIES: ${allCompanies.size}`);
    console.log('='.repeat(70));

    // Sort companies by job count
    const companiesArray = Array.from(allCompanies)
        .map(company => ({
            name: company,
            jobs: companyJobCounts[company].count,
            industries: Array.from(companyJobCounts[company].industries)
        }))
        .sort((a, b) => b.jobs - a.jobs);

    console.log('\nAll Companies (sorted by job count):\n');
    companiesArray.forEach((c, i) => {
        console.log(`${i + 1}. ${c.name}`);
        console.log(`   Jobs: ${c.jobs.toLocaleString()}`);
        console.log(`   Industries: ${c.industries.join(', ')}`);
        console.log('');
    });

    console.log('='.repeat(70));

    return companiesArray;
}

getAllCompanies().catch(error => {
    console.error('Error:', error);
});
