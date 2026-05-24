import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { VOTE_PACKS } from '@/lib/packs';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const { candidateId, packId } = await request.json();

    if (!candidateId || !packId) {
      return NextResponse.json({ error: 'Paramètres manquants.' }, { status: 400 });
    }

    const pack = VOTE_PACKS.find((p) => p.id === packId);
    if (!pack) {
      return NextResponse.json({ error: 'Pack invalide.' }, { status: 400 });
    }

    // Vérifier que la candidate existe et est active
    const { data: candidate, error: candidateError } = await supabaseAdmin
      .from('candidates')
      .select('id, name')
      .eq('id', candidateId)
      .eq('is_active', true)
      .single();

    if (candidateError || !candidate) {
      return NextResponse.json({ error: 'Candidate introuvable.' }, { status: 404 });
    }

    // Créer la transaction en base
    const paymentReference = uuidv4();

    const { error: txError } = await supabaseAdmin
      .from('vote_transactions')
      .insert({
        candidate_id: candidateId,
        pack_votes: pack.votes,
        amount_xaf: pack.price,
        payment_reference: paymentReference,
        status: 'pending',
      });

    if (txError) {
      console.error('TX insert error:', txError);
      return NextResponse.json({ error: 'Erreur lors de la création de la transaction.' }, { status: 500 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL!;

    // Appel CinetPay
    const cinetpayPayload = {
      apikey: process.env.CINETPAY_APIKEY!,
      site_id: process.env.CINETPAY_SITE_ID!,
      transaction_id: paymentReference,
      amount: pack.price,
      currency: 'XAF',
      description: `${pack.votes} vote(s) pour ${candidate.name} — Miss Gamba`,
      return_url: `${appUrl}/api/payment/return?ref=${paymentReference}`,
      notify_url: `${appUrl}/api/payment/notify`,
      customer_name: 'Votant',
      customer_surname: 'Miss Gamba',
      customer_email: 'vote@missgamba.ga',
      customer_phone_number: '',
      customer_address: 'Gabon',
      customer_city: 'Libreville',
      customer_country: 'GA',
      customer_state: 'GA',
      customer_zip_code: '00000',
      channels: 'ALL',
      metadata: JSON.stringify({ candidateId, packId, paymentReference }),
    };

    const cinetpayRes = await fetch('https://api-checkout.cinetpay.com/v2/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cinetpayPayload),
    });

    const cinetpayData = await cinetpayRes.json();

    if (cinetpayData.code !== '201') {
      console.error('CinetPay error:', cinetpayData);
      // Marquer la transaction comme failed
      await supabaseAdmin
        .from('vote_transactions')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('payment_reference', paymentReference);

      return NextResponse.json(
        { error: 'Erreur CinetPay: ' + (cinetpayData.message || 'Erreur inconnue') },
        { status: 502 }
      );
    }

    return NextResponse.json({
      paymentUrl: cinetpayData.data?.payment_url,
      paymentReference,
    });
  } catch (err) {
    console.error('Initiate error:', err);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
