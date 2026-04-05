import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAIVHFXYxzaR5HUPTuRCKHXVvBfbolbm-A",
  authDomain: "momentum-engineeringyay.firebaseapp.com",
  projectId: "momentum-engineeringyay",
  storageBucket: "momentum-engineeringyay.firebasestorage.app",
  messagingSenderId: "420337904855",
  appId: "1:420337904855:web:ec538563e1538e77601492"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export { db, auth, provider };