import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { useTrackedOrder } from '../useTrackedOrder';
import './checkout.css';
import './track-order-process.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

const trackingSteps = [
  { title: 'Pesanan dikonfirmasi', description: 'Pesanan tersimpan dan menunggu diproses.' },
  { title: 'Sedang disiapkan', description: 'Tim DAPO sedang menyiapkan pesanan.' },
  { title: 'Dalam perjalanan', description: 'Pesanan telah diserahkan untuk pengiriman.' },
  { title: 'Pesanan diterima', description: 'Pesanan selesai diterima.' },
];

function TrackOrderProcess() {
  const { order, error } = useTrackedOrder();
  const checkoutDetails = order?.details ?? null;
  const cartProducts = order?.items ?? [];
  const subtotal = order?.subtotal ?? 0;
  const delivery = order?.delivery ?? 0;
  const hasOrder = order !== null;
  const currentStep = order?.status === 'Selesai' ? 3
    : order?.status === 'Dikirim' ? 2
      : order?.status === 'Diproses' ? 1 : 0;

  return (
    <main className="checkout-page track-order-page">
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
          <a href="/cart">Cart</a><span aria-hidden="true">/</span>
          <a href="/checkout">Checkout</a><span aria-hidden="true">/</span>
          <a href="/payment">Payment</a><span aria-hidden="true">/</span>
          <span>track_order_process</span>
        </div>
        <div className="checkout-heading">
          <span className="checkout-eyebrow">TRACK_ORDER_PROCESS</span>
          <h1>Lacak Pesanan</h1>
          <p>Pantau ringkasan dan tahapan pesanan DAPO Anda.</p>
        </div>

        {!hasOrder || !checkoutDetails ? (
          <section className="checkout-empty track-order-empty">
            <div className="checkout-empty__icon" aria-hidden="true">⌖</div>
            <h2>Belum ada pesanan untuk dilacak</h2>
            <p>Checkout terlebih dahulu untuk mendapatkan nomor pesanan dan akses pelacakan.</p>
            <a className="checkout-primary" href="/cart">Kembali ke Cart</a>
          </section>
        ) : (
          <div className="track-order-layout">
            <div className="track-order-main-column">
              <section className="track-order-status">
                <div className="track-order-status__heading">
                  <div>
                    <span className="checkout-eyebrow">STATUS PESANAN</span>
                    <h2>{order?.status ?? 'Status pesanan'}</h2>
                  </div>
                  <span className="track-order-status__badge">{order?.status}</span>
                </div>
                <p className="track-order-demo-note" role="status">
                  Pesanan {order.id} · Pembayaran {order.paymentStatus} · Status diperbarui otomatis dari database.
                </p>
                {error && <p role="alert">{error}</p>}
                <ol className="track-order-timeline">
                  {trackingSteps.map((step, index) => (
                    <li className={index <= currentStep ? 'track-order-step is-complete' : 'track-order-step'} key={step.title}>
                      <span className="track-order-step__marker" aria-hidden="true">{index <= currentStep ? '✓' : index + 1}</span>
                      <div className="track-order-step__content">
                        <h3>{step.title}</h3>
                        <p>{step.description}</p>
                      </div>
                      {index === currentStep && <span className="track-order-step__state">Saat ini</span>}
                    </li>
                  ))}
                </ol>
                {order.status === 'Menunggu' && (
                  <a className="track-order-next-step" href="/payment">Lihat status pembayaran <span aria-hidden="true">→</span></a>
                )}
                {order.status === 'Dikirim' && (
                  <a className="track-order-next-step" href="/track_order_send">Lihat detail pengiriman <span aria-hidden="true">→</span></a>
                )}
                {order.status === 'Selesai' && (
                  <a className="track-order-next-step" href="/track_order_arrived">Lihat pesanan tiba <span aria-hidden="true">→</span></a>
                )}
                {order.status === 'Dibatalkan' && <p role="status">Pesanan ini telah dibatalkan.</p>}
              </section>

              <section className="checkout-card track-order-delivery">
                <div className="checkout-section-heading">
                  <span aria-hidden="true">⌖</span>
                  <div><h2>Alamat Pengiriman</h2><p>Alamat yang dimasukkan saat checkout.</p></div>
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
              <a className="checkout-primary track-order-summary__button" href="/payment">Kembali ke Pembayaran</a>
              <a className="checkout-back" href="/food-kits">Lanjut Belanja</a>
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

export default TrackOrderProcess;
