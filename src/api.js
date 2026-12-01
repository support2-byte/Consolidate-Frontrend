import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

const SESSION_FLAG = "hasSession";

export const AUTH_EXPIRED_EVENT = "auth:expired";

export const setHasSession = () => {
  try {
    localStorage.setItem(SESSION_FLAG, "1");
  } catch {}
};

export const clearHasSession = () => {
  try {
    localStorage.removeItem(SESSION_FLAG);
  } catch {}
};

export const hasSessionFlag = () => {
  try {
    return localStorage.getItem(SESSION_FLAG) === "1";
  } catch {
    return false;
  }
};

// The server ends the session after 30 minutes without activity. A 401 on any
// request made while we believed we were logged in means the session is gone:
// clear local state and tell the app, which logs the user out and sends them to
// /login (ProtectedRoute remembers the page so login returns them to it).
// Pass { skipReauth: true } in a request config to opt out (login, logout,
// initial session load).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const config = error.config;

    const sessionLost =
      error.response?.status === 401 &&
      config &&
      !config.skipReauth &&
      hasSessionFlag();

    if (sessionLost) {
      clearHasSession();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }

    return Promise.reject(error);
  },
);
