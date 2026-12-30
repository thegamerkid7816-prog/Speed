import { useEffect, useState } from 'react';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import basket from '../assets/dashboard/logged-in-basket.png';
import avatar from '../assets/membership/avatar.png';
import {fetchFoodKitProducts,type StoreProduct} from '../foodKitCatalog';
import {apiRequest,getApiErrorMessage} from '../api';
import {addCartItem,readCart} from '../cart';
import './food-kit-detail.css';

type Review = {id:number;customer:string;comment:string;rating:number;created_at:string};
function Recipe({title,value,ordered=false}:{title:string;value?:string;ordered?:boolean}) {
  const List = ordered ? 'ol' : 'ul';
  const lines = value?.split('\n').map(line=>line.trim()).filter(Boolean);
  return <section><h2>{title}</h2>{lines?.length ? <List>{lines.map((line,i)=><li key={i}>{line}</li>)}</List> : <p>Belum tersedia.</p>}</section>;
}

export default function FoodKitDetail() {
  const slug = window.location.pathname.split('/').filter(Boolean).pop() || '';
  const [product,setProduct] = useState<StoreProduct>();
  const [message,setMessage] = useState('Memuat produk…');
  const [reviews,setReviews] = useState<Review[]>([]);
  const [feedback,setFeedback] = useState('Memuat ulasan…');
  const [qty,setQty] = useState(1);
  useEffect(()=>{
    fetchFoodKitProducts().then(items=>{
      setProduct(items.find(item=>item.slug===slug));
      setMessage('Produk tidak tersedia.');
    }).catch(err=>setMessage(getApiErrorMessage(err)));
    apiRequest<{reviews:Review[]}>('reviews',{query:{product:slug}}).then(data=>{
      setReviews(data.reviews);
      setFeedback(data.reviews.length?'':'Belum ada ulasan.');
    }).catch(err=>setFeedback(getApiErrorMessage(err)));
  },[slug]);
  if(!product) return <main className="kit-sheet" role="status">{message} <a href="/food-kits">Kembali ke katalog</a></main>;
  const remaining = Math.max(0,Number(product.stock)-(readCart().find(item=>item.slug===slug)?.quantity || 0));
  return <main className="detail-page">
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
    <div className="kit-sheet">
      <a href="/food-kits">← Katalog Food Kits</a>
      <div className="kit-row">
        <img src={product.image} alt={product.name}/>
        <div><strong>{product.category}</strong><h1>{product.name}</h1>
          <a href="#reviews">★ {product.rating} · {product.reviewCount} ulasan</a>
          <h2>Deskripsi Produk</h2><p>{product.description || 'Deskripsi belum tersedia.'}</p>
        </div>
        <aside><span>Harga per kit</span><h2>Rp{product.price.toLocaleString('id-ID')}</h2>
          <div className="kit-qty"><button aria-label="Kurangi" disabled={qty<=1} onClick={()=>setQty(qty-1)}>−</button>
          {remaining?qty:0}<button aria-label="Tambah" disabled={qty>=remaining} onClick={()=>setQty(qty+1)}>+</button></div>
          <p>{product.stock ? remaining+' kit tersisa di luar keranjang':'Stok habis'}</p>
          <strong>Subtotal Rp{(Math.min(remaining,qty)*product.price).toLocaleString('id-ID')}</strong>
          <button className="store-action" disabled={qty>remaining} onClick={()=>{addCartItem(slug,qty);window.location.href='/cart'}}>Tambah ke keranjang</button>
          <a href="/cart">Lihat keranjang</a>
        </aside>
      </div>
      <div className="kit-recipe"><Recipe title="Langkah Memasak" value={product.steps} ordered/>
        <div><Recipe title="Daftar Bahan" value={product.ingredients}/><Recipe title="Peralatan" value={product.tools}/></div>
      </div>
      <section id="reviews"><h2>Ulasan pembeli</h2><a href="/orders">Beri ulasan dari pesanan selesai →</a>
        {feedback && <p>{feedback}</p>}
        {reviews.map(r=><article className="store-review" key={r.id}>
          <div><strong>{r.customer}</strong><span>★ {r.rating}/5</span></div>
          <small>{r.created_at.slice(0,10)}</small><p>{r.comment}</p>
        </article>)}
      </section>
    </div>
    <footer className="detail-footer">
        <div className="detail-footer__grid">
          <div><h2>DAPO</h2><p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p></div>
          <div><h3>Menu</h3><a href="/food-kits">Semua Resep</a><a href="/food-kits">Menu Mingguan</a><a href="/categories">Kategori Sehat</a><a href="/membership">Paket Hadiah</a></div>
          <div><h3>Perusahaan</h3><a href="/about-us">Tentang Kami</a><a href="/about-us">Keberlanjutan</a><a href="/about-us">Karir</a><a href="/about-us">Kontak</a></div>
          <div><h3>Dapatkan Berita</h3><p>Dapatkan promo menarik dan resep eksklusif setiap minggu.</p><form onSubmit={(event) => event.preventDefault()}><input aria-label="Email Anda" placeholder="Email Anda" type="email" /><button type="submit">→</button></form></div>
        </div>
        <div className="detail-footer__bottom"><p>© 2024 DAPO Food Kit Delivery. Kesegaran diantar.</p><div><a href="#privacy">Kebijakan Privasi</a><a href="#terms">Ketentuan Layanan</a><a href="#faq">FAQ</a></div></div>
      </footer>
  </main>;
}
