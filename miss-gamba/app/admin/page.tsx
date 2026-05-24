'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

type Candidate = {
  id: string;
  name: string;
  neighborhood: string;
  age: number;
  bio: string;
  photo_url: string | null;
  votes: number;
  is_active: boolean;
  created_at: string;
};

type Stats = {
  totalVotes: number;
  totalCandidates: number;
  activeCandidates: number;
  totalRevenue: number;
  totalTransactions: number;
};

type Tab = 'dashboard' | 'add' | 'manage' | 'stimulation' | 'settings';

function useAdminFetch() {
  const router = useRouter();

  const adminFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/login');
      throw new Error('No token');
    }

    const res = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        'x-admin-token': token,
      },
    });

    if (res.status === 401) {
      localStorage.removeItem('admin_token');
      router.push('/login');
      throw new Error('Unauthorized');
    }

    return res;
  }, [router]);

  return adminFetch;
}

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const adminFetch = useAdminFetch();

  // Add form
  const [addName, setAddName] = useState('');
  const [addNeighborhood, setAddNeighborhood] = useState('');
  const [addAge, setAddAge] = useState('');
  const [addBio, setAddBio] = useState('');
  const [addPhoto, setAddPhoto] = useState<File | null>(null);
  const [addPhotoPreview, setAddPhotoPreview] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  // Settings form
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [eventName, setEventName] = useState('');
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');

  // Stimulation
  const [stimCandidate, setStimCandidate] = useState('');
  const [stimDelta, setStimDelta] = useState('');
  const [stimNote, setStimNote] = useState('');
  const [stimLoading, setStimLoading] = useState(false);
  const [stimMsg, setStimMsg] = useState('');

  const checkAuth = useCallback(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) router.push('/login');
  }, [router]);

  const fetchData = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        adminFetch('/api/admin/candidates'),
        adminFetch('/api/admin/stats'),
      ]);

      const cData = await cRes.json();
      const sData = await sRes.json();

      setCandidates(cData.candidates || []);
      setStats(sData);
    } catch {
      // Auth error handled in adminFetch
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    checkAuth();
    fetchData();
  }, [checkAuth, fetchData]);

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    router.push('/login');
  };

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError('');
    setAddSuccess('');

    const fd = new FormData();
    fd.append('name', addName);
    fd.append('neighborhood', addNeighborhood);
    fd.append('age', addAge);
    fd.append('bio', addBio);
    if (addPhoto) fd.append('photo', addPhoto);

    try {
      const res = await adminFetch('/api/admin/candidates', { method: 'POST', body: fd });
      const data = await res.json();

      if (!res.ok) {
        setAddError(data.error || 'Erreur.');
      } else {
        setAddSuccess(`${addName} ajoutée avec succès.`);
        setAddName(''); setAddNeighborhood(''); setAddAge(''); setAddBio('');
        setAddPhoto(null); setAddPhotoPreview('');
        fetchData();
      }
    } catch {
      setAddError('Erreur réseau.');
    } finally {
      setAddLoading(false);
    }
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    try {
      await adminFetch(`/api/admin/candidates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !current }),
      });
      fetchData();
    } catch {}
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Supprimer ${name} ? Cette action est irréversible.`)) return;
    try {
      await adminFetch(`/api/admin/candidates/${id}`, { method: 'DELETE' });
      fetchData();
    } catch {}
  };

  const handleStimulation = async (delta: number) => {
    if (!stimCandidate) return;
    setStimLoading(true);
    setStimMsg('');

    try {
      const res = await adminFetch(`/api/admin/candidates/${stimCandidate}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta, note: stimNote }),
      });
      const data = await res.json();

      if (res.ok) {
        const sign = delta > 0 ? '+' : '';
        setStimMsg(`Ajustement appliqué : ${sign}${delta} votes.`);
        fetchData();
      } else {
        setStimMsg(`Erreur : ${data.error}`);
      }
    } catch {
      setStimMsg('Erreur réseau.');
    } finally {
      setStimLoading(false);
    }
  };

  const handleCustomDelta = () => {
    const d = parseInt(stimDelta, 10);
    if (isNaN(d)) return;
    handleStimulation(d);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsLoading(true);
    setSettingsMsg('');

    const fd = new FormData();
    if (logoFile) fd.append('logo', logoFile);
    if (eventName) fd.append('event_name', eventName);

    try {
      const res = await adminFetch('/api/admin/upload-logo', { method: 'POST', body: fd });
      if (res.ok) {
        setSettingsMsg('Paramètres sauvegardés.');
        setLogoFile(null);
      } else {
        const d = await res.json();
        setSettingsMsg(`Erreur : ${d.error}`);
      }
    } catch {
      setSettingsMsg('Erreur réseau.');
    } finally {
      setSettingsLoading(false);
    }
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord' },
    { id: 'add', label: 'Ajouter' },
    { id: 'manage', label: 'Gérer' },
    { id: 'stimulation', label: 'Stimulation' },
    { id: 'settings', label: 'Paramètres' },
  ];

  return (
    <>
      <div className="admin-shell">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-logo">
            <p className="sidebar-title">Miss Gamba</p>
            <p className="sidebar-sub">Admin</p>
          </div>

          <nav className="sidebar-nav">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`sidebar-link ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <button className="logout-btn" onClick={handleLogout}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Déconnexion
          </button>
        </aside>

        {/* Content */}
        <main className="content">
          {loading ? (
            <div className="loading"><div className="spinner" /></div>
          ) : (
            <>
              {/* DASHBOARD */}
              {tab === 'dashboard' && (
                <div className="tab-content">
                  <h2 className="tab-title">Tableau de bord</h2>

                  <div className="kpi-grid">
                    {[
                      { label: 'Votes totaux', value: stats?.totalVotes?.toLocaleString('fr-FR') ?? '—' },
                      { label: 'Candidates actives', value: `${stats?.activeCandidates ?? '—'} / ${stats?.totalCandidates ?? '—'}` },
                      { label: 'Revenus estimés', value: `${stats?.totalRevenue?.toLocaleString('fr-FR') ?? '—'} XAF` },
                      { label: 'Transactions', value: stats?.totalTransactions?.toLocaleString('fr-FR') ?? '—' },
                    ].map((kpi) => (
                      <div key={kpi.label} className="kpi-card">
                        <p className="kpi-label">{kpi.label}</p>
                        <p className="kpi-value">{kpi.value}</p>
                      </div>
                    ))}
                  </div>

                  <h3 className="section-title">Classement actuel</h3>
                  <div className="ranking-list">
                    {[...candidates]
                      .filter((c) => c.is_active)
                      .sort((a, b) => b.votes - a.votes)
                      .slice(0, 10)
                      .map((c, i) => (
                        <div key={c.id} className="ranking-item">
                          <span className="ranking-pos">{i + 1}</span>
                          <span className="ranking-name">{c.name}</span>
                          <span className="ranking-neighborhood">{c.neighborhood}</span>
                          <span className="ranking-votes">{c.votes.toLocaleString('fr-FR')} votes</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ADD */}
              {tab === 'add' && (
                <div className="tab-content">
                  <h2 className="tab-title">Ajouter une candidate</h2>

                  <form onSubmit={handleAddCandidate} className="form-grid">
                    <div className="form-col">
                      <div className="field">
                        <label className="label">Nom complet *</label>
                        <input className="input" value={addName} onChange={(e) => setAddName(e.target.value)} required />
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label className="label">Quartier *</label>
                          <input className="input" value={addNeighborhood} onChange={(e) => setAddNeighborhood(e.target.value)} required />
                        </div>
                        <div className="field">
                          <label className="label">Âge *</label>
                          <input className="input" type="number" min="18" max="35" value={addAge} onChange={(e) => setAddAge(e.target.value)} required />
                        </div>
                      </div>
                      <div className="field">
                        <label className="label">Biographie</label>
                        <textarea className="textarea" rows={4} value={addBio} onChange={(e) => setAddBio(e.target.value)} />
                      </div>
                    </div>

                    <div className="form-col">
                      <div className="field">
                        <label className="label">Photo</label>
                        <label className="photo-upload">
                          {addPhotoPreview ? (
                            <div className="photo-preview-wrap">
                              <Image src={addPhotoPreview} alt="preview" fill style={{ objectFit: 'cover' }} sizes="200px" />
                            </div>
                          ) : (
                            <div className="photo-placeholder-box">
                              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                              </svg>
                              <span>Choisir une photo</span>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const f = e.target.files?.[0] || null;
                              setAddPhoto(f);
                              if (f) setAddPhotoPreview(URL.createObjectURL(f));
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="form-actions">
                      {addError && <p className="form-error">{addError}</p>}
                      {addSuccess && <p className="form-success">{addSuccess}</p>}
                      <button type="submit" className="btn-primary" disabled={addLoading}>
                        {addLoading ? <span className="btn-spinner" /> : 'Ajouter la candidate'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* MANAGE */}
              {tab === 'manage' && (
                <div className="tab-content">
                  <h2 className="tab-title">Gérer les candidates</h2>
                  <div className="manage-list">
                    {candidates.length === 0 ? (
                      <p className="empty-msg">Aucune candidate.</p>
                    ) : (
                      candidates.map((c) => (
                        <div key={c.id} className="manage-item">
                          <div className="manage-photo">
                            {c.photo_url ? (
                              <Image src={c.photo_url} alt={c.name} fill style={{ objectFit: 'cover' }} sizes="48px" />
                            ) : (
                              <div className="manage-no-photo">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                  <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                                </svg>
                              </div>
                            )}
                          </div>
                          <div className="manage-info">
                            <p className="manage-name">{c.name}</p>
                            <p className="manage-meta">{c.neighborhood} · {c.age} ans · {c.votes} votes</p>
                          </div>
                          <div className="manage-status">
                            <span className={`status-badge ${c.is_active ? 'active' : 'inactive'}`}>
                              {c.is_active ? 'Active' : 'Masquée'}
                            </span>
                          </div>
                          <div className="manage-actions">
                            <button
                              className={`btn-toggle ${c.is_active ? 'hide' : 'show'}`}
                              onClick={() => handleToggleActive(c.id, c.is_active)}
                            >
                              {c.is_active ? 'Masquer' : 'Afficher'}
                            </button>
                            <button className="btn-delete" onClick={() => handleDelete(c.id, c.name)}>
                              Supprimer
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* STIMULATION */}
              {tab === 'stimulation' && (
                <div className="tab-content">
                  <h2 className="tab-title">Stimulation</h2>
                  <p className="stim-warning">
                    Panneau d'ajustement manuel des votes. Chaque action est enregistrée dans le journal.
                  </p>

                  <div className="stim-form">
                    <div className="field">
                      <label className="label">Candidate</label>
                      <select
                        className="input select"
                        value={stimCandidate}
                        onChange={(e) => setStimCandidate(e.target.value)}
                      >
                        <option value="">— Sélectionner —</option>
                        {candidates.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.votes} votes)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label className="label">Note (optionnelle)</label>
                      <input
                        className="input"
                        value={stimNote}
                        onChange={(e) => setStimNote(e.target.value)}
                        placeholder="Raison de l'ajustement..."
                      />
                    </div>

                    <div className="stim-buttons">
                      {[-10, -1].map((d) => (
                        <button key={d} className="stim-btn minus" onClick={() => handleStimulation(d)} disabled={stimLoading || !stimCandidate}>
                          {d}
                        </button>
                      ))}

                      <div className="stim-custom">
                        <input
                          type="number"
                          className="input stim-input"
                          value={stimDelta}
                          onChange={(e) => setStimDelta(e.target.value)}
                          placeholder="Valeur"
                        />
                        <button
                          className="stim-btn custom"
                          onClick={handleCustomDelta}
                          disabled={stimLoading || !stimCandidate || !stimDelta}
                        >
                          Appliquer
                        </button>
                      </div>

                      {[1, 10, 50].map((d) => (
                        <button key={d} className="stim-btn plus" onClick={() => handleStimulation(d)} disabled={stimLoading || !stimCandidate}>
                          +{d}
                        </button>
                      ))}
                    </div>

                    {stimMsg && (
                      <p className={stimMsg.includes('Erreur') ? 'form-error' : 'form-success'}>
                        {stimMsg}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* SETTINGS */}
              {tab === 'settings' && (
                <div className="tab-content">
                  <h2 className="tab-title">Paramètres</h2>

                  <form onSubmit={handleSaveSettings} className="settings-form">
                    <div className="field">
                      <label className="label">Nom de l'événement</label>
                      <input
                        className="input"
                        value={eventName}
                        onChange={(e) => setEventName(e.target.value)}
                        placeholder="Miss Gamba"
                      />
                    </div>

                    <div className="field">
                      <label className="label">Logo (PNG ou SVG recommandé)</label>
                      <label className="logo-upload">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                        <span>{logoFile ? logoFile.name : 'Choisir un fichier'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>

                    {settingsMsg && (
                      <p className={settingsMsg.includes('Erreur') ? 'form-error' : 'form-success'}>
                        {settingsMsg}
                      </p>
                    )}

                    <button type="submit" className="btn-primary" disabled={settingsLoading}>
                      {settingsLoading ? <span className="btn-spinner" /> : 'Sauvegarder'}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <style jsx>{`
        .admin-shell {
          min-height: 100vh;
          display: flex;
          background: var(--bg);
        }

        /* SIDEBAR */
        .sidebar {
          width: 220px;
          flex-shrink: 0;
          background: var(--bg-card);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: 1.5rem 0;
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          z-index: 50;
        }

        .sidebar-logo {
          padding: 0 1.5rem 1.5rem;
          border-bottom: 1px solid var(--border);
          margin-bottom: 1rem;
        }

        .sidebar-title {
          font-size: 1rem;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var(--gold);
        }

        .sidebar-sub {
          font-size: 0.6rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--text-dim);
          margin-top: 0.2rem;
        }

        .sidebar-nav {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
          padding: 0 0.75rem;
        }

        .sidebar-link {
          text-align: left;
          padding: 0.65rem 0.75rem;
          font-size: 0.7rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-muted);
          border-radius: 2px;
          transition: color 0.2s, background 0.2s;
        }

        .sidebar-link:hover { color: var(--text); background: var(--bg-elevated); }
        .sidebar-link.active { color: var(--gold); background: var(--gold-dim); }

        .logout-btn {
          margin: 0 0.75rem;
          padding: 0.65rem 0.75rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.65rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-dim);
          border-radius: 2px;
          transition: color 0.2s;
        }

        .logout-btn:hover { color: #E05A5A; }

        /* CONTENT */
        .content {
          flex: 1;
          margin-left: 220px;
          padding: 2.5rem;
          min-height: 100vh;
        }

        .loading {
          display: flex;
          justify-content: center;
          padding: 4rem;
        }

        .spinner {
          width: 28px;
          height: 28px;
          border: 2px solid var(--border);
          border-top-color: var(--gold);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        .tab-content {
          max-width: 900px;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .tab-title {
          font-size: 1.2rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--text);
          padding-bottom: 1rem;
          border-bottom: 1px solid var(--border);
        }

        /* KPI */
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: 1rem;
        }

        .kpi-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 2px;
          padding: 1.25rem;
        }

        .kpi-label {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: var(--text-dim);
          margin-bottom: 0.5rem;
        }

        .kpi-value {
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--gold);
        }

        .section-title {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        /* Ranking */
        .ranking-list {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .ranking-item {
          display: grid;
          grid-template-columns: 32px 1fr auto auto;
          gap: 1rem;
          align-items: center;
          padding: 0.75rem 1rem;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 2px;
          font-size: 0.8rem;
        }

        .ranking-pos { font-weight: 700; color: var(--text-dim); }
        .ranking-name { font-weight: 600; letter-spacing: 0.06em; }
        .ranking-neighborhood { color: var(--text-dim); font-size: 0.7rem; }
        .ranking-votes { color: var(--gold); font-weight: 600; font-size: 0.75rem; white-space: nowrap; }

        /* Form */
        .form-grid {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .form-col {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 120px;
          gap: 1rem;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .label {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .input {
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: 2px;
          padding: 0.65rem 0.85rem;
          color: var(--text);
          font-size: 0.85rem;
          outline: none;
          transition: border-color 0.2s;
          width: 100%;
        }

        .input:focus { border-color: var(--gold); }
        .input::placeholder { color: var(--text-dim); }

        .select { cursor: pointer; }

        .textarea {
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: 2px;
          padding: 0.65rem 0.85rem;
          color: var(--text);
          font-size: 0.85rem;
          outline: none;
          resize: vertical;
          transition: border-color 0.2s;
          width: 100%;
          font-family: var(--font);
        }

        .textarea:focus { border-color: var(--gold); }

        .photo-upload {
          cursor: pointer;
          display: block;
        }

        .photo-preview-wrap {
          position: relative;
          width: 200px;
          height: 250px;
          border-radius: 2px;
          overflow: hidden;
          border: 1px solid var(--gold);
        }

        .photo-placeholder-box {
          width: 200px;
          height: 250px;
          background: var(--bg-elevated);
          border: 1px dashed var(--border);
          border-radius: 2px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          color: var(--text-dim);
          font-size: 0.7rem;
          letter-spacing: 0.1em;
          transition: border-color 0.2s;
        }

        .photo-placeholder-box:hover { border-color: var(--gold); color: var(--gold); }

        .form-actions {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .form-error {
          font-size: 0.75rem;
          color: #E05A5A;
          background: rgba(224, 90, 90, 0.08);
          border: 1px solid rgba(224, 90, 90, 0.2);
          padding: 0.6rem 0.8rem;
          border-radius: 2px;
        }

        .form-success {
          font-size: 0.75rem;
          color: #5AE08A;
          background: rgba(90, 224, 138, 0.06);
          border: 1px solid rgba(90, 224, 138, 0.2);
          padding: 0.6rem 0.8rem;
          border-radius: 2px;
        }

        .btn-primary {
          background: var(--gold);
          color: var(--bg);
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          padding: 0.75rem 1.5rem;
          border-radius: 1px;
          transition: background 0.2s, opacity 0.2s;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          min-width: 160px;
        }

        .btn-primary:hover:not(:disabled) { background: var(--gold-light); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        .btn-spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(13,12,10,0.3);
          border-top-color: var(--bg);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        /* Manage */
        .manage-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .empty-msg {
          font-size: 0.8rem;
          color: var(--text-dim);
          padding: 2rem;
          text-align: center;
          letter-spacing: 0.1em;
        }

        .manage-item {
          display: grid;
          grid-template-columns: 48px 1fr auto auto;
          gap: 1rem;
          align-items: center;
          padding: 0.75rem 1rem;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 2px;
        }

        .manage-photo {
          position: relative;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          overflow: hidden;
          border: 1px solid var(--border);
          flex-shrink: 0;
        }

        .manage-no-photo {
          width: 100%;
          height: 100%;
          background: var(--bg-elevated);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-dim);
        }

        .manage-info { min-width: 0; }

        .manage-name {
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .manage-meta {
          font-size: 0.65rem;
          color: var(--text-dim);
          letter-spacing: 0.08em;
          margin-top: 0.2rem;
        }

        .status-badge {
          font-size: 0.55rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          padding: 0.2rem 0.5rem;
          border-radius: 1px;
        }

        .status-badge.active { background: rgba(90, 224, 138, 0.1); color: #5AE08A; border: 1px solid rgba(90, 224, 138, 0.2); }
        .status-badge.inactive { background: rgba(90, 90, 90, 0.1); color: var(--text-dim); border: 1px solid var(--border); }

        .manage-actions {
          display: flex;
          gap: 0.5rem;
        }

        .btn-toggle {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 0.4rem 0.7rem;
          border-radius: 1px;
          border: 1px solid var(--border);
          transition: all 0.2s;
          color: var(--text-muted);
        }

        .btn-toggle:hover { border-color: var(--gold); color: var(--gold); }

        .btn-delete {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 0.4rem 0.7rem;
          border-radius: 1px;
          border: 1px solid transparent;
          transition: all 0.2s;
          color: var(--text-dim);
        }

        .btn-delete:hover { border-color: rgba(224, 90, 90, 0.4); color: #E05A5A; }

        /* Stimulation */
        .stim-warning {
          font-size: 0.75rem;
          color: var(--text-dim);
          background: rgba(201, 168, 76, 0.06);
          border: 1px solid var(--border);
          padding: 0.75rem 1rem;
          border-radius: 2px;
          letter-spacing: 0.06em;
        }

        .stim-form {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 2px;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .stim-buttons {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .stim-btn {
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          padding: 0.6rem 1rem;
          border-radius: 2px;
          border: 1px solid transparent;
          transition: all 0.2s;
          min-width: 50px;
        }

        .stim-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .stim-btn.minus { background: rgba(224, 90, 90, 0.1); color: #E05A5A; border-color: rgba(224, 90, 90, 0.25); }
        .stim-btn.minus:hover:not(:disabled) { background: rgba(224, 90, 90, 0.2); }

        .stim-btn.plus { background: rgba(90, 224, 138, 0.08); color: #5AE08A; border-color: rgba(90, 224, 138, 0.25); }
        .stim-btn.plus:hover:not(:disabled) { background: rgba(90, 224, 138, 0.16); }

        .stim-custom {
          display: flex;
          gap: 0.5rem;
          align-items: center;
        }

        .stim-input {
          width: 90px;
        }

        .stim-btn.custom {
          background: var(--gold-dim);
          color: var(--gold);
          border-color: rgba(201, 168, 76, 0.25);
        }

        .stim-btn.custom:hover:not(:disabled) { background: rgba(201, 168, 76, 0.25); }

        /* Settings */
        .settings-form {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          max-width: 480px;
        }

        .logo-upload {
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          background: var(--bg-elevated);
          border: 1px dashed var(--border);
          border-radius: 2px;
          color: var(--text-muted);
          font-size: 0.78rem;
          letter-spacing: 0.08em;
          transition: border-color 0.2s, color 0.2s;
        }

        .logo-upload:hover { border-color: var(--gold); color: var(--gold); }

        @media (max-width: 768px) {
          .sidebar { display: none; }
          .content { margin-left: 0; padding: 1.25rem; }
          .manage-item { grid-template-columns: 40px 1fr; }
          .manage-status, .manage-actions { grid-column: 2; display: flex; gap: 0.5rem; }
        }
      `}</style>
    </>
  );
}
