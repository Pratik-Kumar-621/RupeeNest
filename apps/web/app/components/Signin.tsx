"use client";

import { auth, googleProvider } from "@/libs/firebase";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import type { User } from "firebase/auth";
import { useEffect, useState } from "react";

export default function SignIn() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Listen for changes to the user auth state
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error(
        "Sign-in error:",
        error instanceof Error ? error.message : String(error),
      );
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {user ? (
        <>
          <p>Welcome, {user.displayName}!</p>
          <button
            onClick={() => signOut(auth)}
            className="bg-red-500 text-white p-2 rounded"
          >
            Sign Out
          </button>
        </>
      ) : (
        <button
          onClick={handleSignIn}
          className="bg-blue-500 text-white p-2 rounded"
        >
          Sign in with Google
        </button>
      )}
    </div>
  );
}
