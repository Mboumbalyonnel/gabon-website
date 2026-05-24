import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkAdminToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  if (!checkAdminToken(request)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  const [candidatesRes, transactionsRes] = await Promise.all([
    supabaseAdmin.from('candidates').select('id, votes, is_active'),
    supabaseAdmin
      .from('vote_transactions')
      .select('amount_xaf, status')
      .eq('status', 'success'),
  ]);

  const candidates = candidatesRes.data || [];
  const transactions = transactionsRes.data || [];

  const totalVotes = candidates.reduce((sum, c) => sum + c.votes, 0);
  const totalCandidates = candidates.length;
  const activeCandidates = candidates.filter((c) => c.is_active).length;
  const totalRevenue = transactions.reduce((sum, t) => sum + t.amount_xaf, 0);
  const totalTransactions = transactions.length;

  return NextResponse.json({
    totalVotes,
    totalCandidates,
    activeCandidates,
    totalRevenue,
    totalTransactions,
  });
}
