// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCAtnHDyFV8ARQ-sxDCx1e48Bg9jL6-2ms",
  authDomain: "reveal-a4376.firebaseapp.com",
  projectId: "reveal-a4376",
  storageBucket: "reveal-a4376.firebasestorage.app",
  messagingSenderId: "108173810608",
  appId: "1:108173810608:web:2a554f398a7d7d030fd475",
  measurementId: "G-S8MNZDTP25"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);

export default app;
