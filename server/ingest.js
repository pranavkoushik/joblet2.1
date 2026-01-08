const fetch = require('node-fetch');
const xml2js = require('xml2js');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });
const { supabase } = require('./supabase');
const { categorizeJob } = require('./categorize');

const XML_URLS = [
    'https://joveo-e30ca98e.s3-accelerate.amazonaws.com/6072781b/80b07119-aab8-48e0-9606-d04b031cb0cb.xml',
    'https://joveo-e30ca98e.s3-accelerate.amazonaws.com/79cb5fa2.xml',
    'https://joveo-e30ca98e.s3-accelerate.amazonaws.com/b1360088.xml'
];

async function ingestJobs() {
    console.log('🚀 Starting Job Ingestion (Robust Mode)...');

    try {
        // 0. Pre-flight Check: Connection & Permissions
        console.log('Testing Supabase Connection...');
        const { error: testError } = await supabase.from('jobs').select('id').limit(1);
        if (testError) {
            console.error('❌ Connection Failed:', JSON.stringify(testError, null, 2));
            console.error('Check your SUPABASE_URL and KEYS in .env. Ensure RLS allows writes or use Service Role Key.');
            return;
        }
        console.log('✅ Connection Successful.');

        // 1. Fetch and Parse ALL XML Feeds
        let allJobs = [];

        for (let i = 0; i < XML_URLS.length; i++) {
            const feedUrl = XML_URLS[i];
            console.log(`\n[Feed ${i + 1}/${XML_URLS.length}] Fetching: ${feedUrl}`);

            try {
                const response = await fetch(feedUrl);
                if (!response.ok) {
                    console.error(`❌ Failed to fetch feed ${i + 1}: ${response.status}`);
                    continue;
                }
                const text = await response.text();

                console.log(`[Feed ${i + 1}/${XML_URLS.length}] Parsing XML...`);
                const parser = new xml2js.Parser({ explicitArray: false });
                const result = await parser.parseStringPromise(text);

                const jobs = Array.isArray(result.source?.job) ? result.source.job :
                    (Array.isArray(result.jobs?.job) ? result.jobs.job : []);

                console.log(`[Feed ${i + 1}/${XML_URLS.length}] Found ${jobs.length} jobs`);
                allJobs = allJobs.concat(jobs);
            } catch (error) {
                console.error(`❌ Error processing feed ${i + 1}:`, error.message);
            }
        }

        console.log(`\n📊 Total jobs from all feeds: ${allJobs.length}`);

        if (allJobs.length === 0) {
            console.log('No jobs found in any XML feed.');
            return;
        }

        // 2. Process All Jobs (Upsert handles duplicates automatically)
        const batchSize = 50;
        let batch = [];
        let totalProcessed = 0;
        let successCount = 0;
        let errorCount = 0;

        for (const [index, rawJob] of allJobs.entries()) {

            // Safety: Ensure ID 
            const id = rawJob.referencenumber ? String(rawJob.referencenumber) :
                (rawJob.id ? String(rawJob.id) : `job-${index}`);

            // Salary Parsing (Strict)
            let salaryMin = null, salaryMax = null;
            if (rawJob.salary) {
                const salaryStr = String(rawJob.salary);
                // "151-expVer-1-expVer-1388" - likely garbage ref IDs
                if (!salaryStr.includes('expVer') && !salaryStr.includes('reference')) {
                    const cleaned = salaryStr.replace(/,/g, '').replace(/[^\d\s\-.]/g, '');
                    const match = cleaned.match(/\b\d{3,}\b/g);

                    if (match && match.length > 0) {
                        const val1 = parseFloat(match[0]);
                        if (Number.isFinite(val1)) {
                            salaryMin = val1;
                            if (match.length > 1) {
                                const val2 = parseFloat(match[1]);
                                if (Number.isFinite(val2)) salaryMax = val2;
                                else salaryMax = salaryMin;
                            } else {
                                salaryMax = salaryMin;
                            }
                        }
                    }
                }
            }

            // Valid Date Parsing
            let jobDate = new Date();
            if (rawJob.date) {
                const parsed = new Date(rawJob.date);
                if (!isNaN(parsed.getTime())) jobDate = parsed;
            }

            const jobData = {
                id: id,
                title: String(rawJob.title || 'No Title').substring(0, 255),
                company: String(rawJob.company || 'Unknown'),
                location: String([rawJob.city, rawJob.state, rawJob.country].filter(Boolean).join(', ') || 'Remote'),
                description: String(rawJob.description || ''),
                url: String(rawJob.url || ''),
                date: jobDate,
                salaryMin: salaryMin,
                salaryMax: salaryMax,
                jobType: rawJob.jobtype ? String(rawJob.jobtype) : null,
                industry: categorizeJob(rawJob.title, rawJob.company), // Auto-categorize based on title and company
                remote: Boolean(String(rawJob.jobtype || '').toLowerCase().includes('remote') || String(rawJob.city || '').toLowerCase().includes('remote')),
                sourceRef: rawJob.referencenumber ? String(rawJob.referencenumber) : null,
                updatedAt: new Date()
            };

            batch.push(jobData);
            totalProcessed++;

            if (batch.length >= batchSize) {
                const { error } = await supabase.from('jobs').upsert(batch, { onConflict: 'id' });

                if (error) {
                    errorCount += batch.length;
                    // Log first error
                    console.error(`❌ Batch Error (at ${totalProcessed}):`);
                    console.error(JSON.stringify(error, null, 2));
                } else {
                    successCount += batch.length;
                    // Minimal progress log to avoid spam
                    if (totalProcessed % 500 === 0) {
                        console.log(`✅ Processed: ${totalProcessed} | Success: ${successCount} | Errors: ${errorCount}`);
                    }
                }

                batch = [];
            }
        }

        if (batch.length > 0) {
            const { error } = await supabase.from('jobs').upsert(batch, { onConflict: 'id' });
            if (error) {
                errorCount += batch.length;
                console.error('\n❌ Final Batch Error:', JSON.stringify(error, null, 2));
            } else {
                successCount += batch.length;
            }
        }

        console.log(`\n\n🎉 Ingestion Finished!`);
        console.log(`Total Scanned: ${totalProcessed}`);
        console.log(`Successfully Upserted: ${successCount}`);
        console.log(`Failed: ${errorCount}`);

    } catch (error) {
        console.error('\n❌ Fatal Ingestion Script Error:', error);
    }
}

if (require.main === module) {
    ingestJobs();
}

module.exports = { ingestJobs };
