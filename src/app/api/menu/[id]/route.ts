
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { menuItems } from "@/lib/db/schema";
import {
  requireAdmin,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

// ==========================================
// PATCH: UPDATE MENU ITEM (ADMIN ONLY)
// ==========================================

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireAdmin();

    const { id } = await params;

    if (!id || id.length > 100) {
      return Response.json(
        { error: "Invalid menu item ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const result = menuSchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        {
          error:
            result.error.issues[0]?.message ??
            "Invalid menu item information.",
        },
        { status: 400 }
      );
    }

    const data = result.data;

    const [updatedItem] = await db
      .update(menuItems)
      .set({
        name: data.name,
        description: data.description,
        price: data.price.toFixed(2),
        category: data.category,
        imageUrl: data.imageUrl || null,
        available: data.available ?? true,
        updatedAt: new Date(),
      })
      .where(eq(menuItems.id, id))
      .returning();

    if (!updatedItem) {
      return Response.json(
        { error: "Menu item not found." },
        { status: 404 }
      );
    }

    return Response.json(updatedItem);

  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to update menu item." },
      { status: 500 }
    );
  }
}

// ==========================================
// DELETE: REMOVE MENU ITEM (ADMIN ONLY)
// ==========================================

export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireAdmin();

    const { id } = await params;

    if (!id || id.length > 100) {
      return Response.json(
        { error: "Invalid menu item ID." },
        { status: 400 }
      );
    }

    const [deletedItem] = await db
      .delete(menuItems)
      .where(eq(menuItems.id, id))
      .returning({
        id: menuItems.id,
      });

    if (!deletedItem) {
      return Response.json(
        { error: "Menu item not found." },
        { status: 404 }
      );
    }

    return new Response(null, { status: 204 });

  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to delete menu item." },
      { status: 500 }
    );
  }
}
