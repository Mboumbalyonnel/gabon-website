'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase, type Candidate } from '@/lib/supabase';
import CandidateCard from '@/components/CandidateCard';

function PaymentToast() {
  const searchParams = useSearchParams();
  const [toast, setToast] = useState('');
  const [type, setType] = useState('');

  useEffect(() => {
    const payment = searchParams.get('payment');
    const votes = searchParams.get('votes');

    if (payment === 'success') { setToast(`Merci ! ${votes} vote(s) enregistré(s).`); setType('success'); }
    else if (payment === 'pending') { setToast('Paiement en cours de traitement...'); setType('pending'); }
    else if (payment === 'failed') { setToast('Paiement échoué. Veuillez réessayer.'); setType('failed'); }
    else if (payment === 'error') { setToast('Une erreur est survenue.'); setType('error'); }

    if (payment) {
      const t = setTimeout(() => setToast(''), 5000);
      return () => clearTimeout(t);
    }
  }, [searchParams]);

  if (!toast) return null;
  return <div className={`payment-toast ${type}`}>{toast}</div>;
}

export default function HomePage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('candidates')
      .select('*')
      .eq('is_active', true)
      .order('votes', { ascending: false })
      .then(({ data }) => {
        setCandidates(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-inner">
          <p className="home-eyebrow">Élection officielle</p>
          <h1 className="home-title">Miss Gamba</h1>
          <p className="home-sub">Votez pour votre candidate favorite</p>
        </div>
        <div className="home-line" />
      </section>

      <section className="home-grid-section">
        <div className="home-container">
          {loading ? (
            <div className="home-empty">
              <div style={{
                width: 28, height: 28,
                border: '2px solid var(--border)',
                borderTopColor: 'var(--gold)',
                borderRadius: '50%',
                animation: 'spin 0.7s linear infinite'
              }} />
            </div>
          ) : candidates.length === 0 ? (
            <div className="home-empty">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p>Aucune candidate pour le moment.</p>
            </div>
          ) : (
            <div className="home-candidates-grid">
              {candidates.map((candidate, index) => (
                <CandidateCard key={candidate.id} candidate={candidate} rank={index + 1} />
              ))}
            </div>
          )}
        </div>
      </section>

      <Suspense fallback={null}>
        <PaymentToast />
      </Suspense>

      <style jsx global>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}