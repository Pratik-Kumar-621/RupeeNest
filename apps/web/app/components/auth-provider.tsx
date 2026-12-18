"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/libs/firebase";
import { fetchCurrentUser, resetCurrentUser } from "@/store/actions/user.actions";
import { useAppDispatch } from "@/store/hooks";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function getGoogleSignInErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  if (code === "auth/popup-closed-by-user") {
    return "The sign-in window was closed before you finished.";
  }
  if (code === "auth/popup-blocked") {
    return "Your browser blocked the sign-in window. Allow pop-ups and try again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This website is not authorized for sign-in. Add its domain in Firebase Authentication settings.";
  }
  return "We couldn’t sign you in. Please try again.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const loadedFirebaseUid = useRef<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setLoading(false);
        if (!nextUser) {
          loadedFirebaseUid.current = null;
          dispatch(resetCurrentUser());
          return;
        }
        if (loadedFirebaseUid.current !== nextUser.uid) {
          loadedFirebaseUid.current = nextUser.uid;
          void dispatch(fetchCurrentUser());
        }
      },
      () => {
        setUser(null);
        setLoading(false);
        loadedFirebaseUid.current = null;
        dispatch(resetCurrentUser());
      },
    );
  }, [dispatch]);

  const signInWithGoogle = useCallback(async () => {
    googleProvider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signInWithGoogle, signOut }),
    [user, loading, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
