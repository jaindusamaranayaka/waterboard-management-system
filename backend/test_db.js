require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDatabase() {
  console.log("Checking tables in database...");
  
  // Test profiles table
  const { data: profiles, error: profError } = await supabase
    .from('profiles')
    .select('*')
    .limit(1);
    
  if (profError) {
    console.error("Profiles table error:", profError);
  } else {
    console.log("Profiles table is reachable! Data sample:", profiles);
  }

  // Test tariffs table
  const { data: tariffs, error: tariffError } = await supabase
    .from('tariffs')
    .select('*')
    .limit(5);

  if (tariffError) {
    console.error("Tariffs table error:", tariffError);
  } else {
    console.log("Tariffs table is reachable! Data count:", tariffs.length);
  }
}

testDatabase();
