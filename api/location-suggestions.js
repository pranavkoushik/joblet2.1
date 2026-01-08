const { supabase } = require('./_lib/supabase');

/**
 * GET /api/location-suggestions
 * Serverless function for location autocomplete suggestions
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
        // Use ILIKE with wildcards to search for locations
        const { data, error } = await supabase
            .from('jobs')
            .select('location')
            .ilike('location', `%${q}%`)
            .limit(50); // Fetch more to allow for deduplication

        if (error) throw error;

        // Deduplicate locations and take top 10
        const uniqueLocations = [...new Set(data.map(j => j.location).filter(Boolean))].slice(0, 10);

        res.status(200).json({ success: true, data: { suggestions: uniqueLocations } });
    } catch (error) {
        console.error('Location Suggestion Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
