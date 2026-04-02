// config.js — Centralized app configuration and constants

// Note: For security, the service role key should not be exposed in client-side code in a production app. 

const APP_CONFIG = {
  supabaseUrl:  'https://fdlopfutfzjwrwnnbyri.supabase.co',
  supabaseKey:  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkbG9wZnV0Znpqd3J3bm5ieXJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEyNjgxOTEsImV4cCI6MjA4Njg0NDE5MX0.qzQ0EyweplM4HkNJ3t43JOM30Mbhdwn47Uymqefu4BA',   // anon key — satisfies existing app checks
  anonKey:      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkbG9wZnV0Znpqd3J3bm5ieXJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEyNjgxOTEsImV4cCI6MjA4Njg0NDE5MX0.qzQ0EyweplM4HkNJ3t43JOM30Mbhdwn47Uymqefu4BA',   // anon/public key
  logoUrl:      'https://media.licdn.com/dms/image/v2/C560BAQGDgdhN1LMORg/company-logo_200_200/company-logo_200_200/0/1675101486512/texas_medical_center_logo?e=2147483647&v=beta&t=KMxGT7i_tkYNeED3cA5Gu913Y2B6RsIWQZx8tyIER28',
};
 