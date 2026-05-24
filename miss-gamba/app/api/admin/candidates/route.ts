import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { checkAdminToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  if (!checkAdminToken(request)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from('candidates')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ candidates: data });
}

export async function POST(request: NextRequest) {
  if (!checkAdminToken(request)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  try {
    const formData = await request.formData();

    const name = formData.get('name') as string;
    const neighborhood = formData.get('neighborhood') as string;
    const age = parseInt(formData.get('age') as string, 10);
    const bio = formData.get('bio') as string;
    const photoFile = formData.get('photo') as File | null;

    console.log('Adding candidate:', { name, neighborhood, age, bio, hasPhoto: !!photoFile });

    if (!name || !neighborhood || isNaN(age)) {
      return NextResponse.json({ error: 'Champs obligatoires manquants.' }, { status: 400 });
    }

    let photoUrl: string | null = null;

    if (photoFile && photoFile.size > 0) {
      console.log('Uploading photo:', photoFile.name, photoFile.size, photoFile.type);

      const buffer = Buffer.from(await photoFile.arrayBuffer());
      const ext = photoFile.name.split('.').pop() ?? 'jpg';
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabaseAdmin.storage
        .from('photos')
        .upload(filename, buffer, {
          contentType: photoFile.type,
          upsert: false,
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        return NextResponse.json({ error: 'Erreur upload photo: ' + uploadError.message }, { status: 500 });
      }

      const { data: urlData } = supabaseAdmin.storage.from('photos').getPublicUrl(filename);
      photoUrl = urlData.publicUrl;
      console.log('Photo uploaded:', photoUrl);
    }

    const { data, error } = await supabaseAdmin
      .from('candidates')
      .insert({ name, neighborhood, age, bio, photo_url: photoUrl })
      .select()
      .single();

    if (error) {
      console.error('DB insert error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ candidate: data }, { status: 201 });
  } catch (err) {
    console.error('Create candidate error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}