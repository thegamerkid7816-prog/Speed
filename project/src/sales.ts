type Sale = {
  orderDay: string;
  saleDay: string;
  status: string;
  paymentStatus: string;
  total: number;
};

export function getSeries(orders: Sale[], days: number, metric: string, today = Date.now()) {
  const date = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Jakarta'});
  const totals = new Map<string, number>();
  for (const order of orders) {
    if (order.status === 'Dibatalkan' || (metric === 'sales' && order.paymentStatus !== 'Dibayar')) continue;
    const day = metric === 'sales' ? order.saleDay : order.orderDay;
    totals.set(day, (totals.get(day) ?? 0) + (metric === 'sales' ? order.total : 1));
  }
  return Array.from({length:days}, (_, i) => {
    const day = date.format(new Date(today - (days - i - 1) * 86400000));
    return {day, value: totals.get(day) ?? 0};
  });
}
