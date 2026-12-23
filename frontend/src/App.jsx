
import {
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { useEffect, useState } from "react";
import API from "./services/api";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import MyBrands from "./pages/MyBrands";
import CreateBrand from "./pages/CreateBrand";
import AIStudio from "./pages/AIStudio";
import BrandKit from "./pages/BrandKit";
import Settings from "./pages/Settings";
import GenerationStudio from "./features/AIStudio";

function GenerationStudioRoute() {
  const [brands, setBrands] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    API.get("/api/brands/").then(({ data }) => {
      if (active) setBrands(data);
    }).catch(() => {
      if (active) setError("Unable to load your brands.");
    });
    return () => { active = false; };
  }, []);
  return <>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <GenerationStudio client={API} brands={brands} />
  </>;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />

      <Route
        path="/register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/brands" element={<MyBrands />} />
        <Route path="/brands/:brandId" element={<BrandKit />} />
        <Route path="/create" element={<CreateBrand />} />
        <Route path="/studio" element={<AIStudio />} />
        <Route path="/brand-kit" element={<BrandKit />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/ai-studio" element={<GenerationStudioRoute />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
