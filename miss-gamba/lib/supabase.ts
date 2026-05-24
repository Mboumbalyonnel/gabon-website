import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

console.log('Supabase env check:', {
  url: !!supabaseUrl,
  anon: !!supabaseAnonKey,
  service: !!supabaseServiceKey,
});

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null as any;

export const supabaseAdmin = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null as any;

export type Candidate = {
  id: string;
  name: string;
  neighborhood: string;
  age: number;
  bio: string;
  photo_url: string | null;
  votes: number;
  is_active: boolean;
  created_at: string;
};

export type VoteTransaction = {
  id: string;
  candidate_id: string;
  pack_votes: number;
  amount_xaf: number;
  payment_reference: string;
  cinetpay_transaction_id: string | null;
  status: 'pending' | 'success' | 'failed';
  created_at: string;
  updated_at: string;
};

export type SiteSettings = {
  id: string;
  logo_url: string | null;
  event_name: string;
  updated_at: string;
};