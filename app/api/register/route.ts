import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const formData = await request.formData();

  console.log(Object.fromEntries(formData.entries()));

  return NextResponse.json(
    { message: "Registration successful" },
    { status: 200 },
  );
}
