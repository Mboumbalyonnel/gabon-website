import type { Metadata } from 'next';
import { Josefin_Sans, Cinzel } from 'next/font/google';
import './globals.css';

const josefin = Josefin_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  display: 'swap',
  variable: '--font-josefin',
});

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '600', '700', '900'],
  display: 'swap',
  variable: '--font-cinzel',
});

export const metadata: Metadata = {
  title: 'Miss Gamba',
  description: 'Plateforme officielle de vote Miss Gamba',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${josefin.variable} ${cinzel.variable}`}>
      <body>{children}</body>
    </html>
  );
}