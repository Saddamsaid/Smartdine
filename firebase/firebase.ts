// firebase/firebase.ts
import AsyncStorage from "@react-native-async-storage/async-storage"; // ✅ Import AsyncStorage
import { getAnalytics } from "firebase/analytics";
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC-QoGPkd3GJNFwN7OKcldSFMQ5hzoAB60",
  authDomain: "smartdine-f7a84.firebaseapp.com",
  projectId: "smartdine-f7a84",
  storageBucket: "smartdine-f7a84.firebasestorage.app",
  messagingSenderId: "501173512274",
  appId: "1:501173512274:web:7abe2dda5fd7bb47ed578b",
  measurementId: "G-T6BQHT9EFT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

const auth = getAuth(app);

export { app, AsyncStorage, auth };

