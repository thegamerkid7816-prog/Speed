import { useState, type FormEvent } from 'react';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import { readCart } from '../cart';
import { foodKitProducts } from '../foodKitCatalog';
import { apiRequest, getApiErrorMessage } from '../api';
import { useTrackedOrder } from '../useTrackedOrder';
import './checkout.css';
import './give-rating.css';

const ratingLabels = ['Pilih rating', 'Kurang memuaskan', 'Cukup memuaskan', 'Baik', 'Sangat baik', 'Luar biasa'];

function GiveRating() {
  const { order } = useTrackedOrder();
  const orderedSlugs = new Set(order?.items.map((item) => item.slug) ?? readCart().map((item) => item.slug));
  const availableProducts = foodKitProducts.filter((product) => orderedSlugs.has(product.slug));
  const selectableProducts = availableProducts.length > 0 ? availableProducts : foodKitProducts;
  const [productSlug, setProductSlug] = useState(selectableProducts[0].slug);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const product = selectableProducts.find((item) => item.slug === productSlug) ?? selectableProducts[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating === 0) {
      setError('Pilih jumlah bintang sebelum mengirim ulasan.');
      return;
    }

    if (!order) {
      setError('Pesanan yang sudah selesai diperlukan untuk memberi ulasan.');
      return;
    }
    try {
      await apiRequest('reviews', {
        method: 'POST',
        body: { orderNumber: order.id, product: productSlug, rating, comment: review.trim() },
      });
      setError('');
      setSubmitted(true);
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  return (
    <main className="checkout-page rating-page">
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
        <div className="checkout-breadcrumb"><a href="/dashboard">Beranda</a><span aria-hidden="true">/</span><a href="/payment_successful">Pesanan</a><span aria-hidden="true">/</span><span>give_rating</span></div>
        <div className="checkout-heading">
          <span className="checkout-eyebrow">GIVE_RATING</span>
          <h1>Beri Rating</h1>
          <p>Ceritakan pengalamanmu memasak menu DAPO.</p>
        </div>

        {!order || order.status !== 'Selesai' ? (
          <section className="checkout-empty">
            <div className="checkout-empty__icon" aria-hidden="true">★</div>
            <h2>Ulasan tersedia setelah pesanan selesai</h2>
            <p>Masuk sebagai pelanggan dan lacak pesanan yang telah ditandai selesai untuk memberi rating.</p>
            <a className="checkout-primary" href={order ? '/track_order_process' : '/'}>{order ? 'Lihat status pesanan' : 'Masuk'}</a>
          </section>
        ) : submitted ? (
          <section className="rating-thanks" aria-live="polite">
            <span className="rating-thanks__icon" aria-hidden="true">✓</span>
            <span className="checkout-eyebrow">ULASAN TERSIMPAN</span>
            <h2>Terima kasih atas ratingmu!</h2>
            <p>Ulasan untuk <strong>{product.name}</strong> berhasil disimpan.</p>
            <div className="rating-thanks__stars" aria-label={`${rating} dari 5 bintang`}>{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</div>
            <div className="rating-thanks__actions">
              <button className="checkout-primary" onClick={() => { setSubmitted(false); setRating(0); setReview(''); }} type="button">Beri Rating Lagi</button>
              <a className="rating-secondary" href="/food-kits">Kembali ke Food Kits</a>
            </div>
          </section>
        ) : (
          <div className="rating-layout">
            <form className="rating-form" onSubmit={handleSubmit}>
              <section className="rating-product">
                <img src={product.image} alt={product.name} />
                <div>
                  <span className="rating-product__eyebrow">MENU YANG DINILAI</span>
                  <label htmlFor="rating-product">Pilih food kit</label>
                  <select id="rating-product" value={productSlug} onChange={(event) => setProductSlug(event.target.value)}>
                    {selectableProducts.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                  </select>
                </div>
              </section>

              <fieldset className="rating-stars">
                <legend>Seberapa puas dengan menu ini?</legend>
                <div className="rating-stars__buttons">
                  {Array.from({ length: 5 }, (_, index) => {
                    const value = index + 1;
                    return (
                      <button
                        aria-label={`${value} bintang`}
                        aria-pressed={rating === value}
                        className={value <= rating ? 'is-selected' : ''}
                        key={value}
                        onClick={() => { setRating(value); setError(''); }}
                        type="button"
                      >
                        ★
                      </button>
                    );
                  })}
                </div>
                <p className="rating-stars__label">{ratingLabels[rating]}</p>
              </fieldset>

              <label className="rating-review" htmlFor="rating-review">
                Bagikan ceritamu <span>(opsional)</span>
                <textarea
                  id="rating-review"
                  maxLength={1000}
                  onChange={(event) => setReview(event.target.value)}
                  placeholder="Apa yang paling kamu suka dari menu ini?"
                  rows={5}
                  value={review}
                />
              </label>
              <div className="rating-form__footer">
                <span>{review.length}/500 karakter</span>
                <button className="checkout-primary" type="submit">Kirim Rating <span aria-hidden="true">→</span></button>
              </div>
              {error && <p className="rating-form__error" role="alert">{error}</p>}
              <p className="rating-form__note">Ulasan hanya dapat dikirim oleh pelanggan yang masuk untuk pesanan yang selesai.</p>
            </form>

            <aside className="rating-aside">
              <div className="rating-aside__icon" aria-hidden="true">✦</div>
              <h2>Setiap ulasan berarti</h2>
              <p>Masukanmu membantu kami menyajikan pengalaman memasak rumahan yang makin menyenangkan.</p>
              <div className="rating-aside__quote">“Kami senang bisa menjadi bagian dari momen makan enakmu.”</div>
              <a href="/payment_successful">← Kembali ke pesanan</a>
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

export default GiveRating;
