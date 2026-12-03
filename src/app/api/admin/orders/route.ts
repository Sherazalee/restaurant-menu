
import { desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders, orderItems, user } from "@/lib/db/schema";
import {
  requireStaffOrAdmin,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

// ==========================================
// GET: VIEW CUSTOMER ORDERS
// STAFF AND ADMIN ONLY
// ==========================================

export async function GET() {
  try {
    await requireStaffOrAdmin();

    const rows = await db
      .select({
        orderId: orders.id,
        status: orders.status,
        total: orders.total,
        createdAt: orders.createdAt,
        cancellationReason: orders.cancellationReason,
        cancelledBy: orders.cancelledBy,

        customerId: user.id,
        customerName: user.name,
        customerEmail: user.email,

        itemId: orderItems.id,
        itemName: orderItems.itemName,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        lineTotal: orderItems.lineTotal,
      })
      .from(orders)
      .innerJoin(user, eq(orders.userId, user.id))
      .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
      .orderBy(desc(orders.createdAt));

    const orderMap = new Map<
      string,
      {
        id: string;
        status: string;
        total: string;
        createdAt: Date;
        cancellationReason: string | null;
        cancelledBy: string | null;
        customerId: string;
        customerName: string;
        customerEmail: string;
        items: {
          id: string;
          itemName: string;
          quantity: number;
          unitPrice: string;
          lineTotal: string;
        }[];
      }
    >();

    for (const row of rows) {
      let order = orderMap.get(row.orderId);

      if (!order) {
        order = {
          id: row.orderId,
          status: row.status,
          total: row.total,
          createdAt: row.createdAt,
          cancellationReason: row.cancellationReason,
          cancelledBy: row.cancelledBy,
          customerId: row.customerId,
          customerName: row.customerName,
          customerEmail: row.customerEmail,
          items: [],
        };

        orderMap.set(row.orderId, order);
      }

      if (row.itemId !== null) {
        order.items.push({
          id: row.itemId,
          itemName: row.itemName!,
          quantity: row.quantity!,
          unitPrice: row.unitPrice!,
          lineTotal: row.lineTotal!,
        });
      }
    }

    return Response.json(Array.from(orderMap.values()));

  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("Order retrieval failed:", error);

    return Response.json(
      { error: "Unable to retrieve customer orders." },
      { status: 500 }
    );
  }
}
