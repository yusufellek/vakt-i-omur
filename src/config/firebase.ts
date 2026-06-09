import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBOTYqyQr7MxEPRCzEkDv7VXVrccq8Necw',
  authDomain: 'vakt-i-omur.firebaseapp.com',
  projectId: 'vakt-i-omur',
  storageBucket: 'vakt-i-omur.firebasestorage.app',
  messagingSenderId: '879330572059',
  appId: '1:879330572059:web:edc072966ceb8408d245be',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
