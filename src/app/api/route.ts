import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Wiki API is running" });
}
