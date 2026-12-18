import { useEffect, useMemo, useState, type FormEvent } from 'react';
import avatar from '../assets/dashboard/avatar.png';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import { apiRequest, getApiErrorMessage } from '../api';
import { foodKitProducts } from '../foodKitCatalog';
import './admin-dashboard.css';
import './admin-product.css';
import './admin-order.css';

type OrderStatus = 'Menunggu' | 'Diproses' | 'Dikirim' | 'Selesai' | 'Dibatalkan';
type AdminOrderEntry = {
  id: string;
  customer: string;
  email: string;
  product: string;
  image: string;
  orderedAt: string;
  total: number;
  status: OrderStatus;
  paymentStatus: 'Menunggu' | 'Dibayar' | 'Gagal';
  paymentMethod: string;
  address: string;
};
type StatusFilter = 'Semua' | OrderStatus;

const statuses: OrderStatus[] = ['Menunggu', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];
const STORAGE_KEY = 'dapo-admin-orders';

const sampleOrders: AdminOrderEntry[] = [
  { id: 'DP-24001', customer: 'Nadia Putri', email: 'nadia.putri@email.com', product: foodKitProducts[0].name, image: foodKitProducts[0].image, orderedAt: '02 Des 2026, 10:24', total: 135000, status: 'Menunggu', paymentStatus: 'Menunggu', paymentMethod: 'Transfer bank', address: 'Jl. Melati No. 12, Bandung' },
  { id: 'DP-24002', customer: 'Rizky Pratama', email: 'rizky.pratama@email.com', product: foodKitProducts[1].name, image: foodKitProducts[1].image, orderedAt: '02 Des 2026, 09:51', total: 60000, status: 'Diproses', paymentStatus: 'Dibayar', paymentMethod: 'QRIS', address: 'Jl. Cempaka No. 8, Jakarta Selatan' },
  { id: 'DP-24003', customer: 'Siti Rahma', email: 'siti.rahma@email.com', product: foodKitProducts[2].name, image: foodKitProducts[2].image, orderedAt: '01 Des 2026, 16:42', total: 45000, status: 'Dikirim', paymentStatus: 'Dibayar', paymentMethod: 'E-wallet', address: 'Jl. Kenanga No. 20, Depok' },
  { id: 'DP-24004', customer: 'Dimas Saputra', email: 'dimas.saputra@email.com', product: foodKitProducts[4].name, image: foodKitProducts[4].image, orderedAt: '01 Des 2026, 14:17', total: 90000, status: 'Selesai', paymentStatus: 'Dibayar', paymentMethod: 'Transfer bank', address: 'Jl. Anggrek No. 3, Tangerang' },
  { id: 'DP-24005', customer: 'Alya Maharani', email: 'alya.maharani@email.com', product: foodKitProducts[3].name, image: foodKitProducts[3].image, orderedAt: '30 Nov 2026, 11:08', total: 40000, status: 'Dibatalkan', paymentStatus: 'Gagal', paymentMethod: 'Kartu debit', address: 'Jl. Mawar No. 6, Bekasi' },
  { id: 'DP-24006', customer: 'Fajar Ramadhan', email: 'fajar.ramadhan@email.com', product: foodKitProducts[5].name, image: foodKitProducts[5].image, orderedAt: '30 Nov 2026, 09:33', total: 50000, status: 'Menunggu', paymentStatus: 'Menunggu', paymentMethod: 'QRIS', address: 'Jl. Pahlawan No. 41, Bogor' },
  { id: 'DP-24007', customer: 'Maya Lestari', email: 'maya.lestari@email.com', product: foodKitProducts[6].name, image: foodKitProducts[6].image, orderedAt: '29 Nov 2026, 12:06', total: 45000, status: 'Diproses', paymentStatus: 'Dibayar', paymentMethod: 'E-wallet', address: 'Jl. Flamboyan No. 15, Jakarta Barat' },
  { id: 'DP-24008', customer: 'Bima Aditya', email: 'bima.aditya@email.com', product: foodKitProducts[7].name, image: foodKitProducts[7].image, orderedAt: '29 Nov 2026, 09:33', total: 42000, status: 'Selesai', paymentStatus: 'Dibayar', paymentMethod: 'Transfer bank', address: 'Jl. Rajawali No. 9, Bandung' },
];

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && statuses.includes(value as OrderStatus);
}

function isPaymentStatus(value: unknown): value is AdminOrderEntry['paymentStatus'] {
  return value === 'Menunggu' || value === 'Dibayar' || value === 'Gagal';
}

function availableStatuses(current: OrderStatus): OrderStatus[] {
  const transitions: Record<OrderStatus, OrderStatus[]> = {
    Menunggu: ['Menunggu', 'Diproses', 'Dibatalkan'],
    Diproses: ['Diproses', 'Dikirim', 'Dibatalkan'],
    Dikirim: ['Dikirim', 'Selesai'],
    Selesai: ['Selesai'],
    Dibatalkan: ['Dibatalkan'],
  };
  return transitions[current];
}

function isAdminOrder(value: unknown): value is AdminOrderEntry {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return 'id' in value && typeof value.id === 'string'
    && 'customer' in value && typeof value.customer === 'string'
    && 'email' in value && typeof value.email === 'string'
    && 'product' in value && typeof value.product === 'string'
    && 'image' in value && typeof value.image === 'string'
    && 'orderedAt' in value && typeof value.orderedAt === 'string'
    && 'total' in value && typeof value.total === 'number' && Number.isFinite(value.total)
    && 'status' in value && isOrderStatus(value.status)
    && 'paymentStatus' in value && isPaymentStatus(value.paymentStatus)
    && 'paymentMethod' in value && typeof value.paymentMethod === 'string'
    && 'address' in value && typeof value.address === 'string';
}

function readOrders(): AdminOrderEntry[] {
  const savedOrders = window.localStorage.getItem(STORAGE_KEY);
  if (!savedOrders) {
    return sampleOrders;
  }

  try {
    const parsed: unknown = JSON.parse(savedOrders);
    if (!Array.isArray(parsed) || !parsed.every(isAdminOrder)) {
      throw new TypeError('Saved admin orders have an invalid shape.');
    }
    return parsed;
  } catch (error) {
    console.error('Unable to read saved admin orders.', error);
    return sampleOrders;
  }
}

function formatPrice(value: number) {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function AdminOrder() {
  const [orders, setOrders] = useState(readOrders);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<OrderStatus>('Menunggu');
  const [draftPaymentStatus, setDraftPaymentStatus] = useState<AdminOrderEntry['paymentStatus']>('Menunggu');
  const [error, setError] = useState('');
  const selectedOrder = orders.find((order) => order.id === selectedOrderId) ?? null;

  function applyOrders(savedOrders: AdminOrderEntry[]) {
    setOrders(savedOrders.map((order) => ({
      ...order,
      image: foodKitProducts.find((product) => product.slug === order.image)?.image ?? foodKitProducts[0].image,
    })));
  }

  useEffect(() => {
    apiRequest<{ orders: AdminOrderEntry[] }>('orders')
      .then(({ orders: savedOrders }) => applyOrders(savedOrders))
      .catch((reason: unknown) => setError(getApiErrorMessage(reason)));
  }, []);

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
    setDraftPaymentStatus(order.paymentStatus);
  }

  async function saveOrderStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedOrder) {
      return;
    }

    try {
      const { orders: savedOrders } = await apiRequest<{ orders: AdminOrderEntry[] }>(
        'orders',
        { method: 'PATCH', query: { number: selectedOrder.id }, body: { status: draftStatus, paymentStatus: draftPaymentStatus } },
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
          <button type="button"><span>♙</span> Pelanggan</button>
          <a href="/admin_membership"><span>☆</span> Membership</a>
          <button type="button"><span>☆</span> Ulasan</button>
        </nav>
        <div className="admin-sidebar__bottom">
          <div className="admin-sidebar__label">PREFERENSI</div>
          <button type="button"><span>⚙</span> Pengaturan</button>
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
                        <td><span className={`admin-order-badge admin-order-badge--${order.status.toLocaleLowerCase()}`}>{order.status}</span></td>
                        <td><div className="admin-product-row-actions"><button aria-label={`Lihat pesanan ${order.id}`} onClick={() => openOrder(order)} type="button">⌕</button></div></td>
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
              <div className="admin-order-detail__product"><img src={selectedOrder.image} alt="" /><div><strong>{selectedOrder.product}</strong><small>1 × {formatPrice(selectedOrder.total)}</small></div><strong>{formatPrice(selectedOrder.total)}</strong></div>
              <dl><div><dt>Tanggal Pesanan</dt><dd>{selectedOrder.orderedAt}</dd></div><div><dt>Metode Pembayaran</dt><dd>{selectedOrder.paymentMethod}</dd></div><div><dt>Status Pembayaran</dt><dd>{selectedOrder.paymentStatus}</dd></div><div><dt>Alamat Pengiriman</dt><dd>{selectedOrder.address}</dd></div><div><dt>Total Pembayaran</dt><dd>{formatPrice(selectedOrder.total)}</dd></div></dl>
            </div>
            <form className="admin-product-form admin-order-status-form" onSubmit={saveOrderStatus}>
              <label>Status Pembayaran<select disabled={selectedOrder.paymentMethod === 'Bayar di tempat' || selectedOrder.paymentMethod === 'cash-on-delivery'} onChange={(event) => setDraftPaymentStatus(event.target.value as AdminOrderEntry['paymentStatus'])} value={draftPaymentStatus}>
                {(selectedOrder.paymentMethod === 'Bayar di tempat' || selectedOrder.paymentMethod === 'cash-on-delivery' ? ['Menunggu', 'Dibayar'] : ['Menunggu', 'Dibayar', 'Gagal']).map((status) => <option key={status}>{status}</option>)}
              </select></label>
              {(selectedOrder.paymentMethod === 'Bayar di tempat' || selectedOrder.paymentMethod === 'cash-on-delivery')
                ? <p className="admin-category-error">Pembayaran COD otomatis tercatat saat pesanan diselesaikan.</p>
                : <p className="admin-products-empty">Tandai Dibayar hanya setelah bukti pembayaran diverifikasi.</p>}
              <label>Status Pesanan<select onChange={(event) => setDraftStatus(event.target.value as OrderStatus)} value={draftStatus}>{availableStatuses(selectedOrder.status).map((status) => <option key={status}>{status}</option>)}</select></label>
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
