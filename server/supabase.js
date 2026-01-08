const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

// Credentials from src/lib/supabase.ts
const supabaseUrl = process.env.SUPABASE_URL || 'https://tfbjiyknoagcxjzeoqzw.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmYmppeWtub2FnY3hqemVvcXp3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyNTM5MzQsImV4cCI6MjA4MDgyOTkzNH0.Mm200p-HjpEgZWLMxI684xmhbCIWcxtcNlVCdkQ3KGk';

if (!supabaseUrl || !supabaseKey) {
    console.warn('⚠️  Supabase credentials missing.');
}

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = { supabase };
