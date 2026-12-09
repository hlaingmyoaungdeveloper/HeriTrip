import { Action, Field } from "@/components/forms";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import { DestinationForm } from "@/components/destination-form";
import { AdminStatusBadge } from "@/components/admin-ui";
import { optimizedImageSource } from "@/lib/images";
export default async function Destinations() {
  await pageUser("/admin/destinations", "ADMIN");
  const rows = await db.destination.findMany({ orderBy: { name: "asc" } });
  return (
    <section className="wrap page stack">
      <div className="section-head destination-page-heading">
        <Intro title="Destination management" />
        <details className="destination-create">
          <summary className="button">+ Add New Destination</summary>
          <div className="destination-create-panel panel">
            <h2>Create destination</h2>
            <DestinationForm cancelLabel="Cancel" />
          </div>
        </details>
      </div>
      {!!rows.length && (
        <details className="panel">
          <summary>Rename a destination category</summary>
          <Action path="admin/category" label="Rename category" toastSuccess>
            <Field
              label="Existing category"
              name="oldName"
              choices={[...new Set(rows.map((d) => d.category))]}
            />
            <Field label="New category name" name="name" />
          </Action>
        </details>
      )}
      <div className="destination-card-grid">
        {rows.map((d) => (
          <article key={d.id} className="panel destination-card">
            {d.image ? (
              <img className="destination-card-image" src={optimizedImageSource(d.image)} alt={d.alt || d.name} />
            ) : (
              <div className="destination-card-image destination-card-placeholder">Photo coming soon</div>
            )}
            <div className="destination-card-heading">
              <div>
                <span className="admin-card-eyebrow">{d.category}</span>
                <h2>{d.name}</h2>
              </div>
              <AdminStatusBadge status={d.status} />
            </div>
            <p className="destination-card-location">{d.region} Region</p>
            <details>
              <summary className="button secondary">Edit destination</summary>
              <div className="destination-edit-form">
                <DestinationForm place={d} />
              </div>
            </details>
            <details>
              <summary className="button danger-button">Delete</summary>
              <div className="destination-delete-confirm">
                <Action
                  path="admin/delete-destination"
                  label="Confirm deletion"
                  confirmation="Delete this destination and remove it from saved places?"
                  data={{ id: d.id }}
                  quiet
                  toastSuccess
                />
              </div>
            </details>
          </article>
        ))}
      </div>
    </section>
  );
}
