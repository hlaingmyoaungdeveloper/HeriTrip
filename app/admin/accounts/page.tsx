import type { Prisma, Review } from "@prisma/client";
import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Action } from "@/components/forms";
import { SearchBar } from "@/components/search-bar";
export default async function Accounts({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const admin = await pageUser("/admin/accounts", "ADMIN"),
    q = await searchParams,
    sellers = q.view === "sellers",
    term = (q.q || "").slice(0, 160),
    approval = ["APPROVED", "REJECTED", "PENDING"].includes(q.approval)
      ? (q.approval as Review)
      : undefined;
  const where: Prisma.UserWhereInput = {
    ...(sellers ? { shop: { is: { status: approval } } } : { role: "TOURIST" }),
    active: q.active === "yes" ? true : q.active === "no" ? false : undefined,
    OR: [
      { email: { contains: term } },
      { name: { contains: term } },
      { shop: { name: { contains: term } } },
    ],
  };
  const count = await db.user.count({ where }),
    pages = Math.max(1, Math.ceil(count / 12)),
    page = Math.min(pages, Math.max(1, Math.trunc(Number(q.page)) || 1));
  const users = await db.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      active: true,
      shop: { select: { name: true, status: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (page - 1) * 12,
    take: 12,
  });
  const href = (n: number) =>
    "?" + new URLSearchParams({ ...q, page: String(n) });
  return (
    <section className="wrap page stack">
      <h1>{sellers ? "Seller management" : "Tourist management"}</h1>
      <SearchBar
        key={JSON.stringify(q)}
        action="/admin/accounts"
        label="Search accounts"
        placeholder="Name, email or shop"
        defaultValue={term}
        showClear={q.searchApplied === "1"}
        clearParams={{ view: sellers ? "sellers" : "tourists" }}
      >
        <input type="hidden" name="view" value={sellers ? "sellers" : "tourists"} />
        <label>
          Account status
          <select name="active" defaultValue={q.active}>
            <option value="">All</option>
            <option value="yes">Active</option>
            <option value="no">Suspended</option>
          </select>
        </label>
        {sellers && (
          <label>
            Approval
            <select name="approval" defaultValue={approval}>
              <option value="">All</option>
              {["PENDING", "APPROVED", "REJECTED"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
      </SearchBar>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {["Account", "Email", sellers ? "Shop" : "Status", "Actions"].map(
                (s) => (
                  <th key={s}>{s}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link href={"/admin/accounts/" + u.id} prefetch={false}>
                    {u.name}
                  </Link>
                </td>
                <td>{u.email}</td>
                <td>
                  {sellers
                    ? u.shop?.name + " · " + u.shop?.status
                    : u.active
                      ? "Active"
                      : "Suspended"}
                </td>
                <td>
                  {admin.id !== u.id && (
                    <Action
                      path="admin/account"
                      label={u.active ? "Suspend" : "Reactivate"}
                      confirmation="Change access for this account?"
                      data={{ id: u.id, active: !u.active }}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!count && <p>No matching accounts.</p>}
      <nav className="pagination">
        {page > 1 && <Link href={href(page - 1)}>Previous</Link>}Page {page} of{" "}
        {pages}
        {page < pages && <Link href={href(page + 1)}>Next</Link>}
      </nav>
    </section>
  );
}
