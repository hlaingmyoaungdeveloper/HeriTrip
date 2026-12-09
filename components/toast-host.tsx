"use client";

import { useEffect, useState } from "react";

export function ToastHost() {
  const [toast, setToast] = useState<{ message: string; type: string } | null>(
    null,
  );

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function show(event: Event) {
      const text = (event as CustomEvent<{ message?: string }>).detail?.message;
      if (!text) return;
      setToast({
        message: text,
        type: (event as CustomEvent<{ type?: string }>).detail?.type ?? "info",
      });
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 2800);
    }
    window.addEventListener("app-toast", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("app-toast", show);
    };
  }, []);

  return toast ? (
    <div
      className={`app-toast app-toast-${toast.type}`}
      role={toast.type === "error" ? "alert" : "status"}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
    >
      {toast.message}
    </div>
  ) : null;
}
