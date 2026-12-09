import { Action, Field } from "@/components/forms";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import { DestinationForm } from "@/components/destination-form";
export default async function Destinations() {
  await pageUser("/admin/destinations", "ADMIN");
  const rows = await db.destination.findMany({ orderBy: { name: "asc" } });
  return (
    <section className="wrap page narrow stack">
      <Intro title="Destination publishing" />
      {!!rows.length && (
        <details className="panel">
          <summary>Rename a destination category</summary>
          <Action path="admin/category" label="Rename category">
            <Field
              label="Existing category"
              name="oldName"
              choices={[...new Set(rows.map((d) => d.category))]}
            />
            <Field label="New category name" name="name" />
          </Action>
        </details>
      )}
      <div className="panel">
        <details>
          <summary>Create a destination</summary>
          <DestinationForm />
        </details>
      </div>
      {rows.map((d) => (
        <div key={d.id} className="panel">
          <div className="row spread">
            <h3>{d.name}</h3>
            <span className="pill">{d.status}</span>
          </div>
          <details>
            <summary>Edit destination</summary>
            <DestinationForm place={d} />
            <details>
              <summary>Delete destination</summary>
              <Action
                path="admin/delete-destination"
                label="Confirm deletion"
                confirmation="Delete this destination and remove it from saved places?"
                data={{ id: d.id }}
                quiet
              />
            </details>
          </details>
        </div>
      ))}
    </section>
  );
}
