import { getSeries } from '../sales';
import { useEffect, useMemo, useState } from 'react';
import { apiRequest, getApiErrorMessage } from '../api';
import avatar from '../assets/dashboard/avatar.png';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import './admin-dashboard.css';

type DashboardOrder = {
  id: string;
  customer: string;
  product: string;
  orderedAt: string;
  saleDay: string;
  orderDay: string;
  total: number;
  status: string;
  paymentStatus: string;
  items: Array<{ name: string; quantity: number }>;
};

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;



function AdminDashboard() {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [error, setError] = useState('');

  const [days, setDays] = useState(7);
  const [metric, setMetric] = useState('sales');
  useEffect(() => {
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const result = await apiRequest<{orders: DashboardOrder[]}>('orders');
        if (active) { setOrders(result.orders); setError(''); }
      } catch (reason) {
        if (active) setError(getApiErrorMessage(reason));
      } finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 20000);
    window.addEventListener('focus', refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);

  const popularProducts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const order of orders) {
      if (order.status === 'Dibatalkan') continue;
      for (const item of order.items) {
        counts.set(item.name, (counts.get(item.name) ?? 0) + item.quantity);
      }
    }
    return [...counts.entries()].sort((first, second) => second[1] - first[1]).slice(0, 3);
  }, [orders]);
  const paidRevenue = orders
    .filter((order) => order.paymentStatus === 'Dibayar' && order.status !== 'Dibatalkan')
    .reduce((total, order) => total + order.total, 0);
  const series = getSeries(orders, days, metric);
  const peak = Math.max(1, ...series.map(point => point.value));
  const total = series.reduce((sum, point) => sum + point.value, 0);
  const display = (amount: number) => metric === 'sales' ? formatPrice(amount) : amount + ' pesanan';
  const customers = new Set(orders.map((order) => order.customer)).size;
  const pendingOrders = orders.filter((order) => order.status === 'Menunggu' || order.status === 'Diproses').length;
  const summaryCards = [
    { label: 'Total Penjualan Dibayar', value: formatPrice(paidRevenue), change: 'Pembayaran terkonfirmasi', icon: '↗', tone: 'green' },
    { label: 'Total Pesanan', value: String(orders.length), change: 'Semua status', icon: '▤', tone: 'orange' },
    { label: 'Pelanggan', value: String(customers), change: 'Dengan pesanan', icon: '♙', tone: 'blue' },
    { label: 'Perlu Diproses', value: String(pendingOrders), change: 'Menunggu / diproses', icon: '◷', tone: 'purple' },
  ];

  async function signOut() {
    await apiRequest('auth/logout', { method: 'POST' });
    window.location.href = '/admin_login';
  }

  return (
    <main className="admin-dashboard">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/admin_dashboard" aria-label="DAPO Admin Dashboard">
          <span className="admin-brand__mark" aria-hidden="true">
            <img className="admin-brand__box" src={brandBox} alt="" />
            <img className="admin-brand__hat" src={brandHat} alt="" />
          </span>
          <span>DAPO<span className="admin-brand__tag">ADMIN</span></span>
        </a>

        <div className="admin-sidebar__label">MENU UTAMA</div>
        <nav className="admin-menu" aria-label="Menu admin">
          <a className={activeNav === 'Dashboard' ? 'is-active' : ''} href="/admin_dashboard"><span>▦</span> Dashboard</a>
          <a className={activeNav === 'Pesanan' ? 'is-active' : ''} href="/admin_order"><span>▤</span> Pesanan <i>{pendingOrders}</i></a>
          <a className={activeNav === 'Produk' ? 'is-active' : ''} href="/admin_product"><span>▣</span> Produk</a>
          <a className={activeNav === 'Kategori' ? 'is-active' : ''} href="/admin_category"><span>▧</span> Kategori</a>
          <button className={activeNav === 'Pelanggan' ? 'is-active' : ''} onClick={() => setActiveNav('Pelanggan')} type="button"><span>♙</span> Pelanggan</button>
          <a className={activeNav === 'Membership' ? 'is-active' : ''} href="/admin_membership"><span>☆</span> Membership</a>
          <button className={activeNav === 'Ulasan' ? 'is-active' : ''} onClick={() => setActiveNav('Ulasan')} type="button"><span>☆</span> Ulasan</button>
        </nav>

        <div className="admin-sidebar__bottom">
          <div className="admin-sidebar__label">PREFERENSI</div>
          <button className={activeNav === 'Pengaturan' ? 'is-active' : ''} onClick={() => setActiveNav('Pengaturan')} type="button"><span>⚙</span> Pengaturan</button>
          <button className="admin-logout" onClick={signOut} type="button"><span>↪</span> Keluar</button>
          <div className="admin-sidebar__profile">
            <img src={avatar} alt="" />
            <div><strong>Admin DAPO</strong><small>Administrator</small></div>
            <span aria-hidden="true">⌄</span>
          </div>
        </div>
      </aside>

      <section className="admin-content">
        <header className="admin-topbar">
          <div className="admin-topbar__breadcrumb"><span>Admin</span><span aria-hidden="true">/</span><strong>{activeNav}</strong></div>
          <div className="admin-topbar__actions">
            <span className="admin-demo-chip">TERHUBUNG KE DATABASE</span>
            <button aria-label="Notifikasi" className="admin-notification" type="button">♧<i /></button>
            <button aria-label="Keluar dari admin" className="admin-topbar__avatar" onClick={signOut} type="button"><img src={avatar} alt="" /></button>
          </div>
        </header>

        <div className="admin-page-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-eyebrow">ADMIN_DASHBOARD</span>
              <h1>Dashboard</h1>
              <p>Selamat datang kembali, Admin. Berikut ringkasan aktivitas toko.</p>
            </div>
            <button className="admin-date-button" type="button"><span aria-hidden="true">▦</span> Data sepanjang waktu <span aria-hidden="true">⌄</span></button>
          </div>

          {error && <p className="admin-category-error" role="alert">{error}</p>}

          <section aria-label="Ringkasan performa" className="admin-metrics">
            {summaryCards.map((card) => (
              <article className="admin-metric-card" key={card.label}>
                <div className={`admin-metric-card__icon admin-metric-card__icon--${card.tone}`} aria-hidden="true">{card.icon}</div>
                <span className="admin-metric-card__label">{card.label}</span>
                <strong className="admin-metric-card__value">{card.value}</strong>
                <span className={`admin-metric-card__change${card.tone === 'purple' ? ' admin-metric-card__change--neutral' : ''}`}>{card.change}</span>
              </article>
            ))}
          </section>

          <section className="admin-dashboard-panels">
            <article className="admin-panel admin-sales-panel">
              <div className="admin-panel__heading">
                <div><h2>Ringkasan Penjualan</h2><p>{metric === 'sales' ? 'Pembayaran diterima, termasuk ongkir' : 'Pesanan masuk, tanpa pembatalan'}</p></div>
                <select aria-label="Periode grafik" value={days} onChange={e => setDays(Number(e.target.value))}>
                  {[7,14,30].map(n => <option key={n} value={n}>{n} hari terakhir</option>)}
                </select>
              </div>
              <div className="admin-sales-total"><strong>{display(total)}</strong>
                <select aria-label="Data grafik" value={metric} onChange={e => setMetric(e.target.value)}>
                  <option value="sales">Penjualan</option><option value="orders">Pesanan</option>
                </select>
              </div>
              <div className="admin-chart">
                <div className="admin-chart__grid">{[1,2/3,1/3,0].map(f => <span key={f}>{new Intl.NumberFormat('id-ID',{notation:'compact'}).format(Math.round(peak*f))}</span>)}</div>
                <div className="admin-chart__bars" style={{gridTemplateColumns:'repeat('+days+',minmax(0,1fr))',gap:days > 7 ? 3 : 10}}>
                  {series.map(({day,value},i) => <div className="admin-chart__column" key={day} tabIndex={0}
                    aria-label={day + ' ' + display(value)} data-label={day + ' · ' + display(value)}>
                    <span style={{height:(value / peak * 83)+'%',minHeight:value ? 3 : 0}} />
                    <small>{i % Math.ceil(days / 7) === 0 ? day.slice(8)+'/'+day.slice(5,7) : ' '}</small>
                  </div>)}
                </div>
              </div>
              {!total && <small>Belum ada {metric === 'sales' ? 'pembayaran terkonfirmasi' : 'pesanan'} pada periode ini.</small>}
            </article>

            <article className="admin-panel admin-popular-panel">
              <div className="admin-panel__heading">
                <div><h2>Produk Terlaris</h2><p>Berdasarkan item dalam pesanan</p></div>
                <button aria-label="Opsi produk terlaris" type="button">•••</button>
              </div>
              <div className="admin-popular-list">
                {popularProducts.length === 0
                  ? <p>Belum ada data penjualan.</p>
                  : popularProducts.map(([name, count], index) => (
                    <div key={name}><span className="admin-popular-rank">{String(index + 1).padStart(2, '0')}</span><span className="admin-popular-dot admin-popular-dot--green">{name.charAt(0)}</span><span className="admin-popular-name"><strong>{name}</strong><small>Food Kit</small></span><strong>{count} <small>terjual</small></strong></div>
                  ))}
              </div>
              <button className="admin-text-action" onClick={() => setActiveNav('Produk')} type="button">Lihat semua produk <span aria-hidden="true">→</span></button>
            </article>
          </section>

          <section className="admin-panel admin-orders-panel">
            <div className="admin-panel__heading">
              <div><h2>Pesanan Terbaru</h2><p>Pantau pesanan masuk dan status pemrosesan.</p></div>
              <a className="admin-orders-view" href="/admin_order">Lihat semua <span aria-hidden="true">→</span></a>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-orders-table">
                <thead><tr><th>ID Pesanan</th><th>Pelanggan</th><th>Produk</th><th>Tanggal</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {orders.length === 0 && <tr><td colSpan={6}>Belum ada pesanan di database.</td></tr>}
                  {orders.slice(0, 4).map((order) => (
                    <tr key={order.id}>
                      <td><a href="/admin_order">{order.id}</a></td>
                      <td>{order.customer}</td>
                      <td>{order.product}</td>
                      <td>{order.orderedAt}</td>
                      <td><strong>{formatPrice(order.total)}</strong></td>
                      <td><span className={`admin-order-status admin-order-status--${order.status === 'Diproses' ? 'processing' : order.status === 'Dikirim' ? 'shipping' : order.status === 'Selesai' ? 'complete' : 'pending'}`}>{order.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <footer className="admin-footer"><span>© 2026 DAPO Admin</span><span>Ringkasan dari database</span></footer>
        </div>
      </section>
    </main>
  );
}

export default AdminDashboard;
