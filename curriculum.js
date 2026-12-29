// 30-day curriculum. Task types:
// puzzle {theme,n} | opening {id} | endgame {id} | game {level,color,tc,from?} | rush {min,target}
window.CURRICULUM = [
// ===== WEEK 1: THE TACTICS ENGINE =====
{day:1, week:1, title:"Piece Values & Hanging Pieces",
 lesson:`Welcome to camp. Day one starts with what separates strong players from average ones: they almost never give pieces away, and they never miss a free piece.

Basic values: pawn 1, knight 3, bishop 3, rook 5, queen 9. The king is priceless. These numbers are a compass, not a law; the position can change them, but without a concrete reason, don't trade a high-value piece for a lower one.

The grandmaster habit before EVERY move, the "safety scan":
1) What did my opponent just do? What does that move attack now?
2) Which of my pieces are unprotected?
3) Which of my opponent's pieces are unprotected?

In this app the coach flags hanging pieces after every move. Today's goal: zero one-move blunders in your game.`,
 tasks:[{t:"puzzle",theme:"hanging",n:8},{t:"game",level:1,color:"w",tc:"15+10"}]},
{day:2, week:1, title:"The Fork",
 lesson:`A fork is one piece attacking two targets at once. Your opponent can save only one.

The knight is the king of forks: its jumps can't be blocked, and higher-value pieces can't strike back at it from close range. The classic pattern is a knight check that also hits the queen or a rook (the "family fork").

How to find forks:
• Look for two unprotected enemy pieces, or the king plus a valuable piece.
• Ask: which square attacks both at once? Can my piece get there safely?
• Sometimes you need a preparatory move (a check or a sacrifice) to force an enemy piece onto the forking square.

Queens and pawns fork too. Pawn forks (one pawn hitting two pieces) are often missed by club players.`,
 tasks:[{t:"puzzle",theme:"fork",n:8},{t:"puzzle",theme:"any",n:4}]},
{day:3, week:1, title:"Pins & Skewers",
 lesson:`Pin: an enemy piece can't (or shouldn't) move because it would expose a more valuable piece behind it.
• Absolute pin: the king is behind it. The piece legally cannot move.
• Relative pin: a queen or rook is behind it. It can move, but at a cost.

Golden rule: attack the pinned piece! A pinned piece is a fake defender. Add attackers (for example push a pawn at it) and your opponent often loses material.

A skewer is the reverse of a pin: the valuable piece in front is forced aside, and the piece behind it falls.

Only long-range pieces (bishops, rooks, queens) can pin and skewer. Watch the lines and diagonals that connect the enemy king and queen.`,
 tasks:[{t:"puzzle",theme:"pin",n:6},{t:"puzzle",theme:"any",n:6}]},
{day:4, week:1, title:"Discovered Attacks",
 lesson:`A discovered attack happens when one piece moves and opens the line of a long-range piece behind it. The result: two threats in one move, from the piece that moved and from the piece it uncovered.

The deadliest versions are the discovered check and the double check (two pieces giving check at once). In a double check the king MUST move; blocking or capturing isn't enough.

Mental drill: whenever one of your pieces stands between your long-range piece and an enemy piece, ask, "If this piece moves with a threat, what happens?"

On defence: watch for enemy batteries (a bishop, queen or rook lined up behind another piece) aimed at your king.`,
 tasks:[{t:"puzzle",theme:"discovered",n:5},{t:"puzzle",theme:"any",n:7},{t:"game",level:2,color:"b",tc:"15+10"}]},
{day:5, week:1, title:"Mate-in-One Patterns",
 lesson:`Strong players don't find mates by calculating; they find them by RECOGNISING PATTERNS.

Must-know patterns:
• Back-rank mate: a rook or queen lands on the first rank while the king is boxed in by its own pawns. Prevention: make luft (h3/h6).
• Anastasia's mate, the Arabian mate (rook + knight), and the queen "kiss" mate supported by another piece next to the king.
• Smothered mate: a knight mates a king surrounded by its own pieces.

Method: always check ALL checks first (Checks, Captures, Threats: CCT). Checks are the most forcing moves; they leave the opponent the fewest choices.

Today: solve the mate puzzles as fast as you can. Watch the seconds; aim for under 15 seconds per puzzle.`,
 tasks:[{t:"puzzle",theme:"mate1",n:10},{t:"rush",min:3,target:8}]},
{day:6, week:1, title:"Mating Combinations in 2–3",
 lesson:`Multi-move mating combinations usually start with an "impossible" move: a queen sacrifice, a rook on a guarded square, or a check that gives away a piece.

How to think:
1) Picture the enemy king. Which squares are its escape routes?
2) Which mating pattern is almost there? Which piece is in the way?
3) Which forcing move (check, capture) removes the obstacle or lures the king into the net?

Calculate to the end: every reply your opponent has. Grandmasters don't "hope"; they prove.

Tip: when you find a sacrifice, look for your opponent's best answer, not the answer you want.`,
 tasks:[{t:"puzzle",theme:"mate2",n:6},{t:"puzzle",theme:"backrank",n:4}]},
{day:7, week:1, title:"Week 1 Exam: Mixed Tactics",
 lesson:`Assessment day. In a real game nobody tells you "there's a fork here". You have to suspect it yourself.

Signs a position contains a tactic:
• The enemy king is unsafe or the back rank is weak.
• Enemy pieces are unprotected (loose pieces drop off).
• Enemy pieces stand on the same line or diagonal.
• An enemy piece is overloaded (one piece guarding two things).

Play a Puzzle Rush and then a full game against the coach. Afterwards, read the coach's report: how many blunders? Where did you lose your advantage?`,
 tasks:[{t:"rush",min:5,target:15},{t:"game",level:2,color:"w",tc:"10+5"}]},
// ===== WEEK 2: OPENINGS & PRINCIPLES =====
{day:8, week:2, title:"A Grandmaster's Opening Principles",
 lesson:`Memorisation without understanding collapses by move 8. These principles keep you right when your opponent leaves "the book":

1) Control the centre (e4, d4, e5, d5) with pawns and pieces.
2) Develop the minor pieces (knights, bishops) toward the centre; knights before bishops is often more flexible.
3) Castle early; a king in the centre is a target.
4) Don't move the same piece twice without a reason.
5) Don't bring the queen out too early; it gets chased with tempo.
6) Connect the rooks, then put them on open or half-open files.

Ask on every opening move: "Does this develop a piece, fight for the centre, or make my king safe?" If none of the three, be suspicious of your move.`,
 tasks:[{t:"opening",id:"italian"},{t:"game",level:2,color:"w",tc:"15+10",from:"italian"}]},
{day:9, week:2, title:"White Repertoire: 1.e4 Ruy Lopez",
 lesson:`World champions have played the Ruy Lopez for more than a century. The idea is simple but deep: Bb5 pressures the c6 knight that defends the e5 pawn.

Typical White plans:
• c3 + d4 to build the ideal pawn centre.
• The knight manoeuvre Nb1–d2–f1–g3 toward the kingside.
• h3 to stop ...Bg4.

Black's plans: ...b5 to chase the bishop, ...Na5 to trade the b3 bishop, ...c5 to hit d4.

Learn the line until you can play it without mistakes, then play the simulation from its final position against the coach to feel the middlegame plans.`,
 tasks:[{t:"opening",id:"ruy"},{t:"game",level:3,color:"w",tc:"15+10",from:"ruy"}]},
{day:10, week:2, title:"White Repertoire: 1.d4 Queen's Gambit",
 lesson:`The Queen's Gambit is a positional opening. c4 isn't a real sacrifice; if Black takes, White usually wins the pawn back.

Key strategy:
• Pressure on the c-file (rook to c1).
• The minority attack: White's a- and b-pawns advance (b4–b5) to create a weakness on c6.
• Bg5 pins the f6 knight that defends d5.

Black, defending solidly (QGD), looks to free the position with ...c5 or ...e5. Your job: prevent or punish that freeing break.`,
 tasks:[{t:"opening",id:"qgd"},{t:"puzzle",theme:"any",n:8}]},
{day:11, week:2, title:"The London System: A Practical Weapon",
 lesson:`The London is a "system": nearly the same setup against anything Black plays. It saves study time and gets you quickly into middlegames you know.

Setup: d4, Bf4, e3, Nf3, c3, Nbd2, Bd3, castle. Typical attack: Ne5, Qf3 or Qh5, sometimes g4–g5.

The London's weakness: it can be passive. Against ...c5 and ...Qb6 (hitting b2) you must know the right answer (Qb3, or Qc2/Nbd2 depending on the position).

After learning the line, play a 5-minute blitz simulation from the London position to train speed.`,
 tasks:[{t:"opening",id:"london"},{t:"game",level:3,color:"w",tc:"5+3",from:"london"}]},
{day:12, week:2, title:"Black Repertoire: Caro-Kann",
 lesson:`As Black against 1.e4 you need a defence that is solid yet still gives winning chances. The Caro-Kann gives you that.

Principles:
• ...c6 and ...d5: challenge the centre without locking in the c8 bishop.
• The c8 bishop comes out to f5/g4 BEFORE ...e6.
• Black's pawn structure is very healthy; Black is often better in the endgame.

Danger: White can attack with h4–h5 to hunt the bishop. The line you learn today shows how to handle it.`,
 tasks:[{t:"opening",id:"carokann"},{t:"game",level:3,color:"b",tc:"15+10",from:"carokann"}]},
{day:13, week:2, title:"Black Repertoire: Sicilian Najdorf",
 lesson:`The Najdorf was the weapon of Fischer and Kasparov. If you want to play to WIN with Black, this is the opening.

Hallmark: an asymmetrical position. White usually attacks on the kingside; Black counterattacks on the queenside and along the c-file.

Key concepts:
• ...a6 controls b5 and prepares ...b5.
• The d5 square is Black's hole after ...e5; White will try to plant a knight there.
• The exchange sacrifice ...Rxc3 is a classic counterattacking theme.

This is a sharp opening: calculation matters more than memory.`,
 tasks:[{t:"opening",id:"najdorf"},{t:"opening",id:"twoknights"}]},
{day:14, week:2, title:"Week 2 Exam: Defending 1.d4 & Blitz",
 lesson:`Complete your Black repertoire against 1.d4 with the Slav (solid) or the King's Indian (sharp). Pick one as your main weapon.

Then test your speed: 3+2 blitz against the coach. In blitz you recognise patterns faster than you calculate. That's why last week's tactics matter.

Grandmaster blitz rules:
• Spend time at critical moments (exchanges, sacrifices), not on obvious moves.
• Never drop below 20 seconds without a plan.
• A safe, good move beats a perfect move played too late.`,
 tasks:[{t:"opening",id:"slav"},{t:"opening",id:"kid"},{t:"game",level:3,color:"b",tc:"3+2"}]},
// ===== WEEK 3: STRATEGY, ATTACK & DEFENCE =====
{day:15, week:3, title:"Pawn Structure: The Strategic Map",
 lesson:`Pawns are the soul of chess (Philidor). The pawn structure decides your plans.

• Isolated queen's pawn (IQP): weak in the endgame, but it gives activity and strong central squares in the middlegame. The IQP side must attack; the other side wants to trade pieces.
• Doubled pawns: weak, but they open files.
• Backward pawn: can't advance, and the square in front of it becomes a hole.
• Passed pawn: "a criminal that must be kept under lock and key" (Nimzowitsch). Push your passed pawns!

Rule: attack a pawn chain at its base. Play the French Advance simulation, where Black hits the base at d4.`,
 tasks:[{t:"opening",id:"french"},{t:"game",level:3,color:"b",tc:"15+10",from:"french"}]},
{day:16, week:3, title:"Weak Squares & Outposts",
 lesson:`A weak square is one the enemy pawns can no longer guard. A weak square in enemy territory is the ideal home for a knight (an outpost).

A knight on an outpost supported by a pawn is often stronger than a rook. It can't be chased away, only traded.

How to play it:
1) Identify holes in your opponent's structure (often after pawn pushes).
2) Plan the knight's route there, even if it takes 3–4 moves.
3) Trade off the enemy pieces that can guard that square (for example the bishop of that square's colour).

In today's simulation, before every move ask: "Where is the best square for my worst piece?"`,
 tasks:[{t:"puzzle",theme:"any",n:8},{t:"game",level:3,color:"w",tc:"15+10",from:"qgd"}]},
{day:17, week:3, title:"Rooks: Open Files & the 7th Rank",
 lesson:`The rook is the piece club players misplace most often. Rooks need open lines.

• Open file (no pawns): take it with a rook, then double rooks (a battery).
• Half-open file: pressure the enemy pawn.
• The 7th rank (2nd for Black): a rook there attacks pawns and traps the king. Two rooks on the 7th ("pigs on the seventh") often win the game.

Combine this with endgame knowledge: today, learn the King + Rook checkmate. It MUST become automatic, with no thinking.`,
 tasks:[{t:"endgame",id:"krk"},{t:"endgame",id:"kqk"},{t:"puzzle",theme:"any",n:6}]},
{day:18, week:3, title:"Attacking the King",
 lesson:`A king attack needs preconditions, not courage:
1) More pieces near the enemy king than it has defenders.
2) A stable or closed centre (flank attacks fail if the opponent can strike back in the centre).
3) A "hook": an enemy pawn that has already advanced (h6, g6) for your pawns to hit.

Techniques:
• Opposite-side castling: throw your pawns at the enemy king. The faster attack wins.
• Classic sacrifices: Bxh7+ (the Greek gift), Nf5/Nd5 in front of the king, the exchange on f6 or c3.
• Remove the key defender (the f6 knight!).

Today's simulation: play the King's Indian as Black and feel the ...f5–f4–g5 attack.`,
 tasks:[{t:"puzzle",theme:"mate2",n:5},{t:"puzzle",theme:"sacrifice",n:5},{t:"game",level:3,color:"b",tc:"15+10",from:"kid"}]},
{day:19, week:3, title:"The Art of Defence & Prophylaxis",
 lesson:`The best grandmasters are great defenders. Defence isn't passivity; it means seeing your opponent's plan first.

Prophylaxis (Nimzowitsch, Petrosian, Karpov): before you move, ask, "What would my opponent do if it were their turn?" Then stop it.

Rules of defence:
• Trade off the attacking pieces (especially the most active one).
• Don't create new pawn weaknesses in front of your king.
• Look for the "only move": in difficult positions there is often just one move that saves you. Today's defence puzzles train exactly that.
• Remember the endgame defences: the opposition and the Philidor position save half points.

In Play mode, the coach's "Opponent's threat" button shows what your opponent is planning.`,
 tasks:[{t:"puzzle",theme:"defense",n:8},{t:"endgame",id:"oppdef"},{t:"endgame",id:"philidor"}]},
{day:20, week:3, title:"The Counterattack",
 lesson:`The best answer to an attack is often not defence but a BIGGER threat.

Order of responses when attacked:
1) Can I give check or threaten mate? (an in-between move, the zwischenzug)
2) Can I attack a more valuable enemy piece?
3) Can I open the game somewhere else, where my opponent is weak?
4) Only then: protect, move away, or block.

The zwischenzug is a strong player's weapon: before making the "obligatory" recapture, insert a threat your opponent must answer first.

Today's Najdorf simulation is a counterattacking lab: White attacks your king, you attack along the c-file.`,
 tasks:[{t:"puzzle",theme:"any",n:10},{t:"game",level:3,color:"b",tc:"15+10",from:"najdorf"}]},
{day:21, week:3, title:"Week 3 Exam: A Full Strategic Game",
 lesson:`Today, play a long game against the level-4 coach. Use the full thinking process on every important move:

1) Safety scan: opponent's threats, hanging pieces.
2) Evaluation: material, king safety, pawn structure, piece activity.
3) Plan: where should I play? Which is my worst piece?
4) Candidate moves: 2–3 options.
5) Calculation: check your opponent's best reply.
6) Final blunder check before you touch a piece.

When you finish, read the report: the moments where the evaluation dropped sharply are your best study material.`,
 tasks:[{t:"game",level:4,color:"w",tc:"20+10"},{t:"rush",min:3,target:12}]},
// ===== WEEK 4: ENDGAMES, CALCULATION & FINAL EXAM =====
{day:22, week:4, title:"King & Pawn Endgames: The Opposition",
 lesson:`Capablanca taught the endgame first. King-and-pawn endgames are the foundation of every endgame.

• Opposition: the kings face each other with one square between them. The side that does NOT have to move holds the opposition.
• Key squares: if the attacking king reaches a key square in front of the pawn, the pawn will promote.
• The rule of the square: can the king catch a passed pawn?
• In the endgame the king is a strong attacking piece. Activate it!

Today: win K+P vs K and hold a drawn position as the weaker side. The coach defends and attacks at full engine strength.`,
 tasks:[{t:"endgame",id:"opp"},{t:"endgame",id:"oppdef"},{t:"endgame",id:"breakthrough"}]},
{day:23, week:4, title:"Rook Endgames: Lucena & Philidor",
 lesson:`Rook endgames make up about half of all endgames. "All rook endings are drawn" (Tarrasch, half joking), unless you know the technique.

Lucena (stronger side): king in front of the pawn on the 8th rank, the enemy king cut off. The "building a bridge" technique: rook to the 4th rank, king steps out, rook blocks the checks.

Philidor (weaker side): the rook on the 6th rank holds the enemy king back. When the pawn reaches the 6th, the rook drops behind and checks from the rear.

Rook vs pawn: cut the enemy king off from the pawn with your rook.

Master all three; they will save and win dozens of points over your chess life.`,
 tasks:[{t:"endgame",id:"lucena"},{t:"endgame",id:"philidor"},{t:"endgame",id:"rookcut"}]},
{day:24, week:4, title:"Calculation: Candidates & the Variation Tree",
 lesson:`Kotov taught: choose your candidate moves first, then calculate each branch ONCE, carefully. Don't jump back and forth.

The CCT method (Checks, Captures, Threats):
1) List every check.
2) List every capture.
3) List every threat.
For you AND for your opponent.

Visualisation: today's puzzles are long (2–3 moves). Don't touch the board before you see the end of the line in your head. If in doubt, recheck your opponent's best reply, not the one you hope for.

Common mistake: stopping one move too early (missing your opponent's quiet saving reply).`,
 tasks:[{t:"puzzle",theme:"long",n:8},{t:"puzzle",theme:"mate3",n:3}]},
{day:25, week:4, title:"Speed: Intensive Puzzle Rush",
 lesson:`At a high level, patterns must be recognised in seconds. That comes from thousands of repetitions.

Today's training: three Puzzle Rush sessions. The target rises each session. When you miss one, pause and ask: which pattern did I miss? A fork? A pin? The back rank?

Remember: speed without accuracy is just blundering faster. Puzzle Rush gives you 3 lives: don't guess.`,
 tasks:[{t:"rush",min:3,target:12},{t:"rush",min:3,target:14},{t:"rush",min:5,target:20}]},
{day:26, week:4, title:"Time Management & Blitz vs the GM",
 lesson:`Many games are lost not because of the position but because of the clock.

Grandmaster rules:
• Openings you know: play fast, bank time.
• Critical moments (the centre opens, a sacrifice, the transition to an endgame): invest time.
• Use your opponent's time: while they think, think about your general plan.
• In time trouble: pick safe moves, simplify the position.

Play two blitz games against the coach (as White and as Black). The coach also thinks in seconds; it adjusts its speed to the clock.`,
 tasks:[{t:"game",level:4,color:"w",tc:"3+2"},{t:"game",level:4,color:"b",tc:"3+2"}]},
{day:27, week:4, title:"Transitioning to the Endgame",
 lesson:`One of the most important decisions in a game is: when do I trade down into an endgame?

Trade pieces when:
• You're ahead in material (a pawn up often wins in the endgame but is often not enough in the middlegame).
• Your pawn structure is better, or your king is more active.
• Your opponent is attacking; trades kill the attack.

Avoid trades when you are the one attacking, or when your opponent's pieces are worse than yours.

Today's simulation starts from the Slav. Your focus: every trade must be deliberate.`,
 tasks:[{t:"game",level:4,color:"b",tc:"15+10",from:"slav"},{t:"puzzle",theme:"promotion",n:4},{t:"puzzle",theme:"any",n:6}]},
{day:28, week:4, title:"Classical Game vs GM Mode",
 lesson:`Today you play the coach at full strength (GM Mode) in a long game.

This isn't about winning or losing. It's about running your thinking process with discipline for 40+ moves. Concentration is a skill you can train.

Before you start: silence notifications, get some water, sit up straight. Treat it like a tournament round.`,
 tasks:[{t:"game",level:5,color:"w",tc:"30+15"}]},
{day:29, week:4, title:"Analysing Your Own Mistakes",
 lesson:`Open the Stats tab. Look at your mistake types over 28 days:
• Lots of blunders? The safety scan isn't automatic yet. Do more "Hanging pieces" puzzles.
• Failing long tactics? Train calculation without touching the board.
• Losing endgames? Repeat the endgame drills.
• Losing on time? Play more rapid games before blitz.

Grandmasters spend more time analysing their games than playing them. Today, repeat your weakest theme and play a game focused on that weakness.`,
 tasks:[{t:"puzzle",theme:"weak",n:12},{t:"game",level:4,color:"b",tc:"15+10"}]},
{day:30, week:4, title:"The Grandmaster Final Exam",
 lesson:`The last day of the programme. The exam has three parts:
1) 5-minute Puzzle Rush: pattern speed.
2) The Lucena endgame: technique.
3) A full game against GM Mode as Black: everything you've learned.

Whatever the result: chess is a long journey. This 30-day programme builds the FOUNDATION and HABITS of a grandmaster: the safety scan, pattern recognition, an opening repertoire you understand, endgame technique, and a disciplined thinking process. Repeat the cycle, play real tournaments, analyse every game.

The GM title is earned over years, one move at a time. You have just finished month one.`,
 tasks:[{t:"rush",min:5,target:22},{t:"endgame",id:"lucena"},{t:"game",level:5,color:"b",tc:"30+15"}]},
];
