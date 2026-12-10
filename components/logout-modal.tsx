"use client";

import { LogOut, X } from "lucide-react";
import { logoutDemo } from "@/lib/indexed-db";
import { useRouter } from "next/navigation";
import { useDemoAuth } from "./demo-auth-provider";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./language-provider";

export function LogoutModal({
  label = "Logout",
}: {
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const { t } = useLanguage();
  const router = useRouter();
  const demoAuth = useDemoAuth();
  const visibleLabel = label === "Logout" ? t("common.logout") : label;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    cancelRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, busy]);

  async function confirmLogout() {
    if (busy) return;
    setBusy(true);
    logoutDemo();
    await demoAuth.refresh();
    router.replace("/");
  }

  return (
    <>
      <button
        type="button"
        className="button logout-button"
        onClick={() => setOpen(true)}
      >
        <LogOut size={16} />
        {visibleLabel}
      </button>
      {open && (
        <div className="modal-layer" role="presentation">
          <section
            className="confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            aria-describedby="logout-message"
          >
            <button
              type="button"
              className="icon-button modal-close"
              onClick={() => setOpen(false)}
              aria-label="Close logout confirmation"
              disabled={busy}
            >
              <X size={18} />
            </button>
            <span className="eyebrow">Account</span>
            <h2 id="logout-title">{t("common.confirmLogout")}</h2>
            <p id="logout-message">
              {t("common.logoutQuestion")}
            </p>
            <div className="modal-actions">
              <button
                ref={cancelRef}
                type="button"
                className="button modal-cancel"
                onClick={() => setOpen(false)}
                disabled={busy}
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                className="button modal-confirm logout-confirm-button"
                onClick={confirmLogout}
                disabled={busy}
                aria-busy={busy}
              >
                {busy ? t("common.loggingOut") : t("common.confirmLogout")}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
