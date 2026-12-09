"use client";
import { useState } from "react";
export function ShopImage({
  initial,
  label = "Shop cover",
  name = "image",
}: {
  initial: string | null;
  label?: string;
  name?: string;
}) {
  const [url, setUrl] = useState(initial || ""),
    [message, setMessage] = useState("");
  return (
    <div>
      <label>
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setMessage("Uploading…");
            try {
              const response = await fetch("/api/upload", {
                  method: "POST",
                  body: file,
                  headers: { "Content-Type": file.type },
                }),
                data = await response.json();
              if (!response.ok) throw Error(data.error);
              setUrl(data.url);
              setMessage("Photo ready to save.");
            } catch (e) {
              setMessage(e instanceof Error ? e.message : "Upload failed.");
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
      <small role="status">{message}</small>
    </div>
  );
}
