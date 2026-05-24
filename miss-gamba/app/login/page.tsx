'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (token) router.push('/admin');
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Erreur de connexion.');
        setLoading(false);
        return;
      }

      localStorage.setItem('admin_token', data.token);
      router.push('/admin');
    } catch {
      setError('Erreur réseau.');
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page">
        <div className="card">
          <div className="card-header">
            <p className="eyebrow">Administration</p>
            <h1 className="title">Miss Gamba</h1>
          </div>

          <form onSubmit={handleSubmit} className="form">
            <div className="field">
              <label className="label" htmlFor="password">Mot de passe</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>

            {error && <p className="error">{error}</p>}

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Connexion'}
            </button>
          </form>
        </div>
      </div>

      <style jsx>{`
        .page {
          min-height: 100vh;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem;
        }

        .card {
          width: 100%;
          max-width: 380px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 3px;
          padding: 2.5rem;
        }

        .card-header {
          margin-bottom: 2rem;
        }

        .eyebrow {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: var(--text-dim);
          margin-bottom: 0.4rem;
        }

        .title {
          font-size: 1.5rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--gold);
        }

        .form {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .label {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .input {
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: 2px;
          padding: 0.75rem 1rem;
          color: var(--text);
          font-size: 0.9rem;
          transition: border-color 0.2s;
          outline: none;
        }

        .input:focus { border-color: var(--gold); }
        .input::placeholder { color: var(--text-dim); }

        .error {
          font-size: 0.75rem;
          color: #E05A5A;
          background: rgba(224, 90, 90, 0.08);
          border: 1px solid rgba(224, 90, 90, 0.2);
          padding: 0.6rem 0.8rem;
          border-radius: 2px;
        }

        .submit-btn {
          width: 100%;
          padding: 0.85rem;
          background: var(--gold);
          color: var(--bg);
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          border-radius: 1px;
          transition: background 0.2s, opacity 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 46px;
        }

        .submit-btn:hover:not(:disabled) { background: var(--gold-light); }
        .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }

        .spinner {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(13,12,10,0.3);
          border-top-color: var(--bg);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}
