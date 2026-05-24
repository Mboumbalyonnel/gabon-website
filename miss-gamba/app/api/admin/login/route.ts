import { NextRequest, NextResponse } from 'next/server';
import { checkPassword, signToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();

    if (!password) {
      return NextResponse.json({ error: 'Mot de passe requis.' }, { status: 400 });
    }

    if (!checkPassword(password)) {
      // Délai anti-brute-force
      await new Promise((r) => setTimeout(r, 800));
      return NextResponse.json({ error: 'Mot de passe incorrect.' }, { status: 401 });
    }

    const token = signToken({
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + 8 * 60 * 60 * 1000, // 8 heures
    });

    return NextResponse.json({ token });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
