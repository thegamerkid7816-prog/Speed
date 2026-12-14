import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, getApiErrorMessage } from '../api';
import avatar from '../assets/dashboard/avatar.png';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import voucher from '../assets/membership/voucher.png';
import armyStar from '../assets/membership/army-star.png';
import gift from '../assets/membership/gift.png';
import './admin-dashboard.css';
import './admin-product.css';
import './admin-membership.css';

type MemberStatus = 'Aktif' | 'Nonaktif';
type MembershipPlan = {
  name: string;
  monthlyPrice: number;
  discountPercent: number;
  pointsPerOrder: number;
  benefits: string[];
};
type MembershipMember = {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  nextBilling: string;
  orders: number;
  points: number;
  status: MemberStatus;
};

const PLAN_STORAGE_KEY = 'dapo-admin-membership-plan';
const MEMBERS_STORAGE_KEY = 'dapo-admin-membership-members';

const defaultPlan: MembershipPlan = {
  name: 'Paket Eksklusif',
  monthlyPrice: 30000,
  discountPercent: 20,
  pointsPerOrder: 10,
  benefits: [
    'Diskon hingga 20% untuk semua food kit',
    'Mendapatkan 10 poin setiap transaksi',
    'Tukar poin dengan voucher menarik',
    'Layanan pelanggan prioritas',
  ],
};

const sampleMembers: MembershipMember[] = [
  { id: 'MBR-0018', name: 'Nadia Putri', email: 'nadia.putri@email.com', joinedAt: '12 Agu 2026', nextBilling: '12 Des 2026', orders: 18, points: 180, status: 'Aktif' },
  { id: 'MBR-0017', name: 'Rizky Pratama', email: 'rizky.pratama@email.com', joinedAt: '08 Agu 2026', nextBilling: '08 Des 2026', orders: 14, points: 140, status: 'Aktif' },
  { id: 'MBR-0016', name: 'Siti Rahma', email: 'siti.rahma@email.com', joinedAt: '01 Agu 2026', nextBilling: '01 Des 2026', orders: 12, points: 120, status: 'Aktif' },
  { id: 'MBR-0015', name: 'Dimas Saputra', email: 'dimas.saputra@email.com', joinedAt: '26 Jul 2026', nextBilling: '26 Des 2026', orders: 9, points: 90, status: 'Aktif' },
  { id: 'MBR-0014', name: 'Alya Maharani', email: 'alya.maharani@email.com', joinedAt: '19 Jul 2026', nextBilling: '19 Des 2026', orders: 7, points: 70, status: 'Aktif' },
  { id: 'MBR-0013', name: 'Fajar Ramadhan', email: 'fajar.ramadhan@email.com', joinedAt: '10 Jul 2026', nextBilling: '10 Des 2026', orders: 5, points: 50, status: 'Nonaktif' },
  { id: 'MBR-0012', name: 'Maya Lestari', email: 'maya.lestari@email.com', joinedAt: '02 Jul 2026', nextBilling: '02 Des 2026', orders: 3, points: 30, status: 'Nonaktif' },
];

function isMembershipPlan(value: unknown): value is MembershipPlan {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return 'name' in value && typeof value.name === 'string'
    && 'monthlyPrice' in value && typeof value.monthlyPrice === 'number' && Number.isFinite(value.monthlyPrice)
    && 'discountPercent' in value && typeof value.discountPercent === 'number' && Number.isFinite(value.discountPercent)
    && 'pointsPerOrder' in value && typeof value.pointsPerOrder === 'number' && Number.isFinite(value.pointsPerOrder)
    && 'benefits' in value && Array.isArray(value.benefits) && value.benefits.every((benefit) => typeof benefit === 'string');
}

function isMembershipMember(value: unknown): value is MembershipMember {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return 'id' in value && typeof value.id === 'string'
    && 'name' in value && typeof value.name === 'string'
    && 'email' in value && typeof value.email === 'string'
    && 'joinedAt' in value && typeof value.joinedAt === 'string'
    && 'nextBilling' in value && typeof value.nextBilling === 'string'
    && 'orders' in value && typeof value.orders === 'number'
    && 'points' in value && typeof value.points === 'number'
    && 'status' in value && (value.status === 'Aktif' || value.status === 'Nonaktif');
}

function readPlan(): MembershipPlan {
  const savedPlan = window.localStorage.getItem(PLAN_STORAGE_KEY);
  if (!savedPlan) {
    return defaultPlan;
  }
  try {
    const parsed: unknown = JSON.parse(savedPlan);
    if (!isMembershipPlan(parsed)) {
      throw new TypeError('Saved membership plan has an invalid shape.');
    }
    return parsed;
  } catch (error) {
    console.error('Unable to read saved admin membership plan.', error);
    return defaultPlan;
  }
}

function readMembers(): MembershipMember[] {
  const savedMembers = window.localStorage.getItem(MEMBERS_STORAGE_KEY);
  if (!savedMembers) {
    return sampleMembers;
  }
  try {
    const parsed: unknown = JSON.parse(savedMembers);
    if (!Array.isArray(parsed) || !parsed.every(isMembershipMember)) {
      throw new TypeError('Saved membership members have an invalid shape.');
    }
    return parsed;
  } catch (error) {
    console.error('Unable to read saved admin membership members.', error);
    return sampleMembers;
  }
}

function formatPrice(value: number) {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function AdminMembership() {
  const [plan, setPlan] = useState(readPlan);
  const [members, setMembers] = useState(readMembers);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | MemberStatus>('Semua');
  const [isPlanFormOpen, setIsPlanFormOpen] = useState(false);
  const [planName, setPlanName] = useState(plan.name);
  const [monthlyPrice, setMonthlyPrice] = useState(String(plan.monthlyPrice));
  const [discountPercent, setDiscountPercent] = useState(String(plan.discountPercent));
  const [pointsPerOrder, setPointsPerOrder] = useState(String(plan.pointsPerOrder));
  const [benefitsText, setBenefitsText] = useState(plan.benefits.join('\n'));
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<{ plan: MembershipPlan }>('membership/plan'),
      apiRequest<{ members: MembershipMember[] }>('membership/members'),
    ]).then(([planResponse, membersResponse]) => {
      setPlan(planResponse.plan);
      setPlanName(planResponse.plan.name);
      setMonthlyPrice(String(planResponse.plan.monthlyPrice));
      setDiscountPercent(String(planResponse.plan.discountPercent));
      setPointsPerOrder(String(planResponse.plan.pointsPerOrder));
      setBenefitsText(planResponse.plan.benefits.join('\n'));
      setMembers(membersResponse.members.map((member) => ({
        ...member,
        id: String(member.id),
        orders: Number(member.orders),
        points: Number(member.points),
      })));
    }).catch((reason: unknown) => setError(getApiErrorMessage(reason)));
  }, []);

  const activeMembers = members.filter((member) => member.status === 'Aktif').length;
  const filteredMembers = members.filter((member) => {
    const matchesSearch = `${member.id} ${member.name} ${member.email}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
    return matchesSearch && (statusFilter === 'Semua' || member.status === statusFilter);
  });

  async function signOut() {
    await apiRequest('auth/logout', { method: 'POST' });
    window.location.href = '/admin_login';
  }

  function openPlanForm() {
    setPlanName(plan.name);
    setMonthlyPrice(String(plan.monthlyPrice));
    setDiscountPercent(String(plan.discountPercent));
    setPointsPerOrder(String(plan.pointsPerOrder));
    setBenefitsText(plan.benefits.join('\n'));
    setIsPlanFormOpen(true);
  }

  async function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextPlan: MembershipPlan = {
      name: planName.trim(),
      monthlyPrice: Number(monthlyPrice),
      discountPercent: Number(discountPercent),
      pointsPerOrder: Number(pointsPerOrder),
      benefits: benefitsText.split('\n').map((benefit) => benefit.trim()).filter(Boolean),
    };
    if (!nextPlan.name || nextPlan.benefits.length === 0) {
      return;
    }
    try {
      await apiRequest('membership/plan', { method: 'PUT', body: nextPlan });
      setPlan(nextPlan);
      setIsPlanFormOpen(false);
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  async function toggleMemberStatus(member: MembershipMember) {
    const status = member.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    try {
      await apiRequest('membership/members', {
        method: 'PATCH',
        query: { id: member.id },
        body: { status },
      });
      setMembers(members.map((item) => item.id === member.id ? { ...item, status } : item));
      setError('');
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  return (
    <main className="admin-dashboard admin-products-page admin-membership-page">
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
          <button type="button"><span>♙</span> Pelanggan</button>
          <a className="is-active" href="/admin_membership" aria-current="page"><span>☆</span> Membership</a>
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
          <div className="admin-topbar__breadcrumb"><a href="/admin_dashboard">Admin</a><span aria-hidden="true">/</span><strong>Membership</strong></div>
          <div className="admin-topbar__actions">
            <span className="admin-demo-chip">TERHUBUNG KE DATABASE</span>
            <button aria-label="Notifikasi" className="admin-notification" type="button">♧<i /></button>
            <button aria-label="Keluar dari admin" className="admin-topbar__avatar" onClick={signOut} type="button"><img src={avatar} alt="" /></button>
          </div>
        </header>

        <div className="admin-page-content admin-products-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-eyebrow">ADMIN_MEMBERSHIP</span>
              <h1>Membership</h1>
              <p>Kelola paket berlangganan dan pantau anggota DAPO.</p>
            </div>
          </div>

          {error && <p className="admin-category-error" role="alert">{error}</p>}
          <section aria-label="Ringkasan membership" className="admin-product-stats">
            <article><span>Total Anggota</span><strong>{members.length}</strong></article>
            <article><span>Anggota Aktif</span><strong>{activeMembers}</strong></article>
            <article><span>Estimasi Pendapatan Bulanan</span><strong>{formatPrice(activeMembers * plan.monthlyPrice)}</strong></article>
          </section>

          <section aria-label="Paket membership" className="admin-membership-plan">
            <div className="admin-membership-plan__summary">
              <div className="admin-membership-plan__top">
                <span className="admin-membership-plan__icon"><img src={armyStar} alt="" /></span>
                <span className="admin-membership-plan__badge">PAKET AKTIF</span>
              </div>
              <span className="admin-eyebrow">PAKET BERLANGGANAN</span>
              <h2>{plan.name}</h2>
              <p>Semua keuntungan premium untuk membantu pelanggan masak lebih hemat dan praktis.</p>
              <div className="admin-membership-plan__price"><strong>{formatPrice(plan.monthlyPrice)}</strong><span>/ bulan</span></div>
              <button className="admin-product-add" onClick={openPlanForm} type="button"><span aria-hidden="true">✎</span> Edit Paket</button>
            </div>
            <div className="admin-membership-plan__benefits">
              <h3>Keuntungan Member</h3>
              <div className="admin-membership-benefits">
                {[voucher, armyStar, gift].map((image, index) => (
                  <div className="admin-membership-benefit" key={image}>
                    <span><img src={image} alt="" /></span>
                    <p>{plan.benefits[index] ?? 'Keuntungan eksklusif untuk member DAPO'}</p>
                  </div>
                ))}
                {plan.benefits.slice(3).map((benefit) => (
                  <div className="admin-membership-benefit" key={benefit}><span className="admin-membership-benefit__check">✓</span><p>{benefit}</p></div>
                ))}
              </div>
              <div className="admin-membership-plan__metrics">
                <div><strong>{plan.discountPercent}%</strong><span>Diskon maksimum</span></div>
                <div><strong>{plan.pointsPerOrder}</strong><span>Poin per transaksi</span></div>
                <div><strong>{members.length}</strong><span>Anggota terdaftar</span></div>
              </div>
            </div>
          </section>

          <section className="admin-panel admin-product-panel admin-membership-members">
            <div className="admin-product-panel__heading">
              <div><h2>Daftar Anggota</h2><p>{filteredMembers.length} anggota ditemukan</p></div>
              <label className="admin-product-search">
                <span aria-hidden="true">⌕</span>
                <input aria-label="Cari anggota" onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau email..." value={search} />
              </label>
            </div>
            <div className="admin-product-tabs" aria-label="Filter status membership">
              {(['Semua', 'Aktif', 'Nonaktif'] as const).map((status) => {
                const count = status === 'Semua' ? members.length : members.filter((member) => member.status === status).length;
                return <button aria-pressed={statusFilter === status} className={statusFilter === status ? 'is-active' : ''} key={status} onClick={() => setStatusFilter(status)} type="button">{status}<span>{count}</span></button>;
              })}
            </div>
            {filteredMembers.length === 0 ? (
              <div className="admin-products-empty"><span aria-hidden="true">⌕</span><strong>Anggota tidak ditemukan</strong><p>Coba ubah kata pencarian atau filter status.</p></div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-membership-table">
                  <thead><tr><th>Anggota</th><th>Bergabung</th><th>Tagihan berikutnya</th><th>Pesanan</th><th>Poin</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr key={member.id}>
                        <td><span className="admin-membership-member"><span aria-hidden="true">{member.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span><strong>{member.name}</strong><small>{member.email}</small></span></span></td>
                        <td>{member.joinedAt}</td>
                        <td>{member.nextBilling}</td>
                        <td>{member.orders}</td>
                        <td><strong className="admin-membership-points">{member.points} pts</strong></td>
                        <td><span className={`admin-product-status ${member.status === 'Aktif' ? 'is-active' : 'is-inactive'}`}>{member.status}</span></td>
                        <td><div className="admin-product-row-actions"><button aria-label={member.status === 'Aktif' ? `Nonaktifkan membership ${member.name}` : `Aktifkan membership ${member.name}`} onClick={() => toggleMemberStatus(member)} type="button">{member.status === 'Aktif' ? '◉' : '○'}</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <footer className="admin-footer"><span>© 2026 DAPO Admin</span><span>Membership tersimpan di database</span></footer>
        </div>
      </section>

      {isPlanFormOpen && (
        <div className="admin-product-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsPlanFormOpen(false); }}>
          <section aria-labelledby="admin-membership-form-title" aria-modal="true" className="admin-product-modal" role="dialog">
            <div className="admin-product-modal__heading">
              <div><span className="admin-eyebrow">EDIT MEMBERSHIP</span><h2 id="admin-membership-form-title">Edit Paket</h2></div>
              <button aria-label="Tutup form" onClick={() => setIsPlanFormOpen(false)} type="button">×</button>
            </div>
            <form className="admin-product-form" onSubmit={savePlan}>
              <label>Nama Paket<input maxLength={60} onChange={(event) => setPlanName(event.target.value)} required value={planName} /></label>
              <div className="admin-product-form__row">
                <label>Harga per bulan (Rp)<input min="0" onChange={(event) => setMonthlyPrice(event.target.value)} required type="number" value={monthlyPrice} /></label>
                <label>Diskon maksimum (%)<input max="100" min="0" onChange={(event) => setDiscountPercent(event.target.value)} required type="number" value={discountPercent} /></label>
              </div>
              <label>Poin per transaksi<input min="0" onChange={(event) => setPointsPerOrder(event.target.value)} required type="number" value={pointsPerOrder} /></label>
              <label>Keuntungan (satu per baris)<textarea onChange={(event) => setBenefitsText(event.target.value)} required rows={5} value={benefitsText} /></label>
              <div className="admin-product-form__actions">
                <button className="admin-product-cancel" onClick={() => setIsPlanFormOpen(false)} type="button">Batal</button>
                <button className="admin-product-save" type="submit">Simpan Perubahan</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminMembership;
