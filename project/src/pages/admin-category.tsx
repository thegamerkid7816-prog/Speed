import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, getApiErrorMessage, type ApiCategory } from '../api';
import avatar from '../assets/dashboard/avatar.png';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import {
  adminCategoryImageOptions,
  getAdminCategoryImage,
  getAdminCategoryImageKey,
  readAdminCategories,
  type AdminCategory as AdminCategoryItem,
} from '../adminCategoryStore';
import './admin-dashboard.css';
import './admin-product.css';
import './admin-category.css';

type CategoryFormState = {
  name: string;
  description: string;
  imageSlug: string;
  active: boolean;
};

const emptyForm: CategoryFormState = {
  name: '',
  description: '',
  imageSlug: adminCategoryImageOptions[0].slug,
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

function AdminCategory() {
  const [categories, setCategories] = useState(readAdminCategories);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [form, setForm] = useState<CategoryFormState>(emptyForm);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [error, setError] = useState('');

  function applyCategories(savedCategories: ApiCategory[]) {
    setCategories(savedCategories.map((category) => ({
      ...category,
      image: getAdminCategoryImage(category.image),
    })));
    setProductCounts(Object.fromEntries(savedCategories.map((category) => [category.name, category.product_count ?? 0])));
  }

  useEffect(() => {
    apiRequest<{ categories: ApiCategory[] }>('categories')
      .then(({ categories: savedCategories }) => applyCategories(savedCategories))
      .catch((reason: unknown) => setError(getApiErrorMessage(reason)));
  }, []);

  const filteredCategories = categories.filter((category) => {
    const matchesSearch = `${category.name} ${category.description}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || category.active === (statusFilter === 'active');
    return matchesSearch && matchesStatus;
  });

  async function signOut() {
    await apiRequest('auth/logout', { method: 'POST' });
    window.location.href = '/admin_login';
  }

  function openCreateForm() {
    setEditingSlug(null);
    setForm(emptyForm);
    setError('');
    setIsFormOpen(true);
  }

  function openEditForm(category: AdminCategoryItem) {
    const imageOption = adminCategoryImageOptions.find((option) => option.image === category.image) ?? adminCategoryImageOptions[0];
    setEditingSlug(category.slug);
    setForm({
      name: category.name,
      description: category.description,
      imageSlug: imageOption.slug,
      active: category.active,
    });
    setError('');
    setIsFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = form.name.trim();
    if (!normalizedName) {
      setError('Nama kategori wajib diisi.');
      return;
    }

    const duplicateCategory = categories.some((category) =>
      category.slug !== editingSlug && category.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase(),
    );
    if (duplicateCategory) {
      setError('Nama kategori tersebut sudah digunakan.');
      return;
    }

    const previousCategory = editingSlug ? categories.find((category) => category.slug === editingSlug) : undefined;
    const productCount = previousCategory ? productCounts[previousCategory.name] ?? 0 : 0;
    if (previousCategory && previousCategory.name !== normalizedName && productCount > 0) {
      setError(`Kategori ini masih dipakai ${productCount} produk. Pindahkan produk ke kategori lain sebelum mengganti nama.`);
      return;
    }

    const imageOption = adminCategoryImageOptions.find((option) => option.slug === form.imageSlug);
    if (!imageOption) {
      throw new Error('Choose a valid category image before saving.');
    }

    const baseSlug = slugify(normalizedName) || 'kategori';
    const existingSlugs = new Set(categories.map((category) => category.slug));
    const nextCategory: AdminCategoryItem = {
      slug: editingSlug ?? getUniqueSlug(baseSlug, existingSlugs),
      name: normalizedName,
      description: form.description.trim(),
      image: imageOption.image,
      active: form.active,
    };
    try {
      const { categories: savedCategories } = await apiRequest<{ categories: ApiCategory[] }>(
        'categories',
        {
          method: editingSlug ? 'PUT' : 'POST',
          ...(editingSlug ? { query: { slug: editingSlug } } : {}),
          body: { ...nextCategory, image: getAdminCategoryImageKey(nextCategory.image) },
        },
      );
      applyCategories(savedCategories);
      setIsFormOpen(false);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  async function toggleCategoryStatus(category: AdminCategoryItem) {
    try {
      const { categories: savedCategories } = await apiRequest<{ categories: ApiCategory[] }>(
        'categories',
        {
          method: 'PUT',
          query: { slug: category.slug },
          body: {
            ...category,
            active: !category.active,
            image: getAdminCategoryImageKey(category.image),
          },
        },
      );
      applyCategories(savedCategories);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  async function removeCategory(category: AdminCategoryItem) {
    const productCount = productCounts[category.name] ?? 0;
    if (productCount > 0) {
      setError(`Kategori “${category.name}” masih dipakai ${productCount} produk. Pindahkan produk tersebut terlebih dahulu.`);
      return;
    }

    if (!window.confirm(`Hapus kategori “${category.name}” dari daftar pratinjau admin?`)) {
      return;
    }

    try {
      const { categories: savedCategories } = await apiRequest<{ categories: ApiCategory[] }>(
        'categories',
        { method: 'DELETE', query: { slug: category.slug } },
      );
      applyCategories(savedCategories);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  return (
    <main className="admin-dashboard admin-category-page">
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
          <a href="/admin_order"><span>▤</span> Pesanan <i>12</i></a>
          <a href="/admin_product"><span>▣</span> Produk</a>
          <a className="is-active" href="/admin_category" aria-current="page"><span>▧</span> Kategori</a>
          <button type="button"><span>♙</span> Pelanggan</button>
          <a href="/admin_membership"><span>☆</span> Membership</a>
          <button type="button"><span>☆</span> Ulasan</button>
        </nav>
        <div className="admin-sidebar__bottom">
          <div className="admin-sidebar__label">PREFERENSI</div>
          <button type="button"><span>⚙</span> Pengaturan</button>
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
          <div className="admin-topbar__breadcrumb"><a href="/admin_dashboard">Admin</a><span aria-hidden="true">/</span><strong>Kategori</strong></div>
          <div className="admin-topbar__actions">
            <span className="admin-demo-chip">TERHUBUNG KE DATABASE</span>
            <button aria-label="Notifikasi" className="admin-notification" type="button">♧<i /></button>
            <button aria-label="Keluar dari admin" className="admin-topbar__avatar" onClick={signOut} type="button"><img src={avatar} alt="" /></button>
          </div>
        </header>

        <div className="admin-page-content admin-category-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-eyebrow">ADMIN_CATEGORY</span>
              <h1>Kategori</h1>
              <p>Kelola kategori menu yang digunakan untuk mengelompokkan produk.</p>
            </div>
            <button className="admin-product-add" onClick={openCreateForm} type="button"><span aria-hidden="true">＋</span> Tambah Kategori</button>
          </div>

          <section aria-label="Ringkasan kategori" className="admin-product-stats">
            <article><span>Total Kategori</span><strong>{categories.length}</strong></article>
            <article><span>Kategori Aktif</span><strong>{categories.filter((category) => category.active).length}</strong></article>
            <article><span>Kategori dengan Produk</span><strong>{categories.filter((category) => (productCounts[category.name] ?? 0) > 0).length}</strong></article>
          </section>

          <section className="admin-panel admin-category-panel">
            <div className="admin-product-panel__heading">
              <div><h2>Daftar Kategori</h2><p>{filteredCategories.length} kategori ditemukan</p></div>
              <label className="admin-product-search">
                <span aria-hidden="true">⌕</span>
                <input aria-label="Cari kategori" onChange={(event) => setSearch(event.target.value)} placeholder="Cari kategori..." value={search} />
              </label>
            </div>

            <div className="admin-product-tabs" aria-label="Filter status kategori">
              {([
                ['all', 'Semua'],
                ['active', 'Aktif'],
                ['inactive', 'Nonaktif'],
              ] as const).map(([value, label]) => (
                <button aria-pressed={statusFilter === value} className={statusFilter === value ? 'is-active' : ''} key={value} onClick={() => setStatusFilter(value)} type="button">
                  {label}<span>{value === 'all' ? categories.length : categories.filter((category) => category.active === (value === 'active')).length}</span>
                </button>
              ))}
            </div>

            {error && !isFormOpen && <p className="admin-category-error" role="alert">{error}</p>}

            {filteredCategories.length === 0 ? (
              <div className="admin-products-empty">
                <span aria-hidden="true">⌕</span>
                <strong>Kategori tidak ditemukan</strong>
                <p>Coba ubah kata pencarian atau filter yang dipilih.</p>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-category-table">
                  <thead><tr><th>Kategori</th><th>Deskripsi</th><th>Produk</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {filteredCategories.map((category) => (
                      <tr key={category.slug}>
                        <td>
                          <div className="admin-category-name-cell">
                            <img src={category.image} alt="" />
                            <strong>{category.name}</strong>
                          </div>
                        </td>
                        <td className="admin-category-description">{category.description}</td>
                        <td><span className="admin-category-count">{productCounts[category.name] ?? 0} produk</span></td>
                        <td><span className={`admin-product-status ${category.active ? 'is-active' : 'is-inactive'}`}>{category.active ? 'Aktif' : 'Nonaktif'}</span></td>
                        <td>
                          <div className="admin-product-row-actions">
                            <button aria-label={`Edit ${category.name}`} onClick={() => openEditForm(category)} type="button">✎</button>
                            <button aria-label={category.active ? `Nonaktifkan ${category.name}` : `Aktifkan ${category.name}`} onClick={() => toggleCategoryStatus(category)} type="button">{category.active ? '◉' : '○'}</button>
                            <button aria-label={`Hapus ${category.name}`} onClick={() => removeCategory(category)} type="button">×</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <footer className="admin-footer"><span>© 2026 DAPO Admin</span><span>Kategori tersimpan di database</span></footer>
        </div>
      </section>

      {isFormOpen && (
        <div className="admin-product-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsFormOpen(false); }}>
          <section aria-labelledby="admin-category-form-title" aria-modal="true" className="admin-product-modal" role="dialog">
            <div className="admin-product-modal__heading">
              <div><span className="admin-eyebrow">{editingSlug ? 'EDIT KATEGORI' : 'KATEGORI BARU'}</span><h2 id="admin-category-form-title">{editingSlug ? 'Edit Kategori' : 'Tambah Kategori'}</h2></div>
              <button aria-label="Tutup form" onClick={() => setIsFormOpen(false)} type="button">×</button>
            </div>
            <form className="admin-product-form" onSubmit={handleSubmit}>
              <label>Nama Kategori<input autoFocus maxLength={60} onChange={(event) => setForm({ ...form, name: event.target.value })} required value={form.name} /></label>
              <label>Deskripsi<textarea maxLength={180} onChange={(event) => setForm({ ...form, description: event.target.value })} required rows={3} value={form.description} /></label>
              <label>Gambar kategori<select onChange={(event) => setForm({ ...form, imageSlug: event.target.value })} value={form.imageSlug}>{adminCategoryImageOptions.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}</select></label>
              <label className="admin-product-form__active"><input checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} type="checkbox" /> Kategori aktif</label>
              {error && <p className="admin-category-error" role="alert">{error}</p>}
              <div className="admin-product-form__actions">
                <button className="admin-product-cancel" onClick={() => { setIsFormOpen(false); setError(''); }} type="button">Batal</button>
                <button className="admin-product-save" type="submit">{editingSlug ? 'Simpan Perubahan' : 'Tambah Kategori'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminCategory;
