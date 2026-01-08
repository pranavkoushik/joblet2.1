-- Create featured_jobs table with the same structure as jobs table
CREATE TABLE IF NOT EXISTS featured_jobs (
    LIKE jobs INCLUDING ALL
);

-- Or if the above doesn't work, create it manually:
-- CREATE TABLE IF NOT EXISTS featured_jobs AS 
-- SELECT * FROM jobs WHERE 1=0;
