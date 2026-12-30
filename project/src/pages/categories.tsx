import { useEffect, useState } from 'react';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/categories/avatar.png';
import practical from '../assets/categories/practical.jpg';
import healthy from '../assets/categories/healthy.png';
import family from '../assets/categories/family.png';
import student from '../assets/categories/student.jpeg';
import { apiRequest, type ApiCategory } from '../api';
import './categories.css';

function Categories() {
  const [catalog,setCatalog] = useState<{slug:string;title:string;description:string;image:string;count:number}[]>([]);
  const [query,setQuery] = useState('');
  const [message,setMessage] = useState('Memuat kategori…');
  const matches = catalog.filter(c=>c.title.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    apiRequest<{ categories: ApiCategory[] }>('categories')
      .then(({ categories: serverCategories }) => {
        const categoryImages: Record<string, string> = {
          'menu-praktis': practical,
          'menu-sehat': healthy,
          'menu-keluarga': family,
          'menu-mahasiswa': student,
        };
        setMessage('');
        setCatalog(serverCategories.filter(category => Number(category.product_count)>0).map((category) => ({
          slug: category.slug,
          title: category.name,
          description: category.description,
          image: categoryImages[category.image] ?? practical,
          count: category.product_count ?? 0,
        })));
      })
      .catch(() => setMessage('Kategori tidak dapat dimuat. Silakan muat ulang halaman.'));
  }, []);

  return (
    <main className="categories-page">
      <header className="categories-header">
        <a className="categories-brand" href="/dashboard" aria-label="DAPO Beranda">
          <span className="categories-brand__mark" aria-hidden="true">
            <img className="categories-brand__box" src={brandBox} alt="" />
            <img className="categories-brand__hat" src={brandHat} alt="" />
          </span>
          <span className="categories-brand__name">DAPO</span>
        </a>

        <nav className="categories-nav" aria-label="Navigasi utama">
          <a href="/dashboard">Beranda</a>
          <a href="/food-kits">Food Kits</a>
          <a className="categories-nav__active" href="/categories">Kategori</a>
          <a href="/about-us">Tentang Kami</a>
        </nav>

        <div className="categories-actions">
          <a className="categories-basket" href="/cart" aria-label="Keranjang belanja">
            <img src={basket} alt="" />
          </a>
          <button className="categories-avatar" type="button" aria-label="Profil pengguna" onClick={() => { window.location.href = '/profile-page-1'; }}>
            <img src={avatar} alt="" />
          </button>
        </div>
      </header>

      <section className="categories-main">
        <div className="categories-heading">
          <h1>Temukan Menu Sesuai Selera Anda</h1>
          <p>Pilih kategori makanan favorit dan temukan berbagai paket food kit yang siap dimasak di rumah.</p>
        </div>

        <div className="store-controls"><input aria-label="Cari kategori" type="search" placeholder="Cari kategori…" value={query} onChange={e=>setQuery(e.target.value)} /><a href="/food-kits">Semua Food Kits →</a></div>
        {!matches.length && <p role="status">{message || 'Tidak ada kategori yang sesuai.'}</p>}
        <div className="categories-grid">
          {matches.map((category) => (
            <article className="category-card" key={category.title}>
              <div className="category-card__image">
                <img src={category.image} alt="" />
                <span>{category.count} Menu</span>
              </div>
              <div className="category-card__body">
                <h2>{category.title}</h2>
                <p>{category.description}</p>
                <a href={'/food-kits?category='+encodeURIComponent(category.slug)}>Lihat Menu</a>
              </div>
            </article>
          ))}
        </div>

        
      </section>

      <footer className="categories-footer">
        <div className="categories-footer__grid">
          <div>
            <h2>DAPO</h2>
            <p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
          </div>
          <div>
            <h3>Menu</h3>
            <a href="/dashboard#food-kits">Semua Resep</a>
            <a href="/dashboard#food-kits">Menu Mingguan</a>
            <a href="/categories">Kategori Sehat</a>
            <a href="/membership">Paket Hadiah</a>
          </div>
          <div>
            <h3>Perusahaan</h3>
            <a href="/about-us">Tentang Kami</a>
            <a href="/about-us">Keberlanjutan</a>
            <a href="/about-us">Karir</a>
            <a href="/about-us">Kontak</a>
          </div>
          <div>
            <h3>Dapatkan Berita</h3>
            <p>Dapatkan promo menarik dan resep eksklusif setiap minggu.</p>
            <form onSubmit={(event) => event.preventDefault()}>
              <input aria-label="Email Anda" placeholder="Email Anda" type="email" />
              <button type="submit">→</button>
            </form>
          </div>
        </div>
        <div className="categories-footer__bottom">
          <p>© 2024 DAPO Food Kit Delivery. Kesegaran diantar.</p>
          <div>
            <a href="#privacy">Kebijakan Privasi</a>
            <a href="#terms">Ketentuan Layanan</a>
            <a href="#faq">FAQ</a>
          </div>
        </div>
      </footer>
    </main>
  );
}

export default Categories;
