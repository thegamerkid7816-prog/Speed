import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { useTrackedOrder } from '../useTrackedOrder';
import './checkout.css';
import './track-order-process.css';
import './track-order-arrived.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

const arrivedSteps = [
  'Pesanan dikonfirmasi',
  'Disiapkan untuk pengiriman',
  'Diserahkan kepada kurir',
  'Tiba di alamat tujuan',
];

function TrackOrderArrived() {
  const { order, error } = useTrackedOrder();
  const checkoutDetails = order?.details ?? null;
  const cartProducts = order?.items ?? [];
  const subtotal = order?.subtotal ?? 0;
  const delivery = order?.delivery ?? 0;
  const hasOrder = order !== null;

  return (
    <main className="checkout-page track-order-arrived-page">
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
          <span>track_order_arrived</span>
        </div>
        <div className="checkout-heading">
          <span className="checkout-eyebrow">TRACK_ORDER_ARRIVED</span>
          <h1>Pesanan Tiba</h1>
          <p>Terima kasih telah memilih DAPO untuk momen memasak di rumah.</p>
        </div>

        {!hasOrder || !checkoutDetails || order.status !== 'Selesai' || order.paymentStatus !== 'Dibayar' ? (
          <section className="checkout-empty track-order-empty">
            <div className="checkout-empty__icon" aria-hidden="true">⌖</div>
            <h2>{hasOrder ? `Status pesanan: ${order.status}` : 'Belum ada pesanan untuk ditampilkan'}</h2>
            <p>{error || 'Halaman pesanan tiba tersedia setelah pesanan diselesaikan dan pembayarannya tercatat.'}</p>
            <a className="checkout-primary" href={hasOrder ? '/track_order_process' : '/cart'}>
              {hasOrder ? 'Lihat status pesanan' : 'Kembali ke Cart'}
            </a>
          </section>
        ) : (
          <div className="track-order-arrived-layout">
            <div className="track-order-main-column">
              <section className="track-order-arrived-card" aria-labelledby="track-order-arrived-title">
                <span className="track-order-arrived-card__check" aria-hidden="true">✓</span>
                <span className="checkout-eyebrow">STATUS PESANAN · {order.status}</span>
                <h2 id="track-order-arrived-title">Pesanan Telah Tiba!</h2>
                <p>Pesanan {order.id} telah ditandai selesai. Semoga food kit DAPO membuat waktu memasakmu semakin menyenangkan.</p>
                {error && <p className="track-order-demo-note" role="alert">{error}</p>}
                <div className="track-order-arrived-actions">
                  <a className="checkout-primary" href="/give_rating">Beri Rating <span aria-hidden="true">→</span></a>
                  <a className="track-order-arrived-secondary" href="/track_order_finished">Selesaikan Pesanan</a>
                  <a className="track-order-arrived-secondary" href="/track_order_process">Lihat Lacak Pesanan</a>
                </div>
              </section>

              <section className="track-order-status track-order-arrived-timeline">
                <div className="track-order-status__heading">
                  <div>
                    <span className="checkout-eyebrow">PERJALANAN PESANAN</span>
                    <h2>Perjalanan pesanan</h2>
                  </div>
                  <span className="track-order-status__badge">{order.status}</span>
                </div>
                <ol className="track-order-timeline">
                  {arrivedSteps.map((step, index) => (
                    <li className="track-order-step is-complete" key={step}>
                      <span className="track-order-step__marker" aria-hidden="true">✓</span>
                      <div className="track-order-step__content"><h3>{step}</h3></div>
                      <span className="track-order-step__state">{index === arrivedSteps.length - 1 ? 'Tiba' : 'Selesai'}</span>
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
              <div className="track-order-summary__customer">
                <span>Metode Pembayaran</span>
                <strong>{checkoutDetails.payment === 'bank-transfer' ? 'Transfer Bank' : checkoutDetails.payment === 'e-wallet' ? 'E-Wallet' : 'Bayar di Tempat'}</strong>
              </div>
              <a className="checkout-primary track-order-summary__button" href="/track_order_send">Kembali ke Pengiriman</a>
              <a className="checkout-back" href="/track_order_finished">Selesaikan Pesanan</a>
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

export default TrackOrderArrived;
