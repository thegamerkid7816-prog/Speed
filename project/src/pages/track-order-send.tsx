import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { useTrackedOrder } from '../useTrackedOrder';
import './checkout.css';
import './track-order-process.css';
import './track-order-send.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

const deliverySteps = [
  { title: 'Pesanan dikonfirmasi', description: 'Pesanan telah tersimpan di database DAPO.' },
  { title: 'Disiapkan untuk pengiriman', description: 'Tim DAPO sedang menyiapkan pesanan.' },
  { title: 'Diserahkan kepada kurir', description: 'Pesanan sedang dalam perjalanan.' },
  { title: 'Tiba di alamat tujuan', description: 'Pesanan telah diterima.' },
];

function TrackOrderSend() {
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
    <main className="checkout-page track-order-send-page">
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
          <span>track_order_send</span>
        </div>
        <div className="checkout-heading">
          <span className="checkout-eyebrow">TRACK_ORDER_SEND</span>
          <h1>Detail Pengiriman</h1>
          <p>Informasi perjalanan pesanan dan tujuan pengiriman Anda.</p>
        </div>

        {!hasOrder || !checkoutDetails || (order.status !== 'Dikirim' && order.status !== 'Selesai') ? (
          <section className="checkout-empty track-order-empty">
            <div className="checkout-empty__icon" aria-hidden="true">⌖</div>
            <h2>{!hasOrder ? 'Belum ada pengiriman untuk dilacak' : order.status === 'Dibatalkan' ? 'Pesanan dibatalkan' : 'Pesanan belum dikirim'}</h2>
            <p>{error || (!hasOrder
              ? 'Checkout terlebih dahulu untuk mendapatkan nomor pesanan dan akses pelacakan.'
              : 'Detail pengiriman akan tersedia setelah status pesanan diperbarui menjadi Dikirim.')}</p>
            <a className="checkout-primary" href={hasOrder ? '/track_order_process' : '/cart'}>{hasOrder ? 'Lihat status pesanan' : 'Kembali ke Cart'}</a>
          </section>
        ) : (
          <div className="track-order-send-layout">
            <div className="track-order-main-column">
              <section className="track-order-status track-order-send-status">
                <div className="track-order-status__heading">
                  <div>
                    <span className="checkout-eyebrow">STATUS PENGIRIMAN</span>
                    <h2>{order?.status ?? 'Status pesanan'}</h2>
                  </div>
                  <span className="track-order-status__badge">{order?.status}</span>
                </div>
                <p className="track-order-demo-note" role="note">
                  {error || `Pesanan ${order?.id} diperbarui berdasarkan status database.`} Nomor resi dan lokasi kurir belum dikonfigurasi.
                </p>

                <div className="track-order-send-info">
                  <div className="track-order-send-info__icon" aria-hidden="true">↗</div>
                  <div>
                    <span>Nomor Resi</span>
                    <strong>Belum diterbitkan</strong>
                  </div>
                  <div>
                    <span>Kurir</span>
                    <strong>Belum ditentukan</strong>
                  </div>
                </div>

                <ol className="track-order-timeline track-order-send-timeline">
                  {deliverySteps.map((step, index) => (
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
                <a className="track-order-next-step" href={order.status === 'Selesai' ? '/track_order_arrived' : '/track_order_process'}>
                  {order.status === 'Selesai' ? 'Lihat pesanan yang tiba' : 'Lacak pesanan'} <span aria-hidden="true">→</span>
                </a>
              </section>

              <section className="checkout-card track-order-delivery">
                <div className="checkout-section-heading">
                  <span aria-hidden="true">⌖</span>
                  <div><h2>Tujuan Pengiriman</h2><p>Alamat yang diberikan saat checkout.</p></div>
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
              <a className="checkout-primary track-order-summary__button" href="/track_order_process">Kembali ke Lacak Pesanan</a>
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

export default TrackOrderSend;
