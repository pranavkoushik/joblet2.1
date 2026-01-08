
const admin = require('firebase-admin');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

// 1. Initialize Firebase Admin
// We need the service account from env
const serviceAccountStr = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!serviceAccountStr) {
    console.error('❌ Error: FIREBASE_SERVICE_ACCOUNT is missing in .env');
    process.exit(1);
}

try {
    const serviceAccount = JSON.parse(serviceAccountStr);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
} catch (e) {
    console.error('❌ Error parsing FIREBASE_SERVICE_ACCOUNT:', e.message);
    process.exit(1);
}

// 2. Initialize Supabase
// Use Service Role Key if available (preferred for admin tasks), otherwise Anon Key
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Error: Supabase credentials missing.');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function syncUsers() {
    console.log('🚀 Starting sync: Firebase Auth -> Supabase Users...');

    try {
        let nextPageToken;
        let count = 0;
        let errors = 0;

        // Loop through all users in Firebase (batches of 1000)
        do {
            const listUsersResult = await admin.auth().listUsers(1000, nextPageToken);

            for (const user of listUsersResult.users) {
                process.stdout.write(`\rProcessing: ${user.email} ... `);

                // Prepare Supabase Data
                const firstName = user.displayName ? user.displayName.split(' ')[0] : 'User';
                const lastName = user.displayName && user.displayName.includes(' ') ? user.displayName.split(' ').slice(1).join(' ') : '';

                const payload = {
                    firebase_uid: user.uid,
                    email: user.email,
                    username: user.email ? user.email.split('@')[0] : `user_${user.uid.substr(0, 8)}`,
                    first_name: firstName,
                    last_name: lastName,
                    email_verified: user.emailVerified,
                    // Defaulting to applicant if not known. 
                    // (Real role might be in Firestore "users" collection, but we just want Auth sync here)
                    account_type: 'applicant',
                    password_hash: 'firebase_managed',
                    updated_at: new Date().toISOString()
                };

                // Upsert into Supabase
                // We match on firebase_uid OR email to avoid duplicates
                const { data: existing } = await supabase
                    .from('users')
                    .select('user_id')
                    .or(`firebase_uid.eq.${user.uid},email.eq.${user.email}`)
                    .maybeSingle(); // Use maybeSingle to avoid errors if 0 or multiple (though email should be unique)

                if (existing) {
                    // Update
                    const { error } = await supabase
                        .from('users')
                        .update(payload)
                        .eq('user_id', existing.user_id);

                    if (error) {
                        console.log(`❌ Update Failed: ${error.message}`);
                        errors++;
                    }
                } else {
                    // Insert
                    payload.created_at = user.metadata.creationTime || new Date().toISOString();
                    const { error } = await supabase
                        .from('users')
                        .insert([payload]);

                    if (error) {
                        // Check if it's the "column not found" error
                        if (error.message.includes('firebase_uid')) {
                            console.log('\n❌ ERROR: "firebase_uid" column missing in Supabase!');
                            console.log('👉 Please run scripts/add-firebase-uid.sql in Supabase SQL Editor first.');
                            process.exit(1);
                        }
                        console.log(`❌ Insert Failed: ${error.message}`);
                        errors++;
                    }
                }
                count++;
            }

            nextPageToken = listUsersResult.pageToken;
        } while (nextPageToken);

        console.log(`\n\n✨ Sync Complete! Processed ${count} users.`);
        if (errors > 0) console.log(`⚠️ ${errors} errors occurred.`);

    } catch (error) {
        console.error('\n💥 Fatal Error:', error);
    }
}

syncUsers();
