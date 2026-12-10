// =====================================================================
// college26: the 2026 college world (v1.01)
// 32 real programs with mascots of their own, rivals paired (0-1, 2-3, ...),
// 4 conferences of 8. Each school starts with lookalike versions of its
// best-known 2026 players and its head coach; the rest is generated.
// Only NEW College and Career games use this: saves keep their own schools.
// Entry: "POS OVR CLASS First Last"; DE = an edge rusher.
// =====================================================================
'use strict';

// [school, mascot, abbr, color 1, color 2, region, prestige]
const X54_SCHOOLS = [
  ['Miami', 'Cyclones', 'MIA', '#f47321', '#005030', 'SE', 4], ['Florida State', 'Spears', 'FSU', '#782f40', '#ceb888', 'SE', 3],
  ['Clemson', 'Paws', 'CLEM', '#f56600', '#522d80', 'SE', 4], ['South Carolina', 'Roosters', 'SCAR', '#73000a', '#1b1b1b', 'SE', 3],
  ['Georgia', 'Hounds', 'UGA', '#ba0c2f', '#1b1b1b', 'SE', 5], ['Florida', 'Crocs', 'UF', '#0021a5', '#fa4616', 'SE', 3],
  ['Tennessee', 'Riflemen', 'TENN', '#ff8200', '#f4f0e6', 'SE', 4], ['Vanderbilt', 'Admirals', 'VAN', '#1b1b1b', '#cfae70', 'SE', 2],
  ['Ohio State', 'Stags', 'OSU', '#bb0000', '#a7b1b7', 'MW', 5], ['Michigan', 'Wolves', 'MICH', '#00274c', '#ffcb05', 'MW', 5],
  ['Notre Dame', 'Shamrocks', 'ND', '#0c2340', '#c99700', 'MW', 5], ['Penn State', 'Mountain Cats', 'PSU', '#041e42', '#e8e8e8', 'NE', 4],
  ['Indiana', 'Crimson', 'IND', '#990000', '#eeedeb', 'MW', 4], ['Purdue', 'Engineers', 'PUR', '#1b1b1b', '#cfb991', 'MW', 1],
  ['Iowa', 'Plainsmen', 'IOWA', '#1b1b1b', '#ffcd00', 'MW', 3], ['Nebraska', 'Harvesters', 'NEB', '#e41c38', '#f5f1e7', 'PL', 3],
  ['Oregon', 'Otters', 'ORE', '#154733', '#fee123', 'PAC', 5], ['Washington', 'Rain', 'UW', '#4b2e83', '#b7a57a', 'PAC', 3],
  ['USC', 'Legion', 'USC', '#990000', '#ffc72c', 'PAC', 4], ['UCLA', 'Grizzlies', 'UCLA', '#2d68c4', '#f2a900', 'PAC', 2],
  ['Utah', 'Redtails', 'UTAH', '#cc0000', '#e8e8e8', 'MTN', 3], ['BYU', 'Peaks', 'BYU', '#002e5d', '#e8e8e8', 'MTN', 3],
  ['Arizona State', 'Flames', 'ASU', '#8c1d40', '#ffc627', 'MTN', 2], ['Arizona', 'Scorpions', 'ARIZ', '#003366', '#cc0033', 'MTN', 1],
  ['Alabama', 'Thunder', 'BAMA', '#9e1b32', '#e8e8e8', 'GULF', 5], ['Auburn', 'Talons', 'AUB', '#0c2340', '#e87722', 'GULF', 3],
  ['LSU', 'Bayou Cats', 'LSU', '#461d7c', '#fdd023', 'GULF', 4], ['Ole Miss', 'Grove', 'MISS', '#ce1126', '#14213d', 'GULF', 4],
  ['Texas', 'Steers', 'TEX', '#bf5700', '#e8e8e8', 'PL', 5], ['Texas A&M', 'Cadets', 'TAMU', '#500000', '#e8e8e8', 'PL', 4],
  ['Oklahoma', 'Settlers', 'OU', '#841617', '#fdf9d8', 'PL', 4], ['Texas Tech', 'Riders', 'TTU', '#cc0000', '#1b1b1b', 'PL', 3],
];

// head coaches, by school abbr
const X54_HC = {
  MIA: 'Mario Cristoball', FSU: 'Mike Norvel', CLEM: 'Dabo Swiney', SCAR: 'Shane Beemer', UGA: 'Kirby Smartt', UF: 'Jon Sumral',
  TENN: 'Josh Heupal', VAN: 'Clark Leah', OSU: 'Ryan Daye', MICH: 'Kyle Whittinghem', ND: 'Marcus Freemen', PSU: 'Matt Campbel',
  IND: 'Curt Cignety', PUR: 'Barry Odum', IOWA: 'Kirk Ferentz', NEB: 'Matt Rhul', ORE: 'Dan Lannin', UW: 'Jedd Fisk',
  USC: 'Lincoln Riely', UCLA: 'Bob Chesny', UTAH: 'Morgan Scaley', BYU: 'Kalani Sitaki', ASU: 'Kenny Dillinghem', ARIZ: 'Brent Brenan',
  BAMA: 'Kalen DeBore', AUB: 'Alex Golesch', LSU: 'Lane Kiffen', MISS: 'Pete Goldin', TEX: 'Steve Sarkisien', TAMU: 'Mike Elkoe',
  OU: 'Brent Venabels', TTU: 'Joey McGwire',
};

const X54_ROSTERS = {
  MIA: 'QB 72 SO Emory Willams;RB 76 SR Mark Fletchr;WR 84 SO Malachi Tony;WR 72 JR Joshisa Trayder;OL 78 SR Markel Bel;OL 74 JR Anez Cooper;DL 76 SR Ahmad Moten;DE 76 SO Marquise Lightfut;LB 72 JR Raul Aguire;CB 76 JR OJ Frederik;S 74 SO Zechariah Poiser',
  FSU: 'QB 70 SO Kevin Sperri;RB 74 SR Gavin Sawchuck;WR 78 SR Duce Robinsonn;WR 70 SO Micahi Danzy;OL 72 SR Jeremiah Byers;DE 74 SO Jayden Dentt;DL 72 JR Darrell Jackson;LB 70 JR Blake Nicholls;CB 72 SR Earl Littel;S 70 JR KJ Kirkland',
  CLEM: 'QB 76 SO Christopher Vizzena;RB 76 JR Gideon Davidsen;WR 80 SR Bryant Wesco;WR 76 JR TJ Mooree;TE 72 SR Olsen Pattersen;OL 80 SR Blake Millar;DE 84 JR TJ Parkar;DL 82 JR Peter Woodz;LB 74 SO Sammy Brownn;CB 76 JR Avieon Terell;S 72 JR Khalil Barns',
  SCAR: 'QB 86 SR LaNorris Sellars;RB 72 SO Oscar Adaway;WR 76 JR Nyck Haris;OL 74 SR Trovon Baugh;DE 86 SR Dylan Steward;DL 76 JR Nick Barret;LB 74 SR Jalon Kilgour;CB 74 JR Brandon Cisce;S 72 SO Jalen Kenedy',
  UGA: 'QB 80 SR Gunner Stocktun;RB 78 SR Nate Frazer;RB 76 JR Chauncey Bowins;WR 76 SO Talyn Tayler;TE 74 SR Lawson Lukas;OL 82 SR Monroe Freelin;OL 80 JR Earnest Grene;DE 84 SR Gabe Harrise;DL 80 JR Christen Millar;LB 84 JR Raylen Willson;LB 80 SR CJ Allan;CB 80 SR Daylen Everrette;S 82 JR KJ Bolden',
  UF: 'QB 76 JR DJ Lagway;RB 76 SR Jadan Bakor;WR 78 SO Vernell Brownn;WR 72 SO Dallas Wilsun;OL 74 SR Austin Barbor;DE 76 JR Jordan Hil;DL 74 SR Caleb Banx;LB 72 SO Myles Grahem;CB 74 SR Ja\'Keem Jackson;S 72 SO Bryce Thornten',
  TENN: 'QB 76 JR George MacIntire;RB 78 SR DeSean Bishup;WR 76 JR Mike Matthewz;WR 74 SR Chris Brazill;OL 78 SR Lance Heard;DE 80 SR Joshua Josephs;DL 76 JR Bryson Eason;LB 74 JR Arion Carter;CB 74 SO Kebron Jakson;S 72 SR Edrees Faruq',
  VAN: 'QB 78 SO Blaze Berlowitz;RB 74 SR Makhilyn Yung;WR 72 SR Junior Shermen;TE 80 SR Eli Stowas;OL 72 SR Bryce Henning;DE 76 SR Miles Capers;LB 74 SR Bryan Longwel;CB 72 JR Martel Hight;S 72 SR Randon Fontanete',
  OSU: 'QB 86 SO Julian Sayen;RB 78 SO Bo Jacksen;WR 92 JR Jeremiah Smyth;WR 80 SR Brandon Iniss;WR 74 SO Mylan Grahm;OL 80 JR Luke Montgomeri;OL 78 SR Austin Sierveld;DE 80 JR Kenyatta Jaxson;DL 76 SO Eddrick Houstin;LB 78 JR Payton Pierse;CB 82 JR Jermaine Mathewz;S 80 SO Malik Bryent',
  MICH: 'QB 82 SO Bryce Underwod;RB 82 SR Jordan Marshal;RB 74 SO Justice Hayns;WR 72 SO Andrew Marshe;TE 72 SR Hogan Hansen;OL 78 SR Andrew Gentri;DE 78 SO Cameron Brant;DL 76 JR Enow Etta;LB 76 JR Cole Sulivan;CB 78 SR Zeke Bery;S 76 JR Brandyn Hilman',
  ND: 'QB 84 JR CJ Carr;RB 90 JR Jeremiyah Love;RB 76 SR Jadarian Pryce;WR 78 SR Jordan Faisonn;WR 74 JR Jaden Grenathan;TE 76 SR Eli Raridonn;OL 82 SR Anthonie Knap;OL 80 SR Billy Schraeder;DE 80 SR Boubacar Traore;DL 78 JR Gabriel Rubyo;LB 78 SR Drayk Bowen;CB 84 SR Leonard Moor;S 76 JR Adon Shuler',
  PSU: 'QB 72 SO Ethan Grunkmayer;RB 74 SO Quinton Martn;WR 74 SR Trebor Pena;TE 72 SR Luke Reinolds;OL 80 SR Olaivavega Ioane;OL 76 SR JB Nelsen;DE 78 SR Dani Dennis-Sutten;DL 76 JR Zane Durrant;LB 76 SR Tony Rojes;CB 76 JR Zion Tracey;S 76 SR King Mack',
  IND: 'QB 92 SR Fernando Mendosa;RB 78 SR Roman Hempill;WR 82 SR Elijah Sarat;WR 78 JR Charlie Bekker;OL 80 SR Carter Smyth;OL 76 SR Pat Coogen;DE 80 SR Mikail Kamera;DL 76 SR Hosea Wheelar;LB 80 SR Aiden Fisshe;CB 84 SR D\'Angelo Ponds;S 76 SR Amare Ferrel',
  PUR: 'QB 68 JR Ryan Browne;RB 70 SR Devin Mockubee;WR 70 SR Michael Jakson;OL 68 SR Joshua Ferrel;DE 70 JR Will Heldt;LB 68 SR Kydran Jenkens;CB 68 SR Tarrion Grant;S 68 SO Myles Ensley',
  IOWA: 'QB 74 SR Mark Gronawski;RB 76 SR Kamari Moultree;WR 70 SR Reece Vanderzee;TE 74 SR DJ Vonnahm;OL 80 SR Gennings Dunkar;OL 76 SR Beau Stephans;DE 76 SR Ethan Hurkette;DL 74 SR Aaron Grahm;LB 74 SR Karson Sharrar;CB 76 SR TJ Hal;S 74 SR Xavier Nwankpah',
  NEB: 'QB 80 JR Dylan Raiola;RB 74 SR Emmett Johnsen;WR 72 SR Dane Kees;WR 72 JR Jacory Barney;OL 72 SR Gunnar Gottula;DE 76 SR Williams Nwanuiwu;DL 74 SR Ty Robinsen;LB 74 SR Vincent Shavvers;CB 76 SR Andrew Hils;S 72 SO Rex Lehmen',
  ORE: 'QB 88 JR Dante Moor;RB 80 SO Dierre Hil;RB 76 SR Noah Whittingtun;WR 82 SO Dakorien Moor;WR 76 JR Evan Stuart;TE 76 SO Kenyon Sades;OL 84 SR Iapani Laloulu;OL 78 SO Fox Crade;DE 82 SR Matayo Uiagaleli;DL 80 JR A\'Mauri Washingtin;LB 78 SR Bryce Boettchar;CB 82 SO Brandon Finny;S 80 JR Dillon Thieneman',
  UW: 'QB 82 JR Demond Willams;RB 74 SR Jonah Coleaman;WR 80 JR Denzel Boston;WR 72 SR Omari Evens;OL 76 SR Drew Azzopardy;DE 76 SR Zach Durfey;DL 74 JR Anterio Thomson;LB 74 SR Taariq Al-Uqdah;CB 76 SR Tacario Daviss;S 74 SR Makell Esteen',
  USC: 'QB 82 SR Jayden Maiava;RB 78 SR King Millar;WR 84 JR Makai Lemon;WR 78 SR Ja\'Kobi Lane;TE 72 SR Lake McRee;OL 80 SR Elijah Paige;DE 78 SR Kameryn Crawforde;DL 76 SR Gavin Meyar;LB 74 SR Eric Gentri;CB 74 SO Marcelles Willams;S 76 SR Kamari Ramsay',
  UCLA: 'QB 74 SO Nico Iamaleava;RB 70 SR Jalen Berger;WR 72 SR Kwazi Gilmer;OL 70 SR Courtland Fords;DE 72 SR Kain Medrano;LB 72 SR Isaiah Chisum;CB 70 SR Kaylin Dees;S 70 SR Robert Stafford',
  UTAH: 'QB 82 JR Devon Dampiere;RB 76 SR Wayshawn Parkar;WR 72 SR Creed Whittemoore;OL 82 SR Spencer Fanno;OL 78 SR Caleb Lomu;DE 78 SR John Henri Daley;DL 74 SR Jonah Lea;LB 74 SR Lander Barten;CB 76 SR Smith Snowdon;S 74 SR Tao Johnsen',
  BYU: 'QB 80 SO Bear Bachmeyer;RB 80 SR LJ Martn;WR 76 SR Chase Robertsen;WR 74 SR Parker Kingstone;OL 76 SR Bruce Mitchel;DE 76 SR Tyler Batye;LB 78 SR Jack Kelley;CB 74 SR Evan Johnsun;S 74 SR Faletau Satuala',
  ASU: 'QB 78 SR Sam Levitt;RB 72 SO Kanye Udoh;WR 74 SR Jordyn Tysen;OL 72 SR Max Igaa;DE 74 SR Clayton Smyth;LB 74 SR Keyshaun Elliot;CB 72 SR Javan Robinsen;S 72 SR Xavion Alfordd',
  ARIZ: 'QB 74 SR Noah Fifita;RB 68 SR Ismail Mahdy;WR 72 SR Kris Hutsen;OL 68 SR Raymond Pulido;DE 70 SR Tre Smyth;LB 70 SR Max Harrisson;CB 70 SR Treydan Stukes;S 68 SR Dalton Johnsun',
  BAMA: 'QB 78 JR Ty Simpsen;RB 76 JR Daniel Hil;WR 82 JR Ryan Williamz;WR 76 SR Germie Bernhard;TE 72 SR Josh Cuevaz;OL 82 SR Kadyn Proktor;OL 80 JR Jaeden Robertz;DE 80 JR LT Overtun;DL 78 JR James Smyth;LB 80 SR Deontae Lawsen;CB 80 SO Zabien Brownn;S 78 SR Bray Hubbart',
  AUB: 'QB 72 SO Deuce Knite;RB 74 SR Jeremiah Cobbs;WR 76 SR Cam Coleman;WR 72 SR Malcolm Simons;OL 74 SR Dillon Wadey;DE 82 SR Keldric Faulke;DL 74 SR Jalen McLeoud;LB 74 SR Robert Woodyerd;CB 74 SR Kayin Lee;S 72 SR Taye Seymor',
  LSU: 'QB 78 SR Garrett Nussmeyer;RB 74 SO Harlem Diggz;WR 78 SR Aaron Andersen;WR 74 JR Barion Browne;OL 78 SR Weston Davies;DE 76 SR Patrick Payten;DL 76 JR Dominick McKinlay;LB 78 SR Whit Weeks;CB 82 SR Mansoor Delane;S 74 JR Dashawn Spencr',
  MISS: 'QB 82 SR Trinidad Chambless;RB 80 SR Kewan Lacey;WR 76 SR Harrison Wallice;WR 74 SR Deuce Alexandar;OL 76 SR Diego Pounds;DE 78 SR Suntarine Pery;DL 76 SR Zxavian Harrisun;LB 74 SR TJ Dottery;CB 76 SR Jaylon Mason;S 74 SR Wydett Willams',
  TEX: 'QB 88 JR Arch Mannin;RB 74 SO CJ Baxtor;RB 74 SR Quintrevion Wislsey;WR 78 JR Ryan Wingoe;WR 76 SR DeAndre Moor;OL 78 SR Brandon Bakor;OL 76 JR Trevor Goosby;DE 88 SR Colin Simons;DL 76 JR Maraad Watsen;LB 80 SR Anthony Hil;CB 80 SR Malik Muhamad;S 78 SR Michael Tayler',
  TAMU: 'QB 84 JR Marcel Reid;RB 74 SR Le\'Veon Mosse;WR 82 JR KC Concepcion;WR 76 SR Mario Craver;OL 80 SR Trey Zuhn;OL 76 SR Ar\'Maj Reid;DE 88 JR Cashius Howel;DL 76 SR Albert Regiss;LB 76 SR Taurean Yorke;CB 76 SR Will Lee;S 74 SR Dalton Brookes',
  OU: 'QB 82 SR John Mateer;RB 72 SO Tory Blaylok;WR 74 SR Deion Burkes;WR 74 JR Isaiah Siplin;OL 76 SR Febechi Nwaiwu;DE 86 SR R Mason Tomas;DL 76 SR Gracen Halten;LB 76 SR Kobie McKinzy;CB 74 SR Gentry Willams;S 74 SR Robert Spearz-Jennings',
  TTU: 'QB 80 SR Behren Morten;RB 74 SR Cameron Dickie;WR 78 SR Caleb Douglass;WR 74 SR Reggie Virgill;OL 76 SR Howard Sampsen;DE 86 SR David Bailee;DE 82 SR Romello Height;DL 78 SR Lee Hunterr;LB 80 SR Jacob Rodrigez;CB 74 SR Brice Pollack;S 72 SR Cole Wisnieski',
};
