require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkLogs() {
  console.log('Inserting test log...');
  const { data: insertData, error: insertError } = await supabase
    .from('debug_logs')
    .insert([{ error_message: 'test log', payload: {} }]);
  
  if (insertError) {
    console.error('Insert error:', insertError);
  } else {
    console.log('Insert success');
  }

  console.log('Checking debug logs...');
  const { data, error } = await supabase
    .from('debug_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error fetching logs:', error);
  } else {
    console.log('Logs:', JSON.stringify(data, null, 2));
  }
}

checkLogs();
