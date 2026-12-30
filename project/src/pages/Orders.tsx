import SnapPayment from './SnapPayment';
import { useEffect, useState } from 'react';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';

import { apiRequest, getApiErrorMessage, type ApiUser } from '../api';
import { getFoodKitImage } from '../foodKitCatalog';
import { readCart, writeCart } from '../cart';
import { readCurrentOrder } from '../checkoutOrder';
import './cart.css';
import './commerce.css';

type Order = {
  id: string; orderedAt: string; address: string;
  online: boolean; status: string; total: number; delivery: number; paymentMethod: string; paymentStatus: string;
  items: {name: string; image: string; slug: string | null; reviewed: boolean; quantity: number; price: number}[];
};
const tabs = ['Pesanan Diproses', 'Dalam Pengiriman', 'Pesanan Sampai', 'Riwayat Pesanan'];
const money = (amount: number) => 'Rp' + amount.toLocaleString('id-ID');

function reorder(order: Order) {
  const lines = readCart();
  for (const item of order.items) {
    if (!item.slug) continue;
    const line = lines.find(entry => entry.slug === item.slug);
    if (line) line.quantity += item.quantity;
    else lines.push({slug: item.slug, quantity: item.quantity});
  }
  writeCart(lines);
  window.location.href = '/cart';
}

const stages = ['Menunggu','Diproses','Dikirim','Sampai','Selesai'];
export default function Orders({tracking = false}: {tracking?: boolean}) {
  const number = tracking ? new URLSearchParams(window.location.search).get('order') || readCurrentOrder()?.id : null;
  const [orders, setOrders] = useState<Order[]>();
  const [user, setUser] = useState<ApiUser | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState(window.location.pathname === '/riwayat-pesanan' ? 3 : 0);
  useEffect(() => {
    let active = true;
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
      const { user } = await apiRequest<{user: ApiUser | null}>('auth/me');
      if (!active) return;
      setError('');
      if (user?.role === 'admin') { window.location.replace('/admin_order'); return; }
      setUser(user);
      if (tracking && number) {
        const saved = readCurrentOrder();
        const query = {number, ...(!user && saved?.id === number && saved.accessToken ? {accessToken:saved.accessToken} : {})};
        const result = await apiRequest<{order: Order}>('orders', {query});
        if (active) setOrders([result.order]);
      } else if (user) {
        setOrders((await apiRequest<{orders: Order[]}>('orders')).orders);
      } else {
        const saved = readCurrentOrder();
        if (!saved?.accessToken) { setOrders([]); return; }
        const result = await apiRequest<{order: Order}>('orders', {query: {number: saved.id, accessToken: saved.accessToken}});
        setOrders([result.order]);
      }
      } catch (reason) {
        if (active) setError(getApiErrorMessage(reason));
      } finally { loading = false; }
    }
    void load();
    const timer = window.setInterval(load, 15000);
    window.addEventListener('focus', load);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', load); };
  }, [number,tracking]);
  const visible = orders?.filter(order => {
    if (tracking) return true;
    const closed = ['Selesai','Dibatalkan'].includes(order.status) || order.paymentStatus === 'Gagal';
    if (tab === 3) return closed;
    if (closed) return false;
    return tab === 0 ? ['Menunggu','Diproses'].includes(order.status) :
      order.status === (tab === 1 ? 'Dikirim' : 'Sampai');
  });

  return <main className="cart-page orders-page">
    <header className="cart-header">
        <a className="cart-brand" href="/dashboard" aria-label="DAPO Beranda">
          <span className="cart-brand__mark" aria-hidden="true">
            <img className="cart-brand__box" src={brandBox} alt="" />
            <img className="cart-brand__hat" src={brandHat} alt="" />
          </span>
          <span className="cart-brand__name">DAPO</span>
        </a>
        <nav className="cart-nav" aria-label="Navigasi utama">
          <a href="/dashboard">Beranda</a>
          <a href="/food-kits">Food Kits</a>
          <a href="/categories">Kategori</a>
          <a href="/about-us">Tentang Kami</a>
        </nav>
        <div className="cart-header__actions">
          <a className="cart-header__basket" href="/cart" aria-label="Keranjang belanja">
            <img src={basket} alt="" />
          </a>
          <a className="cart-header__avatar" href="/profile-page-1" aria-label="Profil pengguna">
            <img src={avatar} alt="" />
          </a>
        </div>
      </header>
    <div className="orders-shell">
      <aside>
        <img src={avatar} alt="" />
        <strong>{user?.name ?? 'Tamu'}</strong><small>{user?.email}</small>
        <a href={user ? '/profile-page-1' : '/?next=orders'}>{user ? 'Data Diri' : 'Masuk untuk melihat semua pesanan'}</a>
        <a href="/membership">Membership</a>
        <a aria-current="page" href="/orders">Status Pesanan</a>
        {user && <button onClick={async () => {
          try { await apiRequest('auth/logout', {method:'POST'}); window.location.replace('/'); }
          catch (reason) { setError(getApiErrorMessage(reason)); }
        }}>Keluar Sesi</button>}
      </aside>
      <section aria-label="Status Pesanan">
        {tracking ? <div className="track-title"><a href="/orders">← Semua pesanan</a><h1>Lacak Pesanan</h1></div> : <nav>{tabs.map((label, index) => <button key={label} aria-pressed={tab === index} onClick={() => setTab(index)}>{label}</button>)}</nav>}
        {error ? <p role="alert">{error} <a href="/orders">Coba lagi</a></p> :
          !visible ? <p role="status">Memuat pesanan…</p> : !visible.length ?
          <article>Belum ada pesanan di sini. <a href="/food-kits">Pilih Food Kit</a></article> :
          visible.map(order => <article key={order.id}>
            <div className="order-info"><span>#{order.id} · {order.orderedAt}</span><strong>{order.paymentStatus === 'Gagal' ? 'Pembayaran gagal' : order.status}</strong></div>
            {tracking && order.status !== 'Dibatalkan' && order.paymentStatus !== 'Gagal' && <ol className="order-progress" aria-label="Tahapan pengiriman">
              {stages.map((stage, i) => <li key={stage} className={i <= stages.indexOf(order.status) ? 'reached' : ''}
                aria-current={stage === order.status ? 'step' : undefined}><span>{i < stages.indexOf(order.status) ? '✓' : i + 1}</span>{stage}</li>)}
            </ol>}
            {order.items.map((item, index) => <div className="order-line" key={index}>
              <img src={getFoodKitImage(item.image,item.slug ?? undefined)} alt="" />
              <div><strong>{item.name}</strong>
                {user && order.status === 'Selesai' && order.paymentStatus !== 'Gagal' && item.slug && <p>{item.reviewed ? 'Sudah diulas' :
                  <a href={'/give-rating?order=' + encodeURIComponent(order.id) + '&product=' + encodeURIComponent(item.slug)}>Beri Ulasan</a>}</p>}<p>{item.quantity} × {money(item.price)}</p></div>
              <strong>{money(item.price * item.quantity)}</strong>
            </div>)}
            <div className="order-info"><span>Ongkir {money(order.delivery)}</span><strong>Total {money(order.total)}</strong></div>
            {tracking && order.online && order.status === 'Menunggu' && order.paymentStatus === 'Menunggu' &&
              <SnapPayment number={order.id} accessToken={user ? null : readCurrentOrder()?.accessToken} />}
            <details open={tracking}><summary>Detail pesanan</summary><p>{order.address}</p><p>{order.paymentMethod} · {order.paymentStatus}</p></details>
            <div className="order-buttons">
              {!tracking && <a href={'/track-order?order=' + encodeURIComponent(order.id)}>Lacak Pesanan</a>}
              {order.items.some(item => item.slug) && <button onClick={() => reorder(order)}>Pesan Lagi</button>}
            </div>
          </article>)}
      </section>
    </div>
    <footer className="cart-footer">
        <span>DAPO</span><p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
        <a href="/about-us">Tentang Kami</a>
      </footer>
  </main>;
}
