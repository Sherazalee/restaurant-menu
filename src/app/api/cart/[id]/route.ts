
import { eq, and } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { cartItems, menuItems } from "@/lib/db/schema";
import {
  requireCustomer,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const quantitySchema = z.object({
  quantity: z.number().int().min(1).max(99),
});

// PATCH: Update cart item quantity.
export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    const customer = await requireCustomer();
    const { id } = await params;

    if (!id || id.length > 100) {
      return Response.json(
        { error: "Invalid cart item ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const result = quantitySchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        { error: "Quantity must be between 1 and 99." },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({ id: cartItems.id })
      .from(cartItems)
      .innerJoin(
        menuItems,
        eq(cartItems.menuItemId, menuItems.id)
      )
      .where(
        and(
          eq(cartItems.id, id),
          eq(cartItems.userId, customer.id),
          eq(menuItems.available, true)
        )
      )
      .limit(1);

    if (!existing) {
      return Response.json(
        { error: "Cart item not found or unavailable." },
        { status: 404 }
      );
    }

    const [updated] = await db
      .update(cartItems)
      .set({
        quantity: result.data.quantity,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(cartItems.id, id),
          eq(cartItems.userId, customer.id)
        )
      )
      .returning();

    return Response.json(updated);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to update cart item." },
      { status: 500 }
    );
  }
}

// DELETE: Remove an item from the current customer's cart.
export async function DELETE(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const customer = await requireCustomer();
    const { id } = await params;

    if (!id || id.length > 100) {
      return Response.json(
        { error: "Invalid cart item ID." },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(cartItems)
      .where(
        and(
          eq(cartItems.id, id),
          eq(cartItems.userId, customer.id)
        )
      )
      .returning({ id: cartItems.id });

    if (!deleted) {
      return Response.json(
        { error: "Cart item not found." },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Item removed from cart.",
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to remove cart item." },
      { status: 500 }
    );
  }
}
