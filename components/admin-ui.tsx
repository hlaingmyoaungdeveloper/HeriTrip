import Link from "next/link";
import type { Query } from "@/lib/catalog";

type AdminQuery = Record<string, string | string[] | undefined>;

export function adminQueryHref(
  path: string,
  query: AdminQuery,
  updates: Record<string, string | undefined>,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string") params.set(key, value);
    else if (value) value.forEach((entry) => params.append(key, entry));
  }
  for (const [key, value] of Object.entries(updates)) {
    params.delete(key);
    if (value !== undefined) params.set(key, value);
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export function adminPage(query: Query, key = "page") {
  const raw = query[key];
  const value = typeof raw === "string" ? Number(raw) : NaN;
  return Number.isSafeInteger(value) && value > 0 ? value : 1;
}

export function adminPageCount(total: number, pageSize: number) {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function AdminPagination({
  path,
  query,
  page,
  pageSize,
  total,
  pageParam = "page",
}: {
  path: string;
  query: AdminQuery;
  page: number;
  pageSize: number;
  total: number;
  pageParam?: string;
}) {
  const pages = adminPageCount(total, pageSize);
  const first = total ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(page * pageSize, total);
  const visible = new Set<number>([1, pages, page - 1, page, page + 1]);
  const pageNumbers = [...visible]
    .filter((number) => number >= 1 && number <= pages)
    .sort((a, b) => a - b);
  let prior = 0;

  return (
    <nav className="pagination admin-pagination" aria-label="Pagination">
      <span className="admin-pagination-summary">
        Showing {first}-{last} of {total} {total === 1 ? "entry" : "entries"}
      </span>
      <div className="admin-pagination-controls">
        {page > 1 ? (
          <Link
            href={adminQueryHref(path, query, {
              [pageParam]: String(page - 1),
            })}
            rel="prev"
          >
            Previous
          </Link>
        ) : (
          <span aria-disabled="true">Previous</span>
        )}
        {pageNumbers.map((number) => {
          const gap = prior > 0 && number - prior > 1;
          prior = number;
          return (
            <span className="admin-pagination-number" key={number}>
              {gap && <span aria-hidden="true">…</span>}
              {number === page ? (
                <span aria-current="page">{number}</span>
              ) : (
                <Link
                  href={adminQueryHref(path, query, {
                    [pageParam]: String(number),
                  })}
                >
                  {number}
                </Link>
              )}
            </span>
          );
        })}
        {page < pages ? (
          <Link
            href={adminQueryHref(path, query, {
              [pageParam]: String(page + 1),
            })}
            rel="next"
          >
            Next
          </Link>
        ) : (
          <span aria-disabled="true">Next</span>
        )}
      </div>
    </nav>
  );
}

export function AdminViewSwitcher({
  path,
  query,
  view,
}: {
  path: string;
  query: AdminQuery;
  view: "table" | "cards";
}) {
  return (
    <nav className="admin-view-switcher" aria-label="View mode">
      {(["table", "cards"] as const).map((mode) => (
        <Link
          key={mode}
          href={adminQueryHref(path, query, { view: mode })}
          aria-current={view === mode ? "page" : undefined}
        >
          {mode === "table" ? "Table View" : "Card View"}
        </Link>
      ))}
    </nav>
  );
}

export function AdminDataCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <article className={`panel admin-data-card ${className}`.trim()}>
      {children}
    </article>
  );
}

export function AdminStatusBadge({
  status,
  label = status,
}: {
  status: string;
  label?: string;
}) {
  return (
    <span
      className="admin-status-badge"
      data-status={status.toLowerCase()}
    >
      {label}
    </span>
  );
}

export function AdminNumberHeader() {
  return <th scope="col">No.</th>;
}

export function AdminNumberCell({
  page,
  rowIndex,
  pageSize,
}: {
  page: number;
  rowIndex: number;
  pageSize: number;
}) {
  return <td>{(page - 1) * pageSize + rowIndex + 1}</td>;
}
