import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: 'AIzaSyB1uBnVFh5HW3uour6LY5EHWM22X6LiTQg',
  authDomain: 'quickbite-food-delivery-2330b.firebaseapp.com',
  projectId: 'quickbite-food-delivery-2330b',
  storageBucket: 'quickbite-food-delivery-2330b.firebasestorage.app',
  messagingSenderId: '805208877371',
  appId: '1:805208877371:web:fd1b02959caa2f9797ef1e',
  measurementId: 'G-9936R20Y2L',
};

let auth;
let db;
let functions;

try {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
  db = getFirestore(app);
  functions = getFunctions(app);
} catch (error) {
  // Expo web can initialize the same app before a hot reload. Reuse instances.
  try {
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    functions = getFunctions(app);
  } catch (fallbackError) {
    console.warn('Firebase initialization error:', fallbackError.message);
  }
}

export { auth, db, functions };
