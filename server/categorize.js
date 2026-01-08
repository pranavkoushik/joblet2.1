/**
 * Enhanced Job Categorization System
 * Based on actual job titles in the database
 * Maps job titles to predefined categories using comprehensive keyword matching
 */

const categoryKeywords = {
    "AI": [
        // AI/ML specific
        'ai', 'artificial intelligence', 'machine learning', 'ml engineer', 'deep learning',
        'neural network', 'nlp', 'natural language', 'computer vision', 'data scientist',
        'data science', 'llm', 'generative ai', 'chatgpt', 'tensorflow', 'pytorch',
        'prompt engineer', 'ai training', 'ai model', 'ai safety', 'ai interpretation',
        'ai product', 'model assessor', 'ai evaluation', 'ai content', 'conversational ai',
        'multimodal', 'machine learning evaluation', 'ai annotation', 'ai feedback'
    ],

    "IT services": [
        // Software Development
        'software', 'developer', 'programmer', 'engineer', 'devops', 'full stack',
        'frontend', 'backend', 'web developer', 'mobile developer', 'ios', 'android',
        'react', 'angular', 'vue', 'node', 'java', 'python', 'javascript',
        // IT Support & Infrastructure
        'it support', 'technical support', 'help desk', 'desktop support', 'it monitoring',
        'it research', 'testing assistant', 'sysadmin', 'system administrator',
        // Database & Cloud
        'database administrator', 'dba', 'network', 'cloud', 'aws', 'azure', 'gcp',
        'sql', 'nosql', 'api', 'microservices', 'kubernetes', 'docker', 'ci/cd',
        // QA & Testing
        'qa', 'quality assurance', 'tester', 'testing intern', 'user experience tester',
        // Platform & Infrastructure
        'platform engineering', 'backend support', 'data infrastructure',
        // Security
        'cybersecurity', 'security', 'information security'
    ],

    "Healthcare": [
        'nurse', 'doctor', 'physician', 'medical', 'healthcare', 'hospital',
        'clinical', 'pharmacy', 'pharmacist', 'therapist', 'dental', 'dentist',
        'surgeon', 'radiologist', 'pathologist', 'health', 'patient care',
        'medical assistant', 'caregiver', 'home health', 'nursing', 'health services'
    ],

    "Manufacturing & production": [
        'manufacturing', 'production', 'assembly', 'factory', 'plant',
        'machinist', 'operator', 'technician', 'quality control', 'qc',
        'industrial', 'fabrication', 'welder', 'cnc', 'maintenance',
        'mechanical', 'electrical engineer', 'automation', 'process engineer',
        'production manager', 'warehouse', 'inventory'
    ],

    "Supply chain": [
        'supply chain', 'logistics', 'procurement', 'purchasing', 'buyer',
        'sourcing', 'vendor', 'supplier', 'distribution', 'shipping',
        'freight', 'transportation', 'inventory', 'warehouse', 'fulfillment',
        'operations', 'supply planner', 'demand planner', 'operations associate',
        'operations intern', 'operations coordinator'
    ],

    "Infrastructure": [
        'infrastructure', 'construction', 'civil engineer', 'architect',
        'project manager', 'site', 'building', 'contractor', 'electrician',
        'plumber', 'hvac', 'carpenter', 'mason', 'surveyor', 'foreman',
        'superintendent', 'estimator', 'facilities', 'maintenance'
    ],

    "Transport": [
        'driver', 'truck', 'delivery', 'courier', 'pilot', 'flight',
        'aviation', 'airline', 'transportation', 'transit', 'bus',
        'taxi', 'uber', 'lyft', 'dispatcher', 'fleet', 'automotive',
        'mechanic'
    ],

    "Real Estate": [
        'real estate', 'realtor', 'broker', 'property', 'leasing',
        'property management', 'real estate agent', 'appraiser',
        'mortgage', 'title', 'escrow', 'commercial real estate',
        'residential', 'landlord'
    ],

    "Finance & accounting": [
        'accountant', 'accounting', 'finance', 'financial', 'cpa',
        'bookkeeper', 'auditor', 'tax', 'controller', 'cfo',
        'analyst', 'financial analyst', 'investment', 'banking',
        'banker', 'credit', 'loan', 'payroll', 'accounts payable',
        'accounts receivable', 'treasury', 'compliance', 'risk',
        'payroll manager', 'business analyst'
    ],

    "Consulting": [
        'consultant', 'consulting', 'advisor', 'advisory', 'strategy',
        'management consultant', 'business consultant', 'it consultant',
        'sap', 'oracle', 'erp', 'crm', 'salesforce', 'strategist',
        'brand strategist'
    ],

    "Sales & Marketing": [
        'sales', 'marketing', 'account executive', 'account manager',
        'business development', 'bd', 'sales rep', 'salesperson',
        'marketing manager', 'digital marketing', 'seo', 'sem',
        'social media', 'content', 'copywriter', 'brand', 'advertising',
        'campaign', 'lead generation', 'customer success', 'account director',
        'seo content', 'social media writing'
    ],

    "Hospitality": [
        'hotel', 'hospitality', 'restaurant', 'chef', 'cook',
        'server', 'bartender', 'host', 'hostess', 'front desk',
        'concierge', 'housekeeping', 'food service', 'catering',
        'banquet', 'event', 'tourism', 'travel', 'resort',
        'store supervisor', 'front office'
    ],

    "Media, Entertainment": [
        // Media & Content Creation
        'media', 'entertainment', 'film', 'video', 'production',
        'editor', 'producer', 'director', 'camera', 'photographer',
        'graphic design', 'designer', 'creative', 'artist', 'animator',
        'musician', 'actor', 'writer', 'journalist', 'reporter',
        'broadcast', 'radio', 'tv', 'television', 'gaming', 'game',
        // Content & Editorial
        'content reviewer', 'content quality', 'content operations', 'content strategist',
        'content optimization', 'content governance', 'content categorization',
        'content policy', 'editorial', 'copy editor', 'proofreader',
        'creative writing', 'journalism', 'digital copy', 'factual accuracy',
        'narrative', 'subtitling', 'linguistic', 'language data',
        'text evaluation', 'text reviewing', 'written communications',
        'clarity reviewer', 'prompt evaluation', 'evaluation rubric',
        'online writing', 'research content'
    ],

    "Education": [
        'teacher', 'professor', 'instructor', 'educator', 'tutor',
        'education', 'academic', 'school', 'university', 'college',
        'principal', 'dean', 'counselor', 'librarian', 'teaching',
        'curriculum', 'training', 'trainer', 'learning', 'student',
        'research intern', 'intern'
    ]
};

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

    // 2. Secondary: Keywords in title
    // AI-related jobs get priority in keywords
    if (lowerTitle.includes('ai ') || lowerTitle.includes(' ai') ||
        lowerTitle.includes('prompt') || lowerTitle.includes('generative') ||
        lowerTitle.includes('machine learning') || lowerTitle.includes('data scientist')) {
        return 'AI';
    }

    // Content/Editorial jobs
    if (lowerTitle.includes('content') || lowerTitle.includes('editor') ||
        lowerTitle.includes('writer') || lowerTitle.includes('reviewer') ||
        lowerTitle.includes('proofreader') || lowerTitle.includes('linguistic')) {
        return 'Media, Entertainment';
    }

    // IT Support
    if (lowerTitle.includes('it support') || lowerTitle.includes('technical support') ||
        lowerTitle.includes('help desk') || lowerTitle.includes('desktop support')) {
        return 'IT services';
    }

    // Data roles
    if (lowerTitle.includes('data ') && !lowerTitle.includes('data scientist')) {
        if (lowerTitle.includes('data analyst') || lowerTitle.includes('data entry') ||
            lowerTitle.includes('data annotation') || lowerTitle.includes('database')) {
            return 'IT services';
        }
    }

    // HR/People Operations
    if (lowerTitle.includes('hr ') || lowerTitle.includes('people') ||
        lowerTitle.includes('talent') || lowerTitle.includes('recruitment')) {
        return 'Consulting';
    }

    // Check each category's keywords
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
        for (const keyword of keywords) {
            if (lowerTitle.includes(keyword.toLowerCase())) {
                return category;
            }
        }
    }

    return 'Others';
}

module.exports = { categorizeJob, categoryKeywords, companyToCategory };
