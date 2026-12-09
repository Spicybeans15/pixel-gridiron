// =====================================================================
// extras37: making the weeks different (phase 1)
// - a shared event deck: off-field decision cards with choices, flags and follow-ups that land weeks later
// - Career Mode: the weekly spotlight (2 objectives + a theme), the press room after big games,
//   a hometown paper, a fan feed, a bigger NIL pool and more deal slots as your brand grows
// College Mode uses the same deck and press room (extras38).
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// the shared event engine
// a card: { id, when(X), who, art, txt(X), ch: [[label, fx(X) -> [result strings]]], w (weight), once, follow }
// ---------------------------------------------------------------------
function x37Pick(deck, X, S) {
  S.seen = S.seen || {}; S.fl = S.fl || {};
  // follow-ups that are due come first
  const due = (S.due || []).filter(d => d.at <= (S.wk || 0));
  for (const d of due) { S.due = S.due.filter(x => x !== d); const c = deck.find(k => k.id === d.id); if (c && (!c.when || c.when(X))) return c; }
  const ok = deck.filter(c => !c.follow && (!c.once || !S.seen[c.id]) && (S.wk || 0) - (S.seen[c.id] || -99) >= 6 && (!c.when || c.when(X)));
  if (!ok.length) return null;
  let tot = ok.reduce((s, c) => s + (c.w || 1), 0), r = rnd() * tot;
  for (const c of ok) { r -= c.w || 1; if (r <= 0) return c; }
  return ok[ok.length - 1];
}
function x37Make(c, X, S) { S.seen = S.seen || {}; S.seen[c.id] = S.wk || 0; return { id: c.id, who: typeof c.who === 'function' ? c.who(X) : c.who, txt: c.txt(X), art: c.art || 'locker', ch: c.ch.map(x => x[0]) }; }
function x37Resolve(deck, X, S, i) {
  const P = S.ev; if (!P) return null;
  const c = deck.find(k => k.id === P.id); S.ev = null;
  if (!c || !c.ch[i]) return null;
  const res = (c.ch[i][1](X) || []).filter(Boolean);
  (S.evLog || (S.evLog = [])).unshift({ wk: S.wk || 0, who: P.who, pick: c.ch[i][0], res: res.join(' · ') });
  S.evLog = S.evLog.slice(0, 12);
  return { pick: c.ch[i][0], res };
}
function x37EvHtml(P, act, artC) {
  if (!P) return '';
  return `<div class="panel x30next x37ev"><h3>${esc(P.who)}</h3><div class="x37evrow"><div class="x37evart">${x31Art(P.art || 'locker', artC)}</div><div><p>${esc(P.txt)}</p>
    <div class="x37ch">${P.ch.map((l, i) => `<button class="btn xs" data-act="${act}" data-i="${i}">${esc(l)}</button>`).join('')}</div></div></div>
    <p class="small muted">Decide before you play this week's game.</p></div>`;
}
const x37Pct = n => `${n > 0 ? '+' : ''}${n}`;

// ---------------------------------------------------------------------
// Career Mode effects
// ---------------------------------------------------------------------
const XE = {
  tr: (X, n) => { X.C.trust = clamp(X.C.trust + n, 0, 100); return `${x37Pct(n)} coach trust`; },
  fans: (X, p) => { const d = Math.round(X.C.fans * p / 100) + (p > 0 ? 40 : -20); X.C.fans = Math.max(0, X.C.fans + d); return `${d >= 0 ? '+' : '-'}${Math.abs(d).toLocaleString()} fans`; },
  gpa: (X, d) => { X.C.gpa = clamp(X.C.gpa + d, 0, 4); return `GPA ${d > 0 ? '+' : ''}${d.toFixed(2)}`; },
  sp: (X, n) => { X.C.sp = Math.max(0, X.C.sp + n); return `${x37Pct(n)} skill points`; },
  cash: (X, n) => { if (n < 0 && X.C.cash < -n) return 'not enough cash'; X.C.cash = Math.max(0, X.C.cash + n); return `${n >= 0 ? '+' : '-'}$${Math.abs(n).toLocaleString()}`; },
  at: (X, k, n) => { if (X.me.a[k] == null) return ''; X.me.a[k] = clamp(X.me.a[k] + n, 20, 99); X.me.ovr = calcOvr(X.me.pos, X.me.a); return `${ATTR_NAMES[k] || k} ${x37Pct(n)}`; },
  en: (X, n) => { X.C.enB = (X.C.enB || 0) + n; return `${x37Pct(n)} energy next week`; },
  sus: (X) => { if (X.me.inj) return ''; X.me.inj = { type: 'Suspended', wk: 1, x31s: 1 }; return 'SUSPENDED for the next game'; },
  hurt: (X, wk) => { if (X.me.inj) return ''; X.me.inj = { type: pick(['Hamstring', 'Ankle sprain']), wk }; return `INJURED: out ${wk} week${wk > 1 ? 's' : ''}`; },
  flag: (X, f) => { (X.C.fl || (X.C.fl = {}))[f] = (X.C.wk || 0) + 1; return ''; },
  due: (X, id, w) => { (X.C.due || (X.C.due = [])).push({ id, at: (X.C.wk || 0) + w }); return ''; },
  room: (X, s) => { (X.C.lr || (X.C.lr = [])).unshift(s); X.C.lr = X.C.lr.slice(0, 8); return ''; },
};
const xf = (X, f) => !!(X.C.fl && X.C.fl[f]);
const xRoom = X => (X.M8 && X.M8.room ? X.M8.room.n : 'Your roommate');
const xRival = X => (X.M8 && X.M8.rival ? X.M8.rival.n : 'The guy ahead of you on the depth chart');
const xCoach = X => (X.M8 && X.M8.coach ? X.M8.coach : 'Your position coach');
const xNextOpp = X => { const g = x30UserGame(X.W); return g ? X.W.schools[g.h === X.W.user ? g.a : g.h] : null; };
const xLastG = X => { const G = X.C.season ? X.C.season.games : []; return G.slice(-2).map(g => g.grade); };

const X37_CAREER = [
  { id: 'party', who: 'SATURDAY NIGHT', txt: X => `A senior is throwing a party the night before the game. Half the team is going. ${xRoom(X)} is already wearing his good shoes.`,
    ch: [['GO FOR AN HOUR', X => rnd() < 0.3 ? [XE.tr(X, -7), 'Coach heard about it'] : [XE.fans(X, 4), XE.tr(X, -2)]], ['STAY IN AND STUDY', X => [XE.gpa(X, 0.1)]], ['WATCH FILM INSTEAD', X => [XE.tr(X, 2)]]] },
  { id: 'roomclass', who: 'YOUR ROOMMATE', when: X => X.M8 && X.M8.room, txt: X => `${xRoom(X)} is failing statistics. If he doesn't pass the next exam he's ineligible. He asks if you can help.`,
    ch: [['TUTOR HIM (-1 ENERGY)', X => [XE.en(X, -1), XE.gpa(X, 0.05), XE.flag(X, 'tutor'), XE.due(X, 'roomthanks', 3)]], ['YOU HAVE YOUR OWN CLASSES', X => [XE.room(X, `${xRoom(X)}: "It's cool. I get it."`)]]] },
  { id: 'roomthanks', follow: true, who: 'YOUR ROOMMATE', txt: X => `${xRoom(X)} passed. He spent the week drawing up the opponent's coverages for you as a thank-you. It actually helps.`,
    ch: [['FIST BUMP', X => [XE.at(X, 'awr', 2), XE.room(X, `${xRoom(X)}: "We're even. Now go eat."`)]]] },
  { id: 'viral', who: 'IT WENT VIRAL', when: X => X.C.fans > 400, txt: X => `Somebody filmed your one-handed catch at practice. It has 2 million views and the athletic department wants to post it too.`,
    ch: [['POST IT EVERYWHERE', X => [XE.fans(X, 15), XE.tr(X, -1)]], ['LET THE SCHOOL HANDLE IT', X => [XE.fans(X, 6), XE.tr(X, 1)]], ['STAY QUIET, KEEP WORKING', X => [XE.tr(X, 3)]]] },
  { id: 'trash', who: 'THE DEPTH CHART', when: X => X.M8 && X.M8.rival, txt: X => `${xRival(X)} posted "some people are just here for the pictures" with a photo of your locker. The whole team saw it.`,
    ch: [['FIRE BACK ONLINE', X => [XE.fans(X, 8), XE.tr(X, -3), XE.flag(X, 'feud'), XE.due(X, 'feud2', 2)]], ['LET YOUR PLAY TALK', X => [XE.tr(X, 3)]], ['TALK TO HIM FACE TO FACE', X => [XE.tr(X, 1), XE.flag(X, 'truce'), XE.room(X, `${xRival(X)}: "Alright. Respect. May the best man start."`)]]] },
  { id: 'feud2', follow: true, who: 'PRACTICE', txt: X => `${xRival(X)} shoves you after a rep in 11-on-11. Every coach on the field turns around.`,
    ch: [['SHOVE HIM BACK', X => rnd() < 0.45 ? [XE.sus(X), XE.tr(X, -6)] : [XE.tr(X, -3), XE.fans(X, 3)]], ['WALK AWAY', X => [XE.tr(X, 5), XE.room(X, `${xCoach(X)}: "That's maturity. Noted."`)]]] },
  { id: 'dawn', who: xCoach, txt: X => `${xCoach(X)} runs extra reps at 5:30 AM for anyone who wants them. Nobody wants them.`,
    ch: [['SET THE ALARM (-2 ENERGY)', X => [XE.sp(X, 2), XE.tr(X, 3), XE.en(X, -2)]], ['SLEEP IN', X => []]] },
  { id: 'prof', who: 'YOUR PROFESSOR', when: X => X.C.gpa < 2.7, txt: X => `Your history professor emails: "You've missed three lectures. Midterms count for 40%. My office hours are Tuesday."`,
    ch: [['GO TO OFFICE HOURS (-1 ENERGY)', X => [XE.gpa(X, 0.25), XE.en(X, -1)]], ['YOU\'LL CRAM LATER', X => [XE.gpa(X, -0.1)]]] },
  { id: 'cram', who: 'MIDTERMS', when: X => X.W.phase === 'regular' && X.W.week >= 4 && X.W.week <= 6, txt: X => `Midterm week. Two exams and a paper, and it's also a game week.`,
    ch: [['ALL-NIGHTERS', X => [XE.gpa(X, 0.3), XE.tr(X, -2), 'you looked tired at practice']], ['BALANCE IT', X => [XE.gpa(X, 0.12)]], ['FOOTBALL FIRST', X => [XE.gpa(X, -0.15), XE.tr(X, 2)]]] },
  { id: 'mom', who: 'HOME', txt: X => `Your mom's birthday is this weekend. She'd love to see a game in person, but the flight isn't cheap.`,
    ch: [['FLY HER IN ($800)', X => X.C.cash >= 800 ? [XE.cash(X, -800), XE.flag(X, 'mom'), XE.due(X, 'momgame', 1)] : ['not enough cash: you call her instead']], ['CALL HER INSTEAD', X => []]] },
  { id: 'momgame', follow: true, who: 'IN THE STANDS', art: 'stands', txt: X => `Your mom made a new sign. It's bigger than last time and has glitter. The TV broadcast showed it twice.`,
    ch: [['WAVE TO THE CAMERA', X => [XE.fans(X, 6)]]] },
  { id: 'hospital', who: 'COMMUNITY', txt: X => `The children's hospital asks if a few players can visit on Thursday. It's your only free afternoon.`,
    ch: [['GO', X => [XE.fans(X, 6), XE.tr(X, 1), XE.en(X, -1)]], ['SEND A SIGNED BALL', X => [XE.fans(X, 1)]]] },
  { id: 'bag', who: 'A MAN IN A NICE SUIT', when: X => X.me.cls >= 1 && X.C.fans > 600, txt: X => `After practice a man in a nice suit says he "represents some people" and slides you an envelope. It's thick.`,
    ch: [['TAKE IT', X => [XE.cash(X, 6000), XE.flag(X, 'bag'), XE.due(X, 'bag2', 3)]], ['REPORT IT TO COMPLIANCE', X => [XE.tr(X, 5)]], ['WALK AWAY', X => []]] },
  { id: 'bag2', follow: true, who: 'COMPLIANCE OFFICE', txt: X => `The compliance office calls you in. Someone saw the envelope. They want to know where the money came from.`,
    ch: [['TELL THE TRUTH', X => [XE.cash(X, -6000), XE.sus(X), XE.tr(X, -4)]], ['DENY EVERYTHING', X => rnd() < 0.5 ? ['they drop it, for now', XE.tr(X, -2)] : [XE.cash(X, -6000), XE.sus(X), XE.tr(X, -12), XE.fans(X, -10)]]] },
  { id: 'shoe', who: 'SHOE COMPANY', when: X => X.C.fans > 1500 && !xf(X, 'shoe'), txt: X => `A small shoe brand offers a deal: $3,000 and a custom pair in team colors.`,
    ch: [['SIGN IT', X => [XE.cash(X, 3000), XE.fans(X, 3), XE.flag(X, 'shoe')]], ['HOLD OUT FOR A BIGGER BRAND', X => rnd() < 0.5 ? [XE.flag(X, 'shoe'), XE.due(X, 'shoe2', 3)] : ['they move on to someone else']]] },
  { id: 'shoe2', follow: true, who: 'BOLT SNEAKERS', txt: X => `Holding out worked. A national brand calls: $9,000 and your own colorway.`,
    ch: [['SIGN IT', X => [XE.cash(X, 9000), XE.fans(X, 8)]]] },
  { id: 'tweak', who: 'TRAINING ROOM', txt: X => `You feel your hamstring grab on a sprint. The trainer says it's probably fine. Probably.`,
    ch: [['PRACTICE THROUGH IT', X => rnd() < 0.3 ? [XE.hurt(X, rint(1, 2))] : [XE.tr(X, 3)]], ['SIT OUT PRACTICE', X => [XE.tr(X, -2)]]] },
  { id: 'captain', who: 'TEAM VOTE', once: true, when: X => X.me.cls >= 2 && X.C.trust >= 65, txt: X => `The team voted for captains. Your name was on most of the ballots.`,
    ch: [['ACCEPT THE C', X => [XE.tr(X, 6), XE.fans(X, 5), XE.flag(X, 'captain'), XE.room(X, `${xCoach(X)}: "Captain. Earned it."`)]], ['LET A SENIOR HAVE IT', X => [XE.tr(X, 2)]]] },
  { id: 'mentor', who: 'A FRESHMAN', when: X => X.me.cls >= 2, txt: X => `A homesick freshman at your position keeps asking you questions. He reminds you of you.`,
    ch: [['TAKE HIM UNDER YOUR WING', X => [XE.tr(X, 2), XE.en(X, -1), XE.flag(X, 'mentor')]], ['YOU\'RE BUSY', X => []]] },
  { id: 'diet', who: 'TEAM NUTRITIONIST', txt: X => `The nutritionist says your diet is "mostly cereal." She offers a meal plan.`,
    ch: [['BUY THE PLAN ($400)', X => X.C.cash >= 400 ? [XE.cash(X, -400), XE.at(X, 'str', 1), XE.en(X, 1)] : ['not enough cash']], ['CEREAL IS FINE', X => []]] },
  { id: 'gaming', who: 'YOUR ROOMMATE', when: X => X.M8 && X.M8.room, txt: X => `${xRoom(X)} just bought the new football game. "One game," he says. It's 11 PM.`,
    ch: [['ONE GAME (IT\'S 3 AM)', X => [XE.en(X, -1), XE.room(X, `${xRoom(X)}: "Rematch tonight?"`)]], ['GO TO SLEEP', X => [XE.en(X, 1)]]] },
  { id: 'podcast', who: 'PODCAST', when: X => X.C.fans > 800, txt: X => `A popular college football podcast wants you on the show this week.`,
    ch: [['DO IT', X => rnd() < 0.25 ? [XE.fans(X, 6), XE.tr(X, -4), 'you said something dumb about the depth chart'] : [XE.fans(X, 10)]], ['DECLINE', X => [XE.tr(X, 1)]]] },
  { id: 'troll', who: 'SOCIAL MEDIA', when: X => { const o = xNextOpp(X); return !!o; }, txt: X => `${xNextOpp(X).city} fans have been tagging you all week with clown emojis.`,
    ch: [['CLAP BACK', X => [XE.fans(X, 9), XE.tr(X, -2)]], ['IGNORE IT', X => [XE.tr(X, 1)]]] },
  { id: 'special', who: xCoach, when: X => !x31Starter(X.C), txt: X => `${xCoach(X)}: "You're not starting yet. Want to cover kicks on special teams? It's a way onto the field."`,
    ch: [['YES, PUT ME IN', X => [XE.tr(X, 5), XE.sp(X, 1), XE.at(X, 'spd', 1)]], ['I WANT REAL SNAPS', X => [XE.tr(X, -3)]]] },
  { id: 'chem', who: 'FILM ROOM', when: X => ['WR', 'TE', 'RB'].includes(X.me.pos), txt: X => `The starting quarterback asks if you want to stay after practice and work on timing.`,
    ch: [['STAY LATE', X => [XE.at(X, 'cth', 1), XE.tr(X, 2), XE.en(X, -1)]], ['MAYBE NEXT WEEK', X => []]] },
  { id: 'chem2', who: 'FILM ROOM', when: X => X.me.pos === 'QB', txt: X => `Your receivers want an extra throwing session before the game. It eats your Friday.`,
    ch: [['RUN THE SESSION', X => [XE.at(X, 'tha', 1), XE.tr(X, 2), XE.en(X, -1)]], ['REST YOUR ARM', X => [XE.en(X, 1)]]] },
  { id: 'chem3', who: 'FILM ROOM', when: X => ['DL', 'LB', 'CB', 'S'].includes(X.me.pos), txt: X => `The defensive coordinator leaves the opponent's playbook on the table and says "if somebody studied this, that'd be great."`,
    ch: [['STUDY IT ALL WEEK', X => [XE.at(X, 'awr', 2), XE.gpa(X, -0.05)]], ['SKIM IT', X => [XE.at(X, 'awr', 1)]]] },
  { id: 'lift', who: 'WEIGHT ROOM', when: X => X.C.fans > 0, txt: X => `The strength coach says nobody has broken the squat record in 11 years. "Want to try?"`,
    ch: [['GO FOR IT', X => rnd() < 0.7 ? [XE.at(X, 'str', 2), XE.fans(X, 3), 'NEW RECORD!'] : [XE.en(X, -2), 'you missed it and you\'re sore']], ['NOT THIS WEEK', X => []]] },
  { id: 'phone', who: 'TEAM MEETING', txt: X => `Your phone died and you missed the 7 AM meeting. ${xCoach(X)} is not smiling.`,
    ch: [['APOLOGIZE IN PERSON', X => [XE.tr(X, -1)]], ['MAKE AN EXCUSE', X => rnd() < 0.5 ? [XE.tr(X, -5)] : ['he buys it, barely']]] },
  { id: 'family', who: 'HOME', when: X => X.C.cash >= 2000, txt: X => `Your little sister Jamie texts: the car broke down and money's tight at home.`,
    ch: [['SEND $2,000', X => [XE.cash(X, -2000), XE.flag(X, 'family'), XE.due(X, 'family2', 4)]], ['YOU CAN\'T RIGHT NOW', X => []]] },
  { id: 'family2', follow: true, who: 'A LETTER FROM HOME', art: 'stands', txt: X => `Jamie mailed you a drawing of you scoring a touchdown. It's taped inside your locker now.`,
    ch: [['KEEP IT FOREVER', X => [XE.tr(X, 2), XE.en(X, 1)]]] },
  { id: 'scout', who: 'PRO SCOUT', when: X => X.me.cls >= 2, txt: X => `A pro scout asks if you have time for dinner after practice. "Just to get to know you."`,
    ch: [['GO TO DINNER', X => [XE.flag(X, 'scout'), 'he takes notes on everything you say']], ['FOCUS ON THE SEASON', X => [XE.tr(X, 2)]]] },
  { id: 'tutor', who: 'ACADEMIC CENTER', when: X => X.C.gpa < 3.2, txt: X => `The academic center has a private tutor opening.`,
    ch: [['SIGN UP ($500)', X => X.C.cash >= 500 ? [XE.cash(X, -500), XE.gpa(X, 0.3)] : ['not enough cash']], ['NO THANKS', X => []]] },
  { id: 'benched', who: xCoach, when: X => { const g = xLastG(X); return g.length && ['D', 'F'].includes(g[g.length - 1]); }, txt: X => `After last week, ${xCoach(X)} sends you to the scout team for practice.`,
    ch: [['EXTRA FILM, NO COMPLAINTS', X => [XE.tr(X, 4), XE.en(X, -1)]], ['VENT TO A REPORTER', X => [XE.fans(X, 5), XE.tr(X, -8)]]] },
  { id: 'cover', who: 'MAGAZINE', when: X => { const g = xLastG(X); return g.length && g[g.length - 1] === 'A' && X.C.fans > 500; }, txt: X => `A college football magazine wants you on the cover after last week.`,
    ch: [['POSE FOR IT', X => [XE.fans(X, 12), XE.tr(X, -1)]], ['NOT UNTIL WE WIN SOMETHING', X => [XE.tr(X, 3)]]] },
  { id: 'prank', who: 'RIVALRY WEEK', when: X => { const o = xNextOpp(X); return o && x30Rival(X.W, X.W.user).id === o.id; }, txt: X => `A few teammates plan to paint the rival's statue at midnight. "You in?"`,
    ch: [['I\'M IN', X => rnd() < 0.3 ? [XE.sus(X), XE.tr(X, -5), 'campus police'] : [XE.fans(X, 7), XE.tr(X, -1)]], ['NOT A CHANCE', X => [XE.tr(X, 2)]]] },
  { id: 'portaldm', who: 'DIRECT MESSAGE', when: X => !x31Starter(X.C) && X.me.cls >= 1, txt: X => `A coach from another school slides into your DMs: "If you ever want to start, we'd love to have you."`,
    ch: [['REPLY', X => [XE.tr(X, -4), 'word gets back to your coach']], ['SHUT IT DOWN', X => [XE.tr(X, 4)]]] },
  { id: 'fight', who: 'PRACTICE', txt: X => `A fight breaks out between the offensive and defensive lines. You're standing right there.`,
    ch: [['BREAK IT UP', X => [XE.tr(X, 3)]], ['JUMP IN', X => rnd() < 0.35 ? [XE.sus(X), XE.tr(X, -4)] : [XE.fans(X, 2), XE.tr(X, -1)]]] },
  { id: 'senior', who: 'SENIOR DAY', once: true, when: X => X.me.cls >= 3 && X.W.phase === 'regular' && X.W.week >= 10, txt: X => `It's your last home game. They want you to say a few words to the crowd before kickoff.`,
    ch: [['GIVE A SPEECH', X => [XE.fans(X, 6), XE.tr(X, 3)]], ['JUST WAVE AND PLAY', X => [XE.tr(X, 1)]]] },
  { id: 'hshonor', who: 'HOMETOWN', once: true, when: X => X.C.fans > 1200, txt: X => `${X.C.hs.name} High is retiring your number at halftime of their game Friday.`,
    ch: [['DRIVE HOME FOR IT (-2 ENERGY)', X => [XE.fans(X, 10), XE.en(X, -2)]], ['RECORD A VIDEO', X => [XE.fans(X, 3)]]] },
  { id: 'slump', who: 'SOCIAL MEDIA', when: X => X.C.fans > 2000, txt: X => `Your follower count dipped for the first time. The NIL office says "post more."`,
    ch: [['POST EVERY DAY (-1 ENERGY)', X => [XE.fans(X, 8), XE.en(X, -1)]], ['FOOTBALL FIRST', X => [XE.tr(X, 1)]]] },
  { id: 'storm', who: 'WEATHER', txt: X => `A storm knocks out power in the dorms for two days. Practice moves indoors.`,
    ch: [['STUDY BY FLASHLIGHT', X => [XE.gpa(X, 0.08)]], ['GET EXTRA SLEEP', X => [XE.en(X, 1)]]] },
  { id: 'agentcall', who: 'A SPORTS AGENT', when: X => X.me.cls >= 2 && X.me.ovr >= 70, txt: X => `A sports agent calls your parents about "representation after the season."`,
    ch: [['TELL HIM TO WAIT', X => [XE.tr(X, 2)]], ['TAKE THE MEETING', X => [XE.flag(X, 'agent'), XE.tr(X, -2), 'you feel like a pro already']]] },
];

// ---------------------------------------------------------------------
// Career: the press room (after big games, great games and bad losses)
// ---------------------------------------------------------------------
function x37PressCard(R, kind) {
  const q = kind === 'rival' ? 'Talk about beating your rival.' : kind === 'post' ? 'What did this postseason game mean to you?' : !R.won ? 'Rough day out there. What happened?' : R.grade === 'A' ? 'That was your best game yet. What clicked?' : 'Big game against a ranked team. Thoughts?';
  return { id: 'press', who: 'PRESS ROOM', art: 'stage', txt: `A reporter from the student paper: "${q}"`, ch: ['HUMBLE', 'CONFIDENT', 'FIERY'], ctx: { won: R.won, opp: R.opp, grade: R.grade, kind } };
}
const X37_PRESS = { id: 'press', ch: [
  ['HUMBLE', X => { X.C.persona = X.C.persona || { h: 0, c: 0, f: 0 }; X.C.persona.h++; x37Head(X.C, 'humble'); return [XE.tr(X, 3)]; }],
  ['CONFIDENT', X => { X.C.persona = X.C.persona || { h: 0, c: 0, f: 0 }; X.C.persona.c++; x37Head(X.C, 'conf'); return [XE.fans(X, 6), XE.tr(X, 1)]; }],
  ['FIERY', X => { X.C.persona = X.C.persona || { h: 0, c: 0, f: 0 }; X.C.persona.f++; x37Head(X.C, 'fiery'); return [XE.fans(X, 12), XE.tr(X, -3)]; }],
] };
function x37Persona(C) {
  const P = C.persona; if (!P || P.h + P.c + P.f < 2) return '';
  return P.f > P.c && P.f > P.h ? 'FIREBRAND' : P.c > P.h ? 'SHOWMAN' : 'LEADER';
}
// the hometown paper: a headline after every game
function x37Head(C, tone) {
  const me = x31Me(), X = C.pressCtx || {}, name = `${me.fn.toUpperCase()} ${me.ln.toUpperCase()}`;
  const opts = {
    humble: [`${name}: "IT'S ALL ABOUT THE TEAM"`, `HOMETOWN STAR STAYS GROUNDED`],
    conf: [`${name}: "WE'RE JUST GETTING STARTED"`, `${name} SAYS THE BEST IS AHEAD`],
    fiery: [`${name} FIRES BACK AT ${String(X.opp || 'CRITICS').toUpperCase()}`, `${name}: "NOBODY BELIEVED IN US"`],
  }[tone];
  if (opts) x37Paper(C, pick(opts));
}
function x37Paper(C, head) { (C.paper || (C.paper = [])).unshift({ y: C.W.year, wk: C.W.phase === 'regular' ? C.W.week : C.W.phase, h: head }); C.paper = C.paper.slice(0, 8); }
function x37GameHead(C, R) {
  const me = x31Me(), n = `#${me.num} ${me.ln.toUpperCase()}`, t = x31Team();
  if (R.line === 'DID NOT PLAY') return R.won ? `${t.city.toUpperCase()} WINS; ${n} WATCHES FROM SIDELINE` : `${t.city.toUpperCase()} FALLS WITHOUT ${n}`;
  if (R.grade === 'A') return R.won ? `${n} STARS IN ${R.sc} WIN OVER ${R.opp.toUpperCase()}` : `${n} SHINES IN DEFEAT`;
  if (R.grade === 'B') return R.won ? `${n} DELIVERS AS ${t.city.toUpperCase()} WINS` : `SOLID DAY FOR ${n} IN ${R.sc} LOSS`;
  if (R.grade === 'F' || R.grade === 'D') return `TOUGH OUTING FOR ${n}`;
  return R.won ? `${t.city.toUpperCase()} TOPS ${R.opp.toUpperCase()} ${R.sc}` : `${t.city.toUpperCase()} DROPS ${R.sc} DECISION`;
}

// ---------------------------------------------------------------------
// Career: the weekly spotlight
// ---------------------------------------------------------------------
const X37_MODS = [
  { k: 'rain', n: 'RAIN GAME', d: 'Wet ball, sloppy field. Hold on to it.', wx: 'rain' },
  { k: 'snow', n: 'SNOW GAME', d: 'Snow in the forecast. Passing gets harder.', wx: 'snow', late: true },
  { k: 'wind', n: 'WINDY', d: 'Gusts up to 25 MPH. Kicks and deep balls drift.', wx: 'wind' },
  { k: 'home', n: 'HOMECOMING', d: 'The alumni are back. Spotlight goals are worth double fans.', home: true },
  { k: 'tv', n: 'NATIONAL TV', d: 'Prime time. Spotlight goals are worth double fans.', ranked: true },
  { k: 'trap', n: 'TRAP GAME', d: 'They\'re worse than you on paper. Lose and the coach will remember.', trap: true },
  { k: 'scouts', n: 'PRO SCOUTS', d: 'Scouts in the press box. A sweep raises your draft stock.', cls: 2 },
  { k: 'slump', n: 'BOUNCE BACK', d: 'Two rough games in a row. Earn a C or better to get the coach back on your side.', slump: true },
  { k: 'hot', n: 'HOT STREAK', d: 'Two A games in a row. Goals are tougher but pay double skill points.', hot: true },
];
function x37SpotKey(W) { return `${W.year}:${W.phase}:${W.week}`; }
function x37Spot(C) {
  const W = C.W, g = x30UserGame(W), me = x31Me(); if (!g || !me || C.rs) return null;
  const key = x37SpotKey(W); if (C.spot && C.spot.key === key) return C.spot;
  const opp = W.schools[g.h === W.user ? g.a : g.h], home = g.h === W.user, last = (C.season ? C.season.games : []).filter(x => x.grade !== '-').slice(-2).map(x => x.grade);
  const pool = X37_MODS.filter(m => (!m.home || home) && (!m.ranked || x30RankOf(W, opp)) && (!m.trap || x30Ovr(opp) < x30Ovr(x31Team()) - 4)
    && (!m.cls || me.cls >= m.cls) && (!m.slump || (last.length === 2 && last.every(x => x === 'D' || x === 'F'))) && (!m.hot || (last.length === 2 && last.every(x => x === 'A'))) && (!m.late || W.week >= 8 || W.phase !== 'regular'));
  const forced = pool.find(m => m.slump || m.hot);
  const mod = forced || (rnd() < 0.7 && pool.length ? pick(pool) : null);
  const starter = x31Starter(C), mult = mod && mod.hot ? 1.3 : 1;
  let goals;
  if (!starter) goals = [['grade', 'C', 'Earn a C or better in your snaps']];
  else goals = shuffle(X31_GOALS[me.pos].filter(x => x[0] !== 'win')).slice(0, 2).map(x => [x[0], typeof x[1] === 'number' ? Math.max(x[1] ? 1 : 0, Math.round(x[1] * mult)) : x[1], x[2].replace(/\d+/, d => String(Math.max(1, Math.round(+d * mult))))]);
  if (mod && mod.slump) goals = [goals[0], ['grade', 'C', 'Earn a C or better']].filter(Boolean);
  C.spot = { key, mod, goals, opp: opp.id };
  return C.spot;
}
function x37SpotMet(g, line, R) {
  if (g[0] === 'grade') return ['A', 'B', 'C'].includes(R.grade) && (g[1] !== 'B' || R.grade !== 'C');
  return x31GoalMet(g, line, R.won);
}
function x37SpotHtml(C) {
  const S = x37Spot(C); if (!S) return '';
  return `<div class="x37spot"><b class="y">WEEKLY SPOTLIGHT${S.mod ? ` · ${esc(S.mod.n)}` : ''}</b>${S.mod ? `<small>${esc(S.mod.d)}</small>` : ''}
    ${S.goals.map(g => `<div>▶ ${esc(g[2])}</div>`).join('')}<small class="muted">Each goal: +1 skill point, +1 trust and fans. Hit both for a bonus point.</small></div>`;
}

// ---------------------------------------------------------------------
// Career: fan feed and NIL
// ---------------------------------------------------------------------
const X37_HANDLES = ['gridiron_gus', 'saturdaysallday', 'coachdad55', 'pixelpigskin', 'tailgate_tina', 'thebandkid', 'section112', 'film_room_frank', 'hometownhero_fan', 'dawgpound_dee', 'bleacherbum', 'touchdowntom'];
function x37Feed(C, R, line) {
  const me = x31Me(), t = x31Team(), n = me.fn, posts = [];
  const add = s => posts.push({ h: pick(X37_HANDLES), t: s });
  if (R.line === 'DID NOT PLAY') add(`put ${n} in coach!!`);
  else if (R.grade === 'A') { add(`${n} ${me.ln} is HIM. that's the tweet`); add(`#${me.num} jerseys are sold out at the bookstore lol`); }
  else if (R.grade === 'B') add(`solid game from ${n}. ${R.won ? 'love this team' : 'not his fault'}`);
  else if (R.grade === 'D' || R.grade === 'F') { add(`${n} looked lost today. bench him`); add(`relax guys he's ${X30_CLS[me.cls] ? X30_CLS[me.cls].toLowerCase() : 'young'}, he'll figure it out`); }
  if (R.won && rnd() < 0.6) add(`${t.city} ${t.name.toLowerCase()} ${t.w}-${t.l} and nobody is talking about it`);
  if (!R.won && rnd() < 0.5) add(`fire the defensive coordinator`);
  if (C.fl && C.fl.captain && rnd() < 0.4) add(`captain ${n} doing captain things`);
  if (x37Persona(C) === 'FIREBRAND' && rnd() < 0.5) add(`${n} talks a lot for a guy who ${R.won ? 'just won' : 'just lost'}`);
  C.feed = posts.slice(0, 3).concat(C.feed || []).slice(0, 8);
}
const X37_NEWDEALS = [
  ['CORNER STORE GROCERY', 'Make an appearance after a win', (l, c) => c.won, 800],
  ['SPEEDY OIL CHANGE', 'Score a touchdown', (l, c) => x31Tds(l) > 0, 1800],
  ['RIVERSIDE BBQ', 'Earn a B or better', (l, c) => c.grade === 'A' || c.grade === 'B', 1500],
  ['FLEX FITNESS GYM', 'Make 5 tackles', (l, c) => (l.tkl || 0) >= 5, 1600],
  ['GRIP GLOVES CO', 'Make 5 catches', (l, c) => (l.rec || 0) >= 5, 2200],
  ['HIGHWAY INSURANCE', 'Win a road game', (l, c) => !c.home && c.won, 2600],
  ['CAMPUS COFFEE', 'Win a home game', (l, c) => c.home && c.won, 900],
  ['PIXEL PHONE CO', 'Earn an A game grade', (l, c) => c.grade === 'A', 5000],
  ['LOCAL BANK', 'Throw for 250 yards', (l, c) => (l.pyds || 0) >= 250, 3500],
  ['TRAIL RUNNER SHOES', 'Run for 120 yards', (l, c) => (l.rush || 0) >= 120, 3200],
  ['SACK SHACK SUBS', 'Get a sack', (l, c) => (l.sack || 0) >= 1, 2000],
  ['PICK SIX PIZZA', 'Intercept a pass', (l, c) => (l.dint || 0) >= 1, 2400],
  ['STEADY FOOT ORTHOTICS', 'Make 2 field goals', (l, c) => (l.fgm || 0) >= 2, 2000],
  ['TV SPORTS NETWORK', 'Win a rivalry or postseason game', (l, c) => (c.rival || c.post) && c.won, 6000],
];
for (const d of X37_NEWDEALS) X31_DEALS.push(d);
function x37Slots(C) { return C.fans >= 12000 ? 3 : C.fans >= 3500 ? 2 : 1; }

// ---------------------------------------------------------------------
// Career hooks
// ---------------------------------------------------------------------
function x37X() { const C = X31C; return { C, me: x31Me(), t: x31Team(), W: C.W, M8: (typeof x34Mates === 'function' ? x34Mates(C) : null) || {} }; }
// energy bonuses and penalties from events last one week
const _x37Energy = x31Energy;
x31Energy = function (C) { return Math.max(4, _x37Energy.apply(this, arguments) + (C.enB || 0)); };
const _x37Apply = x31ApplyPlan;
x31ApplyPlan = function (C) { const r = _x37Apply.apply(this, arguments); C.enB = 0; return r; };
// keep the raw stat line of the last game for the spotlight and NIL
const _x37Grade = x31GameGrade;
x31GameGrade = function (p, l) { try { if (p && p.x31me && window.X31C) X31C._line = Object.assign({}, l); } catch (e) { } return _x37Grade.apply(this, arguments); };
// the weekly spotlight sets the weather for live games
const _x37Start = startMatch;
startMatch = function (opts) {
  try {
    const C = window.X31C;
    if (opts && opts.x30 && X30UI.mode === 'career' && C && C.spot && C.spot.mod && C.spot.mod.wx && C.spot.key === x37SpotKey(C.W) && C.stage === 'college')
      opts.weather = { k: C.spot.mod.wx, wind: C.spot.mod.wx === 'wind' ? rint(18, 25) : rint(4, 12), dir: rnd() < 0.5 ? 1 : -1 };
  } catch (e) { }
  return _x37Start.apply(this, arguments);
};
const _x37Play = x31PlayWeek;
x31PlayWeek = function (mode) {
  try {
    const C = X31C, W = C.W, g = x30UserGame(W);
    C._line = null;
    if (g) {
      const opp = W.schools[g.h === W.user ? g.a : g.h];
      x37Spot(C);
      C._ctx = { home: g.h === W.user, rival: x30Rival(W, W.user).id === opp.id, post: W.phase !== 'regular', ranked: x30RankOf(W, opp), spotKey: x37SpotKey(W) };
    } else C._ctx = null;
  } catch (e) { console.warn(e); }
  return _x37Play.apply(this, arguments);
};
const _x37After = x31AfterWeek;
x31AfterWeek = function () {
  const C = X31C;
  try {
    const R = C.lastRecap, W = C.W, X = x37X(), ctx = C._ctx || {};
    if (R && C.stage === 'college') {
      C.wk = (C.wk || 0) + 1;
      const line = C._line || {}, played = R.line !== 'DID NOT PLAY';
      // spotlight
      const S = C.spot;
      if (S && S.key === ctx.spotKey && played) {
        let met = 0; const dbl = S.mod && (S.mod.k === 'home' || S.mod.k === 'tv'), hot = S.mod && S.mod.k === 'hot';
        for (const gl of S.goals) if (x37SpotMet(gl, line, R)) { met++; C.sp += hot ? 2 : 1; R.sp += hot ? 2 : 1; C.trust = clamp(C.trust + 1, 0, 100); C.fans += Math.round((40 + C.fans * 0.01) * (dbl ? 2 : 1)); }
        if (met === S.goals.length && met) { C.sp++; R.sp++; if (S.mod && S.mod.k === 'scouts') C.draftBuzz = (C.draftBuzz || 0) + 1; }
        if (S.mod && S.mod.k === 'slump' && met) C.trust = clamp(C.trust + 4, 0, 100);
        if (S.mod && S.mod.k === 'trap' && !R.won) C.trust = clamp(C.trust - 4, 0, 100);
        R.notes.push(`SPOTLIGHT: ${met}/${S.goals.length} goals${met === S.goals.length && met ? ' (SWEEP! +1 bonus point)' : ''}`);
        C.spot = null;
      }
      // extra NIL deals
      const slots = x37Slots(C);
      C.deals2 = (C.deals2 || []).slice(0, Math.max(0, slots - 1));
      const c2 = { home: ctx.home, won: R.won, grade: R.grade, rival: ctx.rival, post: ctx.post };
      for (const d of C.deals2.slice()) { const D = X31_DEALS[d.i]; if (played && D && D[2](line, c2)) { const pay = D[3] * (C.trait === 'home' ? 1.5 : 1); C.cash += pay; R.notes.push(`NIL: ${D[0]} paid $${pay.toLocaleString()}`); C.deals2 = C.deals2.filter(x => x !== d); } }
      if (C.deals2.length < slots - 1 && rnd() < 0.4) { const used = [C.deal && C.deal.i].concat(C.deals2.map(x => x.i)); const free = X31_DEALS.map((_, i) => i).filter(i => !used.includes(i)); if (free.length) C.deals2.push({ i: pick(free) }); }
      // the paper and the fans
      x37Paper(C, x37GameHead(C, R));
      x37Feed(C, R, line);
      // press room after big games, standout games and ugly losses; otherwise maybe a deck card
      if (!C.ev && W.phase !== 'done') {
        const kind = ctx.rival ? 'rival' : ctx.post ? 'post' : ctx.ranked ? 'ranked' : '';
        const lastPress = C.evLog && C.evLog[0] && C.evLog[0].who === 'PRESS ROOM' && C.evLog[0].wk >= C.wk - 2;
        const big = kind === 'rival' || kind === 'post', notable = kind || R.grade === 'A' || (!R.won && (R.grade === 'D' || R.grade === 'F'));
        if (played && notable && (big || !lastPress) && rnd() < (big ? 0.8 : 0.4)) { C.pressCtx = { opp: R.opp }; C.ev = x37PressCard(R, kind); }
        else if (rnd() < 0.6) { const c = x37Pick(X37_CAREER, X, C); if (c) C.ev = x37Make(c, X, C); }
      }
    }
  } catch (e) { console.warn(e); }
  return _x37After.apply(this, arguments);
};
const _x37Week = x31WeekHtml;
x31WeekHtml = function (C) {
  let h = _x37Week.apply(this, arguments);
  if (C.review || C.stage !== 'college') return h;
  try {
    // the pending decision goes on top; the spotlight joins the game card
    const ev = C.ev ? x37EvHtml(C.ev, 'x37Ev', { hs: x31Team(), p: x31Me() }) : '';
    if (x30UserGame(C.W)) h = h.replace('<div class="x30stakes">', x37SpotHtml(C) + '<div class="x30stakes">');
    // more NIL deal slots
    const slots = x37Slots(C), extra = (C.deals2 || []).map(d => X31_DEALS[d.i]).filter(Boolean);
    const dealHtml = extra.map(D => `<p><b>${esc(D[0])}</b> NIL offer: ${esc(D[1])} → <b class="y">$${D[3].toLocaleString()}</b></p>`).join('') + `<p class="small muted">DEAL SLOTS: ${slots} (more at 3,500 and 12,000 fans)</p>`;
    h = h.replace('<p>CASH <b>', dealHtml + '<p>CASH <b>');
    const P = C.paper || [], F = C.feed || [], per = x37Persona(C);
    const tail = `<div class="homegrid"><div class="panel"><h3>${esc(x31Paper(C))}</h3>${P.length ? P.slice(0, 4).map((x, i) => `<div class="${i ? 'small muted' : 'y'} x37head">${esc(x.h)}</div>`).join('') : '<p class="muted small">No headlines yet.</p>'}${per ? `<p class="small">PRESS REPUTATION: <b>${per}</b></p>` : ''}</div>
      <div class="panel"><h3>FAN FEED</h3>${F.length ? F.slice(0, 5).map(x => `<div class="small x37post"><b>@${esc(x.h)}</b> ${esc(x.t)}</div>`).join('') : '<p class="muted small">Quiet so far.</p>'}</div></div>`;
    return ev + h + tail;
  } catch (e) { console.warn(e); return h; }
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x37Ev"], [data-act="x31Play"], [data-act="x30Play"]'); if (!b) return;
  const C = window.X31C;
  if (b.dataset.act === 'x37Ev') {
    ev.stopPropagation(); ev.preventDefault();
    if (!C || !C.ev) return;
    try { SFX.init(); SFX.click(); } catch (e) { }
    const X = x37X(), P = C.ev, deck = P.id === 'press' ? [X37_PRESS] : X37_CAREER;
    const r = x37Resolve(deck, X, C, +b.dataset.i);
    x31Save(); x31Render();
    if (r) toast(`${r.pick}${r.res.length ? ': ' + r.res.join(' · ') : ''}`);
    return;
  }
  if (b.dataset.act === 'x31Play' && X30UI.mode === 'career' && C && C.ev) { ev.stopPropagation(); ev.preventDefault(); toast('Make this week\'s decision first (top of the page).', true); window.scrollTo(0, 0); }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x37evrow{display:flex;gap:10px;align-items:flex-start}.x37evart{position:relative;flex:0 0 180px;height:72px;border:2px solid #fff;overflow:hidden;background:#0c0820}
  .x37ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.x37spot{border:2px dashed #ffd000;padding:6px 8px;margin:6px 0;font-size:9px;line-height:1.7;display:flex;flex-direction:column;gap:2px}
  .x37post{border-bottom:1px dotted #3a3a5a;padding:3px 0}.x37post b{color:#3cbcfc}.x37head{font-size:9px;line-height:1.6;margin-bottom:4px}
  @media (max-width:600px){.x37evrow{flex-direction:column}.x37evart{flex-basis:auto;width:100%}}`;
  document.head.appendChild(st);
})();
