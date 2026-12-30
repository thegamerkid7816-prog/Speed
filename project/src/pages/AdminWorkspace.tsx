import {useEffect,useState,type FormEvent} from 'react';
import {apiRequest,getApiErrorMessage} from '../api';
import avatar from '../assets/dashboard/avatar.png';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';

type Customer = {id:number;name:string;email:string;phone:string;joined:string;orders:number;spend:string;membership:string|null;lastOrder:string|null};
type Review = {id:number;customer:string;product:string;slug:string;rating:number;comment:string;number:string;posted:string};
const titles:Record<string,string> = {customers:'Pelanggan',reviews:'Ulasan',settings:'Pengaturan'};
const themeKey = 'dapo-appearance';
function applyTheme(theme:string) {
  document.documentElement.dataset.dapoTheme = theme;
}
if (typeof document !== 'undefined') applyTheme(localStorage.getItem(themeKey) || 'light');

export function Settings({admin=false}:{admin?:boolean}) {
  const [theme,setTheme] = useState(typeof document !== 'undefined' && localStorage.getItem(themeKey) || 'light');
  const [message,setMessage] = useState('');
  const [saving,setSaving] = useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const currentPassword = fields.get('current');
    const newPassword = fields.get('next');
    if (newPassword !== fields.get('repeat')) return setMessage('Konfirmasi kata sandi tidak cocok.');
    if (currentPassword === newPassword) return setMessage('Gunakan kata sandi baru yang berbeda.');
    setSaving(true);
    try {
      await apiRequest('auth/password',{method:'POST',body:{currentPassword,newPassword}});
      form.reset();
      setMessage('Kata sandi berhasil diperbarui.');
    } catch (reason) { setMessage(getApiErrorMessage(reason)); }
    finally { setSaving(false); }
  }
  return <section className={'pref-grid'+(admin?'':' pref-customer')}>
    {!admin && <header><a href="/profile-page-1">← Profil</a><h1>Pengaturan</h1></header>}
    <article className="admin-panel">
      <h2>Tampilan</h2><p>Pilih tema DAPO untuk perangkat ini.</p>
      <div className="theme-options">{[['light','Terang'],['dark','Gelap']].map(([key,label]) =>
        <button key={key} aria-pressed={key===theme} onClick={() => {
          applyTheme(key);localStorage.setItem(themeKey,key);setTheme(key);
        }}><span className={'sample-'+key} aria-hidden="true" />{label} {theme===key?'✓':''}</button>)}</div>
    </article>
    <form className="admin-panel" onSubmit={submit}><h2>Ganti kata sandi</h2>
      <label>Kata sandi saat ini<input type="password" name="current" autoComplete="current-password" required /></label>
      <label>Kata sandi baru<input type="password" name="next" autoComplete="new-password" required minLength={8} maxLength={200} placeholder="Minimal 8 karakter" /></label>
      <label>Konfirmasi kata sandi<input type="password" name="repeat" autoComplete="new-password" required /></label>
      <button className="store-action" disabled={saving}>Simpan perubahan</button>
      <p role="status">{message}</p>
    </form>
  </section>;
}

export default function AdminWorkspace({page}:{page:string}) {
  const [customers,setCustomers] = useState<Customer[]>([]);
  const [reviews,setReviews] = useState<Review[]>([]);
  const [query,setQuery] = useState('');
  const [rating,setRating] = useState(0);
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  const [reload,setReload] = useState(0);
  useEffect(()=>{
    if (page==='settings') return;
    let active=true;
    apiRequest<{customers?:Customer[];reviews?:Review[]}>('admin/'+page).then(data=>{
      if (!active) return;
      setCustomers(data.customers ?? []); setReviews(data.reviews ?? []);setError('');
    }).catch(reason=>{if(active)setError(getApiErrorMessage(reason));})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[page,reload]);
  async function signOut() {
    await apiRequest('auth/logout',{method:'POST'});
    window.location.href='/admin_login';
  }
  const matches = (text:string)=>text.toLowerCase().includes(query.trim().toLowerCase());
  const people = customers.filter(c=>matches([c.name,c.phone,c.email,c.id].join(' ')));
  const entries = reviews.filter(r=>(!rating || Number(r.rating)===rating) && matches([r.product,r.number,r.customer,r.comment].join(' ')));
  const isPeople = page==='customers';
  const count = isPeople ? people.length : entries.length;
  const average = reviews.length ? (reviews.reduce((sum,r)=>sum+Number(r.rating),0)/reviews.length).toFixed(1) : '—';
  return <main className="admin-dashboard">
    <aside className="admin-sidebar">
        <a className="admin-brand" href="/admin_dashboard" aria-label="DAPO Admin Dashboard">
          <span className="admin-brand__mark" aria-hidden="true">
            <img className="admin-brand__box" src={brandBox} alt="" />
            <img className="admin-brand__hat" src={brandHat} alt="" />
          </span>
          <span>DAPO<span className="admin-brand__tag">ADMIN</span></span>
        </a>

        <div className="admin-sidebar__label">MENU UTAMA</div>
        <nav className="admin-menu" aria-label="Menu admin">
          <a href="/admin_dashboard"><span>▦</span> Dashboard</a>
          <a href="/admin_order"><span>▤</span> Pesanan</a>
          <a href="/admin_product"><span>▣</span> Produk</a>
          <a href="/admin_category"><span>▧</span> Kategori</a>
          <a className={page === 'customers' ? 'is-active' : ''} href="/admin_customers"><span>♙</span> Pelanggan</a>
          <a href="/admin_membership"><span>☆</span> Membership</a>
          <a className={page === 'reviews' ? 'is-active' : ''} href="/admin_reviews"><span>☆</span> Ulasan</a>
          <a className={page === 'settings' ? 'is-active' : ''} href="/admin_settings"><span>⚙</span> Pengaturan</a>
        </nav>

        <div className="admin-sidebar__bottom">
          
          <button className="admin-logout" onClick={signOut} type="button"><span>↪</span> Keluar</button>
          <div className="admin-sidebar__profile">
            <img src={avatar} alt="" />
            <div><strong>Admin DAPO</strong><small>Administrator</small></div>
            <span aria-hidden="true">⌄</span>
          </div>
        </div>
      </aside>
    <section className="admin-content">
      <header className="admin-topbar"><div className="admin-topbar__breadcrumb">Admin / <strong>{titles[page]}</strong></div><a href="/admin_dashboard">Dashboard</a></header>
      <div className="admin-page-content">
        <div className="admin-page-heading"><div><span className="admin-eyebrow">DAPO ADMIN</span><h1>{titles[page]}</h1></div>
          {page!=='settings' && <button className="store-action" onClick={()=>setReload(x=>x+1)}>Muat ulang</button>}
        </div>
        {page==='settings' ? <Settings admin /> : <>
          <section className="store-summary">
            {isPeople ? <><strong>{customers.length} akun pelanggan</strong><span>{customers.filter(c=>Number(c.orders)>0).length} pernah memesan</span>
              <span>{customers.filter(c=>c.membership==='Aktif').length} member aktif</span></> :
              <><strong>★ {average} / 5</strong><span>{reviews.length} ulasan pembeli</span>
              <span>{new Set(reviews.map(r=>r.slug)).size} produk diulas</span></>}
          </section>
          <section className="admin-panel store-list">
            <div className="store-controls"><input type="search" aria-label="Cari" placeholder={isPeople?'Nama, email, atau telepon':'Produk, pesanan, atau komentar'} value={query} onChange={e=>setQuery(e.target.value)} />
              {!isPeople && <select aria-label="Filter bintang" value={rating} onChange={e=>setRating(Number(e.target.value))}><option value={0}>Semua rating</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} bintang</option>)}</select>}
              <span>{count} hasil</span></div>
            {loading ? <p>Memuat…</p> : error ? <p role="alert">{error}</p> : !count ? <p>Belum ada data yang sesuai.</p> :
              isPeople ? <div className="store-table"><table><thead><tr><th>Pelanggan</th><th>Kontak</th><th>Membership</th><th>Pesanan</th><th>Total dibayar</th><th>Pesanan terakhir</th></tr></thead><tbody>
                {people.map(c=><tr key={c.id}><td><strong>{c.name}</strong><small>#{c.id} · Sejak {c.joined}</small></td><td>{c.email}<small>{c.phone || '—'}</small></td>
                  <td>{c.membership || 'Reguler'}</td><td>{c.orders}</td><td>Rp{Number(c.spend).toLocaleString('id-ID')}</td><td>{c.lastOrder || '—'}</td></tr>)}
              </tbody></table></div> : entries.map(r=><article className="store-review" key={r.id}>
                <div><a href={'/food-kit-detail/'+r.slug}>{r.product}</a><strong>★ {r.rating}/5</strong></div>
                <small>{r.customer} · {r.number} · {r.posted}</small><p>{r.comment || 'Tanpa komentar'}</p>
              </article>)}
          </section>
        </>}
      </div>
    </section>
  </main>;
}
