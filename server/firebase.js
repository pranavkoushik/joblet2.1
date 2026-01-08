const admin = require('firebase-admin');
const dotenv = require('dotenv');

const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

// Initialize Firebase Admin
// Checks for service account in environment variables or a local file
let serviceAccount;

try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        if (serviceAccount.private_key) {
            serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
        }
    } else {
        // Fallback to local file for development
        serviceAccount = require('./serviceAccountKey.json');
    }
} catch (error) {
    console.warn('⚠️ No service account found. Firebase features will fail unless authenticated.');
    console.warn('Please add serviceAccountKey.json to the server folder or set FIREBASE_SERVICE_ACCOUNT env var.');
}

if (serviceAccount) {
    console.log('Service Account Loaded. Keys:', Object.keys(serviceAccount));
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id
    });
    console.log('✅ Firebase Admin Initialized with Project ID:', serviceAccount.project_id);
    console.log('✅ Firebase Admin Initialized');
}

const db = admin.firestore();

module.exports = { db, admin };
