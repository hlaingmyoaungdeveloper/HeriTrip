"use client";
import { useState } from "react";
import { galleryPhotos, type GalleryPhoto } from "@/lib/gallery";
import { optimizedImageSource } from "@/lib/images";
export function GalleryFields({
  initial,
  credited = false,
}: {
  initial: unknown;
  credited?: boolean;
}) {
  const [rows, setRows] = useState(() =>
    galleryPhotos(initial).map((photo, i) => ({ ...photo, key: String(i) })),
  );
  const [error, setError] = useState("");
  const update = (key: string, field: keyof GalleryPhoto, value: string) =>
    setRows((previous) =>
      previous.map((p) => (p.key === key ? { ...p, [field]: value } : p)),
    );
  async function upload(key: string, file?: File) {
    if (!file) return;
    setError("Uploading photo…");
    try {
      const r = await fetch("/api/upload", {
        method: "POST",
        body: file,
        headers: { "Content-Type": file.type },
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      update(key, "src", data.url);
      setError("Photo ready.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    }
  }
  return (
    <fieldset className="stack">
      <legend>Additional photos</legend>
      <input
        type="hidden"
        name="gallery"
        value={JSON.stringify(
          rows.map(({ src, alt, credit, creditUrl }) => ({
            src,
            alt,
            credit,
            creditUrl,
          })),
        )}
      />
      {rows.map((p, i) => (
        <div className="panel form" key={p.key}>
          <b>Photo {i + 2}</b>
          {!credited && (
            <label>
              Upload photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => upload(p.key, e.target.files?.[0])}
              />
            </label>
          )}
          <label>
            Photo URL
            <input
              value={p.src}
              onChange={(e) => update(p.key, "src", e.target.value)}
              required
            />
          </label>
          <label>
            Alt text
            <input
              value={p.alt}
              onChange={(e) => update(p.key, "alt", e.target.value)}
              required
            />
          </label>
          {credited && (
            <>
              <label>
                Photographer and license
                <input
                  value={p.credit}
                  onChange={(e) => update(p.key, "credit", e.target.value)}
                  required
                />
              </label>
              <label>
                Attribution URL
                <input
                  type="url"
                  value={p.creditUrl}
                  onChange={(e) => update(p.key, "creditUrl", e.target.value)}
                  required
                />
              </label>
            </>
          )}
          <button
            className="text-link"
            type="button"
            onClick={() => setRows(rows.filter((row) => row.key !== p.key))}
          >
            Remove photo
          </button>
        </div>
      ))}
      {rows.length < 6 && (
        <button
          className="button secondary"
          type="button"
          onClick={() =>
            setRows([
              ...rows,
              {
                key: crypto.randomUUID(),
                src: "",
                alt: "",
                credit: "",
                creditUrl: "",
              },
            ])
          }
        >
          Add photo
        </button>
      )}
      {error && <p role="status">{error}</p>}
    </fieldset>
  );
}
export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [index, setIndex] = useState(0);
  const active = photos[index] || photos[0];
  if (!active) return null;
  return (
    <figure>
      <div className="detail-image">
        <img src={optimizedImageSource(active.src)} alt={active.alt} />
      </div>
      {photos.length > 1 && (
        <div className="row gallery-picks">
          {photos.map((p, i) => (
            <button
              key={i}
              type="button"
              aria-label={"View " + p.alt}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <img src={optimizedImageSource(p.src)} alt="" />
            </button>
          ))}
        </div>
      )}
      {active.credit && (
        <figcaption>
          {active.creditUrl ? (
            <a className="credit" href={active.creditUrl}>
              {active.credit} · cropped for display
            </a>
          ) : (
            <small>{active.credit}</small>
          )}
        </figcaption>
      )}
    </figure>
  );
}
