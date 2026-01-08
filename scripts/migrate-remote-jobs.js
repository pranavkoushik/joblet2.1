
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.migration' });

// Project Configurations
const OLD_PROJECT_URL = 'https://tfbjiyknoagcxjzeoqzw.supabase.co';
const NEW_PROJECT_URL = 'https://dbhrbfrtsrxqckqrhgvz.supabase.co';

const OLD_SERVICE_KEY = process.env.OLD_SERVICE_KEY;
const NEW_SERVICE_KEY = process.env.NEW_SERVICE_KEY;

if (!OLD_SERVICE_KEY || !NEW_SERVICE_KEY) {
    console.error('❌ Error: Missing API Keys in .env.migration');
    process.exit(1);
}

const oldClient = createClient(OLD_PROJECT_URL, OLD_SERVICE_KEY);
const newClient = createClient(NEW_PROJECT_URL, NEW_SERVICE_KEY);

const BATCH_SIZE = 1000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function migrateAllJobs() {
    console.log('🚀 Starting ROBUST full migration...');
    const companyId = await getOrCreateCompany();
    if (!companyId) return;

    // Count Total Jobs
    const { count: totalJobs, error: countError } = await oldClient
        .from('jobs')
        .select('*', { count: 'exact', head: true });

    if (countError) {
        console.error('❌ Error counting jobs:', countError.message);
        return;
    }
    console.log(`📊 Total jobs found: ${totalJobs}`);

    let processed = 0;
    let skipped = 0;
    let remapped = 0;

    for (let i = 0; i < totalJobs; i += BATCH_SIZE) {
        // Fetch batch
        const { data: jobs, error: fetchError } = await oldClient
            .from('jobs')
            .select('*')
            .range(i, i + BATCH_SIZE - 1);

        if (fetchError) {
            console.error(`❌ Fetch error (rows ${i}-${i + BATCH_SIZE}):`, fetchError.message);
            skipped += BATCH_SIZE;
            continue;
        }

        if (jobs.length === 0) break;

        // Split into Valid UUIDs vs Invalid (Legacy) IDs
        const validUuidJobs = [];
        const legacyIdJobs = [];

        jobs.forEach(job => {
            const newJob = transformJob(job, companyId);
            if (isValidUUID(job.id)) {
                newJob.job_id = job.id; // Keep ID
                validUuidJobs.push(newJob);
            } else {
                // Omit job_id, let DB generate new UUID
                legacyIdJobs.push(newJob);
            }
        });

        // 1. Process Valid UUIDs (Upsert)
        if (validUuidJobs.length > 0) {
            const { error: upsertError } = await newClient
                .from('jobs')
                .upsert(validUuidJobs, { onConflict: 'job_id' });

            if (upsertError) {
                console.error(`❌ Upsert error (rows ${i}+):`, upsertError.message);
                skipped += validUuidJobs.length;
            } else {
                processed += validUuidJobs.length;
            }
        }

        // 2. Process Legacy IDs (Insert)
        if (legacyIdJobs.length > 0) {
            remapped += legacyIdJobs.length;
            const { error: insertError } = await newClient
                .from('jobs')
                .insert(legacyIdJobs); // Regular insert, generating new IDs

            if (insertError) {
                console.error(`❌ Insert error (legacy IDs, rows ${i}+):`, insertError.message);
                skipped += legacyIdJobs.length;
            } else {
                processed += legacyIdJobs.length;
            }
        }

        // Progress
        const percent = Math.round(((i + jobs.length) / totalJobs) * 100);
        process.stdout.write(`\r✅ Progress: ${percent}% | Processed: ${processed} | Remapped IDs: ${remapped}`);
    }

    console.log('\n\n✨ Migration Complete!');
    console.log(`Summary: ${processed} total success.`);
    console.log(`- Valid UUIDs preserved: ${processed - remapped}`);
    console.log(`- Legacy IDs remapped: ${remapped}`);
    if (skipped > 0) console.log(`❌ Skipped/Failed: ${skipped}`);
}

function transformJob(job, companyId) {
    return {
        company_id: companyId,
        job_title: job.title,
        job_description: job.description,
        job_status: mapStatus(job.status),
        posted_date: job.posted_date || new Date().toISOString(),
        job_location: job.location,
        job_type: job.remote ? 'remote' : 'on-site',
        employment_type: mapEmploymentType(job.type),
        salary_min: job.salary_min,
        salary_max: job.salary_max,
        salary_currency: job.currency || 'USD',
        industry_id: null,
        created_at: job.created_at,
        updated_at: job.updated_at
    };
}

function isValidUUID(id) {
    return typeof id === 'string' && UUID_REGEX.test(id);
}

async function getOrCreateCompany() {
    // Same as before
    const defaultCompany = {
        company_name: 'Migrated Company',
        company_description: 'Placeholder',
        company_website: 'https://example.com'
    };

    const { data: existingCompany } = await newClient
        .from('companies')
        .select('company_id')
        .eq('company_name', defaultCompany.company_name)
        .single();

    if (existingCompany) return existingCompany.company_id;

    const { data: newComp } = await newClient
        .from('companies')
        .insert(defaultCompany)
        .select('company_id')
        .single();
    return newComp ? newComp.company_id : null;
}

function mapStatus(oldStatus) {
    if (!oldStatus) return 'draft';
    const s = oldStatus.toLowerCase();
    if (s === 'open' || s === 'active') return 'active';
    if (s === 'closed') return 'closed';
    return 'draft';
}

function mapEmploymentType(oldType) {
    if (!oldType) return 'full-time';
    const t = oldType.toLowerCase();
    if (t.includes('part')) return 'part-time';
    if (t.includes('contract')) return 'contract';
    if (t.includes('intern')) return 'internship';
    return 'full-time';
}

migrateAllJobs();
