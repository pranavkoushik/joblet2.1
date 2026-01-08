const admin = require('firebase-admin');
const dotenv = require('dotenv');

dotenv.config();

// Initialize Firebase Admin
// Checks for service account in environment variables
let serviceAccount;

try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    }
} catch (error) {
    console.error('⚠️ Error parsing FIREBASE_SERVICE_ACCOUNT env var:', error.message);
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        console.error('Value starts with:', process.env.FIREBASE_SERVICE_ACCOUNT.substring(0, 20));
    }
}

if (!admin.apps.length) {
    if (serviceAccount) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        console.log('✅ Firebase Admin Initialized');
    } else {
        console.warn('⚠️ No valid service account found. Firestore operations may fail.');
        // Attempt default init for some environments (like GCP)
        admin.initializeApp();
    }
}

const db = admin.firestore();

module.exports = { db, admin };
