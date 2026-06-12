import { createClient } from '@supabase/supabase-js';
const url = 'https://qigckrojdvufnujxagpk.supabase.co';
const key = 'sb_publishable_1ReAe2TSs4XJSfDLJQevmA_3904bkDh';
const supabase = createClient(url, key);
supabase.from('profiles').update({ role: 'admin' }).eq('id', '750d66b8-0672-476d-a463-ad72863801da').select('*').then(res => {
  console.log("UPDATE DATA:", res.data);
  console.log("UPDATE ERROR:", res.error);
  process.exit(0);
}).catch(err => {
  console.error("ERROR:", err);
  process.exit(1);
});
