
import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";

export const runtime = "nodejs";

function validToken(received: string | null, expected: string) {
  if (!received) return false;

  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);

  return (
    receivedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

export async function POST(request: Request) {
  const setupToken = process.env.ADMIN_SETUP_TOKEN;
  const receivedToken = request.headers.get("x-admin-setup-token");

  if (
    !setupToken ||
    setupToken.length < 32 ||
    !validToken(receivedToken, setupToken)
  ) {
    return Response.json(
      { error: "Unauthorized provisioning request." },
      { status: 401 }
    );
  }

  const name = process.env.INITIAL_ADMIN_NAME?.trim();
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;

  if (
    !name ||
    !email ||
    !password ||
    password.length < 12
  ) {
    return Response.json(
      { error: "Administrator environment configuration is incomplete." },
      { status: 500 }
    );
  }

  try {
    const existingAdmins = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.role, "admin"))
      .limit(1);

    if (existingAdmins.length > 0) {
      return Response.json(
        { error: "An administrator already exists. Provisioning is disabled." },
        { status: 409 }
      );
    }

    const existingAccount = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    if (existingAccount.length > 0) {
      return Response.json(
        {
          error: "This email already has an account. Use a different email for initial administrator provisioning.",
        },
        { status: 409 }
      );
    }

    const result = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password,
      },
    });

    if (!result?.user?.id) {
      throw new Error("Better Auth did not return a created user.");
    }

    const [admin] = await db
      .update(user)
      .set({
        role: "admin",
        updatedAt: new Date(),
      })
      .where(eq(user.id, result.user.id))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      });

    if (!admin) {
      return Response.json(
        {
          error: "Account was created but administrator promotion failed. Check the database before retrying.",
        },
        { status: 500 }
      );
    }

    return Response.json(
      {
        success: true,
        message: "Initial administrator created successfully.",
        administrator: admin,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Administrator provisioning failed:", error);

    return Response.json(
      { error: "Administrator provisioning failed. Check server logs." },
      { status: 500 }
    );
  }
}
