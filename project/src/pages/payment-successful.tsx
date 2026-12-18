import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { useTrackedOrder } from '../useTrackedOrder';
import './checkout.css';
import './payment.css';
import './payment-successful.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

function PaymentSuccessful() {
  const { order, error } = useTrackedOrder();
  const checkoutDetails = order?.details ?? null;
  const cartProducts = order?.items ?? [];
  const hasOrder = order !== null && checkoutDetails !== null;
  const showSuccess = hasOrder && order.paymentStatus === 'Dibayar';

  return (
    <main className="checkout-page payment-page payment-successful-page">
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
        <div className="checkout-breadcrumb"><a href="/cart">Cart</a><span aria-hidden="true">/</span><a href="/checkout">Checkout</a><span aria-hidden="true">/</span><a href="/payment">Payment</a><span aria-hidden="true">/</span><span>payment_successful</span></div>

        {showSuccess ? (
          <section aria-labelledby="payment-success-title" className="payment-success-card">
            <div className="payment-success-card__check" aria-hidden="true">✓</div>
            <span className="checkout-eyebrow">PAYMENT_SUCCESSFUL</span>
            <h1 id="payment-success-title">Pembayaran Berhasil!</h1>
            <p className="payment-success-card__intro">Terima kasih, {checkoutDetails?.name}. Pembayaran pesanan {order.id} telah dikonfirmasi.</p>
            <div className="payment-success-card__details">
              <div><span>Metode Pembayaran</span><strong>{checkoutDetails.payment === 'bank-transfer' ? 'Transfer Bank' : checkoutDetails.payment === 'e-wallet' ? 'E-Wallet' : 'Bayar di Tempat'}</strong></div>
              <div><span>Total Pesanan</span><strong>{formatPrice(order.total)}</strong></div>
              <div><span>Alamat Pengiriman</span><strong>{checkoutDetails.address}, {checkoutDetails.city}</strong></div>
              <div><span>Jumlah Menu</span><strong>{cartProducts.length} item</strong></div>
            </div>
            <div className="payment-success-card__actions">
              <a className="checkout-primary" href="/food-kits">Lanjut Belanja</a>
              <a className="payment-success-card__secondary" href="/track_order_process">Lacak Pesanan</a>
              <a className="payment-success-card__secondary" href="/give_rating">Beri Rating</a>
              <a className="payment-success-card__secondary" href="/cart">Lihat Cart</a>
            </div>
          </section>
        ) : (
          <section className="checkout-empty payment-success-empty">
            <div className="checkout-empty__icon" aria-hidden="true">!</div>
            <h1>{hasOrder ? 'Pembayaran belum dikonfirmasi' : 'Belum ada pesanan'}</h1>
            <p>{error || (hasOrder
              ? 'Halaman ini akan menampilkan konfirmasi setelah pembayaran diverifikasi admin atau pembayaran COD selesai.'
              : 'Buat pesanan terlebih dahulu untuk melihat status pembayaran.')}</p>
            <a className="checkout-primary" href={hasOrder ? '/payment' : '/cart'}>{hasOrder ? 'Lihat status pembayaran' : 'Kembali ke Cart'}</a>
          </section>
        )}
      </section>

      <footer className="checkout-footer">
        <span>DAPO</span><p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
        <a href="/about-us">Tentang Kami</a>
      </footer>
    </main>
  );
}

export default PaymentSuccessful;
