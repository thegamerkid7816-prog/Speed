import {useEffect, useState} from 'react';
import {apiRequest, getApiErrorMessage} from '../api';

type Result = {paymentStatus?:string;url?:string;started?:boolean};

export default function SnapPayment({number, accessToken}:{number:string;accessToken?:string|null}) {
  const [status,setStatus] = useState('Menunggu');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [started,setStarted] = useState(false);
  useEffect(() => {
    let active = true;
    let timer = 0;
    async function check() {
      try {
        const result = await apiRequest<Result>('snap/check',{method:'POST',body:{number,accessToken}});
        if (!active) return;
        setStatus(result.paymentStatus ?? 'Menunggu');
        setStarted(!!result.started);
        setError('');
        if (result.started && result.paymentStatus === 'Menunggu') timer = window.setTimeout(check,12000);
      } catch (reason) {
        if (active) setError(getApiErrorMessage(reason));
      }
    }
    void check();
    return () => { active=false; window.clearTimeout(timer); };
  }, [number,accessToken]);
  async function pay() {
    setBusy(true);
    try {
      const result = await apiRequest<Result>('snap/start',{method:'POST',body:{number,accessToken}});
      if (result.url) window.location.assign(result.url);
      else setStatus(result.paymentStatus ?? 'Menunggu');
    } catch(reason) { setError(getApiErrorMessage(reason)); }
    finally { setBusy(false); }
  }
  return <div className="snap-box" aria-live="polite">
    {status === 'Dibayar' ? <strong>Pembayaran terkonfirmasi</strong> : status === 'Gagal' ? <strong>Pembayaran tidak berhasil.</strong> :
      <><small>Midtrans Sandbox · Simulasi tanpa uang asli</small>
      <button type="button" disabled={busy} onClick={pay}>{busy ? 'Menghubungkan…' : started ? 'Lanjutkan pembayaran' : 'Bayar dengan Midtrans'}</button>
      {error && <p role="alert">{error}</p>}</>}
  </div>;
}
