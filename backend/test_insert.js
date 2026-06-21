require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testInsert() {
  console.log('Inserting into profiles...');
  const { data, error } = await supabase
    .from('profiles')
    .insert([{
      id: '00000000-0000-0000-0000-000000000000', // random uuid
      full_name: 'Test Name',
      phone: '1234567890',
      role: 'client',
      area: 'Colombo'
    }]);

  if (error) {
    console.error('Insert error:', error);
  } else {
    console.log('Insert success:', data);
  }
}

testInsert();
