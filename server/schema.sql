-- Create the jobs table
CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,                       -- Matching the XML 'ref' or generated ID
    title TEXT NOT NULL,
    company TEXT,                              -- Storing company name directly (or JSON if complex)
    location TEXT,
    description TEXT,
    url TEXT,
    image TEXT,                                -- URL to company logo/image
    "date" TIMESTAMP WITH TIME ZONE,           -- Standardized date field
    "salaryMin" NUMERIC,
    "salaryMax" NUMERIC,
    currency TEXT DEFAULT 'USD',
    "remote" BOOLEAN DEFAULT false,
    "jobType" TEXT,                            -- Full-time, Contract, etc.
    "experienceLevel" TEXT,
    industry TEXT,
    
    -- Original Source Fields (for full fidelity)
    "sourceRef" TEXT,                          -- Original reference ID if different
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Search Vector (Optional, for full text search later)
    search_vector tsvector
);

-- Index for Pagination (Cursor based on createdAt)
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs ("createdAt" DESC);

-- Index for simple filtering
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs (location);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs (company);
