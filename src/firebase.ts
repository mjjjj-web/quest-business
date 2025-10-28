
import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCbqVm8LaTBfyw7EkNgPXt6pq7BIJ5ET5M',
  authDomain: 'ankiety-app.firebaseapp.com',
  projectId: 'ankiety-app',
  storageBucket: 'ankiety-app.appspot.com',
  messagingSenderId: '123456789012',
  appId: '1:123456789012:web:abcdef1234567890'
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
