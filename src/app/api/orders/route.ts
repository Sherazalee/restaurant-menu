
import { eq, desc, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  cartItems,
  menuItems,
  orders,
  orderItems,
} from "@/lib/db/schema";

import {
  requireCustomer,
  AuthorizationError,
} from "@/lib/authorization";

export const runtime = "nodejs";

// ==========================================
// GET: CUSTOMER ORDER HISTORY
// ==========================================

export async function GET() {
  try {
    const customer = await requireCustomer();

    const customerOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, customer.id))
      .orderBy(desc(orders.createdAt));

    if (customerOrders.length === 0) {
      return Response.json([]);
    }

    const orderIds = customerOrders.map((order) => order.id);

    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const result = customerOrders.map((order) => ({
      ...order,
      items: items.filter((item) => item.orderId === order.id),
    }));

    return Response.json(result);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to retrieve order history." },
      { status: 500 }
    );
  }
}

// ==========================================
// POST: CHECKOUT
// ==========================================

export async function POST() {
  try {
    const customer = await requireCustomer();

    const result = await db.transaction(async (tx) => {
      // Retrieve the customer's cart and current menu prices.
      const cart = await tx
        .select({
          cartId: cartItems.id,
          menuItemId: menuItems.id,
          name: menuItems.name,
          price: menuItems.price,
          quantity: cartItems.quantity,
          available: menuItems.available,
        })
        .from(cartItems)
        .innerJoin(
          menuItems,
          eq(cartItems.menuItemId, menuItems.id)
        )
        .where(eq(cartItems.userId, customer.id));

      if (cart.length === 0) {
        throw new Error("Your shopping cart is empty.");
      }

      // Validate availability and calculate the total in cents.
      let totalCents = 0;

      const preparedItems = cart.map((item) => {
        if (!item.available) {
          throw new Error(
            `${item.name} is currently unavailable. Remove it from your cart before checkout.`
          );
        }

        const unitPriceCents = Math.round(
          Number(item.price) * 100
        );

        if (
          !Number.isSafeInteger(unitPriceCents) ||
          unitPriceCents <= 0
        ) {
          throw new Error("Invalid menu price detected.");
        }

        const lineTotalCents =
          unitPriceCents * item.quantity;

        totalCents += lineTotalCents;

        return {
          menuItemId: item.menuItemId,
          itemName: item.name,
          quantity: item.quantity,
          unitPrice: (unitPriceCents / 100).toFixed(2),
          lineTotal: (lineTotalCents / 100).toFixed(2),
        };
      });

      if (
        !Number.isSafeInteger(totalCents) ||
        totalCents <= 0
      ) {
        throw new Error("Invalid order total.");
      }

      // Create the main order.
      const orderId = crypto.randomUUID();

      const [newOrder] = await tx
        .insert(orders)
        .values({
          id: orderId,
          userId: customer.id,
          status: "Pending",
          total: (totalCents / 100).toFixed(2),
        })
        .returning();

      // Save individual order items.
      await tx.insert(orderItems).values(
        preparedItems.map((item) => ({
          id: crypto.randomUUID(),
          orderId,
          menuItemId: item.menuItemId,
          itemName: item.itemName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
        }))
      );

      // Clear the customer's cart after successful inserts.
      await tx
        .delete(cartItems)
        .where(eq(cartItems.userId, customer.id));

      return {
        orderId: newOrder.id,
        status: newOrder.status,
        total: newOrder.total,
        createdAt: newOrder.createdAt,
        items: preparedItems,
      };
    });

    return Response.json(
      {
        success: true,
        message: "Your order has been placed successfully!",
        order: result,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Unable to place your order.";

    const clientErrorMessages = [
      "Your shopping cart is empty.",
      "is currently unavailable.",
      "Invalid menu price detected.",
      "Invalid order total.",
    ];

    const isClientError = clientErrorMessages.some(
      (text) =>
        message === text ||
        message.includes(text)
    );

    return Response.json(
      { error: message },
      { status: isClientError ? 400 : 500 }
    );
  }
}
