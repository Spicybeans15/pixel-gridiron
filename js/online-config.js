// Online leaderboard settings. Leave these empty to keep the game fully offline.
// To turn the leaderboard on, follow ONLINE_SETUP.md and paste your Supabase project's
// URL and its public key here (the "publishable" key, or on older projects the "anon" key).
// That key is meant to be public: the database's
// row-level security rules (in ONLINE_SETUP.md) are what protect the data.
window.PG_ONLINE = {
  url: 'https://lbgfkgideoqvijbobbnl.supabase.co',
  anonKey: 'sb_publishable_wEWuXtb46HDIVYrgScpT7A_jeUlhb0_',  // starts with sb_publishable_ (or eyJ... on older projects); NEVER the secret/service_role key
};
