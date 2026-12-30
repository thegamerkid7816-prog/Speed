import { useEffect, useRef, useState } from 'react';
import { apiRequest, getApiErrorMessage } from './api';
import { readCurrentOrder, saveCurrentOrder, type PersistedOrder } from './checkoutOrder';

type LiveOrderStatus = Pick<PersistedOrder, 'id' | 'status' | 'paymentStatus' | 'subtotal' | 'delivery' | 'total'>;

export function useTrackedOrder() {
  const requested = ['/give-rating','/give_rating'].includes(window.location.pathname)
    ? new URLSearchParams(window.location.search).get('order') : null;
  const [order, setOrder] = useState(() => requested ? null : readCurrentOrder());
  const [error, setError] = useState('');
  const initialOrder = useRef(order);

  useEffect(() => {
    if (requested) {
      apiRequest<{order: PersistedOrder}>('orders', {query: {number: requested}})
        .then(response => setOrder(response.order))
        .catch(reason => setError(getApiErrorMessage(reason)));
      return;
    }
    const savedOrder = initialOrder.current;
    if (!savedOrder) return;
    const query = {
      number: savedOrder.id,
      ...(savedOrder.accessToken ? { accessToken: savedOrder.accessToken } : {}),
    };
    apiRequest<{ order: LiveOrderStatus }>('orders', { query })
      .then(({ order: liveOrder }) => {
        const {status, paymentStatus, subtotal, delivery, total} = liveOrder;
        const updatedOrder = { ...savedOrder, status, paymentStatus, subtotal, delivery, total };
        saveCurrentOrder(updatedOrder);
        setOrder(updatedOrder);
      })
      .catch((reason: unknown) => setError(getApiErrorMessage(reason)));
  }, [requested]);

  return { order, error };
}
