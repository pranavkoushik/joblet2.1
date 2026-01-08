/**
 * Supabase Connection Test Script
 * 
 * This script verifies your Supabase configuration is working correctly
 * 
 * Usage:
 * node scripts/test-supabase-connection.js
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });
dotenv.config({ path: path.join(__dirname, '../.env') });

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
    console.log(`${color}${message}${colors.reset}`);
}

async function testSupabaseConnection() {
    log('\n' + '='.repeat(60), colors.cyan);
    log('  SUPABASE CONNECTION TEST', colors.cyan);
    log('='.repeat(60) + '\n', colors.cyan);

    // Check environment variables
    log('1. Checking Environment Variables...', colors.blue);

    const requiredVars = {
        'SUPABASE_URL': process.env.SUPABASE_URL,
        'SUPABASE_ANON_KEY': process.env.SUPABASE_ANON_KEY,
        'SUPABASE_SERVICE_ROLE_KEY': process.env.SUPABASE_SERVICE_ROLE_KEY,
    };

    let allVarsPresent = true;
    for (const [key, value] of Object.entries(requiredVars)) {
        if (value && value !== 'your_service_role_key_here') {
            log(`   ✓ ${key}: ${value.substring(0, 20)}...`, colors.green);
        } else {
            log(`   ✗ ${key}: Missing or not set`, colors.red);
            allVarsPresent = false;
        }
    }

    if (!allVarsPresent) {
        log('\n❌ Some environment variables are missing!', colors.red);
        log('Please check your .env file\n', colors.yellow);
        process.exit(1);
    }

    log('\n2. Testing Supabase Connection...', colors.blue);

    try {
        // Create Supabase client with service role
        const supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_SERVICE_ROLE_KEY
        );

        // Test 1: Check if we can connect
        log('   Testing database connection...', colors.yellow);
        const { data: healthCheck, error: healthError } = await supabase
            .from('_supabase_migrations')
            .select('*')
            .limit(1);

        if (healthError && healthError.code !== 'PGRST116') {
            // PGRST116 means table doesn't exist, which is fine
            if (healthError.code !== '42P01') {
                throw healthError;
            }
        }

        log('   ✓ Successfully connected to Supabase!', colors.green);

        // Test 2: List tables
        log('\n3. Checking Database Tables...', colors.blue);

        const { data: tables, error: tablesError } = await supabase
            .rpc('get_tables')
            .catch(() => ({ data: null, error: null }));

        // Try to query some expected tables
        const expectedTables = ['users', 'blog_posts', 'jobs', 'companies'];
        const tableStatus = [];

        for (const tableName of expectedTables) {
            const { error } = await supabase
                .from(tableName)
                .select('*')
                .limit(1);

            if (error) {
                if (error.code === '42P01') {
                    tableStatus.push({ name: tableName, exists: false });
                } else if (error.code === 'PGRST116') {
                    tableStatus.push({ name: tableName, exists: true, empty: true });
                } else {
                    tableStatus.push({ name: tableName, exists: true, error: error.message });
                }
            } else {
                tableStatus.push({ name: tableName, exists: true, empty: false });
            }
        }

        log('\n   Table Status:', colors.cyan);
        tableStatus.forEach(({ name, exists, empty, error }) => {
            if (!exists) {
                log(`   ⚠ ${name}: Not found (run schema.sql)`, colors.yellow);
            } else if (empty) {
                log(`   ✓ ${name}: Exists (empty)`, colors.green);
            } else if (error) {
                log(`   ⚠ ${name}: ${error}`, colors.yellow);
            } else {
                log(`   ✓ ${name}: Exists (has data)`, colors.green);
            }
        });

        // Test 3: Check RLS status
        log('\n4. Checking Row Level Security (RLS)...', colors.blue);
        log('   ℹ RLS policies should be configured in Supabase Dashboard', colors.cyan);

        // Summary
        log('\n' + '='.repeat(60), colors.cyan);
        log('  TEST SUMMARY', colors.cyan);
        log('='.repeat(60), colors.cyan);

        const missingTables = tableStatus.filter(t => !t.exists);

        if (missingTables.length === 0) {
            log('\n✅ All checks passed!', colors.green);
            log('   Your Supabase connection is working correctly.\n', colors.green);
        } else {
            log('\n⚠️  Connection works, but some tables are missing:', colors.yellow);
            log('   Run database/schema.sql in Supabase SQL Editor\n', colors.yellow);
        }

        log('Next Steps:', colors.blue);
        if (missingTables.length > 0) {
            log('  1. Run database/schema.sql in Supabase SQL Editor', colors.cyan);
            log('  2. Run node scripts/import-blogs.js to import blog data', colors.cyan);
        } else {
            log('  1. Run node scripts/import-blogs.js to import blog data', colors.cyan);
            log('  2. Start building your application!', colors.cyan);
        }

        log('');

    } catch (error) {
        log('\n❌ Connection test failed!', colors.red);
        log(`Error: ${error.message}\n`, colors.red);

        if (error.message.includes('Invalid API key')) {
            log('Tip: Check that your SUPABASE_SERVICE_KEY is correct', colors.yellow);
        } else if (error.message.includes('fetch')) {
            log('Tip: Check your SUPABASE_URL is correct', colors.yellow);
        }

        process.exit(1);
    }
}

// Run the test
testSupabaseConnection()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('Fatal error:', error);
        process.exit(1);
    });
