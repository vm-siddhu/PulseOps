import { createContext, useContext, useEffect, useState } from "react";
import { api, payload } from "../api/client";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => localStorage.getItem("token") ? {} : null);

  useEffect(() => {
    const clear = () => setUser(null);
    window.addEventListener("pulseops:unauthorized", clear);
    if (localStorage.getItem("token")) me().catch(() => logout());
    return () => window.removeEventListener("pulseops:unauthorized", clear);
  }, []);

  const login = async (email, password) => {
    const body = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    const data = payload(body);
    if (data.token) localStorage.setItem("token", data.token);
    setUser(data.user || null);
    return true;
  };

  const register = async (name, email, password) => {
    const body = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password })
    });
    const data = payload(body);
    if (data.token) localStorage.setItem("token", data.token);
    setUser(data.user || null);
    return true;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  const me = async () => {
    if (!localStorage.getItem("token")) return setUser(null);
    const data = payload(await api("/api/auth/me"));
    setUser(data.user || data);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, me }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);