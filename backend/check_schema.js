require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

async function checkSchema() {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      }
    });
    
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const profilesSchema = data.definitions.profiles;
    console.log("Profiles Table Schema in Database:");
    console.log(JSON.stringify(profilesSchema, null, 2));
  } catch (error) {
    console.error("Failed to check schema:", error.message);
  }
}

checkSchema();
