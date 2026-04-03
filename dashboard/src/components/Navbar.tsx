import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { signOut } from "@/lib/auth";
import { useUserStore } from "@/stores/userStore";
import { PipelineHealth } from "./PipelineHealth";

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
    <nav className="flex items-center justify-between px-4 py-2 bg-[var(--tremor-bg-alt)] border-b border-[var(--tremor-border)]">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-[var(--tremor-text)]">
          TREMOR
        </span>
        <PipelineHealth />
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs text-[var(--tremor-text-muted)]">
          {user?.name}
        </span>
        <button
          onClick={handleLogout}
          className="text-xs text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150"
        >
          {t("nav.logout")}
        </button>
      </div>
    </nav>
  );
}
