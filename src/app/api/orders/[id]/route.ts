
import { eq, and } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders, orderItems } from "@/lib/db/schema";
import {
  requireCustomer,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET: Retrieve one order belonging to the logged-in customer.
export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const customer = await requireCustomer();
    const { id } = await params;

    if (!id || id.length > 100) {
      return Response.json(
        { error: "Invalid order ID." },
        { status: 400 }
      );
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.id, id),
          eq(orders.userId, customer.id)
        )
      )
      .limit(1);

    if (!order) {
      return Response.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    return Response.json({
      ...order,
      items,
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to retrieve order details." },
      { status: 500 }
    );
  }
}
