import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";


const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "orqiva-ai-58b84.firebaseapp.com",
  projectId: "orqiva-ai-58b84",
  storageBucket: "orqiva-ai-58b84.firebasestorage.app",
  messagingSenderId: "246114022726",
  appId: "1:246114022726:web:80d84a0c4bea5291d8e147"
};

// getAuth() throws "auth/invalid-api-key" at import time when the key is missing,
// which would crash the whole app into a blank page. Keep the UI bootable and let
// the login button report the problem instead.
let auth = null
try {
  if (!firebaseConfig.apiKey) {
    throw new Error("VITE_FIREBASE_API_KEY is not set in frontend/.env")
  }
  auth = getAuth(initializeApp(firebaseConfig))
} catch (error) {
  console.warn("Firebase auth disabled:", error.message)
}

export { auth }

export const googleProvider = new GoogleAuthProvider()
