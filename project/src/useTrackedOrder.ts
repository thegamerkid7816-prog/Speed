import { useEffect, useRef, useState } from 'react';
import { apiRequest, getApiErrorMessage } from './api';
import { readCurrentOrder, saveCurrentOrder, type PersistedOrder } from './checkoutOrder';

type LiveOrderStatus = Pick<PersistedOrder, 'id' | 'status' | 'paymentStatus' | 'subtotal' | 'delivery' | 'total'>;

export function useTrackedOrder() {
  const [order, setOrder] = useState(readCurrentOrder);
  const [error, setError] = useState('');
  const initialOrder = useRef(order);

  useEffect(() => {
    const savedOrder = initialOrder.current;
    if (!savedOrder) return;
    const query = {
      number: savedOrder.id,
      ...(savedOrder.accessToken ? { accessToken: savedOrder.accessToken } : {}),
    };
    apiRequest<{ order: LiveOrderStatus }>('orders', { query })
      .then(({ order: liveOrder }) => {
        const updatedOrder = { ...savedOrder, ...liveOrder };
        saveCurrentOrder(updatedOrder);
        setOrder(updatedOrder);
      })
      .catch((reason: unknown) => setError(getApiErrorMessage(reason)));
  }, []);

  return { order, error };
}
