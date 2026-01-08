// Company to category mapping
const companyToCategory = {
    'Outlier AI': 'AI',
    'Verizon': 'IT services',
    'SPECTRUM': 'IT services',
    'Yale New Haven Health': 'Healthcare',
    'Christus Health': 'Healthcare',
    'MetroHealth': 'Healthcare',
    'Amrize': 'Manufacturing & production',
    'Medzoomer': 'Supply chain',
    'Skillit': 'Infrastructure',
    'Kornferry Honeywell': 'Consulting',
    'GBS UK': 'Education',
    'Gedu Global': 'Education',
    'Gedu Services': 'Education',
    'Maxion Research': 'Others'
};

/**
 * Categorize a job based on its title and company
 * @param {string} title - Job title
 * @param {string} company - Company name
 * @returns {string} - Category name or 'Others'
 */
function categorizeJob(title, company) {
    // 1. Priority: Direct company mapping
    if (company && companyToCategory[company]) {
        return companyToCategory[company];
    }

    if (!title) return 'Others';

    const lowerTitle = title.toLowerCase();

    // 2. Secondary: Keywords in title (fallback)
    // Note: This is rarely used now that we have company mapping
    if (lowerTitle.includes('ai ') || lowerTitle.includes(' ai') ||
        lowerTitle.includes('prompt') || lowerTitle.includes('generative') ||
        lowerTitle.includes('machine learning') || lowerTitle.includes('data scientist')) {
        return 'AI';
    }

    if (lowerTitle.includes('nurse') || lowerTitle.includes('doctor') ||
        lowerTitle.includes('medical') || lowerTitle.includes('healthcare')) {
        return 'Healthcare';
    }

    if (lowerTitle.includes('teacher') || lowerTitle.includes('professor') ||
        lowerTitle.includes('education') || lowerTitle.includes('instructor')) {
        return 'Education';
    }

    // Default
    return 'Others';
}

module.exports = { categorizeJob, companyToCategory };
