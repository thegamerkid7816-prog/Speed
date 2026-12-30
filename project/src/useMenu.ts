import {useEffect, useState} from 'react';
import {fetchFoodKitProducts, type StoreProduct} from './foodKitCatalog';
import {getApiErrorMessage} from './api';
import {addCartItem} from './cart';

export function useMenu(category: string, featured: string[]) {
  const [catalog, setCatalog] = useState<StoreProduct[]>([]);
  const [message, setMessage] = useState('');
  useEffect(() => {
    fetchFoodKitProducts().then(setCatalog).catch(reason => setMessage(getApiErrorMessage(reason)));
  }, []);
  const items = catalog.filter(p => p.categorySlug === category ||
    (p.categorySlug === 'food-kit' && featured.includes(p.slug)));
  function add(product: StoreProduct) {
    addCartItem(product.slug, 1);
    setMessage(product.name + ' ditambahkan ke keranjang.');
  }
  return {items, message, add};
}
