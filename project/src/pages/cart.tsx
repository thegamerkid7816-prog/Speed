import { useEffect, useState } from 'react';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { readCart, writeCart, type CartLine } from '../cart';
import { fetchFoodKitProducts, foodKitProducts } from '../foodKitCatalog';
import './cart.css';

const formatPrice = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

function Cart() {
  const [cart, setCart] = useState<CartLine[]>(readCart);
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

  function updateQuantity(slug: string, quantity: number) {
    const updatedCart = quantity > 0
      ? cart.map((line) => (line.slug === slug ? { ...line, quantity } : line))
      : cart.filter((line) => line.slug !== slug);
    writeCart(updatedCart);
    setCart(updatedCart);
  }

  function removeItem(slug: string) {
    updateQuantity(slug, 0);
  }

  return (
    <main className="cart-page">
      <header className="cart-header">
        <a className="cart-brand" href="/dashboard" aria-label="DAPO Beranda">
          <span className="cart-brand__mark" aria-hidden="true">
            <img className="cart-brand__box" src={brandBox} alt="" />
            <img className="cart-brand__hat" src={brandHat} alt="" />
          </span>
          <span className="cart-brand__name">DAPO</span>
        </a>
        <nav className="cart-nav" aria-label="Navigasi utama">
          <a href="/dashboard">Beranda</a>
          <a href="/food-kits">Food Kits</a>
          <a href="/categories">Kategori</a>
          <a href="/about-us">Tentang Kami</a>
        </nav>
        <div className="cart-header__actions">
          <a className="cart-header__basket" href="/cart" aria-label="Keranjang belanja">
            <img src={basket} alt="" />
          </a>
          <a className="cart-header__avatar" href="/profile-page-1" aria-label="Profil pengguna">
            <img src={avatar} alt="" />
          </a>
        </div>
      </header>

      <section className="cart-main">
        <div className="cart-breadcrumb"><a href="/food-kits">Food Kits</a><span aria-hidden="true">/</span><span>Cart</span></div>
        <div className="cart-title-row">
          <div>
            <span className="cart-eyebrow">DAPO FOOD KITS</span>
            <h1>Cart</h1>
            <p>Periksa kembali pilihan menu sebelum melanjutkan pesanan.</p>
          </div>
          <span className="cart-count">{cartProducts.length} {cartProducts.length === 1 ? 'menu' : 'menu'}</span>
        </div>

        {cartProducts.length > 0 ? (
          <div className="cart-layout">
            <section className="cart-items" aria-label="Menu di keranjang">
              <div className="cart-items__heading"><strong>Menu pilihan Anda</strong><span>{cartProducts.length} item</span></div>
              {cartProducts.map((item) => (
                <article className="cart-item" key={item.slug}>
                  <a className="cart-item__image" href={`/food-kit-detail/${item.slug}`}>
                    <img src={item.image} alt={item.name} />
                  </a>
                  <div className="cart-item__details">
                    <a className="cart-item__name" href={`/food-kit-detail/${item.slug}`}>{item.name}</a>
                    <p>{item.description}</p>
                    <span className="cart-item__unit-price">{formatPrice(item.price)} <small>/ kit</small></span>
                    <button className="cart-item__remove" type="button" onClick={() => removeItem(item.slug)}>Hapus</button>
                  </div>
                  <div className="cart-item__controls">
                    <div className="cart-quantity" aria-label={`Jumlah ${item.name}`}>
                      <button type="button" aria-label={`Kurangi ${item.name}`} onClick={() => updateQuantity(item.slug, item.quantity - 1)}>−</button>
                      <span>{item.quantity}</span>
                      <button type="button" aria-label={`Tambah ${item.name}`} onClick={() => updateQuantity(item.slug, item.quantity + 1)}>+</button>
                    </div>
                    <strong>{formatPrice(item.price * item.quantity)}</strong>
                  </div>
                </article>
              ))}
              <a className="cart-continue" href="/food-kits"><span aria-hidden="true">←</span> Lanjut Belanja</a>
            </section>

            <aside className="cart-summary">
              <h2>Ringkasan Pesanan</h2>
              <div><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
              <div><span>Pengiriman</span><strong>{delivery === 0 ? 'Gratis' : formatPrice(delivery)}</strong></div>
              <p className="cart-summary__note">{delivery === 0 ? 'Kamu mendapatkan gratis ongkir!' : 'Gratis ongkir untuk pesanan di atas Rp 150.000.'}</p>
              <div className="cart-summary__total"><span>Total</span><strong>{formatPrice(subtotal + delivery)}</strong></div>
              <a className="cart-checkout" href="/checkout">Lanjut ke Pembayaran <span aria-hidden="true">→</span></a>
              <p className="cart-summary__secure">Pembayaran aman dan bahan segar terjamin.</p>
            </aside>
          </div>
        ) : (
          <section className="cart-empty">
            <div className="cart-empty__icon" aria-hidden="true">🛒</div>
            <h2>Keranjangmu masih kosong</h2>
            <p>Yuk, pilih menu favorit dan mulai masak hidangan rumahan yang lezat.</p>
            <a className="cart-checkout" href="/food-kits">Jelajahi Food Kits <span aria-hidden="true">→</span></a>
          </section>
        )}

        <section className="cart-recommendations">
          <div><span className="cart-eyebrow">PILIHAN DAPO</span><h2>Menu yang mungkin kamu suka</h2></div>
          <div className="cart-recommendations__grid">
            {catalog.slice(0, 3).map((item) => (
              <a className="cart-recommendation" href={`/food-kit-detail/${item.slug}`} key={item.slug}>
                <img src={item.image} alt="" />
                <span><strong>{item.name}</strong><small>{formatPrice(item.price)}</small></span>
                <span className="cart-recommendation__arrow" aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </section>
      </section>

      <footer className="cart-footer">
        <span>DAPO</span><p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
        <a href="/about-us">Tentang Kami</a>
      </footer>
    </main>
  );
}

export default Cart;
