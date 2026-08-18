// js/supabaseClient.js
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://woretobzbidclvnxguvk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvcmV0b2J6YmlkY2x2bnhndXZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY3NDE1ODUsImV4cCI6MjEwMjMxNzU4NX0.6G4wCoSBtqq96gMDU3eBZu2iYH2TIlATYJvFVdg4AzE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
