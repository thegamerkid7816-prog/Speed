export type CartLine = {
  slug: string;
  quantity: number;
};

const CART_STORAGE_KEY = 'dapo-cart';

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null || !('slug' in value) || !('quantity' in value)) {
    return false;
  }

  return typeof value.slug === 'string'
    && typeof value.quantity === 'number'
    && Number.isInteger(value.quantity)
    && value.quantity > 0;
}

export function readCart(): CartLine[] {
  const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
  if (!savedCart) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(savedCart);
    if (!Array.isArray(parsed) || !parsed.every(isCartLine)) {
      throw new TypeError('Cart data has an invalid shape.');
    }

    return parsed;
  } catch (error) {
    console.error('Unable to read the saved cart.', error);
    return [];
  }
}

export function writeCart(cart: CartLine[]) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

export function addCartItem(slug: string, quantity: number) {
  const cart = readCart();
  const existingItem = cart.find((item) => item.slug === slug);

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.push({ slug, quantity });
  }

  writeCart(cart);
}
