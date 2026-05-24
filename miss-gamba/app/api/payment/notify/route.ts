import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('CinetPay notify:', JSON.stringify(body));

    const { cpm_site_id, cpm_trans_id, cpm_trans_status, cpm_amount } = body;

    // Vérifier site_id
    if (cpm_site_id !== process.env.CINETPAY_SITE_ID) {
      console.error('Invalid site_id:', cpm_site_id);
      return NextResponse.json({ message: 'Invalid site_id' }, { status: 400 });
    }

    // Vérification de la transaction auprès de CinetPay
    const checkRes = await fetch('https://api-checkout.cinetpay.com/v2/payment/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apikey: process.env.CINETPAY_APIKEY!,
        site_id: process.env.CINETPAY_SITE_ID!,
        transaction_id: cpm_trans_id,
      }),
    });

    const checkData = await checkRes.json();

    if (checkData.code !== '00' || checkData.data?.status !== 'ACCEPTED') {
      console.log('Payment not accepted:', checkData);

      // Mettre à jour la transaction comme failed
      await supabaseAdmin
        .from('vote_transactions')
        .update({
          status: 'failed',
          cinetpay_transaction_id: cpm_trans_id,
          updated_at: new Date().toISOString(),
        })
        .eq('payment_reference', cpm_trans_id)
        .eq('status', 'pending');

      return NextResponse.json({ message: 'OK' });
    }

    // Récupérer la transaction en base (idempotence: seulement si pending)
    const { data: tx, error: txError } = await supabaseAdmin
      .from('vote_transactions')
      .select('*')
      .eq('payment_reference', cpm_trans_id)
      .eq('status', 'pending')
      .single();

    if (txError || !tx) {
      // Transaction déjà traitée ou introuvable
      console.log('Transaction already processed or not found:', cpm_trans_id);
      return NextResponse.json({ message: 'OK' });
    }

    // Vérifier le montant
    if (Number(tx.amount_xaf) !== Number(checkData.data?.amount)) {
      console.error('Amount mismatch:', tx.amount_xaf, checkData.data?.amount);
      await supabaseAdmin
        .from('vote_transactions')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', tx.id);
      return NextResponse.json({ message: 'Amount mismatch' }, { status: 400 });
    }

    // Marquer la transaction comme success
    const { error: updateError } = await supabaseAdmin
      .from('vote_transactions')
      .update({
        status: 'success',
        cinetpay_transaction_id: cpm_trans_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', tx.id)
      .eq('status', 'pending'); // double check idempotence

    if (updateError) {
      console.error('Update error:', updateError);
      return NextResponse.json({ error: 'DB error' }, { status: 500 });
    }

    // Incrémenter les votes via la fonction RPC atomique
    const { error: rpcError } = await supabaseAdmin.rpc('increment_candidate_votes', {
      p_candidate_id: tx.candidate_id,
      p_delta: tx.pack_votes,
    });

    if (rpcError) {
      console.error('RPC error:', rpcError);
      // Rollback status
      await supabaseAdmin
        .from('vote_transactions')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', tx.id);
      return NextResponse.json({ error: 'Vote increment error' }, { status: 500 });
    }

    console.log(`Votes credited: ${tx.pack_votes} for candidate ${tx.candidate_id}`);
    return NextResponse.json({ message: 'OK' });
  } catch (err) {
    console.error('Notify error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// CinetPay peut aussi envoyer en GET
export async function GET(request: NextRequest) {
  return POST(request);
}
