import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cartLinesMatch, mergedCartQuantity } from "@/lib/account-security";

export async function mergeGuestCartIntoAccount(userId: string, guestToken?: string | null): Promise<string | null> {
  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({ where: { userId }, select: { id: true } });
    if (!customer) return null;

    const accountCart = await tx.cart.findFirst({
      where: { customerId: customer.id },
      orderBy: { updatedAt: "desc" }
    });
    const guestCart = guestToken
      ? await tx.cart.findUnique({ where: { token: guestToken }, include: { items: true } })
      : null;
    if (!guestCart || (guestCart.customerId !== null && guestCart.customerId !== customer.id)) {
      return accountCart?.token ?? null;
    }
    if (!accountCart || accountCart.id === guestCart.id) {
      await tx.cart.update({
        where: { id: guestCart.id },
        data: { customerId: customer.id, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
      });
      return guestCart.token;
    }

    const accountItems = await tx.cartItem.findMany({ where: { cartId: accountCart.id } });
    for (const guestItem of guestCart.items) {
      const match = accountItems.find((item) => cartLinesMatch(item, guestItem));
      if (match) {
        const quantity = mergedCartQuantity(match.quantity, guestItem.quantity);
        await tx.cartItem.update({
          where: { id: match.id },
          data: { quantity }
        });
        match.quantity = quantity;
      } else {
        const created = await tx.cartItem.create({
          data: {
            cartId: accountCart.id,
            productId: guestItem.productId,
            quantity: guestItem.quantity,
            selectedVariant: guestItem.selectedVariant,
            customisation: guestItem.customisation === null ? Prisma.JsonNull : guestItem.customisation as Prisma.InputJsonValue
          }
        });
        accountItems.push(created);
      }
    }
    await tx.cart.delete({ where: { id: guestCart.id } });
    await tx.cart.update({
      where: { id: accountCart.id },
      data: { expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
    });
    return accountCart.token;
  });
}
