require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || 'https://tfbjiyknoagcxjzeoqzw.supabase.co';
// Fallback key from api/suggestions.js
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmYmppeWtub2FnY3hqemVvcXp3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyNTM5MzQsImV4cCI6MjA4MDgyOTkzNH0.Mm200p-HjpEgZWLMxI684xmhbCIWcxtcNlVCdkQ3KGk';

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkBlogs() {
    console.log('🔍 Checking blog_posts table...');

    // 1. Check Count
    const { count, error: countError } = await supabase
        .from('blog_posts')
        .select('*', { count: 'exact', head: true });

    if (countError) {
        console.error('❌ Error checking count:', countError.message);
        if (countError.code === '42P01') {
            console.error('   👉 The table "blog_posts" does not exist!');
        }
        return;
    }

    console.log(`✅ Total Blog Posts in DB: ${count}`);

    if (count === 0) {
        console.warn('⚠️  The table is empty. Suggestions will NOT work until you import data.');
        return;
    }

    // 2. Test Search (Autocomplete)
    const searchTerm = 'career'; // Common term
    const { data, error: searchError } = await supabase
        .from('blog_posts')
        .select('title')
        .ilike('title', `%${searchTerm}%`)
        .limit(5);

    if (searchError) {
        console.error('❌ Error testing search:', searchError.message);
    } else {
        console.log(`✅ Test Search for "${searchTerm}": Found ${data.length} results`);
        if (data.length > 0) {
            console.log('   Sample:', data[0].title);
        } else {
            console.log('   (No matches found for "career", try a different term)');
        }
    }
}

checkBlogs();
