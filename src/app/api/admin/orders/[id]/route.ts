
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import {
  requireStaffOrAdmin,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ==========================================
// PATCH: COMPLETE OR CANCEL AN ORDER
// STAFF AND ADMIN ONLY
// ==========================================

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    const currentUser = await requireStaffOrAdmin();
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
      typeof body !== "object" ||
      !["Completed", "Cancelled"].includes(body.status)
    ) {
      return Response.json(
        { error: "Invalid order status." },
        { status: 400 }
      );
    }

    const isCancellation = body.status === "Cancelled";

    if (isCancellation) {
      if (
        typeof body.reason !== "string" ||
        body.reason.trim().length < 5 ||
        body.reason.trim().length > 500
      ) {
        return Response.json(
          {
            error:
              "A cancellation reason of 5 to 500 characters is required.",
          },
          { status: 400 }
        );
      }
    } else if (body.reason !== undefined) {
      return Response.json(
        { error: "A reason is only accepted when cancelling an order." },
        { status: 400 }
      );
    }

    // Only pending orders can be processed.
    // The status condition also prevents concurrent duplicate updates.
    const [updatedOrder] = await db
      .update(orders)
      .set({
        status: body.status,
        updatedAt: new Date(),
        cancellationReason: isCancellation
          ? body.reason.trim()
          : null,
        cancelledBy: isCancellation
          ? currentUser.id
          : null,
      })
      .where(
        and(
          eq(orders.id, id),
          eq(orders.status, "Pending")
        )
      )
      .returning();

    if (!updatedOrder) {
      return Response.json(
        {
          error:
            "Order not found or already processed. Only pending orders can be updated.",
        },
        { status: 409 }
      );
    }

    return Response.json({
      success: true,
      message: isCancellation
        ? "Order cancelled successfully."
        : "Order marked as completed successfully.",
      order: updatedOrder,
    });

  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("Order status update failed:", error);

    return Response.json(
      { error: "Unable to update order status." },
      { status: 500 }
    );
  }
}
