'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';

type NavbarProps = {
  logoUrl?: string | null;
  eventName?: string;
};

export default function Navbar({ logoUrl, eventName = 'Miss Gamba' }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <nav className={scrolled ? 'scrolled' : ''}>
        <div className="nav-inner">

          <Link href="/" className="nav-logo">
            {logoUrl ? (
              <div className="logo-circle">
                <Image
                  src={logoUrl}
                  alt={eventName}
                  width={80}
                  height={80}
                  style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                />
              </div>
            ) : (
              <div className="logo-circle logo-text-circle">
                <span className="logo-initials">MG</span>
              </div>
            )}
          </Link>

          <div className="nav-links">
            <Link href="/" className="nav-link">Voter</Link>
            <Link href="/classement" className="nav-link">Classement</Link>
          </div>

          <div className="nav-badge">
            <span className="pulse-dot" />
            <span className="badge-text">Vote en cours</span>
          </div>

        </div>
      </nav>

      <style jsx>{`
        nav {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 100;
          padding: 0 2rem;
          height: 90px;
          display: flex;
          align-items: center;
          transition: background 0.3s, border-color 0.3s;
          border-bottom: 1px solid transparent;
        }

        nav.scrolled {
          background: rgba(13, 12, 10, 0.95);
          backdrop-filter: blur(12px);
          border-bottom-color: var(--border);
        }

        .nav-inner {
          width: 100%;
          max-width: 1280px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .nav-logo {
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }

        .logo-circle {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          overflow: hidden;
          border: 2px solid var(--gold);
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-card);
        }

        .logo-text-circle {
          background: var(--bg-elevated);
        }

        .logo-initials {
          font-size: 1.2rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          color: var(--gold);
        }

        .nav-links {
          display: flex;
          gap: 2.5rem;
          align-items: center;
          position: absolute;
          left: 50%;
          transform: translateX(-50%);
        }

        .nav-link {
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--text-muted);
          transition: color 0.2s;
          white-space: nowrap;
        }

        .nav-link:hover { color: var(--gold); }

        .nav-badge {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.65rem;
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--blue);
          border: 1px solid rgba(46, 158, 212, 0.25);
          padding: 0.35rem 0.8rem;
          border-radius: 2px;
          flex-shrink: 0;
          white-space: nowrap;
        }

        .pulse-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--blue);
          animation: pulse 2s infinite;
          flex-shrink: 0;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }

        @media (max-width: 768px) {
          nav {
            padding: 0 1rem;
            height: 80px;
          }

          .logo-circle {
            width: 56px;
            height: 56px;
          }

          .logo-initials {
            font-size: 1rem;
          }

          .nav-links {
            position: static;
            transform: none;
            gap: 1.25rem;
          }

          .badge-text { display: none; }

          .nav-badge {
            padding: 0.4rem;
            width: 30px;
            height: 30px;
            border-radius: 50%;
            justify-content: center;
          }
        }

        @media (max-width: 380px) {
          .nav-link {
            font-size: 0.65rem;
            letter-spacing: 0.1em;
          }

          .logo-circle {
            width: 48px;
            height: 48px;
          }
        }
      `}</style>
    </>
  );
}