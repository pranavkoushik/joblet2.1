const { supabase } = require('../server/supabase');

async function testAIQuery() {
    console.log('Testing AI category query...\n');

    const { data, error } = await supabase
        .from('jobs')
        .select('id, title, company, industry')
        .eq('industry', 'AI')
        .order('created_at', { ascending: false })
        .limit(10);

    if (error) {
        console.error('Error:', error);
        return;
    }

    console.log(`Found ${data.length} AI jobs:`);
    data.forEach((job, i) => {
        console.log(`\n${i + 1}. ${job.title}`);
        console.log(`   Company: ${job.company}`);
        console.log(`   Industry: ${job.industry}`);
    });

    // Count total AI jobs
    const { count } = await supabase
        .from('jobs')
        .select('*', { count: 'exact', head: true })
        .eq('industry', 'AI');

    console.log(`\n✅ Total AI jobs in database: ${count}`);
}

testAIQuery();
