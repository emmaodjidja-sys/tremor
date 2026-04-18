import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { signOut } from "@/lib/auth";
import { useUserStore } from "@/stores/userStore";
import { PipelineHealth } from "./PipelineHealth";

interface NavbarProps {
  onOpenPreferences?: () => void;
}

export function Navbar({ onOpenPreferences }: NavbarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, clear } = useUserStore();
  const [time, setTime] = useState(getZuluTime());
  const [sessionStart] = useState(Date.now());
  const [uptime, setUptime] = useState("0:00");

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(getZuluTime());
      const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;
      setUptime(`${mins}:${secs.toString().padStart(2, "0")}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionStart]);

  async function handleLogout() {
    await signOut();
    clear();
    navigate("/login", { replace: true });
  }

  return (
    <header className="hud-chrome border-b border-white/10 h-14 flex items-center justify-between px-6 z-50">
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-3">
          <i className="fas fa-satellite-dish text-white/50" />
          <span className="font-black tracking-[0.2em] uppercase text-lg font-mono">TREMOR</span>
        </div>
        <div className="h-4 w-px bg-white/20" />
        <PipelineHealth />
      </div>

      <div className="flex items-center space-x-6 text-[10px] font-mono text-white/50">
        <div className="flex space-x-4">
          <span>{t("nav.session")} {uptime}</span>
          <span>{t("nav.status")} {navigator.onLine ? t("nav.connected") : t("nav.disconnected")}</span>
          <span className="text-white font-bold">{time} {t("nav.zulu")}</span>
        </div>
        <div className="h-4 w-px bg-white/20" />
        <button
          onClick={onOpenPreferences}
          className="flex items-center space-x-2 text-white hover:text-white/70 transition-colors"
          title={t("nav.settings")}
        >
          <div className="w-6 h-6 bg-white/10 flex items-center justify-center border border-white/20">
            <i className="fas fa-user text-xs" />
          </div>
          <span className="font-sans font-bold text-xs uppercase tracking-wider">
            {user?.name ? formatName(user.name) : t("nav.operator")}
          </span>
        </button>
        <button onClick={handleLogout} className="text-white/30 hover:text-white/60 transition-colors text-[9px] font-mono uppercase tracking-widest">
          {t("nav.logout")}
        </button>
      </div>
    </header>
  );
}

function getZuluTime(): string {
  const now = new Date();
  return now.toISOString().substring(11, 19).replace(/:/g, ":");
}

function formatName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[parts.length - 1]}, ${parts[0].charAt(0)}.`.toUpperCase();
  }
  return name.toUpperCase();
}
