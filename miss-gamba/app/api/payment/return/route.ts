import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get('ref');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL!;

  if (!ref) {
    return NextResponse.redirect(`${appUrl}/?payment=error`);
  }

  const { data: tx } = await supabaseAdmin
    .from('vote_transactions')
    .select('status, candidate_id, pack_votes')
    .eq('payment_reference', ref)
    .single();

  if (!tx) {
    return NextResponse.redirect(`${appUrl}/?payment=error`);
  }

  if (tx.status === 'success') {
    return NextResponse.redirect(`${appUrl}/?payment=success&votes=${tx.pack_votes}`);
  }

  if (tx.status === 'pending') {
    // Paiement en cours de traitement
    return NextResponse.redirect(`${appUrl}/?payment=pending`);
  }

  return NextResponse.redirect(`${appUrl}/?payment=failed`);
}
