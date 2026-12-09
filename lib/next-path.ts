import { param, type Query } from "./catalog";
export function safeNext(q: Query) {
  const v = param(q, "next");
  return /^\/(?!\/)[a-z0-9/-]*$/.test(v) ? v : "/account";
}
