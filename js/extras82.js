// =====================================================================
// extras82.js — real-life looks for the star lookalikes. Every QB and the
// league's best players (105 in all) get the skin tone, hairstyle, facial
// hair and hair color of the real player they're modeled on, taken from
// each player's photo. New franchises and exhibitions get them when the
// rosters are built; existing saves get them once on load, and any look
// you already changed yourself is left alone. You can still change any
// of them in PLAYER LOOK.
// =====================================================================
const X82_LOOKS = [
  // [lookalike name, skin tone 0-5, hair, beard, hair color 0-9]
  ["Lamar Jaxon", 4, "braids", "full", 0],
  ["Cooper Rusch", 0, "short", "stubble", 1],
  ["Joe Burrough", 0, "short", "none", 2],
  ["Jake Brauning", 0, "short", "none", 3],
  ["Shedeur Sandors", 4, "dreads", "stubble", 0],
  ["Dillon Gabrael", 2, "fade", "stubble", 0],
  ["Aaron Rodgerz", 0, "short", "full", 1],
  ["Mason Rudolf", 1, "short", "stache", 1],
  ["Josh Allan", 0, "short", "stubble", 1],
  ["Mitch Trubiski", 0, "short", "full", 1],
  ["Tua Tagovailoe", 2, "bun", "stubble", 0],
  ["Zach Willson", 0, "short", "none", 2],
  ["Drake May", 0, "short", "none", 2],
  ["Josh Dobs", 4, "fade", "stubble", 0],
  ["Justin Fieldz", 4, "dreads", "none", 0],
  ["Tyrod Tayler", 4, "buzz", "stubble", 0],
  ["CJ Strowd", 3, "dreads", "none", 0],
  ["Davis Mils", 0, "short", "none", 2],
  ["Daniel Jonz", 0, "short", "none", 1],
  ["Anthony Richardsen", 4, "dreads", "none", 0],
  ["Trevor Lawrance", 0, "long", "stubble", 4],
  ["Nick Mullins", 0, "short", "none", 2],
  ["Cam Warde", 4, "dreads", "none", 0],
  ["Will Leviss", 0, "short", "stubble", 3],
  ["Bo Nixx", 0, "short", "none", 2],
  ["Jarrett Stidam", 0, "short", "stubble", 1],
  ["Patrick Mahomez", 2, "curly", "goatee", 0],
  ["Gardner Minshoe", 0, "long", "stache", 1],
  ["Geno Smyth", 4, "fade", "full", 0],
  ["Kenny Pikett", 0, "short", "none", 1],
  ["Justin Herbart", 0, "short", "none", 2],
  ["Trey Lantz", 4, "fade", "stubble", 0],
  ["Caleb Willyams", 3, "fade", "full", 0],
  ["Tyson Bagant", 0, "short", "none", 2],
  ["Jared Gof", 0, "short", "stubble", 3],
  ["Hendon Hookor", 4, "fade", "stubble", 0],
  ["Jordan Luv", 3, "fade", "stubble", 0],
  ["Malik Wilis", 5, "buzz", "stubble", 0],
  ["JJ McCarthey", 0, "mullet", "none", 3],
  ["Carson Wence", 0, "short", "full", 5],
  ["Dak Prescot", 3, "buzz", "full", 0],
  ["Joe Miltin", 4, "dreads", "stubble", 3],
  ["Jaxson Darte", 0, "short", "none", 2],
  ["Russel Willson", 4, "buzz", "stubble", 0],
  ["Jalen Hurtz", 4, "braids", "full", 0],
  ["Tanner McKey", 0, "short", "none", 3],
  ["Jayden Daniells", 3, "curly", "none", 0],
  ["Marcus Mariotta", 2, "short", "full", 0],
  ["Michael Pennix", 4, "fade", "stubble", 0],
  ["Kirk Cuzins", 0, "short", "stubble", 2],
  ["Bryce Yung", 4, "curly", "none", 0],
  ["Andy Daltin", 0, "short", "none", 5],
  ["Tyler Shoff", 0, "short", "none", 2],
  ["Spencer Ratler", 1, "short", "none", 1],
  ["Baker Mayfeld", 0, "short", "full", 1],
  ["Teddy Bridgewaters", 4, "buzz", "none", 0],
  ["Kyler Murrey", 3, "fade", "stubble", 0],
  ["Jacoby Brisset", 4, "short", "big", 0],
  ["Matthew Stafferd", 0, "short", "full", 2],
  ["Jimmy Garopolo", 1, "short", "stubble", 0],
  ["Brock Purdey", 0, "short", "none", 2],
  ["Mac Joanes", 0, "short", "none", 3],
  ["Sam Darnald", 0, "short", "full", 2],
  ["Drew Locke", 0, "short", "none", 3],
  ["Myles Garrette", 4, "fade", "goatee", 0],
  ["Lane Jonsen", 0, "bald", "big", 2],
  ["Pat Surtane", 4, "short", "stubble", 0],
  ["Justin Jeffersen", 3, "fade", "stubble", 0],
  ["Penei Sewel", 2, "long", "stubble", 0],
  ["Puka Nakua", 2, "short", "none", 0],
  ["Jaxon Smith-Njiba", 2, "short", "none", 1],
  ["Bijan Robinsen", 3, "curly", "none", 0],
  ["Ja'Marr Chayse", 4, "dreads", "stubble", 0],
  ["Will Andersen", 4, "dreads", "stubble", 0],
  ["Chris Jonnes", 4, "fade", "strap", 0],
  ["CeeDee Lam", 4, "dreads", "stubble", 0],
  ["Aidan Hutchenson", 0, "short", "none", 3],
  ["Amon-Ra St. Browne", 2, "fade", "none", 1],
  ["Maxx Crosbi", 0, "buzz", "big", 5],
  ["Jeffery Simmonz", 4, "short", "full", 0],
  ["Saquon Barkly", 3, "short", "full", 0],
  ["Trent Willyams", 4, "buzz", "stubble", 0],
  ["Christian McCaffery", 0, "short", "none", 2],
  ["Nik Bonita", 3, "dreads", "stubble", 0],
  ["Jahmyr Gibs", 4, "braids", "stubble", 0],
  ["Kerby Josef", 5, "fade", "full", 0],
  ["Micah Parsens", 3, "fade", "full", 0],
  ["Derek Stingly", 3, "dreads", "none", 0],
  ["Jonathan Tailor", 3, "fade", "none", 0],
  ["Creed Humfrey", 0, "short", "full", 2],
  ["Rashawn Slator", 3, "short", "stubble", 0],
  ["Christian Darisaw", 4, "short", "stubble", 0],
  ["Christian Gonzales", 2, "curly", "none", 0],
  ["Quinyon Mitchel", 4, "fade", "stubble", 0],
  ["Jalen Cartar", 4, "short", "stubble", 0],
  ["Jordan Mailatta", 2, "curly", "full", 0],
  ["TJ Watts", 0, "short", "stubble", 2],
  ["Chris Boswel", 0, "short", "stubble", 2],
  ["Nick Boza", 0, "short", "full", 1],
  ["Fred Warnor", 2, "dreads", "big", 0],
  ["George Kittel", 0, "long", "stubble", 2],
  ["Tristan Wurfs", 3, "fade", "full", 0],
  ["Roquan Smitt", 5, "buzz", "stubble", 0],
  ["Kyle Hamiltin", 2, "curly", "strap", 0],
  ["Trey Hendrikson", 0, "short", "none", 1],
];
const X82_MAP = new Map(X82_LOOKS.map(r => [r[0], r]));
function x82Apply(p) {
  if (!p || p.x82) return false;
  const r = X82_MAP.get(`${p.fn} ${p.ln}`); if (!r) return false;
  p.x82 = 1;
  if (p.look && p.look.hair) return false; // you already gave him a look: keep yours
  p.skin = SKINS[r[1]];
  p.look = { hair: r[2], beard: r[3], hc: X4_HC[r[4]].c };
  try { _x5Faces.delete(p.id); } catch (e) { }
  return true;
}
function x82ApplyLeague(L) {
  let n = 0;
  if (!L || !L.teams) return 0;
  for (const p of [].concat(...L.teams.map(t => (t.roster || []).concat(t.ps || [])), L.fa || [])) if (p && p.x53real && x82Apply(p)) n++;
  return n;
}
const _x82Real = x53Real;
x53Real = function () { const p = _x82Real.apply(this, arguments); try { x82Apply(p); } catch (e) { } return p; };
const _x82Load = loadLeague;
loadLeague = async function () {
  const L = await _x82Load.apply(this, arguments);
  try { if (L) x82ApplyLeague(L); } catch (e) { console.warn(e); } // saved with your next save
  return L;
};
