import type { Prisma, Review } from "@prisma/client";
import Link from "next/link";
import { db } from "@/lib/db";
import { pageUser } from "@/lib/auth";
import { Action } from "@/components/forms";
import { SearchBar } from "@/components/search-bar";
import {
  AdminNumberCell,
  AdminNumberHeader,
  AdminPagination,
  AdminStatusBadge,
  adminPage,
  adminPageCount,
} from "@/components/admin-ui";
import { param, type Query } from "@/lib/catalog";

const pageSize = 10;

export default async function Accounts({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const admin = await pageUser("/admin/accounts", "ADMIN");
  const q = await searchParams;
  const sellers = param(q, "view") === "sellers";
  const term = param(q, "q");
  const approval = (["APPROVED", "REJECTED", "PENDING"] as const).find(
    (value) => value === param(q, "approval"),
  ) as Review | undefined;
  const active = param(q, "active");
  const where: Prisma.UserWhereInput = {
    ...(sellers ? { shop: { is: { status: approval } } } : { role: "TOURIST" }),
    active: active === "yes" ? true : active === "no" ? false : undefined,
    OR: [
      { email: { contains: term } },
      { name: { contains: term } },
      { shop: { name: { contains: term } } },
    ],
  };
  const count = await db.user.count({ where });
  const pages = adminPageCount(count, pageSize);
  const page = Math.min(adminPage(q), pages);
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
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
  return (
    <section className="wrap page stack">
      <h1>{sellers ? "Seller management" : "Tourist management"}</h1>
      <SearchBar
        key={JSON.stringify(q)}
        action="/admin/accounts"
        label="Search accounts"
        placeholder="Name, email or shop"
        defaultValue={term}
        showClear={param(q, "searchApplied") === "1"}
        clearParams={{
          view: sellers ? "sellers" : "tourists",
          ...(active ? { active } : {}),
          ...(approval ? { approval } : {}),
        }}
      >
        <input
          type="hidden"
          name="view"
          value={sellers ? "sellers" : "tourists"}
        />
        <label>
          Account status
          <select name="active" defaultValue={active}>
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
        <table className="admin-data-table">
          <thead>
            <tr>
              <AdminNumberHeader />
              <th scope="col">Account</th>
              <th scope="col">Email</th>
              {sellers && <th scope="col">Shop</th>}
              {sellers && <th scope="col">Application status</th>}
              <th scope="col">Account status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, index) => (
              <tr key={u.id}>
                <AdminNumberCell
                  page={page}
                  rowIndex={index}
                  pageSize={pageSize}
                />
                <td>
                  <Link href={"/admin/accounts/" + u.id} prefetch={false}>
                    {u.name}
                  </Link>
                </td>
                <td>{u.email}</td>
                {sellers && <td>{u.shop?.name || "—"}</td>}
                {sellers && (
                  <td>
                    <AdminStatusBadge
                      status={u.shop?.status || "unknown"}
                      label={u.shop?.status || "Unknown"}
                    />
                  </td>
                )}
                <td>
                  <AdminStatusBadge
                    status={u.active ? "active" : "suspended"}
                    label={u.active ? "Active" : "Suspended"}
                  />
                </td>
                <td>
                  {admin.id !== u.id && (
                    <Action
                      path="admin/account"
                      label={u.active ? "Suspend" : "Reactivate"}
                      confirmation="Change access for this account?"
                      data={{ id: u.id, active: !u.active }}
                      toastSuccess
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!count && <p>No matching accounts.</p>}
      <AdminPagination
        path="/admin/accounts"
        query={q}
        page={page}
        pageSize={pageSize}
        total={count}
      />
    </section>
  );
}
