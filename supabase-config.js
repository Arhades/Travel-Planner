// Safe to ship in the browser: Supabase publishable keys are bound by Postgres Row Level Security (RLS).
export const SUPABASE_URL = "https://avdjylshimgmtsklcptu.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Cvenvc2eB8PPbMWkN3tB7g_wUTk-4Iu";
// Official browser UMD builds tried in order (avoids jsDelivr +esm bundling issues).
export const SUPABASE_SDK_URLS = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.94.1/dist/umd/supabase.js",
  "https://unpkg.com/@supabase/supabase-js@2.94.1/dist/umd/supabase.js",
];
export const SUPABASE_ESM_FALLBACK = "https://esm.sh/@supabase/supabase-js@2.94.1";
