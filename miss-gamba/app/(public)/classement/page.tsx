'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { supabase, type Candidate } from '@/lib/supabase';

export default function ClassementPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    const fetchCandidates = async () => {
      const { data } = await supabase
        .from('candidates')
        .select('*')
        .eq('is_active', true)
        .order('votes', { ascending: false });

      if (data) {
        setCandidates(data);
        setLastUpdate(new Date());
      }
      setLoading(false);
    };

    fetchCandidates();

    // Realtime subscription
    const channel = supabase
      .channel('candidates-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'candidates' },
        () => {
          fetchCandidates();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const totalVotes = candidates.reduce((sum, c) => sum + c.votes, 0);

  return (
    <>
      <section className="header">
        <div className="container">
          <p className="eyebrow">En direct</p>
          <h1 className="title">Classement</h1>
          {lastUpdate && (
            <p className="update-time">
              <span className="live-dot" />
              Mis à jour à {lastUpdate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
          )}
        </div>
      </section>

      <section className="leaderboard">
        <div className="container">
          {loading ? (
            <div className="loading">
              <div className="spinner" />
            </div>
          ) : candidates.length === 0 ? (
            <div className="empty">Aucune candidate pour le moment.</div>
          ) : (
            <>
              {candidates.length >= 3 && (
                <div className="podium">
                  {[candidates[1], candidates[0], candidates[2]].map((c, i) => {
                    const positions = [1, 0, 2]; // index dans candidates
                    const rank = positions[i] + 1;
                    const heights = ['80%', '100%', '65%'];
                    return c ? (
                      <div key={c.id} className="podium-item" style={{ height: heights[i] }}>
                        <div className="podium-photo">
                          {c.photo_url ? (
                            <Image src={c.photo_url} alt={c.name} fill style={{ objectFit: 'cover' }} sizes="100px" />
                          ) : (
                            <div className="podium-placeholder">
                              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                                <circle cx="12" cy="8" r="4" />
                                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                              </svg>
                            </div>
                          )}
                          <div className={`podium-rank rank-${rank}`}>{rank}</div>
                        </div>
                        <p className="podium-name">{c.name.split(' ')[0]}</p>
                        <p className="podium-votes">{c.votes.toLocaleString('fr-FR')}</p>
                      </div>
                    ) : null;
                  })}
                </div>
              )}

              <div className="list">
                {candidates.map((c, index) => {
                  const pct = totalVotes > 0 ? (c.votes / totalVotes) * 100 : 0;
                  return (
                    <div key={c.id} className="list-item">
                      <div className="list-rank">
                        {index < 3 ? (
                          <span className={`rank-badge r${index + 1}`}>{index + 1}</span>
                        ) : (
                          <span className="rank-num">{index + 1}</span>
                        )}
                      </div>

                      <div className="list-photo">
                        {c.photo_url ? (
                          <Image src={c.photo_url} alt={c.name} fill style={{ objectFit: 'cover' }} sizes="48px" />
                        ) : (
                          <div className="list-placeholder">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <circle cx="12" cy="8" r="4" />
                              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                            </svg>
                          </div>
                        )}
                      </div>

                      <div className="list-info">
                        <p className="list-name">{c.name}</p>
                        <p className="list-neighborhood">{c.neighborhood}</p>
                        <div className="list-bar">
                          <div className="list-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div className="list-votes">
                        <span className="votes-num">{c.votes.toLocaleString('fr-FR')}</span>
                        <span className="votes-pct">{pct.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      <style jsx>{`
        .header {
          padding: 4rem 2rem 2rem;
          text-align: center;
        }

        .container {
          max-width: 800px;
          margin: 0 auto;
          padding: 0 2rem;
        }

        .eyebrow {
          font-size: 0.65rem;
          font-weight: 600;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: var(--blue);
          margin-bottom: 0.5rem;
        }

        .title {
          font-size: clamp(2rem, 6vw, 3.5rem);
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--text);
          margin-bottom: 0.75rem;
        }

        .update-time {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.65rem;
          letter-spacing: 0.1em;
          color: var(--text-dim);
        }

        .live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--blue);
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        .leaderboard {
          padding: 2rem 0 5rem;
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

        .empty {
          text-align: center;
          padding: 4rem;
          color: var(--text-dim);
          font-size: 0.85rem;
          letter-spacing: 0.1em;
        }

        /* Podium */
        .podium {
          display: flex;
          align-items: flex-end;
          justify-content: center;
          gap: 0.75rem;
          margin-bottom: 3rem;
          padding: 2rem 0;
          min-height: 200px;
        }

        .podium-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          min-width: 90px;
        }

        .podium-photo {
          position: relative;
          width: 72px;
          height: 72px;
          border-radius: 50%;
          overflow: hidden;
          border: 2px solid var(--border);
        }

        .podium-placeholder {
          width: 100%;
          height: 100%;
          background: var(--bg-elevated);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-dim);
        }

        .podium-rank {
          position: absolute;
          bottom: -4px;
          right: -4px;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          font-size: 0.65rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .rank-1 { background: var(--gold); color: var(--bg); }
        .rank-2 { background: #B0B8C1; color: var(--bg); }
        .rank-3 { background: #CD7F32; color: var(--bg); }

        .podium-name {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text);
          text-align: center;
        }

        .podium-votes {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--gold);
        }

        /* List */
        .list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .list-item {
          display: grid;
          grid-template-columns: 40px 48px 1fr auto;
          gap: 1rem;
          align-items: center;
          padding: 1rem;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 2px;
          transition: border-color 0.2s;
        }

        .list-item:hover { border-color: var(--border-hover); }

        .list-rank {
          display: flex;
          justify-content: center;
        }

        .rank-badge {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          font-size: 0.7rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .r1 { background: var(--gold); color: var(--bg); }
        .r2 { background: #B0B8C1; color: var(--bg); }
        .r3 { background: #CD7F32; color: var(--bg); }

        .rank-num {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-dim);
        }

        .list-photo {
          position: relative;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          overflow: hidden;
          border: 1px solid var(--border);
          flex-shrink: 0;
        }

        .list-placeholder {
          width: 100%;
          height: 100%;
          background: var(--bg-elevated);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-dim);
        }

        .list-info {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
          min-width: 0;
        }

        .list-name {
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--text);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .list-neighborhood {
          font-size: 0.65rem;
          letter-spacing: 0.1em;
          color: var(--text-dim);
          text-transform: uppercase;
        }

        .list-bar {
          width: 100%;
          height: 2px;
          background: var(--border);
          border-radius: 1px;
          margin-top: 0.3rem;
          overflow: hidden;
        }

        .list-bar-fill {
          height: 100%;
          background: var(--gold);
          border-radius: 1px;
          transition: width 1s ease;
        }

        .list-votes {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.1rem;
        }

        .votes-num {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--gold);
        }

        .votes-pct {
          font-size: 0.6rem;
          letter-spacing: 0.08em;
          color: var(--text-dim);
        }

        @media (max-width: 640px) {
          .podium { gap: 0.5rem; }
          .list-item { grid-template-columns: 32px 40px 1fr auto; gap: 0.6rem; padding: 0.75rem; }
          .list-photo { width: 40px; height: 40px; }
        }
      `}</style>
    </>
  );
}
