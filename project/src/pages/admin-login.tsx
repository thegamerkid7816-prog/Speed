import { useState, type FormEvent } from 'react';
import { apiRequest, getApiErrorMessage } from '../api';
import envelope from '../assets/login/envelope.png';
import eyeOff from '../assets/login/eye-off.png';
import lock from '../assets/login/lock.png';
import SiteHeader from './SiteHeader';
import './login.css';
import './admin-login.css';

function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      await apiRequest('auth/admin-login', { method: 'POST', body: { email, password } });
      window.location.href = '/admin_dashboard';
    } catch (error) {
      setMessage(getApiErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page admin-login-page">
      <div aria-hidden="true" className="login-background" />
      <SiteHeader />

      <section aria-labelledby="admin-login-title" className="admin-login-card">
        <div className="admin-login-badge"><span aria-hidden="true">◆</span> ADMIN PORTAL</div>
        <h1 className="admin-login-title" id="admin-login-title">Admin Login</h1>
        <p className="admin-login-intro">Masuk ke ruang pengelolaan DAPO.</p>

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <div className="admin-login-field">
            <label htmlFor="admin-email">Email Admin</label>
            <div className="admin-login-input-wrap">
              <img alt="" src={envelope} />
              <input
                autoComplete="username"
                id="admin-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@dapo.id"
                required
                type="email"
                value={email}
              />
            </div>
          </div>

          <div className="admin-login-field">
            <label htmlFor="admin-password">Password</label>
            <div className="admin-login-input-wrap">
              <img alt="" src={lock} />
              <input
                autoComplete="current-password"
                id="admin-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan password admin"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                aria-pressed={showPassword}
                className="admin-password-visibility"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                <img alt="" src={eyeOff} />
              </button>
            </div>
          </div>

          <button className="admin-login-submit" disabled={submitting} type="submit">
            Masuk sebagai Admin <span aria-hidden="true">→</span>
          </button>
          {message && <p className="admin-login-note" role="alert">{message}</p>}
          <a className="admin-login-back" href="/">← Kembali ke Login Pengguna</a>
        </form>
      </section>
    </main>
  );
}

export default AdminLogin;
