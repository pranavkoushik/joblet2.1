const { supabase } = require('../_lib/supabase');

/**
 * GET /api/jobs/count
 * Get total job count
 */
module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        const { count, error } = await supabase
            .from('jobs')
            .select('*', { count: 'exact', head: true });

        if (error) throw error;

        res.json({
            success: true,
            data: { total: count || 0 }
        });
    } catch (error) {
        console.error('Count Error:', error);
        res.status(500).json({
            success: false,
            error: { message: 'Failed to get job count', details: error.message }
        });
    }
};
