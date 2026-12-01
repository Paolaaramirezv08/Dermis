import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCuu4a8KtbJNJvP-Fpo3osaHWjhs8lxIgA",
  authDomain: "dermis-d50bb.firebaseapp.com",
  projectId: "dermis-d50bb",
  storageBucket: "dermis-d50bb.firebasestorage.app",
  messagingSenderId: "294425052312",
  appId: "1:294425052312:web:70921bf74fbfac523a3ced",
  measurementId: "G-BSLY0C6YRX"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
