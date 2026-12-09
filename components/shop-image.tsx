"use client";
import { useEffect, useRef, useState } from "react";
export function ShopImage({
  initial,
  label = "Shop cover",
  name = "image",
}: {
  initial: string | null;
  label?: string;
  name?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const uploadController = useRef<AbortController | null>(null);
  const [url, setUrl] = useState(initial || ""),
    [message, setMessage] = useState(""),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState(false);
  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    function reset() {
      uploadController.current?.abort();
      uploadController.current = null;
      setUrl(initial || "");
      setMessage("");
      setUploading(false);
      setError(false);
    }
    form.addEventListener("reset", reset);
    return () => {
      form.removeEventListener("reset", reset);
      uploadController.current?.abort();
    };
  }, [initial]);
  return (
    <div ref={rootRef}>
      <label>
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const controller = new AbortController();
            uploadController.current = controller;
            setUploading(true);
            setError(false);
            setMessage("Uploading…");
            try {
              const response = await fetch("/api/upload", {
                  method: "POST",
                  body: file,
                  headers: { "Content-Type": file.type },
                  signal: controller.signal,
                }),
                data = await response.json();
                if (!response.ok) throw Error(data.error || "Upload failed.");
              setUrl(data.url);
              setMessage("Photo ready to save.");
            } catch (e) {
              if (controller.signal.aborted) return;
              setMessage(e instanceof Error ? e.message : "Upload failed.");
              setError(true);
            } finally {
              if (uploadController.current === controller) {
                uploadController.current = null;
              }
              setUploading(false);
            }
          }}
        />
      </label>
      <label>
        {label} URL
        <input
          name={name}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </label>
      {url && <img className="store-image-preview" src={url} alt={`${label} preview`} />}
      {message && <small className={error ? "error" : "notice"} role={error ? "alert" : "status"}>{message}</small>}
    </div>
  );
}
