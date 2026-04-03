import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Login } from "@/pages/Login";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useUserStore } from "@/stores/userStore";
import { getSession, fetchUserProfile, fetchUserPreferences } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

function DashboardPlaceholder() {
  return <div className="p-8 text-sm">Dashboard (Task 8)</div>;
}

export function App() {
  const { setUser, setPreferences, clear } = useUserStore();

  useEffect(() => {
    // Restore session on load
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

    // Listen for auth state changes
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
              <DashboardPlaceholder />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
