// Online leaderboard settings. Leave these empty to keep the game fully offline.
// To turn the leaderboard on, follow ONLINE_SETUP.md and paste your Supabase project's
// URL and its public "anon" key here. The anon key is meant to be public: the database's
// row-level security rules (in ONLINE_SETUP.md) are what protect the data.
window.PG_ONLINE = {
  url: '',      // e.g. 'https://abcdefghijkl.supabase.co'
  anonKey: '',  // the long "anon public" key from Project Settings > API
};
