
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

// Get the currently authenticated user
export async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return session?.user ?? null;
}

// Require any authenticated account
export async function requireUser() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    throw new AuthorizationError("Authentication required.", 401);
  }

  return currentUser;
}

// Require a customer account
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

// Require an administrator account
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
