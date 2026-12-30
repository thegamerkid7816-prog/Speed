import { useEffect, useMemo, useState, type FormEvent } from 'react';
import avatar from '../assets/dashboard/avatar.png';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import { apiRequest, getApiErrorMessage } from '../api';
import { getFoodKitImage } from '../foodKitCatalog';
import './admin-dashboard.css';
import './admin-product.css';
import './admin-order.css';

type OrderStatus = 'Menunggu' | 'Diproses' | 'Dikirim' | 'Sampai' | 'Selesai' | 'Dibatalkan';
type AdminOrderEntry = {
  id: string;
  customer: string;
  email: string;
  product: string;
  image: string;
  orderedAt: string;
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  online: boolean;
  delivery: number;
  deliveryNote: string;
  phone: string;
  items: {name:string; image:string; quantity:number; price:number}[];
  address: string;
};
type StatusFilter = 'Semua' | OrderStatus;

const statuses: OrderStatus[] = ['Menunggu', 'Diproses', 'Dikirim', 'Sampai', 'Selesai', 'Dibatalkan'];
function formatPrice(value: number) {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function AdminOrder() {
  const [orders, setOrders] = useState<AdminOrderEntry[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [payment, setPayment] = useState('');
  const [draftStatus, setDraftStatus] = useState<OrderStatus>('Menunggu');
  const [gateway,setGateway] = useState(false);
  const [notice,setNotice] = useState('');
  const [error, setError] = useState('');
  const selectedOrder = orders.find((order) => order.id === selectedOrderId) ?? null;

  function applyOrders(savedOrders: AdminOrderEntry[]) {
    setOrders(savedOrders.map((order) => ({
      ...order,
      image: getFoodKitImage(order.image),
    })));
  }

  useEffect(() => {
    let active = true;
    let busy = false;
    async function refresh() {
      if (busy || selectedOrderId) return;
      busy = true;
      try {
        const response = await apiRequest<{orders:AdminOrderEntry[]}>('orders');
        if (active) applyOrders(response.orders);
        const sync = await apiRequest<{configured?:boolean;paymentStatus?:string}>('snap/sync',{method:'POST',body:{}});
        if (!active) return;
        setGateway(sync.configured !== false);
        setNotice('');
        if (sync.paymentStatus && sync.paymentStatus !== 'Menunggu') {
          const updated = await apiRequest<{orders:AdminOrderEntry[]}>('orders');
          if (active) applyOrders(updated.orders);
        }
      } catch (reason) { if (active) setNotice(getApiErrorMessage(reason)); }
      finally { busy=false; }
    }
    void refresh();
    const timer = window.setInterval(refresh,15000);
    window.addEventListener('focus',refresh);
    return () => {active=false;window.clearInterval(timer);window.removeEventListener('focus',refresh);};
  }, [selectedOrderId]);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return orders.filter((order) => {
      const matchesSearch = `${order.id} ${order.customer} ${order.email} ${order.product}`.toLocaleLowerCase().includes(normalizedSearch);
      return matchesSearch && (statusFilter === 'Semua' || order.status === statusFilter);
    });
  }, [orders, search, statusFilter]);

  async function signOut() {
    await apiRequest('auth/logout', { method: 'POST' });
    window.location.href = '/admin_login';
  }

  function openOrder(order: AdminOrderEntry) {
    setSelectedOrderId(order.id);
    setDraftStatus(order.status);
    setPayment(order.paymentStatus);
    setError('');
  }

  async function saveOrderStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedOrder) {
      return;
    }

    if (payment === 'Dibayar' && selectedOrder.paymentStatus !== payment &&
        !window.confirm('Pembayaran ' + formatPrice(selectedOrder.total) + ' untuk ' + selectedOrder.id + ' sudah diterima? Konfirmasi ini masuk ke laporan penjualan.')) return;
    try {
      const { orders: savedOrders } = await apiRequest<{ orders: AdminOrderEntry[] }>(
        'orders',
        { method: 'PATCH', query: { number: selectedOrder.id }, body: { status: draftStatus, previousStatus: selectedOrder.status, paymentStatus: payment } },
      );
      applyOrders(savedOrders);
      setSelectedOrderId(null);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  return (
    <main className="admin-dashboard admin-products-page admin-orders-page">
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
          <a href="/admin_dashboard"><span>▦</span> Dashboard</a>
          <a className="is-active" href="/admin_order" aria-current="page"><span>▤</span> Pesanan <i>{orders.filter((order) => order.status === 'Menunggu').length}</i></a>
          <a href="/admin_product"><span>▣</span> Produk</a>
          <a href="/admin_category"><span>▧</span> Kategori</a>
          <a href="/admin_customers"><span>♙</span> Pelanggan</a>
          <a href="/admin_membership"><span>☆</span> Membership</a>
          <a href="/admin_reviews"><span>☆</span> Ulasan</a>
          <a href="/admin_settings"><span>⚙</span> Pengaturan</a>
        </nav>
        <div className="admin-sidebar__bottom">
          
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
          <div className="admin-topbar__breadcrumb"><a href="/admin_dashboard">Admin</a><span aria-hidden="true">/</span><strong>Pesanan</strong></div>
          <div className="admin-topbar__actions">
            <span className="admin-demo-chip">TERHUBUNG KE DATABASE</span>
            <button aria-label="Notifikasi" className="admin-notification" type="button">♧<i /></button>
            <button aria-label="Keluar dari admin" className="admin-topbar__avatar" onClick={signOut} type="button"><img src={avatar} alt="" /></button>
          </div>
        </header>

        <div className="admin-page-content admin-products-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-eyebrow">ADMIN_ORDER</span>
              <h1>Pesanan</h1>
              <p>Pantau pesanan masuk dan perbarui status pemrosesan.</p>
            </div>
          </div>

          {notice && <p role="status">{notice}</p>}
          {error && <p className="admin-category-error" role="alert">{error}</p>}
          <section aria-label="Ringkasan pesanan" className="admin-product-stats">
            <article><span>Total Pesanan</span><strong>{orders.length}</strong></article>
            <article><span>Perlu Diproses</span><strong>{orders.filter((order) => order.status === 'Menunggu' || order.status === 'Diproses').length}</strong></article>
            <article><span>Selesai</span><strong>{orders.filter((order) => order.status === 'Selesai').length}</strong></article>
          </section>

          <section className="admin-panel admin-product-panel">
            <div className="admin-product-panel__heading">
              <div><h2>Daftar Pesanan</h2><p>{filteredOrders.length} pesanan ditemukan</p></div>
              <label className="admin-product-search">
                <span aria-hidden="true">⌕</span>
                <input aria-label="Cari pesanan" onChange={(event) => setSearch(event.target.value)} placeholder="Cari ID, pelanggan..." value={search} />
              </label>
            </div>

            <div aria-label="Filter status pesanan" className="admin-product-tabs" role="group">
              {(['Semua', ...statuses] as StatusFilter[]).map((status) => {
                const count = status === 'Semua' ? orders.length : orders.filter((order) => order.status === status).length;
                return (
                  <button aria-pressed={statusFilter === status} className={statusFilter === status ? 'is-active' : ''} key={status} onClick={() => setStatusFilter(status)} type="button">
                    {status}<span>{count}</span>
                  </button>
                );
              })}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="admin-products-empty">
                <span aria-hidden="true">⌕</span>
                <strong>Pesanan tidak ditemukan</strong>
                <p>Coba ubah kata pencarian atau filter status yang dipilih.</p>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-orders-admin-table">
                  <thead><tr><th>ID Pesanan</th><th>Pelanggan</th><th>Produk</th><th>Tanggal</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr key={order.id}>
                        <td><strong className="admin-order-id">{order.id}</strong></td>
                        <td><span className="admin-order-customer"><strong>{order.customer}</strong><small>{order.email}</small></span></td>
                        <td>
                          <span className="admin-order-product">
                            <img src={order.image} alt="" />
                            <strong>{order.product}</strong>
                          </span>
                        </td>
                        <td>{order.orderedAt}</td>
                        <td><strong className="admin-order-total">{formatPrice(order.total)}</strong></td>
                        <td><small>{order.paymentStatus}</small><br /><span className={`admin-order-badge admin-order-badge--${order.status.toLocaleLowerCase()}`}>{order.status}</span></td>
                        <td><div className="admin-product-row-actions"><button aria-label={`Kelola pesanan ${order.id}`} onClick={() => openOrder(order)} type="button">Edit</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <footer className="admin-footer"><span>© 2026 DAPO Admin</span><span>Pesanan tersimpan di database</span></footer>
        </div>
      </section>

      {selectedOrder && (
        <div className="admin-product-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrderId(null); }}>
          <section aria-labelledby="admin-order-detail-title" aria-modal="true" className="admin-product-modal admin-order-modal" role="dialog">
            <div className="admin-product-modal__heading">
              <div><span className="admin-eyebrow">{selectedOrder.id}</span><h2 id="admin-order-detail-title">Detail Pesanan</h2></div>
              <button aria-label="Tutup detail pesanan" onClick={() => setSelectedOrderId(null)} type="button">×</button>
            </div>
            <div className="admin-order-detail">
              <div className="admin-order-detail__customer"><span className="admin-order-avatar" aria-hidden="true">{selectedOrder.customer.charAt(0)}</span><div><strong>{selectedOrder.customer}</strong><small>{selectedOrder.email}</small></div></div>
              {selectedOrder.items.map((item, index) => <div key={index} className="admin-order-detail__product">
                <img src={getFoodKitImage(item.image)} alt="" />
                <div><strong>{item.name}</strong><small>{item.quantity} × {formatPrice(item.price)}</small></div>
                <strong>{formatPrice(item.quantity * item.price)}</strong>
              </div>)}
              <p>{selectedOrder.phone} · Ongkir {formatPrice(selectedOrder.delivery)}</p>
              {selectedOrder.deliveryNote && <p>Catatan: {selectedOrder.deliveryNote}</p>}
              <dl><div><dt>Tanggal Pesanan</dt><dd>{selectedOrder.orderedAt}</dd></div><div><dt>Metode Pembayaran</dt><dd>{selectedOrder.paymentMethod}</dd></div><div><dt>Alamat Pengiriman</dt><dd>{selectedOrder.address}</dd></div><div><dt>Total Pembayaran</dt><dd>{formatPrice(selectedOrder.total)}</dd></div></dl>
            </div>
            <form className="admin-product-form admin-order-status-form" onSubmit={saveOrderStatus}>
              {error && <p role="alert">{error}</p>}
              <label>Status Pembayaran<select value={payment} disabled={(gateway && selectedOrder.online) || selectedOrder.paymentStatus === 'Dibayar' || draftStatus === 'Dibatalkan'} onChange={event => setPayment(event.target.value)}>
                <option>Menunggu</option><option>Dibayar</option><option>Gagal</option>
              </select></label>
              <label>Status Pesanan<select disabled={['Selesai','Dibatalkan'].includes(selectedOrder.status)} onChange={(event) => {
                setDraftStatus(event.target.value as OrderStatus);
                if (event.target.value === 'Dibatalkan') setPayment(selectedOrder.paymentStatus);
              }} value={draftStatus}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
              <div className="admin-product-form__actions">
                <button className="admin-product-cancel" onClick={() => setSelectedOrderId(null)} type="button">Tutup</button>
                <button className="admin-product-save" type="submit">Simpan Status</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminOrder;
