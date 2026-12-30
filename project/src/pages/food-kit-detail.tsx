import { useEffect, useState } from 'react';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import rendang from '../assets/food-kits/rendang.png';
import salmonPokeBowl from '../assets/food-kits/salmon-poke-bowl.webp';
import nasiGoreng from '../assets/food-kits/nasi-goreng.png';
import ayamTaliwang from '../assets/food-kits/ayam-taliwang.png';
import spaghettiCarbonara from '../assets/food-kits/spaghetti-carbonara.webp';
import ayamKatsu from '../assets/food-kits/ayam-katsu.png';
import gado from '../assets/food-kits/gado.png';
import udangBalado from '../assets/food-kits/udang-balado.png';
import detail3Star from '../assets/food-kits/detail3-star.svg';
import detail3Portion from '../assets/food-kits/detail3-portion.svg';
import detail3Time from '../assets/food-kits/detail3-time.svg';
import detail3Difficulty from '../assets/food-kits/detail3-difficulty.svg';
import detail3Minus from '../assets/food-kits/detail3-minus.svg';
import detail3Plus from '../assets/food-kits/detail3-plus.svg';
import detail3Cart from '../assets/food-kits/detail3-cart.svg';
import detail3Guarantee from '../assets/food-kits/detail3-guarantee.svg';
import detail3Ingredients from '../assets/food-kits/detail3-ingredients.svg';
import detail3Tools from '../assets/food-kits/detail3-tools.svg';
import detail3Steps from '../assets/food-kits/detail3-steps.svg';
import './food-kit-detail.css';
import { addCartItem } from '../cart';
import { fetchFoodKitProducts, type StoreProduct } from '../foodKitCatalog';

const productCatalog = [
  { slug: 'rendang-dapo', name: 'Rendang DAPO', price: 'Rp 135.000', rating: '4.9 (728+ Ulasan)', image: rendang },
  { slug: 'salmon-poke-bowl', name: 'Salmon Poke Bowl', price: 'Rp 60.000', rating: '4.9 (120+ Ulasan)', image: salmonPokeBowl },
  { slug: 'nasi-goreng-kampung', name: 'Nasi Goreng Kampung', price: 'Rp 45.000', rating: '4.7 (210+ Ulasan)', image: nasiGoreng },
  { slug: 'udang-telur-balado', name: 'Udang Telor Balado', price: 'Rp 40.000', rating: '4.9 (120+ Ulasan)', image: udangBalado },
  { slug: 'ayam-taliwang-dapo', name: 'Ayam Taliwang DAPO', price: 'Rp 90.000', rating: '4.6 (128+ Ulasan)', image: ayamTaliwang },
  { slug: 'authentic-carbonara', name: 'Spaghetti Carbonara', price: 'Rp 50.000', rating: '4.9 (315+ Ulasan)', image: spaghettiCarbonara },
  { slug: 'ayam-katsu-kari', name: 'Ayam Katsu Kari', price: 'Rp 45.000', rating: '4.8 (142+ Ulasan)', image: ayamKatsu },
  { slug: 'gado-gado-premium', name: 'Gado-Gado Premium', price: 'Rp 42.000', rating: '4.9 (120+ Ulasan)', image: gado },
];

const cookingSteps = [
  {
    title: 'Siapkan Daging',
    text: 'Keluarkan daging sapi dari kemasan, cuci bersih, lalu tiriskan. Potong daging sapi dengan ukuran seukuran gigitan.',
  },
  {
    title: 'Haluskan Bumbu',
    text: 'Masukkan bawang merah, bawang putih, cabai merah, kemiri, jahe, lengkuas, dan bumbu instan ke dalam blender, lalu haluskan hingga berbentuk pasta.',
  },
  {
    title: 'Tumis Bumbu',
    text: 'Panaskan 3 sdm minyak dalam 5 menit, kemudian tumis bumbu halus hingga harum. Tambahkan daun jeruk, daun salam, dan serai.',
  },
  {
    title: 'Masak Daging',
    text: 'Masukkan potongan daging sapi, aduk rata, lalu tuang santan kelapa. Masak 60-90 menit sambil sesekali mengaduk hingga bumbu meresap.',
  },
  {
    title: 'Masak hingga Rendang Matang',
    text: 'Masak dengan api kecil sambil diaduk hingga kuah mengering dan minyak keluar. Sajikan dengan tambahan kelapa sangrai.',
  },
];

const ingredients = [
  { name: 'Daging Sapi', amount: '≈500g' },
  { name: 'Bumbu Rendang DAPO', amount: '1 Pak' },
  { name: 'Daun Jeruk', amount: '4 Lbr' },
  { name: 'Serai, Memarkan', amount: '2 Batang' },
  { name: 'Kelapa Sangrai', amount: '100g' },
];

const katsuCookingSteps = [
  {
    title: 'Siapkan Bumbu & Ayam',
    text: 'Cuci bersih ayam kampung, lumuri dengan jus lemon, diamkan selama 10 menit, dan bilas kembali sebelum dimasak.',
  },
  {
    title: 'Tumis Bumbu Base Genep',
    text: 'Panaskan minyak kelapa, tumiskan Bumbu Base Genep DAPO hingga harum. Masukkan daun jeruk dan serai.',
  },
  {
    title: 'Masak Ayam',
    text: 'Masukkan ayam ke dalam wajan, aduk sampai tercelup oleh bumbu, lalu masak dengan api sedang selama 20 menit.',
  },
  {
    title: 'Proses Mengkus',
    text: 'Bungkus ayam setelah bumbu meresap dan gunakan 45 menit untuk proses mengkus hingga ayam matang sempurna.',
  },
];

const katsuIngredients = [
  { name: '1 ekor Ayam Kampung', amount: '800g' },
  { name: 'Bumbu Base Genep DAPO', amount: '1 Pak' },
  { name: 'Daun Jeruk', amount: '3 Lbr' },
  { name: 'Serai', amount: '2 Batang' },
  { name: 'Minyak Kelapa', amount: '3 Sdt' },
];

const udangCookingSteps = [
  {
    title: 'Siapkan Bumbu & Ayam',
    text: 'Cuci bersih ayam kampung, keringkan dengan tisu dapur. Lumuri ayam dengan perasan jeruk nipis dan sedikit garam untuk menghilangkan aroma amis. Diamkan selama 10 menit.',
  },
  {
    title: 'Tumis Bumbu Base Genep',
    text: 'Panaskan minyak kelapa di wajan. Masukkan Bumbu Base Genep DAPO, serai, dan daun salam. Tumis hingga harum dan bumbu berubah warna menjadi lebih gelap dan berminyak.',
  },
  {
    title: 'Melumuri Ayam',
    text: 'Masukkan ayam ke dalam wajan bumbu. Aduk rata hingga seluruh permukaan ayam tertutup bumbu. Tuangkan sedikit air (100ml) dan masak sebentar hingga bumbu meresap ke lapisan luar ayam.',
  },
  {
    title: 'Proses Mengukus',
    text: 'Bungkus ayam beserta bumbunya menggunakan daun pisang. Sematkan lidi agar rapat. Kukus selama 45 menit hingga 1 jam dengan api sedang hingga daging ayam terasa sangat empuk.',
  },
];

const udangIngredients = [
  { name: '1 ekor Ayam Kampung', amount: '~800g' },
  { name: 'Bumbu Base Genep DAPO', amount: '1 Pkt' },
  { name: 'Daun Pisang (Pembungkus)', amount: '3 Lbr' },
  { name: 'Serai, Memarkan', amount: '2 Btg' },
  { name: 'Minyak Kelapa', amount: '3 sdm' },
];

const carbonaraCookingSteps = [
  {
    title: 'Rebus Spaghetti',
    text: 'Didihkan air dengan sedikit garam. Rebus spaghetti hingga al dente, lalu sisihkan sedikit air rebusannya sebelum ditiriskan.',
  },
  {
    title: 'Masak Daging Asap',
    text: 'Panaskan wajan dan masak daging asap hingga kecokelatan dan sedikit renyah. Matikan api.',
  },
  {
    title: 'Siapkan Saus Carbonara',
    text: 'Kocok telur bersama keju parmesan dan lada hitam hingga tercampur rata.',
  },
  {
    title: 'Campur dan Sajikan',
    text: 'Masukkan spaghetti ke wajan, tuang campuran telur dan keju saat wajan tidak terlalu panas, lalu aduk cepat. Tambahkan sedikit air rebusan pasta hingga saus lembut dan creamy.',
  },
];

const carbonaraIngredients = [
  { name: 'Spaghetti', amount: '200g' },
  { name: 'Daging Asap', amount: '100g' },
  { name: 'Telur', amount: '2 Btr' },
  { name: 'Keju Parmesan', amount: '40g' },
  { name: 'Lada Hitam', amount: 'Secukupnya' },
];

function FoodKitDetail() {
  const [quantity, setQuantity] = useState(0);
  const [serverProducts, setServerProducts] = useState<StoreProduct[] | null>(null);
  useEffect(() => {
    fetchFoodKitProducts().then(setServerProducts).catch((error: unknown) => {
      console.error('Unable to load the product catalog.', error);
      setServerProducts([]);
    });
  }, []);
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const slug = pathParts[pathParts.length - 1];
  const localProduct = productCatalog.find((item) => item.slug === slug) ?? productCatalog[0];
  const serverProduct = serverProducts?.find((item) => item.slug === slug);
  const product = {
    ...localProduct,
    slug: serverProduct?.slug ?? localProduct.slug,
    name: serverProduct?.name ?? localProduct.name,
    image: serverProduct?.image ?? localProduct.image,
    price: serverProduct ? `Rp ${serverProduct.price.toLocaleString('id-ID')}` : localProduct.price,
  };
  const unitPrice = serverProduct?.price ?? Number(product.price.replace(/[^0-9]/g, ''));
  const isKatsu = product.slug === 'ayam-katsu-kari';
  const isUdang = product.slug === 'udang-telur-balado';
  const isGado = product.slug === 'gado-gado-premium';
  const isSalmon = product.slug === 'salmon-poke-bowl';
  const isCarbonara = product.slug === 'authentic-carbonara';
  const hasExtendedLayout = isUdang || isGado || isSalmon || isCarbonara;
  const activeCookingSteps = isCarbonara ? carbonaraCookingSteps : hasExtendedLayout ? udangCookingSteps : isKatsu ? katsuCookingSteps : cookingSteps;
  const activeIngredients = isCarbonara ? carbonaraIngredients : hasExtendedLayout ? udangIngredients : isKatsu ? katsuIngredients : ingredients;

  const [added, setAdded] = useState(false);
  function handleAddToCart() {
    const orderQuantity = quantity > 0 ? quantity : 1;
    addCartItem(product.slug, orderQuantity);
    setQuantity(orderQuantity);
    setAdded(true);
  }

  function handleBuyNow() {
    handleAddToCart();
    window.location.href = '/cart';
  }

  return (
    <main className={`detail-page${hasExtendedLayout ? ' detail-page--udang' : ''}`}>
      <header className="detail-header">
        <a className="detail-brand" href="/dashboard" aria-label="DAPO Beranda">
          <span className="detail-brand__mark" aria-hidden="true">
            <img className="detail-brand__box" src={brandBox} alt="" />
            <img className="detail-brand__hat" src={brandHat} alt="" />
          </span>
          <span className="detail-brand__name">DAPO</span>
        </a>
        <nav className="detail-nav" aria-label="Navigasi utama">
          <a href="/dashboard">Beranda</a>
          <a className="detail-nav__active" href="/food-kits">Food Kits</a>
          <a href="/categories">Kategori</a>
          <a href="/about-us">Tentang Kami</a>
        </nav>
        <div className="detail-actions">
          <a className="detail-basket" href="/cart" aria-label="Keranjang belanja">
            <img src={basket} alt="" />
          </a>
          <button className="detail-avatar" type="button" aria-label="Profil pengguna" onClick={() => { window.location.href = '/profile-page-1'; }}>
            <img src={avatar} alt="" />
          </button>
        </div>
      </header>

      <section className="detail-main">
        <a className="detail-back" href="/food-kits" aria-label="Kembali ke katalog">‹</a>

        <div className="detail-content">
          <div className="detail-image">
            <img src={product.image} alt={product.name} />
            {!hasExtendedLayout && <span className="detail-badge">Best Seller</span>}
            <span className={hasExtendedLayout ? 'detail-rating detail-rating--top' : 'detail-rating'}>
              {hasExtendedLayout && <img alt="" src={detail3Star} />}
              {hasExtendedLayout ? product.rating : `★ ${product.rating}`}
            </span>
          </div>

          <article className="detail-info">
            {hasExtendedLayout && <span className="detail-badge">Best Seller</span>}
            <h1>{product.name}</h1>
            <p className="detail-description">
              {hasExtendedLayout
                ? isCarbonara
                  ? 'Spaghetti carbonara klasik dengan saus lembut, keju parmesan, dan daging asap gurih.'
                  : 'Sajian klasik Indonesia yang ditingkatkan dengan potongan Ayam Kampung yang lembut dan bumbu rahasia dapur DAPO.'
                : isKatsu
                ? 'Sajian khas Indonesia yang disuguhkan dengan ayam kampung lembut dan bumbu kari khas DAPO.'
                : product.name === 'Rendang DAPO'
                  ? 'Sajian Indonesia dengan daging sapi lembut dan bumbu rendang khas DAPO.'
                  : 'Sajian khas Indonesia yang disuguhkan dengan potongan Ayam Kampung yang lembut dan bumbu khas DAPO.'}
            </p>

            <div className="detail-specs">
              <div><span>{hasExtendedLayout ? <img alt="" src={detail3Portion} /> : '♙'}</span><div><small>Porsi</small><strong>{isCarbonara ? '2 Orang' : isKatsu ? '2-3 Orang' : '3-4 Orang'}</strong></div></div>
              <div><span>{hasExtendedLayout ? <img alt="" src={detail3Time} /> : '◷'}</span><div><small>Waktu Masak</small><strong>{isCarbonara ? '20 Menit' : isKatsu || hasExtendedLayout ? '35 Menit' : product.name === 'Rendang DAPO' ? '35 Menit' : '25 Menit'}</strong></div></div>
              <div><span>{hasExtendedLayout ? <img alt="" src={detail3Difficulty} /> : '▥'}</span><div><small>Tingkat Kesulitan</small><strong>{isCarbonara ? 'Mudah' : 'Sedang'}</strong></div></div>
            </div>

            <h2>Deskripsi Produk</h2>
            <p className="detail-copy">
              {hasExtendedLayout
                ? isCarbonara
                  ? 'Masak spaghetti carbonara ala restoran di rumah. Food kit ini menyediakan bahan pilihan dengan takaran yang pas untuk dua porsi.'
                  : 'Nikmati pengalaman memasak restoran bintang 5 di rumah Anda. Food kit ini mencakup semua bahan segar yang telah diporsi dengan presisi, menghilangkan kerumitan persiapan bahan.'
                : isKatsu
                ? 'Nikmati Ayam Katsu Kari dengan rasa gurih dan aromatik khas Bali. Food Kit ini berisi bahan segar pilihan, bumbu genep DAPO, serta takaran yang pas untuk hasil masakan sempurna.'
                : product.name === 'Rendang DAPO'
                  ? 'Nikmati rendang sapi autentik buatan rumah dengan mudah. Food Kit ini mencakup semua bahan segar yang telah dipilih untuk 3-4 porsi, lengkap dengan bumbu rendang dan takaran yang pas.'
                  : 'Nikmati perpaduan memasak rendang bumbu 3 di rumah Anda. Food Kit ini mencakup semua bahan segar yang telah dipilih untuk ayam kampung 3-4 orang, lengkap dengan takaran dan bumbu Taliwang hingga membuat makanan spesial dan sempurna.'}
            </p>

            {!hasExtendedLayout && (
              <>
                <h2 className="detail-steps-title">Langkah Memasak</h2>
                <div className="detail-steps">
                  {activeCookingSteps.map((step, index) => (
                    <article key={step.title}>
                      <span>{index + 1}</span>
                      <div><h3>{step.title}</h3><p>{step.text}</p></div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </article>

          <aside className={`detail-purchase${hasExtendedLayout ? ' detail-purchase--udang' : ''}`}>
            <h2>Harga per kit</h2>
            <strong className="detail-price">{product.price}</strong>
            <small>{hasExtendedLayout ? 'Qty : 20' : '/ Qty'}</small>

            <label className="detail-quantity">
              <span>Jumlah Pesanan</span>
              <div>
                <button type="button" onClick={() => setQuantity((value) => Math.max(0, value - 1))}>
                  {hasExtendedLayout ? <img alt="" src={detail3Minus} /> : '−'}
                </button>
                <strong>{quantity}</strong>
                <button type="button" onClick={() => setQuantity((value) => value + 1)}>
                  {hasExtendedLayout ? <img alt="" src={detail3Plus} /> : '+'}
                </button>
              </div>
            </label>

            <div className="detail-subtotal"><span>Subtotal</span><strong>Rp {(unitPrice * quantity).toLocaleString('id-ID')}</strong></div>
            <button className="detail-buy" type="button" onClick={handleBuyNow}>Beli Sekarang</button>
            {added && <a role="status" className="basket-feedback" href="/cart">Ditambahkan · Buka keranjang →</a>}
            <button className="detail-cart" type="button" onClick={handleAddToCart}>
              <span aria-hidden="true">{hasExtendedLayout ? <img alt="" src={detail3Cart} /> : '▱'}</span> Tambah ke Keranjang
            </button>

            <div className="detail-guarantee">
              <span aria-hidden="true">{hasExtendedLayout ? <img alt="" src={detail3Guarantee} /> : '♙'}</span>
              <p>Bahan segar &amp; garansi pengiriman</p>
            </div>

            {!hasExtendedLayout && (
              <>
                <h2>Daftar Bahan</h2>
                <div className="detail-ingredients">
                  {activeIngredients.map((ingredient) => (
                    <div key={ingredient.name}><span>{ingredient.name}</span><strong>{ingredient.amount}</strong></div>
                  ))}
                </div>

                {!isKatsu && (
                  <>
                    <h2 className="detail-compatibility-title">Tidak Termasuk dalam Pengiriman</h2>
                    <div className="detail-compatibility">
                      <div><span>Garam</span><span>Gula Pasir</span><span>Minyak Goreng</span></div>
                      <div><strong>Kaldu bubuk (opsional)</strong><strong>Air</strong></div>
                    </div>
                  </>
                )}

                <h2 className="detail-tools-title">Peralatan</h2>
                <div className="detail-tools">
                  <div><strong>Pisau</strong><strong>Wajan</strong><strong>Kompor</strong></div>
                  <div><span>Ulekan / Blender</span><span>Talenan</span><span>Alat Panggang (opsional)</span></div>
                </div>
              </>
            )}
          </aside>
        </div>

        {hasExtendedLayout && (
          <section aria-label="Detail resep dan bahan" className="detail-extra">
            <article className="detail-extra__steps">
              <h2><img alt="" src={detail3Steps} /><span>Langkah Memasak</span></h2>
              <div className="detail-steps">
                {activeCookingSteps.map((step, index) => (
                  <article key={step.title}>
                    <span>{index + 1}</span>
                    <div><h3>{step.title}</h3><p>{step.text}</p></div>
                  </article>
                ))}
              </div>
            </article>

            <aside className="detail-extra__aside">
              <section className="detail-extra__ingredients">
                <h2><img alt="" src={detail3Ingredients} /><span>Daftar Bahan</span></h2>
                <div className="detail-ingredients">
                  {activeIngredients.map((ingredient) => (
                    <div key={ingredient.name}>
                      <span>{ingredient.name}</span>
                      <strong>{ingredient.amount}</strong>
                    </div>
                  ))}
                </div>
              </section>
              <section className="detail-extra__tools">
                <h2><img alt="" src={detail3Tools} /><span>Peralatan</span></h2>
                <div className="detail-tools">
                  <div><strong>{isCarbonara ? 'Panci' : 'Panci Kukus'}</strong><strong>Wajan</strong></div>
                  <div><span>{isCarbonara ? 'Penjepit Pasta' : 'Ulekan / Blender'}</span><span>{isCarbonara ? 'Mangkuk' : 'Talenan'}</span></div>
                </div>
              </section>
            </aside>
          </section>
        )}
      </section>

      <footer className="detail-footer">
        <div className="detail-footer__grid">
          <div><h2>DAPO</h2><p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p></div>
          <div><h3>Menu</h3><a href="/food-kits">Semua Resep</a><a href="/food-kits">Menu Mingguan</a><a href="/categories">Kategori Sehat</a><a href="/membership">Paket Hadiah</a></div>
          <div><h3>Perusahaan</h3><a href="/about-us">Tentang Kami</a><a href="/about-us">Keberlanjutan</a><a href="/about-us">Karir</a><a href="/about-us">Kontak</a></div>
          <div><h3>Dapatkan Berita</h3><p>Dapatkan promo menarik dan resep eksklusif setiap minggu.</p><form onSubmit={(event) => event.preventDefault()}><input aria-label="Email Anda" placeholder="Email Anda" type="email" /><button type="submit">→</button></form></div>
        </div>
        <div className="detail-footer__bottom"><p>© 2024 DAPO Food Kit Delivery. Kesegaran diantar.</p><div><a href="#privacy">Kebijakan Privasi</a><a href="#terms">Ketentuan Layanan</a><a href="#faq">FAQ</a></div></div>
      </footer>
    </main>
  );
}

export default FoodKitDetail;
