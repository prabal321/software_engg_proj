import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

// 👇 resolve current file directory (ESM-safe)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 👇 explicitly load .env from project root
dotenv.config({
  path: path.join(__dirname, '.env'),
});

console.log('SUPABASE_URL =', process.env.SUPABASE_URL); // DEBUG (temporary)

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const email = 'prabal.iitrpr+fa@gmail.com'; // CHANGE
const password = 'Prabalaarish@123';          // CHANGE

const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password,
});

if (error) {
  console.error('LOGIN ERROR:', error.message);
} else {
  console.log('\nACCESS TOKEN:\n');
  console.log(data.session.access_token);
}
