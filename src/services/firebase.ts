import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDDJB13qrO2TcwVhdNdQd3x_WpWZT38j1E",
  authDomain: "partagefichier-70b3b.firebaseapp.com",
  projectId: "partagefichier-70b3b",
  storageBucket: "partagefichier-70b3b.firebasestorage.app",
  messagingSenderId: "319138517435",
  appId: "1:319138517435:web:9d1154a4303fa07ce1f49e",
  measurementId: "G-30VD03ZKN9"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;