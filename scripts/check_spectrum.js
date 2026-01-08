const { supabase } = require('../server/supabase');

async function checkSpectrumJobs() {
    console.log('Checking SPECTRUM jobs in database...\n');

    const { data, error } = await supabase
        .from('jobs')
        .select('id, company, industry')
        .ilike('company', 'SPECTRUM')
        .limit(5);

    if (error) {
        console.error('Error:', error);
        return;
    }

    console.log('Sample SPECTRUM jobs:');
    data.forEach(job => {
        console.log(`  ID: ${job.id}`);
        console.log(`  Company: "${job.company}"`);
        console.log(`  Industry: "${job.industry}"`);
        console.log('---');
    });

    // Count total
    const { count } = await supabase
        .from('jobs')
        .select('*', { count: 'exact', head: true })
        .ilike('company', 'SPECTRUM');

    console.log(`\nTotal SPECTRUM jobs: ${count}`);
}

checkSpectrumJobs();
