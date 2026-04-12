/**
 * Supabase Configuration
 * Replace these values with your Supabase project credentials.
 * Find them at: Supabase Dashboard → Settings → API
 */

const SUPABASE_URL = 'https://uvxgfycunqvuohyrekjo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV2eGdmeWN1bnF2dW9oeXJla2pvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYwMDc1MjUsImV4cCI6MjA5MTU4MzUyNX0.lfDUmGW9xyxv_J14fw1lrYVxRaxxGxtCXL-PpPoJU48';

// Initialize Supabase client
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Check if Supabase is configured
function isSupabaseConfigured() {
    return SUPABASE_URL !== 'YOUR_SUPABASE_URL' && SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY';
}
