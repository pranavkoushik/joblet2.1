const { supabase } = require('../server/supabase');

async function fixAICategory() {
    console.log('🔧 Fixing AI category to contain ONLY Outlier AI jobs...\n');

    try {
        // Step 1: Move Maxion Research from AI to Others
        console.log('1. Moving Maxion Research jobs from AI to Others...');
        const { error: maxionError } = await supabase
            .from('jobs')
            .update({ industry: 'Others' })
            .eq('company', 'Maxion Research')
            .eq('industry', 'AI');

        if (maxionError) {
            console.error('❌ Error updating Maxion Research:', maxionError);
            return;
        }
        console.log('✅ Maxion Research jobs moved to Others');

        // Step 2: Ensure all Outlier AI jobs are in AI category
        console.log('\n2. Ensuring all Outlier AI jobs are in AI category...');
        const { error: outlierError } = await supabase
            .from('jobs')
            .update({ industry: 'AI' })
            .eq('company', 'Outlier AI');

        if (outlierError) {
            console.error('❌ Error updating Outlier AI:', outlierError);
            return;
        }
        console.log('✅ All Outlier AI jobs are in AI category');

        // Step 3: Verify the results
        console.log('\n📊 Verification:');

        const { count: outlierCount } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('company', 'Outlier AI')
            .eq('industry', 'AI');

        const { count: totalAICount } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('industry', 'AI');

        const { count: maxionInOthers } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('company', 'Maxion Research')
            .eq('industry', 'Others');

        console.log(`  Outlier AI jobs in AI category: ${outlierCount}`);
        console.log(`  Total jobs in AI category: ${totalAICount}`);
        console.log(`  Maxion Research jobs in Others: ${maxionInOthers}`);

        if (outlierCount === totalAICount) {
            console.log('\n✅ SUCCESS! AI category now contains ONLY Outlier AI jobs!');
        } else {
            console.log('\n⚠️  Warning: AI category still contains non-Outlier AI jobs');

            // Show what else is in AI
            const { data: otherAI } = await supabase
                .from('jobs')
                .select('company, industry')
                .eq('industry', 'AI')
                .neq('company', 'Outlier AI')
                .limit(10);

            if (otherAI && otherAI.length > 0) {
                console.log('\nOther companies in AI category:');
                const companies = [...new Set(otherAI.map(j => j.company))];
                companies.forEach(c => console.log(`  - ${c}`));
            }
        }

    } catch (err) {
        console.error('❌ Fatal error:', err);
    }
}

fixAICategory();
