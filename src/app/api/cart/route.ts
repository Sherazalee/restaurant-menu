
import { NextRequest } from "next/server";
import { eq, sql, desc } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { cartItems, menuItems } from "@/lib/db/schema";
import {
  requireCustomer,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

const addCartSchema = z.object({
  menuItemId: z.string().min(1).max(100),
  quantity: z.number().int().min(1).max(99).default(1),
});

// GET: Retrieve the current customer's cart.
export async function GET() {
  try {
    const customer = await requireCustomer();

    const items = await db
      .select({
        id: cartItems.id,
        menuItemId: cartItems.menuItemId,
        quantity: cartItems.quantity,
        name: menuItems.name,
        description: menuItems.description,
        price: menuItems.price,
        imageUrl: menuItems.imageUrl,
        available: menuItems.available,
      })
      .from(cartItems)
      .innerJoin(
        menuItems,
        eq(cartItems.menuItemId, menuItems.id)
      )
      .where(eq(cartItems.userId, customer.id))
      .orderBy(desc(cartItems.createdAt));

    return Response.json(items);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to retrieve shopping cart." },
      { status: 500 }
    );
  }
}

// POST: Add an item to the current customer's cart.
export async function POST(request: NextRequest) {
  try {
    const customer = await requireCustomer();

    const body = await request.json();
    const result = addCartSchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        { error: "Invalid cart information." },
        { status: 400 }
      );
    }

    const { menuItemId, quantity } = result.data;

    const [menuItem] = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.id, menuItemId))
      .limit(1);

    if (!menuItem || !menuItem.available) {
      return Response.json(
        { error: "This menu item is unavailable." },
        { status: 404 }
      );
    }

    const [item] = await db
      .insert(cartItems)
      .values({
        id: crypto.randomUUID(),
        userId: customer.id,
        menuItemId,
        quantity,
      })
      .onConflictDoUpdate({
        target: [
          cartItems.userId,
          cartItems.menuItemId,
        ],
        set: {
          quantity: sql`LEAST(${cartItems.quantity} + ${quantity}, 99)`,
          updatedAt: new Date(),
        },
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
      { error: "Unable to add item to cart." },
      { status: 500 }
    );
  }
}
