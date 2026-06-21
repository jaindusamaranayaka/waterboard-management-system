require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSignup() {
  console.log("Testing signup to:", supabaseUrl);
  const email = `testuser_${Date.now()}@example.com`;
  const password = "TestPassword123!";
  
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: "Test User",
        phone: "1234567890",
        role: "client",
        area: "Colombo"
      }
    }
  });

  if (error) {
    console.error("Signup failed with error:", error);
  } else {
    console.log("Signup succeeded! User ID:", data.user.id);
  }
}

testSignup();
