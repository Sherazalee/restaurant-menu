
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export class AuthorizationError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

// ==========================================
// GET CURRENT AUTHENTICATED USER
// ==========================================

export async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return session?.user ?? null;
}

// ==========================================
// REQUIRE AUTHENTICATED ACCOUNT
// ==========================================

export async function requireUser() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    throw new AuthorizationError(
      "Authentication required.",
      401
    );
  }

  return currentUser;
}

// ==========================================
// REQUIRE CUSTOMER ACCOUNT
// ==========================================

export async function requireCustomer() {
  const currentUser = await requireUser();

  if (currentUser.role !== "customer") {
    throw new AuthorizationError(
      "Customer account required.",
      403
    );
  }

  return currentUser;
}

// ==========================================
// REQUIRE ADMINISTRATOR
// ==========================================

export async function requireAdmin() {
  const currentUser = await requireUser();

  if (currentUser.role !== "admin") {
    throw new AuthorizationError(
      "Administrator access required.",
      403
    );
  }

  return currentUser;
}

// ==========================================
// REQUIRE STAFF ACCOUNT
// ==========================================

export async function requireStaff() {
  const currentUser = await requireUser();

  if (currentUser.role !== "staff") {
    throw new AuthorizationError(
      "Staff access required.",
      403
    );
  }

  return currentUser;
}

// ==========================================
// REQUIRE STAFF OR ADMIN
// ==========================================

export async function requireStaffOrAdmin() {
  const currentUser = await requireUser();

  if (
    currentUser.role !== "staff" &&
    currentUser.role !== "admin"
  ) {
    throw new AuthorizationError(
      "Staff or administrator access required.",
      403
    );
  }

  return currentUser;
}
