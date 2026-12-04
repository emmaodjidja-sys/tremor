import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Login } from "@/pages/Login";
import { Dashboard } from "@/pages/Dashboard";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useUserStore } from "@/stores/userStore";
import { getSession, fetchUserProfile, fetchUserPreferences } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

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
      // No Supabase session. Only clear if the store isn't already holding
      // a user set by another path (e.g. demo mode). Otherwise just mark
      // loading as finished so ProtectedRoute can render.
      const current = useUserStore.getState().user;
      if (current) {
        useUserStore.setState({ isLoading: false });
      } else {
        clear();
      }
    });

    // Only react to explicit sign-outs. Don't clear on null sessions — that
    // fires on INITIAL_SESSION too and would clobber demo-mode state.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event) => {
        if (event === "SIGNED_OUT") {
          clear();
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [setUser, setPreferences, clear]);

  return (
    <ErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
