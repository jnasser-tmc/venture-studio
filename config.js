// config.js — Centralized app configuration and constants

// Note: For security, the service role key should not be exposed in client-side code in a production app. 
// This example assumes a trusted environment or that the key is injected securely at runtime.

const APP_CONFIG = {
  supabaseUrl:  'https://xxxx.supabase.co',
  supabaseKey:  'eyJ...',   // service role key (Project Settings → API)
  anonKey:      'eyJ...',   // anon/public key  (Project Settings → API)
  tableName:    'rubric_scores',
  logoUrl:      '',         // optional: URL to your logo image
};
 