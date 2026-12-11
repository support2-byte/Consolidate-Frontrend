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
