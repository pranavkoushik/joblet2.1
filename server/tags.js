/**
 * Job Tagging System
 * Generates relevant tags for jobs based on category, title, and attributes
 */

const categoryTags = {
    "AI": [
        "Artificial Intelligence",
        "Machine Learning",
        "Deep Learning",
        "Data Science",
        "Neural Networks",
        "NLP",
        "Computer Vision",
        "AI/ML"
    ],

    "IT services": [
        "Software Development",
        "Web Development",
        "Mobile Development",
        "Cloud Computing",
        "DevOps",
        "Database",
        "IT Support",
        "Quality Assurance",
        "Cybersecurity",
        "Network"
    ],

    "Healthcare": [
        "Medical",
        "Nursing",
        "Clinical",
        "Patient Care",
        "Healthcare Services",
        "Pharmacy",
        "Dental"
    ],

    "Manufacturing & production": [
        "Manufacturing",
        "Production",
        "Quality Control",
        "Industrial",
        "Engineering",
        "Operations"
    ],

    "Supply chain": [
        "Logistics",
        "Supply Chain",
        "Procurement",
        "Warehouse",
        "Distribution",
        "Operations"
    ],

    "Infrastructure": [
        "Construction",
        "Civil Engineering",
        "Architecture",
        "Facilities",
        "Project Management"
    ],

    "Transport": [
        "Transportation",
        "Logistics",
        "Delivery",
        "Fleet Management",
        "Aviation"
    ],

    "Real Estate": [
        "Real Estate",
        "Property Management",
        "Leasing",
        "Commercial",
        "Residential"
    ],

    "Finance & accounting": [
        "Finance",
        "Accounting",
        "Banking",
        "Investment",
        "Audit",
        "Tax",
        "Financial Services"
    ],

    "Consulting": [
        "Consulting",
        "Strategy",
        "Business Advisory",
        "Management",
        "HR"
    ],

    "Sales & Marketing": [
        "Sales",
        "Marketing",
        "Digital Marketing",
        "Business Development",
        "Customer Success",
        "SEO",
        "Social Media"
    ],

    "Hospitality": [
        "Hospitality",
        "Food Service",
        "Hotel",
        "Restaurant",
        "Tourism",
        "Customer Service"
    ],

    "Media, Entertainment": [
        "Content Creation",
        "Editorial",
        "Writing",
        "Creative",
        "Media",
        "Entertainment",
        "Design"
    ],

    "Education": [
        "Education",
        "Teaching",
        "Training",
        "Academic",
        "Research"
    ],

    "Others": [
        "General"
    ]
};

// Experience level tags
const experienceTags = {
    entry: ["Entry Level", "Junior", "Graduate", "Trainee"],
    mid: ["Mid Level", "Experienced", "Professional"],
    senior: ["Senior", "Lead", "Principal", "Expert"],
    management: ["Manager", "Director", "Head", "VP", "Executive"]
};

// Work arrangement tags
const workTags = {
    remote: ["Remote", "Work from Home", "WFH", "Distributed"],
    hybrid: ["Hybrid", "Flexible"],
    onsite: ["On-site", "In-office", "Office-based"]
};

// Employment type tags
const employmentTags = {
    fulltime: ["Full-time", "Permanent", "FTE"],
    parttime: ["Part-time", "Flexible Hours"],
    contract: ["Contract", "Temporary", "Freelance"],
    internship: ["Internship", "Intern", "Co-op"]
};

/**
 * Generate tags for a job
 * @param {Object} job - Job object with title, category, jobType, remote, etc.
 * @returns {Array<string>} - Array of relevant tags
 */
function generateJobTags(job) {
    const tags = new Set();

    // 1. Add category-based tags
    const category = job.industry || job.category || 'Others';
    const catTags = categoryTags[category] || categoryTags['Others'];
    catTags.forEach(tag => tags.add(tag));

    // 2. Add experience level tags based on title
    const lowerTitle = (job.title || '').toLowerCase();

    if (lowerTitle.includes('intern') || lowerTitle.includes('trainee') ||
        lowerTitle.includes('graduate') || lowerTitle.includes('entry')) {
        experienceTags.entry.forEach(tag => tags.add(tag));
    } else if (lowerTitle.includes('senior') || lowerTitle.includes('lead') ||
        lowerTitle.includes('principal') || lowerTitle.includes('expert')) {
        experienceTags.senior.forEach(tag => tags.add(tag));
    } else if (lowerTitle.includes('manager') || lowerTitle.includes('director') ||
        lowerTitle.includes('head') || lowerTitle.includes('vp') ||
        lowerTitle.includes('chief')) {
        experienceTags.management.forEach(tag => tags.add(tag));
    } else if (lowerTitle.includes('junior')) {
        experienceTags.entry.forEach(tag => tags.add(tag));
    } else {
        experienceTags.mid.forEach(tag => tags.add(tag));
    }

    // 3. Add work arrangement tags
    if (job.remote || lowerTitle.includes('remote')) {
        workTags.remote.forEach(tag => tags.add(tag));
    } else if (lowerTitle.includes('hybrid')) {
        workTags.hybrid.forEach(tag => tags.add(tag));
    } else {
        workTags.onsite.forEach(tag => tags.add(tag));
    }

    // 4. Add employment type tags
    const jobType = (job.jobType || '').toLowerCase();
    if (lowerTitle.includes('intern') || jobType.includes('intern')) {
        employmentTags.internship.forEach(tag => tags.add(tag));
    } else if (jobType.includes('contract') || jobType.includes('freelance') ||
        lowerTitle.includes('contract') || lowerTitle.includes('freelance')) {
        employmentTags.contract.forEach(tag => tags.add(tag));
    } else if (jobType.includes('part') || lowerTitle.includes('part-time')) {
        employmentTags.parttime.forEach(tag => tags.add(tag));
    } else {
        employmentTags.fulltime.forEach(tag => tags.add(tag));
    }

    // 5. Add specific skill/role tags from title
    const skillKeywords = [
        'engineer', 'developer', 'designer', 'analyst', 'specialist',
        'coordinator', 'assistant', 'associate', 'consultant', 'architect',
        'administrator', 'technician', 'scientist', 'researcher', 'writer',
        'editor', 'reviewer', 'tester', 'qa', 'support', 'sales', 'marketing'
    ];

    skillKeywords.forEach(keyword => {
        if (lowerTitle.includes(keyword)) {
            // Capitalize first letter
            tags.add(keyword.charAt(0).toUpperCase() + keyword.slice(1));
        }
    });

    // 6. Add location-based tags if available
    if (job.location) {
        const location = job.location.toLowerCase();
        if (location.includes('usa') || location.includes('united states')) {
            tags.add('USA');
        }
        if (location.includes('uk') || location.includes('united kingdom')) {
            tags.add('UK');
        }
        if (location.includes('canada')) {
            tags.add('Canada');
        }
        if (location.includes('europe')) {
            tags.add('Europe');
        }
        if (location.includes('asia')) {
            tags.add('Asia');
        }
    }

    // Convert Set to Array and limit to top 8 most relevant tags
    return Array.from(tags).slice(0, 8);
}

/**
 * Get filter-friendly tags (for creating filter options)
 * @param {Array<Object>} jobs - Array of jobs
 * @returns {Object} - Object with tag categories and their counts
 */
function getFilterTags(jobs) {
    const tagCounts = {};

    jobs.forEach(job => {
        const tags = generateJobTags(job);
        tags.forEach(tag => {
            tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
    });

    // Sort by count
    const sortedTags = Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([tag, count]) => ({ tag, count }));

    return sortedTags;
}

module.exports = { generateJobTags, getFilterTags, categoryTags };
