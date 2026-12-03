
import { NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { menuItems } from "@/lib/db/schema";
import {
  getCurrentUser,
  requireAdmin,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

const menuSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(1000),
  price: z.coerce.number().positive().max(1000000),
  category: z.string().trim().min(2).max(50),
  imageUrl: z.union([
  z.string().url().max(2000),
  z.literal(""),
  z.null(),
]).optional(),
  available: z.boolean().optional(),
});

// GET: Public menu; admins can see unavailable items too.
export async function GET() {
  try {
    const currentUser = await getCurrentUser();

    const items = await db
      .select()
      .from(menuItems)
      .where(
        currentUser?.role === "admin"
          ? undefined
          : eq(menuItems.available, true)
      )
      .orderBy(desc(menuItems.createdAt));

    return Response.json(items);
  } catch {
    return Response.json(
      { error: "Unable to retrieve menu items." },
      { status: 500 }
    );
  }
}

// POST: Admin only.
export async function POST(request: NextRequest) {
  try {
    await requireAdmin();

    const body = await request.json();
    const result = menuSchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        { error: result.error.issues[0]?.message ?? "Invalid menu data." },
        { status: 400 }
      );
    }

    const data = result.data;

    const [item] = await db
      .insert(menuItems)
      .values({
        id: crypto.randomUUID(),
        name: data.name,
        description: data.description,
        price: data.price.toFixed(2),
        category: data.category,
        imageUrl: data.imageUrl || null,
        available: data.available ?? true,
      })
      .returning();

    return Response.json(item, { status: 201 });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to create menu item." },
      { status: 500 }
    );
  }
}
