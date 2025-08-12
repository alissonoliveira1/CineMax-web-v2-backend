// firebaseAdmin.ts
import * as admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

const projectId = process.env.PROJECT_ID;
const clientEmail = process.env.CLIENT_EMAIL;
const privateKey = process.env.PRIVATE_KEY?.replace(/\\n/g, '\n');
console.log('PROJECT_ID:', projectId);
console.log('CLIENT_EMAIL:', clientEmail);
console.log('PRIVATE_KEY starts with:', privateKey?.slice(0, 20));
if (!projectId || !clientEmail || !privateKey) {
  console.log('PROJECT_ID:', projectId);
console.log('CLIENT_EMAIL:', clientEmail);
console.log('PRIVATE_KEY starts with:', privateKey?.slice(0, 20));
  throw new Error('Missing Firebase service account environment variables.');
  
}

admin.initializeApp({
  credential: admin.credential.cert({
    projectId,
    clientEmail,
    privateKey,
  }),
});

export const authAdmin = admin.auth();
