import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkAdminToken } from '@/lib/auth';

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!checkAdminToken(request)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { is_active, delta, note } = body;

    if (delta !== undefined) {
      // Ajustement de votes (stimulation)
      const { error: rpcError } = await supabaseAdmin.rpc('increment_candidate_votes', {
        p_candidate_id: params.id,
        p_delta: delta,
      });

      if (rpcError) return NextResponse.json({ error: rpcError.message }, { status: 500 });

      // Logger l'ajustement
      await supabaseAdmin.from('admin_adjustments').insert({
        candidate_id: params.id,
        delta,
        note: note || null,
      });

      return NextResponse.json({ success: true });
    }

    if (is_active !== undefined) {
      const { error } = await supabaseAdmin
        .from('candidates')
        .update({ is_active })
        .eq('id', params.id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Aucune mise à jour spécifiée.' }, { status: 400 });
  } catch (err) {
    console.error('Patch candidate error:', err);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  if (!checkAdminToken(request)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  const { error } = await supabaseAdmin.from('candidates').delete().eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
