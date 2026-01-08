const { supabase } = require('./_lib/supabase');

/**
 * GET /api/suggestions
 * Serverless function for job title autocomplete suggestions
 */
module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const { q } = req.query;

    if (!q || q.trim().length < 2) {
        return res.status(200).json({ success: true, data: { suggestions: [] } });
    }

    try {
        // Use ILIKE with wildcards. The pg_trgm index we created will optimize this.
        const { data, error } = await supabase
            .from('jobs')
            .select('title')
            .ilike('title', `%${q}%`)
            .limit(20); // Fetch more to allow for deduplication

        if (error) throw error;

        // Deduplicate titles and take top 5
        const uniqueTitles = [...new Set(data.map(j => j.title))].slice(0, 5);

        res.status(200).json({ success: true, data: { suggestions: uniqueTitles } });
    } catch (error) {
        console.error('Suggestion Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
