import { supabase } from '@/lib/supabase';
import Navbar from '@/components/Navbar';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { data: settings } = await supabase
    .from('site_settings')
    .select('logo_url, event_name')
    .single();

  return (
    <>
      <Navbar logoUrl={settings?.logo_url} eventName={settings?.event_name} />
      <main style={{ paddingTop: '90px' }}>
        {children}
      </main>
    </>
  );
}