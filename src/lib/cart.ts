export type CartItem = {
  productId: string;
  quantity: 1;
  addedAt: string;
};

const CART_PREFIX = "pixelmart.cart.v1";

function cartKey(userId: string): string {
  return `${CART_PREFIX}.${userId}`;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function readCart(userId: string): CartItem[] {
  if (!isBrowser() || !userId) return [];
  try {
    const raw = window.localStorage.getItem(cartKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
      .map((item) => ({
        productId: typeof item.productId === "string" ? item.productId : "",
        quantity: 1 as const,
        addedAt: typeof item.addedAt === "string" ? item.addedAt : new Date(0).toISOString(),
      }))
      .filter((item) => item.productId.length > 0);
  } catch {
    return [];
  }
}

function writeCart(userId: string, items: CartItem[]): void {
  if (!isBrowser() || !userId) return;
  window.localStorage.setItem(cartKey(userId), JSON.stringify(items));
}

export function addToCart(
  userId: string,
  productId: string,
): { ok: true; added: boolean; items: CartItem[] } {
  const items = readCart(userId);
  if (items.some((item) => item.productId === productId)) {
    return { ok: true, added: false, items };
  }
  const next: CartItem[] = [
    ...items,
    { productId, quantity: 1, addedAt: new Date().toISOString() },
  ];
  writeCart(userId, next);
  return { ok: true, added: true, items: next };
}

export function removeFromCart(userId: string, productId: string): CartItem[] {
  const next = readCart(userId).filter((item) => item.productId !== productId);
  writeCart(userId, next);
  return next;
}

export function clearCart(userId: string): void {
  if (!isBrowser() || !userId) return;
  window.localStorage.removeItem(cartKey(userId));
}

export function cartCount(userId: string): number {
  return readCart(userId).length;
}
