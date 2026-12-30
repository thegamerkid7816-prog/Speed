import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, apiRequest, getApiErrorMessage } from '../api';
import brandBox from '../assets/dashboard/brand-box.png';
import brandHat from '../assets/dashboard/brand-hat.png';
import avatar from '../assets/membership/avatar.png';
import './profile-page.css';

type ProfilePageProps = {
  variant: 1 | 2;
};

type ProfileDetails = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

const defaultProfile: ProfileDetails = {
  name: 'Nadia Putri',
  email: 'nadia.putri@email.com',
  phone: '+62 812 3456 7890',
  address: 'Jl. Melati No. 24, Jakarta Selatan',
};

function getSavedProfile(): ProfileDetails {
  const savedProfile = window.localStorage.getItem('dapo-profile');
  if (!savedProfile) {
    return defaultProfile;
  }

  try {
    const parsed: unknown = JSON.parse(savedProfile);
    if (
      typeof parsed === 'object'
      && parsed !== null
      && 'name' in parsed
      && 'email' in parsed
      && 'phone' in parsed
      && 'address' in parsed
      && typeof parsed.name === 'string'
      && typeof parsed.email === 'string'
      && typeof parsed.phone === 'string'
      && typeof parsed.address === 'string'
    ) {
      return {
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone,
        address: parsed.address,
      };
    }
  } catch {
    return defaultProfile;
  }

  return defaultProfile;
}

function ProfilePage({ variant }: ProfilePageProps) {
  const isEditing = variant === 2;
  const [saved, setSaved] = useState(false);
  const [profile, setProfile] = useState(getSavedProfile);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ profile: ProfileDetails }>('profile')
      .then(({ profile: savedProfile }) => setProfile(savedProfile))
      .catch((reason: unknown) => {
        if (reason instanceof ApiError && reason.status === 401) {
          window.location.replace('/');
          return;
        }
        setError(getApiErrorMessage(reason));
      });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const updatedProfile = {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      address: String(formData.get('address') ?? ''),
    };
    setError('');
    try {
      const { profile: savedProfile } = await apiRequest<{ profile: ProfileDetails }>(
        'profile',
        { method: 'PUT', body: updatedProfile },
      );
      setProfile(savedProfile);
      setSaved(true);
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    }
  }

  return (
    <main className="profile-page">
      <header className="profile-header">
        <a className="profile-brand" href="/dashboard" aria-label="DAPO Beranda">
          <span className="profile-brand__mark" aria-hidden="true">
            <img className="profile-brand__box" src={brandBox} alt="" />
            <img className="profile-brand__hat" src={brandHat} alt="" />
          </span>
          <span className="profile-brand__name">DAPO</span>
        </a>
        <nav className="profile-nav" aria-label="Navigasi utama">
          <a href="/dashboard">Beranda</a>
          <a href="/food-kits">Food Kits</a>
          <a href="/categories">Kategori</a>
          <a href="/about-us">Tentang Kami</a>
        </nav>
        <a className="profile-header__avatar" href="/profile-page-1" aria-label="Lihat profil">
          <img src={avatar} alt="" />
        </a>
      </header>

      <section className="profile-main">
        <div className="profile-heading">
          <div>
            <span className="profile-eyebrow">AKUN SAYA</span>
            <h1>Profile Page {variant}</h1>
            <p>Kelola informasi akun dan preferensi DAPO Anda.</p>
          </div>
          <img className="profile-heading__avatar" src={avatar} alt={`Foto profil ${profile.name}`} />
        </div>

        <div className="profile-layout">
          <aside className="profile-sidebar" aria-label="Pengaturan akun">
            <a className={!isEditing ? 'is-active' : ''} href="/profile-page-1">Informasi Profil</a>
            <a className={isEditing ? 'is-active' : ''} href="/profile-page-2">Edit Profil</a>
            <a href="/orders">Status Pesanan</a>
            <a href="/cart">Keranjang</a>
            <a href="/membership">Keanggotaan</a>
            <a href="/settings">Pengaturan</a>
            <a href="/">Keluar</a>
          </aside>

          <section className="profile-card">
            {!isEditing ? (
              <>
                <div className="profile-card__heading">
                  <div>
                    <h2>Informasi Pribadi</h2>
                    <p>Informasi yang terhubung dengan akun Anda.</p>
                  </div>
                  <a className="profile-button profile-button--outline" href="/profile-page-2">Edit Profil</a>
                </div>
                <dl className="profile-details">
                  <div><dt>Nama Lengkap</dt><dd>{profile.name}</dd></div>
                  <div><dt>Email</dt><dd>{profile.email}</dd></div>
                  <div><dt>Nomor Telepon</dt><dd>{profile.phone}</dd></div>
                  <div><dt>Alamat Pengiriman</dt><dd>{profile.address}</dd></div>
                </dl>
                <div className="profile-member">
                  <span aria-hidden="true">✦</span>
                  <div><strong>Member DAPO</strong><p>Nikmati keuntungan khusus untuk setiap pesanan Anda.</p></div>
                  <a href="/membership">Lihat benefit</a>
                </div>
              </>
            ) : (
              <>
                <div className="profile-card__heading">
                  <div>
                    <h2>Edit Informasi Profil</h2>
                    <p>Pastikan detail Anda tetap terbaru.</p>
                  </div>
                </div>
                <form className="profile-form" onSubmit={handleSubmit}>
                  <label>Nama Lengkap<input defaultValue={profile.name} name="name" autoComplete="name" required /></label>
                  <label>Email<input defaultValue={profile.email} name="email" type="email" autoComplete="email" required /></label>
                  <label>Nomor Telepon<input defaultValue={profile.phone} name="phone" type="tel" autoComplete="tel" /></label>
                  <label className="profile-form__wide">Alamat Pengiriman<textarea defaultValue={profile.address} name="address" autoComplete="street-address" rows={3} /></label>
                  <div className="profile-form__actions">
                    <a className="profile-button profile-button--outline" href="/profile-page-1">Batal</a>
                    <button className="profile-button" type="submit">Simpan Perubahan</button>
                  </div>
                  {error && <p className="profile-form__error" role="alert">{error}</p>}
                  {saved && <p className="profile-form__success" role="status">Perubahan profil berhasil disimpan.</p>}
                </form>
              </>
            )}
          </section>
        </div>
      </section>

      <footer className="profile-footer">
        <span>DAPO</span>
        <p>Membawa kehangatan masakan rumahan ke setiap dapur modern di Indonesia.</p>
        <a href="/about-us">Tentang Kami</a>
      </footer>
    </main>
  );
}

export default ProfilePage;
