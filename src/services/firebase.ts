/* eslint-disable @typescript-eslint/no-unused-vars */
// Import the functions you need from the SDKs you need
import { getAnalytics } from "firebase/analytics";
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDDJB13qrO2TcwVhdNdQd3x_WpWZT38j1E",
  authDomain: "partagefichier-70b3b.firebaseapp.com",
  projectId: "partagefichier-70b3b",
  storageBucket: "partagefichier-70b3b.firebasestorage.app",
  messagingSenderId: "319138517435",
  appId: "1:319138517435:web:9d1154a4303fa07ce1f49e",
  measurementId: "G-30VD03ZKN9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);