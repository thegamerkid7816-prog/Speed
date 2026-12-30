import { useEffect, useState } from 'react';
import { apiRequest, getApiErrorMessage } from '../api';
import { fetchFoodKitProducts, type StoreProduct } from '../foodKitCatalog';
import type { CartLine } from '../cart';
import './commerce.css';

export type Commerce = {
  rates: Record<string, number>;
  freeFrom: number;
  discount: number;
  customer: boolean;
  member: { status: string; nextBilling: string | null; points: number } | null;
};

export function useBasket(cart: CartLine[]) {
  const [data, setData] = useState<{ products: StoreProduct[]; rules: Commerce }>();
  const [problem, setProblem] = useState('');
  const [district, setDistrict] = useState(() => sessionStorage.getItem('dapo-district') ?? '');
  useEffect(() => {
    Promise.all([fetchFoodKitProducts(), apiRequest<Commerce>('commerce')])
      .then(([products, rules]) => setData({ products, rules }))
      .catch(reason => setProblem(getApiErrorMessage(reason)));
  }, []);
  const rules = data?.rules;
  const discount = rules?.discount ?? 0;
  const cartProducts = cart.flatMap(line => {
    const product = data?.products.find(p => p.slug === line.slug);
    return product ? [{ ...product, quantity: line.quantity,
      price: Math.round(product.price * (100 - discount) / 100) }] : [];
  });
  const unavailable = cart.filter(line => !cartProducts.some(p => p.slug === line.slug));
  const overLimit = cartProducts.some(p => p.quantity > Math.min(99, p.stock ?? 0));
  const subtotal = cartProducts.reduce((sum, p) => sum + p.price * p.quantity, 0);
  const rate = rules?.rates[district];
  const delivery = rules && typeof rate === 'number' ? (subtotal >= rules.freeFrom ? 0 : rate) : null;
  const picker = rules && <label className="district-picker">Kecamatan di Kota Bandung
    <select required name="district" value={district} onChange={event => {
      setDistrict(event.target.value);
      sessionStorage.setItem('dapo-district', event.target.value);
    }}>
      <option value="">Pilih kecamatan</option>
      {Object.keys(rules.rates).map(name => <option key={name}>{name}</option>)}
    </select>
    <small>Gratis ongkir mulai Rp{rules.freeFrom.toLocaleString('id-ID')} setelah diskon.</small>
  </label>;
  return { catalog: data?.products ?? [], cartProducts, subtotal, delivery, picker, district, discount, unavailable,
    blocked: overLimit || unavailable.length > 0, problem, loading: !data && !problem };
}
