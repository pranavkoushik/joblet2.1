const { supabase } = require('../server/supabase');

async function fixOutlierAIBatch() {
    console.log('🔧 Fixing Outlier AI jobs in batches...\n');

    try {
        let offset = 0;
        const batchSize = 100;
        let totalUpdated = 0;

        while (true) {
            // Fetch a batch of Outlier AI jobs
            const { data: jobs, error: fetchError } = await supabase
                .from('jobs')
                .select('id, company, industry')
                .eq('company', 'Outlier AI')
                .range(offset, offset + batchSize - 1);

            if (fetchError) {
                console.error('Error fetching jobs:', fetchError);
                break;
            }

            if (!jobs || jobs.length === 0) {
                break; // No more jobs
            }

            // Update this batch
            const jobIds = jobs.map(j => j.id);
            const { error: updateError } = await supabase
                .from('jobs')
                .update({ industry: 'AI' })
                .in('id', jobIds);

            if (updateError) {
                console.error(`Error updating batch at offset ${offset}:`, updateError);
            } else {
                totalUpdated += jobs.length;
                process.stdout.write(`\rUpdated ${totalUpdated} Outlier AI jobs...`);
            }

            offset += batchSize;

            if (jobs.length < batchSize) {
                break; // Last batch
            }
        }

        console.log(`\n✅ Finished updating ${totalUpdated} Outlier AI jobs\n`);

        // Verify
        const { count: outlierInAI } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('company', 'Outlier AI')
            .eq('industry', 'AI');

        const { count: totalAI } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('industry', 'AI');

        console.log('📊 Final Verification:');
        console.log(`  Outlier AI jobs in AI category: ${outlierInAI}`);
        console.log(`  Total jobs in AI category: ${totalAI}`);

        if (outlierInAI === totalAI) {
            console.log('\n✅ SUCCESS! AI category contains ONLY Outlier AI jobs!');
        } else {
            console.log(`\n⚠️  There are ${totalAI - outlierInAI} non-Outlier AI jobs in the AI category`);
        }

    } catch (err) {
        console.error('❌ Fatal error:', err);
    }
}

fixOutlierAIBatch();
