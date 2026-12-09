import { pageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Action, Field } from "@/components/forms";
export default async function History() {
  await pageUser("/admin/history", "ADMIN");
  const rows = await db.destination.findMany({ orderBy: { name: "asc" } });
  return (
    <section className="wrap page stack">
      <h1>Historical content</h1>
      {rows.map((p) => (
        <article key={p.id} className="panel">
          <h2>{p.name}</h2>
          <p>{p.status}</p>
          <details>
            <summary>Edit history and submit for review</summary>
            <Action path="admin/history" label="Save draft" data={{ id: p.id }}>
              <Field
                name="history"
                label="History"
                type="textarea"
                value={p.history}
              />
              <Field
                name="culture"
                label="Cultural context"
                type="textarea"
                value={p.culture}
              />
              <Field name="source" type="url" label="Source" value={p.source} />
              <p>
                Saving puts this destination in draft until the content review
                is approved.
              </p>
            </Action>
          </details>
        </article>
      ))}
    </section>
  );
}
