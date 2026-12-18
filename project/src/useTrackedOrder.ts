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
    let active = true;
    let refreshing = false;
    const query = {
      number: savedOrder.id,
      ...(savedOrder.accessToken ? { accessToken: savedOrder.accessToken } : {}),
    };

    async function refreshOrder(savedOrder: PersistedOrder) {
      if (refreshing) return;
      refreshing = true;
      try {
        const { order: liveOrder } = await apiRequest<{ order: LiveOrderStatus }>('orders', { query });
        if (!active) return;
        const hasChanged = savedOrder.status !== liveOrder.status
          || savedOrder.paymentStatus !== liveOrder.paymentStatus
          || savedOrder.subtotal !== liveOrder.subtotal
          || savedOrder.delivery !== liveOrder.delivery
          || savedOrder.total !== liveOrder.total;
        if (hasChanged) {
          const updatedOrder = { ...savedOrder, ...liveOrder };
          initialOrder.current = updatedOrder;
          saveCurrentOrder(updatedOrder);
          setOrder(updatedOrder);
        }
        setError('');
      } catch (reason) {
        if (active) setError(getApiErrorMessage(reason));
      } finally {
        refreshing = false;
      }
    }

    void refreshOrder(savedOrder);
    const intervalId = window.setInterval(() => {
      const currentOrder = initialOrder.current;
      if (currentOrder) void refreshOrder(currentOrder);
    }, 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  return { order, error };
}
