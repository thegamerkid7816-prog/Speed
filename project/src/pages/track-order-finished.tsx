import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { useTrackedOrder } from '../useTrackedOrder';
import './checkout.css';
import './track-order-process.css';
import './track-order-finished.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

const finishedSteps = [
  'Pesanan dikonfirmasi',
  'Disiapkan untuk pengiriman',
  'Diserahkan kepada kurir',
  'Tiba di alamat tujuan',
  'Pesanan selesai',
];

function TrackOrderFinished() {
  const { order, error } = useTrackedOrder();
  const checkoutDetails = order?.details ?? null;
  const cartProducts = order?.items ?? [];
  const subtotal = order?.subtotal ?? 0;
  const delivery = order?.delivery ?? 0;
  const hasOrder = order !== null;

  return (
    <main className="checkout-page track-order-finished-page">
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
        <div className="checkout-breadcrumb">
          <a href="/payment_successful">Pesanan</a><span aria-hidden="true">/</span>
          <a href="/track_order_process">track_order_process</a><span aria-hidden="true">/</span>
          <a href="/track_order_send">track_order_send</a><span aria-hidden="true">/</span>
          <a href="/track_order_arrived">track_order_arrived</a><span aria-hidden="true">/</span>
          <span>track_order_finished</span>
        </div>
        <div className="checkout-heading">
          <span className="checkout-eyebrow">TRACK_ORDER_FINISHED</span>
          <h1>Pesanan Selesai</h1>
          <p>Terima kasih telah menjadi bagian dari perjalanan DAPO.</p>
        </div>

        {!hasOrder || !checkoutDetails || order.status !== 'Selesai' || order.paymentStatus !== 'Dibayar' ? (
          <section className="checkout-empty track-order-empty">
            <div className="checkout-empty__icon" aria-hidden="true">⌖</div>
            <h2>{hasOrder ? `Status pesanan: ${order.status}` : 'Belum ada pesanan yang selesai'}</h2>
            <p>{error || 'Halaman ini tersedia setelah pesanan diselesaikan dan pembayarannya tercatat.'}</p>
            <a className="checkout-primary" href={hasOrder ? '/track_order_process' : '/cart'}>
              {hasOrder ? 'Lihat status pesanan' : 'Kembali ke Cart'}
            </a>
          </section>
        ) : (
          <div className="track-order-finished-layout">
            <div className="track-order-main-column">
              <section className="track-order-finished-card" aria-labelledby="track-order-finished-title">
                <span className="track-order-finished-card__check" aria-hidden="true">✓</span>
                <span className="checkout-eyebrow">TRACK_ORDER_FINISHED · {order.status}</span>
                <h2 id="track-order-finished-title">Terima Kasih!</h2>
                <p>Pesanan {order.id} telah selesai. Semoga hidangan yang dibuat membawa kehangatan di rumah.</p>
                {error && <p className="track-order-demo-note" role="alert">{error}</p>}
                <div className="track-order-finished-actions">
                  <a className="checkout-primary" href="/give_rating">Beri Rating <span aria-hidden="true">→</span></a>
                  <a className="track-order-finished-secondary" href="/food-kits">Pesan Lagi</a>
                </div>
              </section>

              <section className="track-order-status track-order-finished-timeline">
                <div className="track-order-status__heading">
                  <div>
                    <span className="checkout-eyebrow">RINGKASAN PERJALANAN</span>
                    <h2>Tahapan pesanan</h2>
                  </div>
                  <span className="track-order-status__badge">{order.status}</span>
                </div>
                <ol className="track-order-timeline">
                  {finishedSteps.map((step) => (
                    <li className="track-order-step is-complete" key={step}>
                      <span className="track-order-step__marker" aria-hidden="true">✓</span>
                      <div className="track-order-step__content"><h3>{step}</h3></div>
                      <span className="track-order-step__state">Selesai</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="checkout-card track-order-delivery">
                <div className="checkout-section-heading">
                  <span aria-hidden="true">⌖</span>
                  <div><h2>Alamat Pengiriman</h2><p>Alamat yang diberikan saat checkout.</p></div>
                </div>
                <div className="track-order-address">
                  <strong>{checkoutDetails.name}</strong>
                  <p>{checkoutDetails.phone} · {checkoutDetails.email}</p>
                  <p>{checkoutDetails.address}, {checkoutDetails.city}, {checkoutDetails.postalCode}</p>
                  {checkoutDetails.deliveryNote && <small>Catatan kurir: {checkoutDetails.deliveryNote}</small>}
                </div>
              </section>
            </div>

            <aside className="checkout-summary track-order-summary">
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
              <div className="checkout-summary__total"><span>Total Pesanan</span><strong>{formatPrice(subtotal + delivery)}</strong></div>
              <div className="track-order-finished-links">
                <a className="checkout-primary track-order-summary__button" href="/track_order_arrived">Kembali ke Pesanan Tiba</a>
                <a href="/track_order_send">Detail Pengiriman</a>
                <a href="/track_order_process">Lacak Pesanan</a>
              </div>
              <a className="checkout-back" href="/payment_successful">Kembali ke Pesanan</a>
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

export default TrackOrderFinished;
