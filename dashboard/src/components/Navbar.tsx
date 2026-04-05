import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { signOut } from "@/lib/auth";
import { useUserStore } from "@/stores/userStore";
import { PipelineHealth } from "./PipelineHealth";
import { Shield, LogOut } from "lucide-react";

export function Navbar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, clear } = useUserStore();

  async function handleLogout() {
    await signOut();
    clear();
    navigate("/login", { replace: true });
  }

  return (
    <nav className="flex items-center justify-between px-5 h-11 bg-[var(--tremor-bg-alt)] border-b border-[var(--tremor-border)]">
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-2">
          <Shield size={14} className="text-tremor-warm" strokeWidth={2.5} />
          <span className="text-xs font-mono font-medium tracking-[0.15em] text-[var(--tremor-text)]">
            TREMOR
          </span>
        </div>
        <div className="w-px h-4 bg-[var(--tremor-border)]" />
        <PipelineHealth />
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-tremor-warm/15 flex items-center justify-center">
            <span className="text-[9px] font-medium text-tremor-warm">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </span>
          </div>
          <span className="text-[11px] text-[var(--tremor-text-muted)]">
            {user?.name}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1 text-[11px] text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150"
        >
          <LogOut size={11} />
          {t("nav.logout")}
        </button>
      </div>
    </nav>
  );
}
