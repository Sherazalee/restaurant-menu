
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import {
  requireAdmin,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Mark an order as Completed.
export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    await requireAdmin();

    const { id } = await params;

    if (!id || id.length > 100) {
      return Response.json(
        { error: "Invalid order ID." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);

    if (
      !body ||
      body.status !== "Completed" ||
      Object.keys(body).length !== 1
    ) {
      return Response.json(
        { error: "Only the Completed status is permitted." },
        { status: 400 }
      );
    }

    const [updatedOrder] = await db
      .update(orders)
      .set({
        status: "Completed",
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    if (!updatedOrder) {
      return Response.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Order marked as completed.",
      order: updatedOrder,
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to update order status." },
      { status: 500 }
    );
  }
}
