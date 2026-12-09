import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { NextResponse } from "next/server";

export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function failure(error: unknown) {
  if (error instanceof Problem)
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return NextResponse.json(
      {
        error: [issue.path.join("."), issue.message]
          .filter(Boolean)
          .join(" — "),
      },
      { status: 422 },
    );
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025")
      return NextResponse.json(
        { error: "Record unavailable." },
        { status: 404 },
      );
    if (error.code === "P2002")
      return NextResponse.json(
        { error: "This record already exists." },
        { status: 409 },
      );
  }
  console.error(
    "HeriTrip request failed",
    error instanceof Error ? error.name : "Unknown error",
  );
  return NextResponse.json(
    { error: "The service is temporarily unavailable. Please try again." },
    { status: 503 },
  );
}
