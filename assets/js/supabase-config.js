// Replace these placeholders with your actual Supabase Project credentials
const SUPABASE_URL = 'https://eblnrbzvpsfdtjhvavoz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVibG5yYnp2cHNmZHRqaHZhdm96Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY1NDQyMDMsImV4cCI6MjA5MjEyMDIwM30.KEp-z8ZAru1T3X76S06Q8F-7g-24PkjTnWhbSefGxnc';

// Ensure the Supabase client library is loaded in HTML before this script
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
