const { supabase } = require('../server/supabase');

async function fixSpectrumJobs() {
    console.log('🔧 Fixing SPECTRUM job categorization...\n');

    try {
        // Update ALL SPECTRUM jobs to IT services
        const { data, error } = await supabase
            .from('jobs')
            .update({ industry: 'IT services' })
            .ilike('company', 'SPECTRUM');

        if (error) {
            console.error('❌ Error:', error);
            return;
        }

        console.log('✅ Successfully updated all SPECTRUM jobs to "IT services"');

        // Verify the fix
        const { count: aiCount } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('industry', 'AI')
            .ilike('company', 'SPECTRUM');

        const { count: itCount } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true })
            .eq('industry', 'IT services')
            .ilike('company', 'SPECTRUM');

        console.log(`\nVerification:`);
        console.log(`  SPECTRUM jobs in AI category: ${aiCount}`);
        console.log(`  SPECTRUM jobs in IT services category: ${itCount}`);

    } catch (err) {
        console.error('❌ Fatal error:', err);
    }
}

fixSpectrumJobs();
