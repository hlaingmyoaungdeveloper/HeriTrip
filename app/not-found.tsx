import Link from "next/link";
export default function Missing() {
  return (
    <div className="wrap page">
      <h1>Page unavailable</h1>
      <p>This page may have moved or is no longer public.</p>
      <Link className="button" href="/explore">
        Explore places
      </Link>
    </div>
  );
}
