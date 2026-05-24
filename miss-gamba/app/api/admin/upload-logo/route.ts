import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkAdminToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  if (!checkAdminToken(request)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('logo') as File | null;
    const eventName = formData.get('event_name') as string | null;

    let logoUrl: string | null = null;

    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const ext = file.name.split('.').pop() ?? 'png';
      const filename = `logo-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabaseAdmin.storage
        .from('settings')
        .upload(filename, buffer, {
          contentType: file.type,
          upsert: true,
        });

      if (uploadError) {
        return NextResponse.json({ error: 'Upload échoué: ' + uploadError.message }, { status: 500 });
      }

      const { data: urlData } = supabaseAdmin.storage.from('settings').getPublicUrl(filename);
      logoUrl = urlData.publicUrl;
    }

    // Mettre à jour les paramètres
    const { data: existing } = await supabaseAdmin.from('site_settings').select('id').single();

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (logoUrl) updateData.logo_url = logoUrl;
    if (eventName) updateData.event_name = eventName;

    if (existing) {
      await supabaseAdmin.from('site_settings').update(updateData).eq('id', existing.id);
    } else {
      await supabaseAdmin.from('site_settings').insert({ ...updateData, event_name: eventName || 'Miss Gamba' });
    }

    return NextResponse.json({ success: true, logoUrl });
  } catch (err) {
    console.error('Upload logo error:', err);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
