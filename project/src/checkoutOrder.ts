export type PaymentMethod = 'bank-transfer' | 'e-wallet' | 'cash-on-delivery';

export type CheckoutDetails = {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  district?: string;
  postalCode: string;
  deliveryNote: string;
  payment: PaymentMethod;
};

export type PersistedOrder = {
  id: string;
  accessToken: string | null;
  subtotal: number;
  delivery: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  status: string;
  details: CheckoutDetails;
  items: Array<{
    slug: string;
    reviewed?: boolean;
    name: string;
    image: string;
    price: number;
    quantity: number;
  }>;
};

const CHECKOUT_STORAGE_KEY = 'dapo-checkout-details';
const CURRENT_ORDER_STORAGE_KEY = 'dapo-current-order';

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'bank-transfer' || value === 'e-wallet' || value === 'cash-on-delivery';
}

function isCheckoutDetails(value: unknown): value is CheckoutDetails {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return 'name' in value
    && typeof value.name === 'string'
    && 'phone' in value
    && typeof value.phone === 'string'
    && 'email' in value
    && typeof value.email === 'string'
    && 'address' in value
    && typeof value.address === 'string'
    && 'city' in value
    && typeof value.city === 'string'
    && 'postalCode' in value
    && typeof value.postalCode === 'string'
    && 'deliveryNote' in value
    && typeof value.deliveryNote === 'string'
    && 'payment' in value
    && isPaymentMethod(value.payment);
}

export function saveCheckoutDetails(details: CheckoutDetails) {
  window.sessionStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(details));
}

export function readCheckoutDetails(): CheckoutDetails | null {
  const savedDetails = window.sessionStorage.getItem(CHECKOUT_STORAGE_KEY);
  if (!savedDetails) return null;

  try {
    const parsed: unknown = JSON.parse(savedDetails);
    if (!isCheckoutDetails(parsed)) {
      throw new TypeError('Checkout details have an invalid shape.');
    }
    return parsed;
  } catch (error) {
    console.error('Unable to read saved checkout details.', error);
    return null;
  }
}

export function saveCurrentOrder(order: PersistedOrder) {
  window.sessionStorage.setItem(CURRENT_ORDER_STORAGE_KEY, JSON.stringify(order));
}

export function readCurrentOrder(): PersistedOrder | null {
  const savedOrder = window.sessionStorage.getItem(CURRENT_ORDER_STORAGE_KEY);
  if (!savedOrder) return null;

  try {
    const parsed: unknown = JSON.parse(savedOrder);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new TypeError('Saved order has an invalid shape.');
    }
    const order = parsed as PersistedOrder;
    if (
      typeof order.id !== 'string'
      || (order.accessToken !== null && typeof order.accessToken !== 'string')
      || typeof order.total !== 'number'
      || typeof order.subtotal !== 'number'
      || typeof order.delivery !== 'number'
      || !isPaymentMethod(order.paymentMethod)
      || typeof order.paymentStatus !== 'string'
      || typeof order.status !== 'string'
      || !isCheckoutDetails(order.details)
      || !Array.isArray(order.items)
      || !order.items.every((item) => typeof item.slug === 'string'
        && typeof item.name === 'string'
        && typeof item.image === 'string'
        && typeof item.price === 'number'
        && Number.isInteger(item.quantity)
        && item.quantity > 0)
    ) {
      throw new TypeError('Saved order has an invalid shape.');
    }
    return order;
  } catch (error) {
    console.error('Unable to read saved order.', error);
    return null;
  }
}
