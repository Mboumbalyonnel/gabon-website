'use client';

import { useState } from 'react';
import type { Candidate } from '@/lib/supabase';
import { VOTE_PACKS, type VotePack } from '@/lib/packs';

type Props = {
  candidate: Candidate;
  onClose: () => void;
  onVoted: (count: number) => void;
};

export default function VoteModal({ candidate, onClose, onVoted }: Props) {
  const [selectedPack, setSelectedPack] = useState<VotePack | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePay = async () => {
    if (!selectedPack) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/payment/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate.id,
          packId: selectedPack.id,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Erreur lors de l\'initialisation du paiement.');
        setLoading(false);
        return;
      }

      // Redirection vers CinetPay
      window.location.href = data.paymentUrl;
    } catch {
      setError('Erreur réseau. Veuillez réessayer.');
      setLoading(false);
    }
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true">
        <button className="close-btn" onClick={onClose} aria-label="Fermer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="modal-header">
          <p className="modal-label">Voter pour</p>
          <h2 className="modal-name">{candidate.name}</h2>
        </div>

        <div className="modal-body">
          <p className="section-label">Choisir un pack</p>

          <div className="packs-grid">
            {VOTE_PACKS.map((pack) => (
              <button
                key={pack.id}
                className={`pack-card ${selectedPack?.id === pack.id ? 'selected' : ''} ${pack.isDiscovery ? 'discovery' : ''}`}
                onClick={() => setSelectedPack(pack)}
              >
                {pack.isDiscovery && (
                  <span className="discovery-label">Premier vote</span>
                )}
                <span className="pack-votes">{pack.votes}</span>
                <span className="pack-unit">{pack.votes === 1 ? 'vote' : 'votes'}</span>
                <span className="pack-price">{pack.price.toLocaleString('fr-FR')} XAF</span>
              </button>
            ))}
          </div>

          {error && <p className="error-msg">{error}</p>}

          <div className="modal-footer">
            <p className="payment-info">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="1" y="4" width="22" height="16" rx="2" />
                <line x1="1" y1="10" x2="23" y2="10" />
              </svg>
              Paiement sécurisé — Airtel Money &amp; Moov Money
            </p>

            <button
              className="pay-btn"
              onClick={handlePay}
              disabled={!selectedPack || loading}
            >
              {loading ? (
                <span className="spinner" />
              ) : selectedPack ? (
                `Payer ${selectedPack.price.toLocaleString('fr-FR')} XAF`
              ) : (
                'Choisir un pack'
              )}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .overlay {
          position: fixed;
          inset: 0;
          background: rgba(13, 12, 10, 0.85);
          backdrop-filter: blur(4px);
          z-index: 200;
          animation: fadeIn 0.2s ease;
        }

        .modal {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          z-index: 201;
          width: 90%;
          max-width: 520px;
          max-height: 90vh;
          overflow-y: auto;
          background: var(--bg-card);
          border: 1px solid var(--border-hover);
          border-radius: 3px;
          animation: slideUp 0.25s ease;
        }

        .close-btn {
          position: absolute;
          top: 1rem;
          right: 1rem;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          border-radius: 2px;
          transition: color 0.2s, background 0.2s;
        }

        .close-btn:hover { color: var(--text); background: var(--bg-elevated); }

        .modal-header {
          padding: 2rem 2rem 0;
        }

        .modal-label {
          font-size: 0.65rem;
          font-weight: 600;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--text-dim);
          margin-bottom: 0.3rem;
        }

        .modal-name {
          font-size: 1.3rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--gold);
        }

        .modal-body {
          padding: 1.5rem 2rem 2rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .section-label {
          font-size: 0.65rem;
          font-weight: 600;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .packs-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
          gap: 0.75rem;
        }

        .pack-card {
          position: relative;
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: 2px;
          padding: 1rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.2rem;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
        }

        .pack-card:hover {
          border-color: var(--border-hover);
        }

        .pack-card.selected {
          border-color: var(--gold);
          background: var(--gold-dim);
        }

        .pack-card.discovery {
          border-color: rgba(46, 158, 212, 0.3);
        }

        .pack-card.discovery.selected {
          border-color: var(--blue);
          background: var(--blue-dim);
        }

        .discovery-label {
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          background: var(--blue);
          color: var(--bg);
          font-size: 0.55rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          padding: 0.15rem 0.5rem;
          border-radius: 1px;
          white-space: nowrap;
        }

        .pack-votes {
          font-size: 1.6rem;
          font-weight: 700;
          color: var(--text);
          line-height: 1;
        }

        .pack-unit {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--text-dim);
        }

        .pack-price {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--gold);
          margin-top: 0.3rem;
        }

        .error-msg {
          font-size: 0.78rem;
          color: #E05A5A;
          background: rgba(224, 90, 90, 0.08);
          border: 1px solid rgba(224, 90, 90, 0.2);
          padding: 0.6rem 0.8rem;
          border-radius: 2px;
        }

        .modal-footer {
          display: flex;
          flex-direction: column;
          gap: 0.8rem;
          margin-top: 0.5rem;
        }

        .payment-info {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.65rem;
          letter-spacing: 0.08em;
          color: var(--text-dim);
        }

        .pay-btn {
          width: 100%;
          padding: 0.9rem;
          background: var(--gold);
          color: var(--bg);
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          border-radius: 1px;
          transition: background 0.2s, opacity 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 46px;
        }

        .pay-btn:hover:not(:disabled) { background: var(--gold-light); }
        .pay-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .spinner {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(13,12,10,0.3);
          border-top-color: var(--bg);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translate(-50%, calc(-50% + 20px)); } to { opacity: 1; transform: translate(-50%, -50%); } }
        @keyframes spin { to { transform: rotate(360deg); } }

        @media (max-width: 480px) {
          .modal { width: 95%; }
          .modal-header { padding: 1.5rem 1.25rem 0; }
          .modal-body { padding: 1.25rem 1.25rem 1.5rem; }
          .packs-grid { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </>
  );
}
