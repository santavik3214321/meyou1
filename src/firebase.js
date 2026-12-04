import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, onValue, push, update, remove } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCbq9rNbN3IPOE9jiGeYD8Cja_5qakFvmg",
  authDomain: "our-caf.firebaseapp.com",
  databaseURL: "https://our-caf-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "our-caf",
  storageBucket: "our-caf.firebasestorage.app",
  messagingSenderId: "746854342346",
  appId: "1:746854342346:web:5964827546fde5e9bc9e33"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

// Dedicated root path for Reys 2027 so SV Café stays completely untouched
export const ROOT_PATH = "reys-2027-sv";

export const dbRef = (subPath = "") =>
  ref(db, subPath ? `${ROOT_PATH}/${subPath}` : ROOT_PATH);

export { set, onValue, push, update, remove };

export const PASSWORDS = {
  sv: "44",
  vika: "4",
};
