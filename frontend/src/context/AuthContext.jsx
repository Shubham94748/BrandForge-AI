
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import API from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem("brandforge_token");

    if (!token) {
      setLoading(false);
      return;
    }

    API.get("/api/auth/me")
      .then((response) => {
        setUser(response.data);
      })
      .catch(() => {
        sessionStorage.removeItem("brandforge_token");
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = async (email, password) => {
    const response = await API.post("/api/auth/login", {
      email,
      password
    });

    sessionStorage.setItem(
      "brandforge_token",
      response.data.access_token
    );

    try {
      const userResponse = await API.get("/api/auth/me");
      setUser(userResponse.data);
      return userResponse.data;
    } catch (error) {
      sessionStorage.removeItem("brandforge_token");
      throw error;
    }
  };

  const register = async (name, email, password) => {
    await API.post("/api/auth/register", {
      name,
      email,
      password
    });

    try {
      return await login(email, password);
    } catch (error) {
      error.accountCreated = true;
      throw error;
    }
  };

  const logout = () => {
    sessionStorage.removeItem("brandforge_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        refreshUser: async () => { const { data } = await API.get("/api/auth/me"); setUser(data); },
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
