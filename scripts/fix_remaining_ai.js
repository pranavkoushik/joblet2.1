const { supabase } = require('../server/supabase');
const { categorizeJob } = require('../server/categorize');

async function fixRemainingAIJobs() {
    console.log('🔧 Fixing remaining non-Outlier AI jobs...\n');

    try {
        // Find all non-Outlier AI jobs in the AI category
        const { data: nonOutlierJobs, error } = await supabase
            .from('jobs')
            .select('id, title, company, industry')
            .eq('industry', 'AI')
            .neq('company', 'Outlier AI')
            .limit(500);

        if (error) {
            console.error('Error fetching jobs:', error);
            return;
        }

        console.log(`Found ${nonOutlierJobs.length} non-Outlier AI jobs in AI category\n`);

        // Group by company
        const byCompany = {};
        nonOutlierJobs.forEach(job => {
            if (!byCompany[job.company]) {
                byCompany[job.company] = [];
            }
            byCompany[job.company].push(job);
        });

        console.log('Companies in AI category (should not be there):');
        Object.keys(byCompany).forEach(company => {
            console.log(`  ${company}: ${byCompany[company].length} jobs`);
        });

        // Recategorize each job
        console.log('\nRecategorizing jobs...');
        let updated = 0;

        for (const job of nonOutlierJobs) {
            const correctCategory = categorizeJob(job.title, job.company);

            if (correctCategory !== 'AI') {
                const { error: updateError } = await supabase
                    .from('jobs')
                    .update({ industry: correctCategory })
                    .eq('id', job.id);

                if (!updateError) {
                    updated++;
                    if (updated % 50 === 0) {
                        process.stdout.write(`\rUpdated ${updated} jobs...`);
                    }
                }
            }
        }

        console.log(`\n✅ Updated ${updated} jobs\n`);

        // Final verification
        const { count: outlierCount } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('company', 'Outlier AI')
            .eq('industry', 'AI');

        const { count: totalAICount } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('industry', 'AI');

        console.log('📊 Final Verification:');
        console.log(`  Outlier AI jobs in AI category: ${outlierCount}`);
        console.log(`  Total jobs in AI category: ${totalAICount}`);

        if (outlierCount === totalAICount) {
            console.log('\n✅ SUCCESS! AI category now contains ONLY Outlier AI jobs!');
        } else {
            console.log(`\n⚠️  Still ${totalAICount - outlierCount} non-Outlier AI jobs remaining`);
        }

    } catch (err) {
        console.error('❌ Fatal error:', err);
    }
}

fixRemainingAIJobs();
