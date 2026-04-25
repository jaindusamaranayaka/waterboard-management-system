require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Using the keys provided in the VITE_ format to be consistent with the frontend.
// Later we can upgrade to SUPABASE_SERVICE_ROLE_KEY if needed.
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in backend .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = { supabase };
