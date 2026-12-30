import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, getApiErrorMessage } from '../api';
import type { Commerce } from './Commerce';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import avatar from '../assets/membership/avatar.png';
import voucher from '../assets/membership/voucher.png';
import armyStar from '../assets/membership/army-star.png';
import gift from '../assets/membership/gift.png';
import done from '../assets/membership/done.png';
import './membership.css';

type Plan = { name: string; monthlyPrice: number; benefits: string[]; discountPercent: number; pointsPerOrder: number };

const memberBenefits = [
  {
    title: 'Diskon Spesial Member DAPO',
    description: 'Dapatkan diskon hingga 20% untuk setiap pembelian food kit pilihan',
    icon: voucher,
  },
  {
    title: 'Poin Reward Setiap Transaksi',
    description: 'Kumpulkan poin dari setiap transaksi dan tukarkan dengan voucher menarik',
    icon: armyStar,
  },
  {
    title: 'Tukar Poin Jadi Hadiah Menarik',
    description: 'Gunakan poin untuk mendapatkan hadiah menarik yang menguntungkan kamu!',
    icon: gift,
  },
  {
    title: 'Layanan Prioritas',
    description: 'Nikmati layanan pelanggan prioritas, kami siap membantu lebih cepat untuk Anda',
    icon: null,
  },
];

function Membership() {
  const [plan, setPlan] = useState<Plan>();
  const [account, setAccount] = useState<Commerce>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const status = account?.member?.status;
  useEffect(() => {
    Promise.all([apiRequest<{plan: Plan}>('membership/plan'), apiRequest<Commerce>('commerce')])
      .then(([result, info]) => { setPlan(result.plan); setAccount(info); })
      .catch(reason => setError(getApiErrorMessage(reason)));
  }, []);

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account || !plan || busy) return;
    const reference = new FormData(event.currentTarget).get('reference');
    setBusy(true);
    setError('');
    try {
      await apiRequest('membership/request', {method: 'POST', body: {reference, price: plan.monthlyPrice}});
      document.querySelector('.member-request')?.scrollIntoView({block: 'center'});
      setAccount({...account, member: {status: 'Menunggu', nextBilling: null, points: 0}});
      setOpen(false);
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    } finally { setBusy(false); }
  }
  return (
    <main className="membership-page">
      <header className="membership-header">
        <a className="membership-brand" href="/dashboard" aria-label="DAPO Beranda">
          <span className="membership-brand__mark" aria-hidden="true">
            <img className="membership-brand__box" src={brandBox} alt="" />
            <img className="membership-brand__hat" src={brandHat} alt="" />
          </span>
          <span className="membership-brand__name">DAPO</span>
        </a>

        <nav className="membership-nav" aria-label="Navigasi utama">
          <a href="/dashboard">Beranda</a>
          <a href="/food-kits">Food Kits</a>
          <a href="/categories">Kategori</a>
          <a href="/about-us">Tentang Kami</a>
        </nav>

        <button className="membership-avatar" type="button" aria-label="Profil pengguna" onClick={() => { window.location.href = '/profile-page-1'; }}>
          <img src={avatar} alt="" />
        </button>
      </header>

      <section className="membership-hero">
        <span className="membership-eyebrow">Hemat {plan?.discountPercent ?? "…"}% dengan membership</span>
        <h1>
          Masak Lebih Hemat &amp; Praktis
          <br />
          dengan Berlangganan
        </h1>
        <p>
          Diskon otomatis saat belanja dengan akun aktif.<br />
          Gratis ongkir mulai Rp{account?.freeFrom.toLocaleString('id-ID')} setelah diskon.
        </p>
      </section>

      <section className="member-request" aria-live="polite" id="member-status">
        {status === 'Aktif' && <p>Aktif hingga {account?.member?.nextBilling ?? '—'} · {account?.member?.points} poin <a href="/food-kits">Belanja sekarang</a></p>}
        {status === 'Menunggu' && <p>Menunggu verifikasi pembayaran oleh admin. Diskon berlaku setelah disetujui.</p>}
        {error && <p role="alert">{error}</p>}
      </section>
      <section className="membership-content" aria-label="Pilihan keanggotaan">
        <article className="membership-benefits">
          <h2>Keuntungan Menjadi Member DAPO</h2>
          <div className="membership-benefits__list">
            {memberBenefits.map((benefit) => (
              <div className="membership-benefit" key={benefit.title}>
                <span className="membership-benefit__icon" aria-hidden="true">
                  {benefit.icon && <img src={benefit.icon} alt="" />}
                </span>
                <div>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.icon === voucher ? 'Diskon ' + (plan?.discountPercent ?? '…') + '% untuk food kit.' : benefit.icon === armyStar ? (plan?.pointsPerOrder ?? '…') + ' poin setiap pesanan selesai.' : benefit.description}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="membership-plan">
          <div className="membership-plan__header">
            <h2>{plan?.name ?? 'Paket Membership'}</h2>
            <p>Nikmati semua keuntungan premium hanya dengan</p>
          </div>
          <div className="membership-plan__price">
            <strong>{plan ? 'Rp' + plan.monthlyPrice.toLocaleString('id-ID') : '…'}</strong>
            <span>/bulan</span>
          </div>
          <ul className="membership-plan__features">
            {plan?.benefits.map((benefit) => (
              <li key={benefit}>
                <span className="membership-plan__check" aria-hidden="true">
                  <img src={done} alt="" />
                </span>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
          <button type="button" disabled={!plan || status === 'Menunggu' || status === 'Aktif'}
            onClick={() => {
              if (!account?.customer) { window.location.href = '/?next=membership'; return; }
              setOpen(true);
              requestAnimationFrame(() => document.getElementById('member-payment')?.focus());
            }}>
            {status === 'Aktif' ? 'Member Aktif' : status === 'Menunggu' ? 'Menunggu Verifikasi' : account?.customer ? 'Berlangganan Sekarang' : 'Masuk untuk Berlangganan'}
          </button>
        </article>
      </section>
      {open && <form className="member-request member-payment" onSubmit={request}>
        <h2>Konfirmasi pembayaran membership</h2>
        <p>Hubungi admin DAPO untuk petunjuk pembayaran Rp{plan?.monthlyPrice.toLocaleString('id-ID')}. Setelah transfer, kirim nomor referensi transaksi untuk diverifikasi. Masa aktif satu bulan sejak disetujui.</p>
        <label>Referensi transfer<input id="member-payment" required name="reference" minLength={5} maxLength={80} pattern="[A-Za-z0-9._\-]{5,80}" /></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Mengirim…' : 'Kirim untuk verifikasi'}</button>
      </form>}

      <footer className="membership-footer">
        <div className="membership-footer__grid">
          <div>
            <h2>DAPO</h2>
            <p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
          </div>
          <div>
            <h3>Menu</h3>
            <a href="/dashboard#food-kits">Semua Resep</a>
            <a href="/dashboard#food-kits">Menu Mingguan</a>
            <a href="/dashboard#kategori">Kategori Sehat</a>
            <a href="/dashboard#membership">Paket Hadiah</a>
          </div>
          <div>
            <h3>Perusahaan</h3>
            <a href="/dashboard#tentang-kami">Tentang Kami</a>
            <a href="/dashboard#tentang-kami">Keberlanjutan</a>
            <a href="/dashboard#tentang-kami">Karir</a>
            <a href="/dashboard#tentang-kami">Kontak</a>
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
        <div className="membership-footer__bottom">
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

export default Membership;
