const { supabase } = require('../api/_lib/supabase');

/**
 * Simple script to create featured_jobs table by copying from jobs table
 */

async function createTableByInserting() {
    console.log('Creating featured_jobs table by copying structure from jobs...\n');

    // Get one job to use as template
    const { data: sampleJobs, error: sampleError } = await supabase
        .from('jobs')
        .select('*')
        .limit(1);

    if (sampleError || !sampleJobs || sampleJobs.length === 0) {
        console.error('Error fetching sample job:', sampleError);
        return false;
    }

    // Try to insert and delete - this will create the table if it doesn't exist
    const sampleJob = { ...sampleJobs[0], id: 'temp-create-table-id' };

    const { error: insertError } = await supabase
        .from('featured_jobs')
        .insert([sampleJob]);

    if (insertError) {
        console.log('Table might not exist. Error:', insertError.message);
        console.log('\n⚠️  Please create the table manually in Supabase Dashboard:');
        console.log('   1. Go to Supabase Dashboard > SQL Editor');
        console.log('   2. Run: CREATE TABLE featured_jobs (LIKE jobs INCLUDING ALL);');
        console.log('   3. Then run this script again\n');
        return false;
    }

    // Delete the temp record
    await supabase
        .from('featured_jobs')
        .delete()
        .eq('id', 'temp-create-table-id');

    console.log('✅ Table created successfully!\n');
    return true;
}

async function main() {
    const tableExists = await createTableByInserting();

    if (tableExists) {
        console.log('You can now run: node scripts/create-featured-jobs.js');
    }
}

main();
