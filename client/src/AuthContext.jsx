import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as authApi from "./api/auth.js";
import { setToken, setUnauthorizedHandler } from "./api/request.js";

const AuthContext = createContext(null);
const sessionKey = "reading-list-session";

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(sessionKey));
    if (typeof session?.token === "string" && session.token && session.user?.id) return session;
  } catch {
    // A missing or unreadable session opens the login page.
  }
  return null;
}

const savedSession = readSession();
setToken(savedSession?.token ?? null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(savedSession);
  const [restoring, setRestoring] = useState(Boolean(savedSession));
  const [notice, setNotice] = useState("");

  const saveSession = useCallback(next => {
    setToken(next?.token ?? null);
    if (next) localStorage.setItem(sessionKey, JSON.stringify(next));
    else localStorage.removeItem(sessionKey);
    setSession(next);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setUnauthorizedHandler(() => {
      saveSession(null);
      setNotice("Your session has expired. Please log in again.");
    });

    if (savedSession) {
      authApi.getMe(signal).then(user => {
        if (!signal.aborted) saveSession({ token: savedSession.token, user });
      }).catch(error => {
        if (!signal.aborted && error.status !== 401) setNotice(error.message);
      }).finally(() => {
        if (!signal.aborted) setRestoring(false);
      });
    }

    return () => {
      controller.abort();
      setUnauthorizedHandler(undefined);
    };
  }, [saveSession]);

  async function login(email, password) {
    const { token, user } = await authApi.login(email, password);
    saveSession({ token, user });
    setNotice("");
  }

  function logout() {
    saveSession(null);
    setNotice("");
  }

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null,
      token: session?.token ?? null,
      login,
      register: authApi.register,
      logout,
      restoring,
      notice
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
