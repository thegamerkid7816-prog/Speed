import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { useTrackedOrder } from '../useTrackedOrder';
import './checkout.css';
import './payment.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

const paymentMethods = {
  'bank-transfer': {
    title: 'Transfer Bank',
    icon: '🏦',
    description: 'Pembayaran harus diverifikasi oleh admin sebelum pesanan diproses.',
  },
  'e-wallet': {
    title: 'E-Wallet',
    icon: '▣',
    description: 'Pembayaran harus diverifikasi oleh admin sebelum pesanan diproses.',
  },
  'cash-on-delivery': {
    title: 'Bayar di Tempat',
    icon: '💵',
    description: 'Pembayaran dicatat setelah pesanan selesai diterima.',
  },
} as const;

function Payment() {
  const { order, error } = useTrackedOrder();
  const checkoutDetails = order?.details ?? null;
  const cartProducts = order?.items ?? [];
  const subtotal = order?.subtotal ?? 0;
  const delivery = order?.delivery ?? 0;
  const selectedPayment = checkoutDetails ? paymentMethods[checkoutDetails.payment] : null;

  return (
    <main className="checkout-page payment-page">
      <header className="checkout-header">
        <a className="checkout-brand" href="/dashboard" aria-label="DAPO Beranda">
          <span className="checkout-brand__mark" aria-hidden="true">
            <img className="checkout-brand__box" src={brandBox} alt="" />
            <img className="checkout-brand__hat" src={brandHat} alt="" />
          </span>
          <span className="checkout-brand__name">DAPO</span>
        </a>
        <nav className="checkout-nav" aria-label="Navigasi utama">
          <a href="/dashboard">Beranda</a>
          <a href="/food-kits">Food Kits</a>
          <a href="/categories">Kategori</a>
          <a href="/about-us">Tentang Kami</a>
        </nav>
        <div className="checkout-header__actions">
          <a className="checkout-header__basket" href="/cart" aria-label="Keranjang belanja">
            <img src={basket} alt="" />
          </a>
          <a className="checkout-header__avatar" href="/profile-page-1" aria-label="Profil pengguna">
            <img src={avatar} alt="" />
          </a>
        </div>
      </header>

      <section className="checkout-main">
        <div className="checkout-breadcrumb"><a href="/cart">Cart</a><span aria-hidden="true">/</span><a href="/checkout">Checkout</a><span aria-hidden="true">/</span><span>Payment</span></div>
        <div className="checkout-heading">
          <span className="checkout-eyebrow">PEMBAYARAN PESANAN</span>
          <h1>Payment</h1>
          <p>Periksa metode pembayaran dan ringkasan pesanan Anda.</p>
        </div>

        {!order || !checkoutDetails || !selectedPayment ? (
          <section className="checkout-empty">
            <div className="checkout-empty__icon" aria-hidden="true">🧾</div>
            <h2>Belum ada pembayaran untuk ditampilkan</h2>
            <p>Lengkapi detail pengiriman dan metode pembayaran dari halaman checkout terlebih dahulu.</p>
            <a className="checkout-primary" href={cartProducts.length > 0 ? '/checkout' : '/cart'}>
              {cartProducts.length > 0 ? 'Kembali ke Checkout' : 'Kembali ke Cart'}
            </a>
          </section>
        ) : (
          <div className="payment-layout">
            <div className="payment-main-column">
              <section className="payment-status">
                <span className="payment-status__icon" aria-hidden="true">{order.paymentStatus === 'Dibayar' ? '✓' : '!'}</span>
                <div>
                  <strong>{order.paymentStatus === 'Dibayar' ? 'Pembayaran terkonfirmasi' : checkoutDetails.payment === 'cash-on-delivery' ? 'Pesanan tercatat — pembayaran saat diterima' : 'Pesanan tercatat — menunggu verifikasi pembayaran'}</strong>
                  <p>
                    {order.paymentStatus === 'Dibayar'
                      ? 'Pesanan dapat diproses. Perkembangan status akan tampil di halaman lacak pesanan.'
                      : checkoutDetails.payment === 'cash-on-delivery'
                        ? 'Pembayaran dilakukan kepada kurir dan dicatat saat pesanan diselesaikan.'
                        : 'Transfer atau pembayaran digital belum terhubung otomatis. Admin harus memverifikasi pembayaran sebelum pesanan diproses.'}
                  </p>
                  {error && <p role="alert">{error}</p>}
                </div>
              </section>

              <section className="checkout-card payment-method-card">
                <div className="checkout-section-heading">
                  <span>1</span>
                  <div><h2>Metode Pembayaran</h2>                  <p>Metode yang dipilih saat checkout.</p></div>
                </div>
                <div className="payment-method">
                  <span className="payment-method__icon" aria-hidden="true">{selectedPayment.icon}</span>
                  <div><strong>{selectedPayment.title}</strong><p>{selectedPayment.description}</p></div>
                  <span className="payment-method__selected">Dipilih</span>
                </div>
                {checkoutDetails.payment !== 'cash-on-delivery' && (
                  <div className="payment-unavailable">
                    <span aria-hidden="true">🔒</span>
                    <p>Pesanan <strong>{order.id}</strong> berstatus pembayaran <strong>{order.paymentStatus}</strong>. Tanpa payment gateway, konfirmasi pembayaran perlu dilakukan admin setelah bukti transfer diterima.</p>
                  </div>
                )}
              </section>

              <section className="checkout-card payment-delivery-card">
                <div className="checkout-section-heading">
                  <span>2</span>
                  <div><h2>Alamat Pengiriman</h2><p>Pesanan akan dikirim ke alamat berikut.</p></div>
                </div>
                <div className="payment-address">
                  <strong>{checkoutDetails.name}</strong>
                  <p>{checkoutDetails.phone} · {checkoutDetails.email}</p>
                  <p>{checkoutDetails.address}, {checkoutDetails.city}, {checkoutDetails.postalCode}</p>
                  {checkoutDetails.deliveryNote && <small>Catatan kurir: {checkoutDetails.deliveryNote}</small>}
                </div>
                <a className="payment-edit-link" href="/checkout">Ubah detail checkout</a>
              </section>
            </div>

            <aside className="checkout-summary payment-summary">
              <h2>Ringkasan Pesanan</h2>
              <span className="checkout-summary__count">{cartProducts.length} item di pesanan</span>
              <div className="checkout-order-items">
                {cartProducts.map((item) => (
                  <article className="checkout-order-item" key={item.slug}>
                    <div className="checkout-order-item__image"><img src={item.image} alt="" /><span>{item.quantity}</span></div>
                    <div className="checkout-order-item__details"><strong>{item.name}</strong><small>{formatPrice(item.price)} / kit</small></div>
                    <strong>{formatPrice(item.price * item.quantity)}</strong>
                  </article>
                ))}
              </div>
              <div className="checkout-summary__line"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
              <div className="checkout-summary__line"><span>Pengiriman</span><strong>{delivery === 0 ? 'Gratis' : formatPrice(delivery)}</strong></div>
              <div className="checkout-summary__total"><span>Total Pesanan</span><strong>{formatPrice(order.total)}</strong></div>
              <div className="payment-summary__method"><span>Metode</span><strong>{selectedPayment.title}</strong></div>
              <p className="payment-demo-note">Status pesanan: {order.status} · Status pembayaran: {order.paymentStatus}</p>
              <a className="checkout-primary payment-back-button" href={order.paymentStatus === 'Dibayar' ? '/payment_successful' : '/track_order_process'}>
                {order.paymentStatus === 'Dibayar' ? 'Lihat konfirmasi pembayaran' : 'Lacak pesanan'}
              </a>
              <a className="checkout-back" href="/food-kits">Lanjut belanja</a>
            </aside>
          </div>
        )}
      </section>

      <footer className="checkout-footer">
        <span>DAPO</span><p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
        <a href="/about-us">Tentang Kami</a>
      </footer>
    </main>
  );
}

export default Payment;
