import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://nxxkznjttyeywviyhsie.supabase.co'
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your_anon_key'

// We need to read the env vars from frontend/.env
const envFile = fs.readFileSync('./.env', 'utf8')
const envs = {}
envFile.split('\n').forEach(line => {
  const [key, val] = line.split('=')
  if (key && val) envs[key.trim()] = val.trim()
})

const supabase = createClient(envs.VITE_SUPABASE_URL, envs.VITE_SUPABASE_ANON_KEY)

async function checkLogs() {
  const { data, error } = await supabase.from('debug_logs').select('*').order('created_at', { ascending: false }).limit(5)
  console.log("DEBUG LOGS:", data)
  console.log("ERROR:", error)
}
checkLogs()
