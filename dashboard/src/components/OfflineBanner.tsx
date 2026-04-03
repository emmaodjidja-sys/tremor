import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function OfflineBanner() {
  const { t } = useTranslation();
  const [offline, setOffline] = useState(!navigator.onLine);
  const [offlineSince] = useState(() =>
    !navigator.onLine ? new Date().toLocaleTimeString() : ""
  );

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

  if (!offline) return null;

  return (
    <div className="px-4 py-2 bg-severity-critical/10 border-b border-severity-critical/20 text-xs text-severity-critical">
      {t("dashboard.offline_banner", { time: offlineSince })}
    </div>
  );
}
