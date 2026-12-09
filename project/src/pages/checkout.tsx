import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, getApiErrorMessage } from '../api';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { readCart } from '../cart';
import { writeCart } from '../cart';
import { saveCheckoutDetails, saveCurrentOrder, type CheckoutDetails } from '../checkoutOrder';
import { fetchFoodKitProducts, foodKitProducts, getFoodKitImage } from '../foodKitCatalog';
import './checkout.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

function Checkout() {
  const [cart] = useState(readCart);
  const [catalog, setCatalog] = useState(foodKitProducts);
  useEffect(() => {
    fetchFoodKitProducts().then(setCatalog).catch((error: unknown) => console.error('Unable to load the product catalog.', error));
  }, []);
  const cartProducts = cart.flatMap((line) => {
    const product = catalog.find((item) => item.slug === line.slug);
    return product ? [{ ...product, quantity: line.quantity }] : [];
  });
  const subtotal = cartProducts.reduce((total, item) => total + item.price * item.quantity, 0);
  const delivery = cartProducts.length === 0 || subtotal >= 150000 ? 0 : 15000;
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payment = formData.get('payment');
    if (payment !== 'bank-transfer' && payment !== 'e-wallet' && payment !== 'cash-on-delivery') {
      throw new Error('Select a valid payment method before continuing.');
    }

    const details: CheckoutDetails = {
      name: String(formData.get('name') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      address: String(formData.get('address') ?? ''),
      city: String(formData.get('city') ?? ''),
      postalCode: String(formData.get('postalCode') ?? ''),
      deliveryNote: String(formData.get('deliveryNote') ?? ''),
      payment,
    };
    setError('');
    setSubmitting(true);
    try {
      saveCheckoutDetails(details);
      const { order } = await apiRequest<{
        order: {
          id: string;
          accessToken: string | null;
          subtotal: number;
          delivery: number;
          total: number;
          paymentMethod: CheckoutDetails['payment'];
          paymentStatus: string;
          status: string;
          items: Array<{ slug: string; name: string; image: string; price: number; quantity: number }>;
        };
      }>('orders', {
        method: 'POST',
        body: {
          details,
          items: cart.map(({ slug, quantity }) => ({ slug, quantity })),
        },
      });
      saveCurrentOrder({
        ...order,
        details,
        items: order.items.map((item) => ({ ...item, image: getFoodKitImage(item.image, item.slug) })),
      });
      writeCart([]);
      window.sessionStorage.removeItem('dapo-payment-demo-success');
      window.location.href = '/payment';
    } catch (reason) {
      setError(getApiErrorMessage(reason));
      setSubmitting(false);
    }
  }

  return (
    <main className="checkout-page">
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
        <div className="checkout-breadcrumb"><a href="/cart">Cart</a><span aria-hidden="true">/</span><span>Checkout</span></div>
        <div className="checkout-heading">
          <span className="checkout-eyebrow">TINGGAL SELANGKAH LAGI</span>
          <h1>Checkout</h1>
          <p>Lengkapi detail pengiriman dan pilih metode pembayaran.</p>
        </div>

        {cartProducts.length === 0 ? (
          <section className="checkout-empty">
            <div className="checkout-empty__icon" aria-hidden="true">🛍</div>
            <h2>Belum ada pesanan untuk checkout</h2>
            <p>Tambahkan food kit ke keranjang terlebih dahulu, lalu pesananmu akan tampil di sini.</p>
            <a className="checkout-primary" href="/cart">Kembali ke Cart</a>
          </section>
        ) : (
          <form className="checkout-layout" onSubmit={handleSubmit}>
            <div className="checkout-form-column">
              <section className="checkout-card">
                <div className="checkout-section-heading">
                  <span>1</span>
                  <div><h2>Informasi Penerima</h2><p>Masukkan kontak penerima pesanan.</p></div>
                </div>
                <div className="checkout-fields">
                  <label>Nama Lengkap<input name="name" autoComplete="name" placeholder="Nama penerima" required /></label>
                  <label>Nomor Telepon<input name="phone" type="tel" autoComplete="tel" placeholder="+62" required /></label>
                  <label className="checkout-fields__wide">Email<input name="email" type="email" autoComplete="email" placeholder="nama@email.com" required /></label>
                </div>
              </section>

              <section className="checkout-card">
                <div className="checkout-section-heading">
                  <span>2</span>
                  <div><h2>Alamat Pengiriman</h2><p>Ke mana pesanan segar DAPO akan dikirim?</p></div>
                </div>
                <div className="checkout-fields">
                  <label className="checkout-fields__wide">Alamat Lengkap<textarea name="address" autoComplete="street-address" rows={3} placeholder="Nama jalan, nomor rumah, gedung, atau patokan" required /></label>
                  <label>Kota<input name="city" autoComplete="address-level2" placeholder="Kota" required /></label>
                  <label>Kode Pos<input name="postalCode" autoComplete="postal-code" inputMode="numeric" placeholder="Kode pos" required /></label>
                  <label className="checkout-fields__wide">Catatan untuk Kurir <span className="checkout-optional">(opsional)</span><textarea name="deliveryNote" rows={2} placeholder="Contoh: rumah pagar putih, titip ke resepsionis" /></label>
                </div>
              </section>

              <section className="checkout-card">
                <div className="checkout-section-heading">
                  <span>3</span>
                  <div><h2>Metode Pembayaran</h2><p>Pilih pembayaran yang paling nyaman.</p></div>
                </div>
                <div className="checkout-payment-options">
                  <label><input defaultChecked name="payment" type="radio" value="bank-transfer" /><span className="checkout-payment-icon" aria-hidden="true">🏦</span><span><strong>Transfer Bank</strong><small>Virtual account, verifikasi otomatis</small></span><i aria-hidden="true" /></label>
                  <label><input name="payment" type="radio" value="e-wallet" /><span className="checkout-payment-icon" aria-hidden="true">▣</span><span><strong>E-Wallet</strong><small>GoPay, OVO, atau QRIS</small></span><i aria-hidden="true" /></label>
                  <label><input name="payment" type="radio" value="cash-on-delivery" /><span className="checkout-payment-icon" aria-hidden="true">💵</span><span><strong>Bayar di Tempat</strong><small>Siapkan pembayaran saat pesanan tiba</small></span><i aria-hidden="true" /></label>
                </div>
              </section>
            </div>

            <aside className="checkout-summary">
              <h2>Ringkasan Pesanan</h2>
              <span className="checkout-summary__count">{cartProducts.length} item di keranjang</span>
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
              <p className="checkout-summary__note">{delivery === 0 ? 'Kamu mendapatkan gratis ongkir!' : 'Gratis ongkir untuk pesanan di atas Rp 150.000.'}</p>
              <div className="checkout-summary__total"><span>Total Pembayaran</span><strong>{formatPrice(subtotal + delivery)}</strong></div>
              <button className="checkout-primary checkout-submit" disabled={submitting} type="submit">
                {submitting ? 'Menyimpan pesanan…' : 'Konfirmasi Pesanan'} <span aria-hidden="true">→</span>
              </button>
              {error && <p className="checkout-error" role="alert">{error}</p>}
              <p className="checkout-summary__secure">🔒 Informasi Anda terlindungi dengan aman.</p>
              <a className="checkout-back" href="/cart">← Kembali ke Cart</a>
            </aside>
          </form>
        )}
      </section>

      <footer className="checkout-footer">
        <span>DAPO</span><p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
        <a href="/about-us">Tentang Kami</a>
      </footer>
    </main>
  );
}

export default Checkout;
