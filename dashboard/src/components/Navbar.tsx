import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { signOut } from "@/lib/auth";
import { useUserStore } from "@/stores/userStore";
import { PipelineHealth } from "./PipelineHealth";
import { Shield, LogOut, Sun, Moon, WifiOff, ChevronDown } from "lucide-react";

export function Navbar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, theme, setTheme, clear } = useUserStore();
  const [offline, setOffline] = useState(!navigator.onLine);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleLogout() {
    await signOut();
    clear();
    navigate("/login", { replace: true });
  }

  const isDark = theme === "dark" || (theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <nav className="flex items-center justify-between px-5 h-11 bg-[var(--tremor-bg-alt)] border-b border-[var(--tremor-border)]">
      {/* Left: brand + pipeline + offline */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Shield size={14} className="text-tremor-warm" strokeWidth={2.5} />
          <span className="text-xs font-mono font-medium tracking-[0.15em] text-[var(--tremor-text)]">
            TREMOR
          </span>
        </div>
        <div className="w-px h-4 bg-[var(--tremor-border)]" />
        <PipelineHealth />
        {offline && (
          <>
            <div className="w-px h-4 bg-[var(--tremor-border)]" />
            <div className="flex items-center gap-1.5 text-traffic-red">
              <WifiOff size={11} />
              <span className="text-[10px] font-mono">{t("nav.offline")}</span>
            </div>
          </>
        )}
      </div>

      {/* Right: theme toggle + user dropdown */}
      <div className="flex items-center gap-3">
        {/* Theme toggle */}
        <button
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="p-1 text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun size={13} /> : <Moon size={13} />}
        </button>

        <div className="w-px h-4 bg-[var(--tremor-border)]" />

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150"
          >
            <div className="w-5 h-5 rounded-full bg-tremor-warm/15 flex items-center justify-center">
              <span className="text-[9px] font-medium text-tremor-warm">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            </div>
            <span className="text-[11px] hidden sm:inline">{user?.name}</span>
            <ChevronDown size={10} className={`transition-transform duration-150 ${dropdownOpen ? "rotate-180" : ""}`} />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 py-1 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] z-50">
              <div className="px-3 py-2 border-b border-[var(--tremor-border)]">
                <p className="text-[11px] font-medium text-[var(--tremor-text)]">{user?.name}</p>
                <p className="text-[10px] text-[var(--tremor-text-muted)]">{user?.email}</p>
                <p className="text-[9px] font-mono text-[var(--tremor-text-muted)] mt-0.5 uppercase">{user?.role?.replace("_", " ")}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] hover:bg-[var(--tremor-bg-alt)] transition-colors duration-150"
              >
                <LogOut size={11} />
                {t("nav.logout")}
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
