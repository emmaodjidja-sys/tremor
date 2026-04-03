import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Login } from "@/pages/Login";
import { Onboarding } from "@/pages/Onboarding";
import { Dashboard } from "@/pages/Dashboard";
import { AlertDetail } from "@/pages/AlertDetail";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useUserStore } from "@/stores/userStore";
import { getSession, fetchUserProfile, fetchUserPreferences } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

function AuthenticatedRoot() {
  const { user } = useUserStore();

  if (user && !user.onboarding_complete) {
    return <Onboarding />;
  }

  return <Dashboard />;
}

export function App() {
  const { setUser, setPreferences, clear } = useUserStore();

  useEffect(() => {
    getSession().then(async (session) => {
      if (session) {
        const user = await fetchUserProfile(session.user.id);
        if (user && user.is_active) {
          const prefs = await fetchUserPreferences(user.id);
          setUser(user);
          setPreferences(prefs);
          return;
        }
      }
      clear();
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "SIGNED_OUT" || !session) {
          clear();
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [setUser, setPreferences, clear]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AuthenticatedRoot />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alert/:id"
          element={
            <ProtectedRoute>
              <AlertDetail />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
