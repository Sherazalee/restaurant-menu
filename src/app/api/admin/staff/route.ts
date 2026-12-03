
import { eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import {
  requireAdmin,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

// ==========================================
// GET: VIEW ALL STAFF ACCOUNTS
// ==========================================

export async function GET() {
  try {
    await requireAdmin();

    const staffMembers = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(eq(user.role, "staff"))
      .orderBy(user.createdAt);

    return Response.json(staffMembers);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to retrieve staff accounts." },
      { status: 500 }
    );
  }
}

// ==========================================
// POST: CREATE STAFF ACCOUNT
// ==========================================

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return Response.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { name, email, password } = body;

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {
      return Response.json(
        { error: "Name must contain between 2 and 100 characters." },
        { status: 400 }
      );
    }

    if (
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return Response.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      return Response.json(
        { error: "Password must contain between 8 and 128 characters." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check whether the email already exists.
    const existingUser = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, normalizedEmail))
      .limit(1);

    if (existingUser.length > 0) {
      return Response.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Create the account through Better Auth.
    // Public registration remains restricted to customer role.
    const result = await auth.api.signUpEmail({
      body: {
        name: name.trim(),
        email: normalizedEmail,
        password,
      },
    });

    if (!result?.user?.id) {
      throw new Error("Better Auth did not return a created user.");
    }

    // Promote the newly created account to staff.
    const [staffMember] = await db
      .update(user)
      .set({
        role: "staff",
        updatedAt: new Date(),
      })
      .where(eq(user.id, result.user.id))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      });

    if (!staffMember) {
      throw new Error("Unable to assign staff permissions.");
    }

    return Response.json(
      {
        success: true,
        message: "Staff account created successfully.",
        staff: staffMember,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("Staff account creation failed:", error);

    return Response.json(
      { error: "Unable to create staff account. Check server logs." },
      { status: 500 }
    );
  }
}
