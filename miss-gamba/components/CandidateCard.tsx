'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Candidate } from '@/lib/supabase';
import VoteModal from './VoteModal';

type Props = {
  candidate: Candidate;
  rank?: number;
};

export default function CandidateCard({ candidate, rank }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [votes, setVotes] = useState(candidate.votes);

  return (
    <>
      <article className="card">
        <div className="card-photo">
          {candidate.photo_url ? (
            <Image
              src={candidate.photo_url}
              alt={candidate.name}
              fill
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 640px) 50vw, 320px"
            />
          ) : (
            <div className="photo-placeholder">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            </div>
          )}
          {rank && rank <= 3 && (
            <div className={`rank-badge rank-${rank}`}>{rank}</div>
          )}
        </div>

        <div className="card-body">
          <div className="card-meta">
            <span className="meta-tag">{candidate.neighborhood}</span>
            <span className="meta-tag">{candidate.age} ans</span>
          </div>

          <h2 className="card-name">{candidate.name}</h2>

          {candidate.bio && (
            <p className="card-bio">{candidate.bio}</p>
          )}

          <div className="card-footer">
            <div className="vote-count">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span>{votes.toLocaleString('fr-FR')}</span>
              <span className="votes-label">votes</span>
            </div>

            <button className="vote-btn" onClick={() => setShowModal(true)}>
              Voter
            </button>
          </div>
        </div>
      </article>

      {showModal && (
        <VoteModal
          candidate={candidate}
          onClose={() => setShowModal(false)}
          onVoted={(count) => setVotes(v => v + count)}
        />
      )}

      <style jsx>{`
        .card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 3px;
          overflow: hidden;
          transition: border-color 0.3s, transform 0.3s;
          display: flex;
          flex-direction: column;
        }

        .card:hover {
          border-color: var(--border-hover);
          transform: translateY(-2px);
        }

        .card-photo {
          position: relative;
          aspect-ratio: 3/4;
          background: var(--bg-elevated);
          overflow: hidden;
        }

        .photo-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-dim);
        }

        .rank-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0;
        }

        .rank-1 { background: var(--gold); color: var(--bg); }
        .rank-2 { background: #B0B8C1; color: var(--bg); }
        .rank-3 { background: #CD7F32; color: var(--bg); }

        .card-body {
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          flex: 1;
        }

        .card-meta {
          display: flex;
          gap: 0.4rem;
          flex-wrap: wrap;
        }

        .meta-tag {
          font-size: 0.6rem;
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--text-muted);
          border: 1px solid var(--border);
          padding: 0.2rem 0.4rem;
          border-radius: 1px;
        }

        .card-name {
          font-size: 0.95rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text);
          line-height: 1.2;
        }

        .card-bio {
          font-size: 0.78rem;
          color: var(--text-muted);
          line-height: 1.5;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: auto;
          padding-top: 0.75rem;
          border-top: 1px solid var(--border);
          gap: 0.5rem;
        }

        .vote-count {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          color: var(--gold);
          font-size: 0.8rem;
          font-weight: 600;
          flex-shrink: 0;
        }

        .votes-label {
          font-size: 0.6rem;
          font-weight: 400;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-dim);
        }

        .vote-btn {
          background: var(--gold);
          color: var(--bg);
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          padding: 0.5rem 1rem;
          border-radius: 1px;
          transition: background 0.2s, transform 0.1s;
          white-space: nowrap;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .vote-btn:hover {
          background: var(--gold-light);
          transform: translateY(-1px);
        }

        .vote-btn:active { transform: translateY(0); }

        @media (max-width: 640px) {
          .card-body {
            padding: 0.75rem;
          }

          .card-footer {
            flex-direction: column;
            align-items: stretch;
            gap: 0.5rem;
          }

          .vote-count {
            justify-content: center;
          }

          .vote-btn {
            width: 100%;
            padding: 0.6rem;
            font-size: 0.7rem;
          }
        }
      `}</style>
    </>
  );
}