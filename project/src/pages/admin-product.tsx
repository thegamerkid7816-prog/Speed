import { useEffect, useState, type FormEvent } from 'react';
import avatar from '../assets/dashboard/avatar.png';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import { apiRequest, getApiErrorMessage, type ApiCategory, type ApiProduct } from '../api';
import { foodKitProducts, getFoodKitImage } from '../foodKitCatalog';
import './admin-dashboard.css';
import './admin-product.css';

type AdminProductEntry = {
  slug: string;
  name: string;
  description: string;
  ingredients: string;
  tools: string;
  steps: string;
  price: number;
  image: string;
  category: string;
  stock: number;
  active: boolean;
};

type ProductFormState = {
  name: string;
  description: string;
  ingredients: string;
  tools: string;
  steps: string;
  price: string;
  imageSlug: string;
  category: string;
  stock: string;
  active: boolean;
};

const emptyForm: ProductFormState = {
  name: '',
  description: '', ingredients: '', tools: '', steps: '',
  price: '',
  imageSlug: foodKitProducts[0].slug,
  category: '',
  stock: '0',
  active: true,
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getUniqueSlug(baseSlug: string, usedSlugs: Set<string>) {
  let candidate = baseSlug;
  let suffix = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function formatPrice(value: number) {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function AdminProduct() {
  const [products, setProducts] = useState<AdminProductEntry[]>([]);
  const [categories, setCategories] = useState<{slug:string;name:string}[]>([]);
  const [invalidPhoto, setInvalidPhoto] = useState(false);
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);

  function selectPhoto(file?: File) {
    setPhoto('');
    setInvalidPhoto(false);
    setError('');
    if (!file) return;
    if (file.size > 2097152 || !['image/png','image/jpeg','image/webp'].includes(file.type)) {
      setInvalidPhoto(true);
      setError('Pilih JPG, PNG, atau WebP maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    setBusy(true);
    reader.onload = () => setPhoto(String(reader.result));
    reader.onerror = () => setError('Gambar tidak dapat dibaca.');
    reader.onloadend = () => setBusy(false);
    reader.readAsDataURL(file);
  }
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [categoryFilter, setCategoryFilter] = useState('Semua kategori');
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [error, setError] = useState('');

  function applyProducts(savedProducts: ApiProduct[]) {
    setProducts(savedProducts.map((product) => ({
      slug: product.slug,
      name: product.name,
      description: product.description,
      ingredients: product.ingredients ?? '', tools: product.tools ?? '', steps: product.steps ?? '',
      price: product.price,
      image: product.image,
      category: product.category,
      stock: product.stock,
      active: product.active,
    })));
  }

  useEffect(() => {
    Promise.all([
      apiRequest<{ products: ApiProduct[] }>('products'),
      apiRequest<{ categories: ApiCategory[] }>('categories'),
    ]).then(([productResponse, categoryResponse]) => {
      applyProducts(productResponse.products);
      setCategories(categoryResponse.categories.map(({ slug, name }) => ({ slug, name })));
    }).catch((reason: unknown) => setError(getApiErrorMessage(reason)));
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = `${product.name} ${product.slug} ${product.description}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || product.active === (statusFilter === 'active');
    const matchesCategory = categoryFilter === 'Semua kategori' || product.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  async function signOut() {
    await apiRequest('auth/logout', { method: 'POST' });
    window.location.href = '/admin_login';
  }

  function openCreateForm() {
    setPhoto(''); setInvalidPhoto(false); setError('');
    setEditingSlug(null);
    setForm({ ...emptyForm, category: categories[0]?.name ?? '' });
    setIsFormOpen(true);
  }

  function openEditForm(product: AdminProductEntry) {
    setPhoto(''); setInvalidPhoto(false); setError('');
    setEditingSlug(product.slug);
    setForm({
      name: product.name,
      description: product.description,
      ingredients: product.ingredients ?? '', tools: product.tools ?? '', steps: product.steps ?? '',
      price: String(product.price),
      imageSlug: product.image,
      category: categories.some((category) => category.name === product.category) ? product.category : categories[0]?.name ?? '',
      stock: String(product.stock),
      active: product.active,
    });
    setIsFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!categories.some((category) => category.name === form.category)) {
      return;
    }

    if (busy || invalidPhoto) return;
    const baseSlug = slugify(form.name) || 'produk';
    const uniqueSlug = editingSlug
      ? editingSlug
      : getUniqueSlug(baseSlug, new Set(products.map((product) => product.slug)));
    const updatedProduct: AdminProductEntry = {
      slug: uniqueSlug,
      name: form.name.trim(),
      description: form.description.trim(),
      ingredients: form.ingredients.trim(), tools: form.tools.trim(), steps: form.steps.trim(),
      price: Number(form.price),
      image: form.imageSlug,
      category: form.category,
      stock: Number(form.stock),
      active: form.active,
    };
    const category = categories.find((item) => item.name === form.category);
    if (!category) {
      setError('Pilih kategori yang tersedia.');
      return;
    }

    setBusy(true);
    try {
      const { products: savedProducts } = await apiRequest<{ products: ApiProduct[] }>(
        'products',
        {
          method: editingSlug ? 'PUT' : 'POST',
          ...(editingSlug ? { query: { slug: editingSlug } } : {}),
          body: {
            ...updatedProduct,
            previousStock: products.find(item => item.slug === editingSlug)?.stock,
            photo: photo ? photo.split(',')[1] : undefined,
            category: category.slug,
          },
        },
      );
      applyProducts(savedProducts);
      setIsFormOpen(false);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    } finally { setBusy(false); }
  }

  async function removeProduct(product: AdminProductEntry) {
    if (!window.confirm(`Hapus ${product.name} dari katalog?`)) {
      return;
    }

    try {
      const { products: savedProducts } = await apiRequest<{ products: ApiProduct[] }>(
        'products',
        { method: 'DELETE', query: { slug: product.slug } },
      );
      applyProducts(savedProducts);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  async function toggleProductStatus(product: AdminProductEntry) {
    const category = categories.find((item) => item.name === product.category);
    if (!category) return;
    try {
      const { products: savedProducts } = await apiRequest<{ products: ApiProduct[] }>(
        'products',
        {
          method: 'PUT',
          query: { slug: product.slug },
          body: {
            ...product,
            previousStock: product.stock,
            category: category.slug,
            active: !product.active,
          },
        },
      );
      applyProducts(savedProducts);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  return (
    <main className="admin-dashboard admin-products-page">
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
          <a className="is-active" href="/admin_product" aria-current="page"><span>▣</span> Produk</a>
          <a href="/admin_category"><span>▧</span> Kategori</a>
          <a href="/admin_customers"><span>♙</span> Pelanggan</a>
          <a href="/admin_membership"><span>☆</span> Membership</a>
          <a href="/admin_reviews"><span>☆</span> Ulasan</a>
          <a href="/admin_settings"><span>⚙</span> Pengaturan</a>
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
        <header className="admin-topbar">
          <div className="admin-topbar__breadcrumb"><a href="/admin_dashboard">Admin</a><span aria-hidden="true">/</span><strong>Produk</strong></div>
          <div className="admin-topbar__actions">
            <span className="admin-demo-chip">TERHUBUNG KE DATABASE</span>
            <button aria-label="Notifikasi" className="admin-notification" type="button">♧<i /></button>
            <button aria-label="Keluar dari admin" className="admin-topbar__avatar" onClick={signOut} type="button"><img src={avatar} alt="" /></button>
          </div>
        </header>

        <div className="admin-page-content admin-products-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-eyebrow">ADMIN_PRODUCT</span>
              <h1>Produk</h1>
              <p>Kelola katalog food kit dan ketersediaan produk.</p>
            </div>
            <button className="admin-product-add" onClick={openCreateForm} type="button"><span aria-hidden="true">＋</span> Tambah Produk</button>
          </div>

          {error && <p className="admin-category-error" role="alert">{error}</p>}
          <section aria-label="Ringkasan produk" className="admin-product-stats">
            <article><span>Total Produk</span><strong>{products.length}</strong></article>
            <article><span>Produk Aktif</span><strong>{products.filter((product) => product.active).length}</strong></article>
            <article><span>Stok Menipis</span><strong>{products.filter((product) => product.stock > 0 && product.stock <= 10).length}</strong></article>
          </section>

          <section className="admin-panel admin-product-panel">
            <div className="admin-product-panel__heading">
              <div><h2>Daftar Produk</h2><p>{filteredProducts.length} produk ditemukan</p></div>
              <div className="admin-product-filters">
                <label className="admin-product-search">
                  <span aria-hidden="true">⌕</span>
                  <input aria-label="Cari produk" onChange={(event) => setSearch(event.target.value)} placeholder="Cari produk..." value={search} />
                </label>
                <label className="admin-product-category">
                  <span className="admin-visually-hidden">Filter kategori</span>
                  <select onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}>
                    <option>Semua kategori</option>
                    {categories.map((category) => <option key={category.slug}>{category.name}</option>)}
                  </select>
                </label>
              </div>
            </div>

            <div className="admin-product-tabs" aria-label="Filter status produk">
              {([
                ['all', 'Semua'],
                ['active', 'Aktif'],
                ['inactive', 'Nonaktif'],
              ] as const).map(([value, label]) => (
                <button aria-pressed={statusFilter === value} className={statusFilter === value ? 'is-active' : ''} key={value} onClick={() => setStatusFilter(value)} type="button">
                  {label}<span>{value === 'all' ? products.length : products.filter((product) => product.active === (value === 'active')).length}</span>
                </button>
              ))}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="admin-products-empty">
                <span aria-hidden="true">⌕</span>
                <strong>Produk tidak ditemukan</strong>
                <p>Coba ubah kata pencarian atau filter yang dipilih.</p>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-products-table">
                  <thead><tr><th>Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.slug}>
                        <td>
                          <div className="admin-product-name-cell">
                            <img src={getFoodKitImage(product.image, product.slug)} alt="" />
                            <span><strong>{product.name}</strong><small>{product.description}</small></span>
                          </div>
                        </td>
                        <td>{product.category}</td>
                        <td><strong>{formatPrice(product.price)}</strong></td>
                        <td><span className={product.stock <= 10 ? 'admin-product-stock is-low' : 'admin-product-stock'}>{product.stock} unit</span></td>
                        <td><span className={`admin-product-status ${product.active ? 'is-active' : 'is-inactive'}`}>{product.active ? 'Aktif' : 'Nonaktif'}</span></td>
                        <td>
                          <div className="admin-product-row-actions">
                            <button aria-label={`Edit ${product.name}`} onClick={() => openEditForm(product)} type="button">✎</button>
                            <button aria-label={product.active ? `Nonaktifkan ${product.name}` : `Aktifkan ${product.name}`} onClick={() => toggleProductStatus(product)} type="button">{product.active ? '◉' : '○'}</button>
                            <button aria-label={`Hapus ${product.name}`} onClick={() => removeProduct(product)} type="button">×</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <footer className="admin-footer"><span>© 2026 DAPO Admin</span><span>Produk tersimpan di database</span></footer>
        </div>
      </section>

      {isFormOpen && (
        <div className="admin-product-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsFormOpen(false); }}>
          <section aria-labelledby="admin-product-form-title" aria-modal="true" className="admin-product-modal" role="dialog">
            <div className="admin-product-modal__heading">
              <div><span className="admin-eyebrow">{editingSlug ? 'EDIT PRODUK' : 'PRODUK BARU'}</span><h2 id="admin-product-form-title">{editingSlug ? 'Edit Produk' : 'Tambah Produk'}</h2></div>
              <button aria-label="Tutup form" onClick={() => setIsFormOpen(false)} type="button">×</button>
            </div>
            <form className="admin-product-form" onSubmit={handleSubmit}>
              <label>Nama Produk<input autoFocus maxLength={80} onChange={(event) => setForm({ ...form, name: event.target.value })} required value={form.name} /></label>
              <label>Deskripsi<textarea maxLength={500} onChange={(event) => setForm({ ...form, description: event.target.value })} required rows={3} value={form.description} /></label>
              <fieldset className="recipe-fields"><legend>Resep dan persiapan</legend>
                <small>Tulis satu bahan, alat, atau langkah per baris. Nomor langkah dibuat otomatis.</small>
                <label>Bahan dan takaran<textarea rows={4} maxLength={8000} value={form.ingredients} placeholder="Daging sapi 300 g" onChange={event => setForm({...form, ingredients:event.target.value})} /></label>
                <label>Peralatan<textarea rows={2} maxLength={8000} value={form.tools} placeholder="Wajan" onChange={event => setForm({...form, tools:event.target.value})} /></label>
                <label>Cara memasak<textarea rows={5} maxLength={8000} value={form.steps} placeholder="Tumis bumbu hingga harum." onChange={event => setForm({...form, steps:event.target.value})} /></label>
              </fieldset>
              <div className="admin-product-form__row">
                <label>Harga (Rp)<input min="0" onChange={(event) => setForm({ ...form, price: event.target.value })} required type="number" value={form.price} /></label>
                <label>Stok<input min="0" onChange={(event) => setForm({ ...form, stock: event.target.value })} required type="number" value={form.stock} /></label>
              </div>
              <div className="admin-product-form__row">
                <label>Kategori<select onChange={(event) => setForm({ ...form, category: event.target.value })} required value={form.category}>
                  <option disabled value="">Pilih kategori</option>
                  {categories.map((category) => <option key={category.slug}>{category.name}</option>)}
                </select></label>
                <label>Gambar katalog<select onChange={(event) => { setPhoto(''); setInvalidPhoto(false); setError(''); setForm({ ...form, imageSlug: event.target.value }); }} value={form.imageSlug}>
                  {form.imageSlug.startsWith('photo-') && <option value={form.imageSlug}>Foto tersimpan</option>}{foodKitProducts.map((product) => <option key={product.slug} value={product.slug}>{product.name}</option>)}</select></label>
              </div>
              <label>Unggah foto baru · JPG, PNG, WebP hingga 2 MB
                <input key={form.imageSlug} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => selectPhoto(event.target.files?.[0])} />
              </label>
              <img width="112" height="84" style={{objectFit:'cover',borderRadius:10}} alt="Pratinjau produk" src={photo || getFoodKitImage(form.imageSlug)} />
              {error && <p className="admin-category-error" role="alert">{error}</p>}
              <label className="admin-product-form__active"><input checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} type="checkbox" /> Produk aktif</label>
              {categories.length === 0 && <p className="admin-category-error" role="alert">Buat kategori terlebih dahulu melalui <a href="/admin_category">menu Kategori</a>.</p>}
              <div className="admin-product-form__actions">
                <button className="admin-product-cancel" onClick={() => setIsFormOpen(false)} type="button">Batal</button>
                <button className="admin-product-save" disabled={busy || invalidPhoto || categories.length === 0} type="submit">{editingSlug ? 'Simpan Perubahan' : 'Tambah Produk'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminProduct;
