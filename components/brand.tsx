import Link from "next/link";
export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="HeriTrip home">
      <svg
        width="32"
        height="38"
        viewBox="0 0 40 46"
        aria-hidden="true"
        fill="currentColor"
      >
        <path d="M19 1h2v5l2 3-2 1 3 4-2 1 4 4-3 1c1 4 4 7 8 9l-2 2 6 4H5l6-4-2-2c4-2 7-5 8-9l-3-1 4-4-2-1 3-4-2-1 2-3zM4 37h32l2 3H2zm-3 5h38v3H1z" />
      </svg>
      HeriTrip
    </Link>
  );
}
