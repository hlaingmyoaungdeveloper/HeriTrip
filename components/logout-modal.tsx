"use client";

import { LogOut, X } from "lucide-react";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";

export function LogoutModal({
  label = "Logout",
}: {
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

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
    await signOut({ callbackUrl: "/" });
  }

  return (
    <>
      <button
        type="button"
        className="button logout-button"
        onClick={() => setOpen(true)}
      >
        <LogOut size={16} />
        {label}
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
            <h2 id="logout-title">Confirm logout</h2>
            <p id="logout-message">
              Are you sure you want to log out of your account?
            </p>
            <div className="modal-actions">
              <button
                ref={cancelRef}
                type="button"
                className="button modal-cancel"
                onClick={() => setOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button modal-confirm logout-confirm-button"
                onClick={confirmLogout}
                disabled={busy}
                aria-busy={busy}
              >
                {busy ? "Logging out…" : "Confirm logout"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
