// firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC76y3ANhfa-DXSupx_qt9acxiEDutDMeE",
  authDomain: "smartdine-5f035.firebaseapp.com",
  databaseURL: "https://smartdine-5f035-default-rtdb.firebaseio.com",
  projectId: "smartdine-5f035",
  storageBucket: "smartdine-5f035.firebasestorage.app",
  messagingSenderId: "1018449392112",
  appId: "1:1018449392112:web:228acbc42a7da5bbb2ed35",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const storage = getStorage(app);
const db = getFirestore(app);

export { app, auth, db, storage };

