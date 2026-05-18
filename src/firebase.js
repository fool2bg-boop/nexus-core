import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCsy7JxZDLP-g8xOmB010-ffkmZMwzrytM",
  authDomain: "nexus-core-f9c7c.firebaseapp.com",
  projectId: "nexus-core-f9c7c",
  storageBucket: "nexus-core-f9c7c.firebasestorage.app",
  messagingSenderId: "111580478509",
  appId: "1:111580478509:web:fd5436bdf9b3405a1d4ca4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();