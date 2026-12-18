import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================ utilità
const $ = id => document.getElementById(id);
const WORLD = 1600, TILE = 40, GN = WORLD / TILE, NT = GN * GN;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
const rnd = Math.random;
const pick = (arr, r = rnd) => arr[(r() * arr.length) | 0];
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const tileOf = (x, y) => clamp((y / TILE) | 0, 0, GN - 1) * GN + clamp((x / TILE) | 0, 0, GN - 1);
function angLerp(a, b, t) { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * clamp(t, 0, 1); }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const easeOutBack = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };

// ============================================================ lingue
const STR = {
  en: {
    polluted: 'Polluted soil', aiLabel: 'OLEUM AI · training', aiAcc: 'accuracy',
    keys: 'WASD move · Space seeds · E dig (W jump underground) · P pause · F speed — all powers trigger by themselves',
    subtitle: 'keeper of the soil',
    intro1: 'You are <b>{N}</b>, {K}: the forest raised you among roots, earthworms and fungi. Now <b>OLEUM Corp.</b> is coming with drills, bulldozers and drones driven by an <b>AI that learns from your moves</b>.',
    intro2: 'Throw seeds, plant flowers, clean the soil and <b>dig underground</b> or defeat the bosses to find abilities of different rarity, animal friends and the five spirits. Above 75% pollution the world turns black and white. How long can you hold out?',
    play: 'Play', loading: 'Painting the forest…', again: 'Play again', rotate: 'Turn your phone sideways to play ↻',
    paused: 'Paused', resume: 'Resume', quit: 'Main menu', lives: 'Lives',
    prep: 'Get ready…', wave: n => `Wave ${n}`, surface: '🌳 Surface', under: '🪱 Underground',
    best: (w, k) => `🏆 Best: wave ${w} · ${k} machines stopped`,
    start: 'Protect the forest! As the soil gets polluted the world loses its colour: at 75% it turns grey.',
    ctlTouch: 'Left thumb: move · 🌰 throw seeds · ⛏️ dig for powers',
    ctlKeys: 'WASD move · Space throw seeds · E dig for powers',
    drill: '⚠️ A drill is pumping oil!',
    waveStart: n => `Wave ${n}: OLEUM Corp. is coming!`,
    waveClear: n => `✅ Wave ${n} pushed back! New powers underground ⛏️`,
    down: n => `{N} fainted… ${n} ${n === 1 ? 'life' : 'lives'} left`,
    mole: '🐾 Granny Mole: «The soil hides powers. Near a drill pipe, tap 🌰 to cut it!»',
    underHint: 'Machines can\'t see you underground, but the surface is left unguarded!',
    regrow: '🌱 A tree has grown back!',
    aiHeat: '🤖 AI: I mapped where you patrol. Drilling where you are NOT.',
    aiLead: '🤖 AI: I predict your movement. Drones now aim ahead of you.',
    aiRange: r => `🤖 AI: your range is ~${r}px. Drones keep their distance.`,
    aiDodge: '🤖 AI: drones have learned to dodge seeds.',
    aiArmor: '🤖 AI: you dig a lot… armoured pipes and faster bulldozers.',
    bossIn: n => `☠️ BOSS: ${n}!`, bossDown: n => `💥 ${n} destroyed!`,
    bloom: '🌸 BLOOM! The forest answers', flood: '🌊 FLOOD!', slide: '🪨 LANDSLIDE!', branch: '🌿 BRANCH WALL!',
    noPower: 'Find this power underground ⛏️',
    endTitle: 'The forest has fallen',
    endText: 'Oil smothered the soil. Without living soil no tree can grow… and the world stays colourless.',
    endStats: (w, k, b, f, i, tr, acc) => `Waves survived: <b>${w}</b> · Machines stopped: <b>${k}</b> · Bosses: <b>${b}</b><br>Flowers planted: <b>${f}</b> · Powers found: <b>${i}</b><br>The AI reached <b>${tr}%</b> training (accuracy ${acc}%)`,
    newBest: '🏆 New record!',
    pauseInfo: (w, k, p) => `Wave ${w} · ${k} machines stopped · soil ${p}% polluted`,
    bpump: 'Oil Titan', bexc: 'Colossus Excavator', bspider: 'OLEUM Spider',
    i_flood: ['Spring', 'automatic: water waves sweep the screen from random sides (1 more wave per level, max 5)'], i_slide: ['Mountain stone', 'automatic: a landslide crushes nearby machines'],
    i_branch: ['Ancient branch', 'automatic: a ring of thorny branches stops machines that get close'], i_thorn: ['Bramble', 'automatic: thorns strike nearby machines'],
    i_rain: ['Rain cloud', 'automatic: rain cleans the soil around you'], i_boar: ['Wild boar', 'an ally charges the machines!'],
    i_owl: ['Owl', 'an ally hunts drones from the sky!'], i_bees: ['Beehive', 'a swarm stings nearby enemies'],
    i_life: ['Golden acorn', '+1 extra life!'], i_seed: ['Ancient seed', 'stronger seeds (sometimes more of them)'],
    i_worm: ['Earthworm friend', 'the soil breathes: cleaning +35%'], i_water: ['Clean groundwater', 'full health'],
    i_pinecone: ['Exploding pinecone', 'seeds burst on impact (area damage)'], i_maple: ['Maple wings', 'seeds split into more seeds on impact'],
    i_ivy: ['Ivy', 'seeds tangle machines in vines (stun)'], i_acacia: ['Acacia thorn', 'seeds pierce through enemies'],
    i_nettle: ['Nettle', 'seeds sting with poison over time'], i_sap: ['Living sap', 'passive: slowly regain hearts'], i_bark: ['Oak bark', 'passive: chance to block hits'],
    rar_common: 'Common', rar_rare: 'Rare', rar_epic: 'Epic', rar_legendary: 'Legendary', rar_mythic: 'MYTHIC',
    bonus: p => `+${p}% strength`,
    i_sp_earth: ['Spirit of the Soil', l => `golden shield, always active: damage −${[25, 50, 75, 90][l - 1]}%`],
    i_sp_air: ['Spirit of the Air', 'if you fall for good, it brings you back to life with full hearts'],
    i_sp_fire: ['Spirit of Fire', l => `all abilities +${[25, 50, 75, 100][l - 1]}% strength`],
    i_sp_water: ['Spirit of Water', l => `every 60 s a wave cleans the soil and hits machines (+${[25, 50, 75, 100][l - 1]}% power)`],
    i_sp_forest: ['Spirit of the Forest · white wolf', l => l === 1 ? 'a white wolf fights at your side' : `the white wolf grows stronger (Lv ${l})`],
    airRevive: '🕊️ The Spirit of the Air brings you back to life!', airClean: '🕊️ The Spirit of the Air blows the oil away!',
    waterWave: '💧 Spirit of Water: wave!', wolfRest: '🐺 The white wolf is hurt: it rests for a minute…', wolfBack: '🐺 The white wolf is back to fight!',
    underNew: '🪱 The underground has shifted: new abilities to find!', digWait: n => `⛏️ The tunnels are settling… ${n}s`,
    platTouch: '⛏️ Underground level! Reach the end (sometimes a boss guards it) to win an ability · ⬆️ jump (or push the stick up) · 🌰 throw · ⛏️ back up',
    platKeys: '⛏️ Underground level! Reach the end (sometimes a boss guards it) to win an ability · W/↑ jump · Space throw · E back up',
    platDone: '🏆 You reached the Heart of the Roots!',
    ubossIn2: '🛡️ A SLIME GUARDIAN protects the ability!', ubossDown2: '✅ Guardian defeated: the root gate opens!', ubossName2: 'Slime Guardian',
    thMush: '🍄 Glowing mushrooms: walk over them to bounce over the pits!', thFlip: '🔮 Purple crystals: touch them to walk on the ceiling!',
    thWater: '💧 Water basins: press jump to swim, and jump again to get out!', thOil: '🛢️ Oil pools: falling in costs a whole life!', thPark: '🧗 Cracked planks: they break under your feet, be quick!',
    bn_spiderq: 'Spider Queen', allSpirits: '🌟 All five spirits are with you! Their effects grow stronger, their recharge times are halved and you slowly regain hearts when you are not hurt.', lore: '🪱 The underground creatures are not evil: they attack {N} because they are trying to protect their home from invaders. Drills, pipes and oil have frightened them, and to them anyone who digs is an intruder.', pipeClean: '🌱 Drill destroyed from below: the soil around it heals!', zapped: '⚡ Zap! You are paralysed for a moment', uaiLabel: 'Underground AI · training', uaiLead: '🤖 Underground AI: I predict your jumps. Bosses now aim where you are going.', uaiFar: '🤖 Underground AI: you fight from a distance. Bosses shoot more often.', uaiClose: '🤖 Underground AI: you fight up close. Bosses attack and charge more often.', uaiGuard: '🤖 Underground AI: you jump on their heads a lot. Bosses learned to raise spikes: watch for the red spikes!', uaiParry: '🤖 Underground AI: bosses have learned to deflect some seeds.', uaiRemember: n => `🤖 This boss remembers ${n} thing${n === 1 ? '' : 's'} about you…`, poisoned: '🕷️ Poisoned! You are slowly losing hearts…', antidoteGot: '🧪 Antidote found! You keep it: it cures poison by itself', antidoteUsed: '🧪 The antidote cured the poison!', thSpikes: '🪨 Stalactites fall when you walk under them; stalagmites hurt if you step on them.', thHot: '♨️ Hot springs: swim in them to heal slowly. Beware of the steam vents!', bn_mother: 'Mother Slime', bn_golem: 'Stone Golem', bn_worm: 'Giant Worm', bn_jelly: 'Jellyfish Queen', bn_trex: 'Tyrant Rex', bn_bonerex: 'Skeleton Rex',
    ubIn: n => `☠️ BOSS: ${n}!`, ubDown: n => `💥 ${n} defeated! A spirit is set free…`,
    noEscape: '🌿 The roots have closed: defeat the boss to get out!', heal3: '❤️ Boss defeated: +3 hearts!', thClimb: '🌿 Moss walls: walk into them to climb! Push the other way to jump off.', tabManual: '📜 Manual', tabEnemies: '👾 Enemies', tabAllies: '🐾✨ Allies & powers', tabPowers: '✨ Powers',
    oilDeath: '🛢️ You fell into the oil: −1 life!', shopTitle: 'Mole Merchant', shopSub: 'Trade your acorns for an ability', buy: 'Buy', sold: 'Sold', bye: 'Goodbye', thMerchant: '🧺 A Mole Merchant is in these tunnels: bring acorns!', acornsLbl: n => `Your acorns: 🌰 ${n}`,
    boy: 'Daphnis', girl: 'Chloe', pickHero: 'Choose your hero', glossBtn: '📖 Guide', glossTitle: 'Guide', close: 'Close',
    autoOn: '🎯 Auto-fire: ON', autoOff: '🎯 Auto-fire: OFF', musicOn: '🎵 Music: ON', musicOff: '🎵 Music: OFF',

    ubossIn: '☠️ RARE BOSS: the MOTHER SLIME guards the way!', ubossDown: '💥 Mother Slime defeated! A spirit is set free…', ubossName: 'Mother Slime',
    platMole: '🐾 Granny Mole: «Collect acorns: the Mole Merchant trades them for abilities! Jump on the oil slimes or hit them with seeds. The metal pipes belong to the drills up there: hit them to damage the drills!»',
    levelUp: n => `⭐ {N} levels up! Level ${n}: stronger and faster`,
    harder: (s, h) => `🤖 OLEUM upgrades its machines: +${s}% speed, +${h}% armour`,
    speedT: n => `⏩ Game speed ${n}×`, blocked: '🛡️ Blocked!',
    i_root: ['Ancient root', '+1 max heart'], i_heart: ['Heart of the forest', 'Bloom ready and stronger!'], i_myco: ['Mycorrhiza network', 'you clean a wider area'],
  },
  it: {
    polluted: 'Suolo inquinato', aiLabel: 'IA OLEUM · addestramento', aiAcc: 'precisione',
    keys: 'WASD muovi · Spazio semi · E scava (W salta sottoterra) · P pausa · F velocità — tutti i poteri si attivano da soli',
    subtitle: 'il custode del suolo',
    intro1: 'Sei <b>{N}</b>, {K}: la foresta ti ha fatto crescere tra radici, lombrichi e funghi. Ora la <b>OLEUM Corp.</b> arriva con trivelle, ruspe e droni guidati da un\'<b>IA che impara dalle tue mosse</b>.',
    intro2: 'Lancia semi, pianta fiori, purifica il terreno e <b>scava nel sottosuolo</b> o sconfiggi i boss per trovare abilità di diversa rarità, animali amici e i cinque spiriti. Sopra il 75% di inquinamento il mondo diventa in bianco e nero. Quanto resisterai?',
    play: 'Gioca', loading: 'Dipingo la foresta…', again: 'Gioca ancora', rotate: 'Gira il telefono in orizzontale per giocare ↻',
    paused: 'Pausa', resume: 'Riprendi', quit: 'Menu principale', lives: 'Vite',
    prep: 'Preparati…', wave: n => `Ondata ${n}`, surface: '🌳 Superficie', under: '🪱 Sottosuolo',
    best: (w, k) => `🏆 Record: ondata ${w} · ${k} macchine fermate`,
    start: 'Proteggi la foresta! Più il suolo si inquina, più il mondo perde i colori: al 75% diventa grigio.',
    ctlTouch: 'Pollice sinistro: muoviti · 🌰 lancia semi · ⛏️ scava per i poteri',
    ctlKeys: 'WASD muovi · Spazio lancia semi · E scava per i poteri',
    drill: '⚠️ Una trivella sta estraendo petrolio!',
    waveStart: n => `Ondata ${n}: arriva la OLEUM Corp.!`,
    waveClear: n => `✅ Ondata ${n} respinta! Nuovi poteri nel sottosuolo ⛏️`,
    down: n => `{N} è a terra… ${n === 1 ? 'resta 1 vita' : `restano ${n} vite`}`,
    mole: '🐾 Nonna Talpa: «Il suolo nasconde poteri. Vicino al tubo di una trivella, tocca 🌰 per tagliarlo!»',
    underHint: 'Sottoterra le macchine non ti vedono, ma la superficie resta senza difesa!',
    regrow: '🌱 Un albero è ricresciuto!',
    aiHeat: '🤖 IA: ho mappato le zone che pattugli. Trivello dove NON sei.',
    aiLead: '🤖 IA: prevedo i tuoi movimenti. I droni ora mirano in anticipo.',
    aiRange: r => `🤖 IA: la tua gittata è ~${r}px. I droni restano a distanza.`,
    aiDodge: '🤖 IA: i droni hanno imparato a schivare i semi.',
    aiArmor: '🤖 IA: scavi spesso… tubi corazzati e ruspe più veloci.',
    bossIn: n => `☠️ BOSS: ${n}!`, bossDown: n => `💥 ${n} distrutto!`,
    bloom: '🌸 FIORITURA! Il bosco risponde', flood: '🌊 INONDAZIONE!', slide: '🪨 FRANA!', branch: '🌿 MURO DI RAMI!',
    noPower: 'Trova questo potere nel sottosuolo ⛏️',
    endTitle: 'La foresta è perduta',
    endText: 'Il petrolio ha soffocato il suolo. Senza suolo vivo non crescono più alberi… e il mondo resta senza colore.',
    endStats: (w, k, b, f, i, tr, acc) => `Ondate superate: <b>${w}</b> · Macchine fermate: <b>${k}</b> · Boss: <b>${b}</b><br>Fiori piantati: <b>${f}</b> · Poteri trovati: <b>${i}</b><br>L'IA ha raggiunto il <b>${tr}%</b> di addestramento (precisione ${acc}%)`,
    newBest: '🏆 Nuovo record!',
    pauseInfo: (w, k, p) => `Ondata ${w} · ${k} macchine fermate · suolo inquinato ${p}%`,
    bpump: 'Titano del Petrolio', bexc: 'Escavatore Colosso', bspider: 'Ragno OLEUM',
    i_flood: ['Sorgente', 'automatico: onde d\'acqua attraversano lo schermo da lati casuali (1 onda in più per livello, max 5)'], i_slide: ['Pietra del monte', 'automatico: una frana schiaccia le macchine vicine'],
    i_branch: ['Ramo antico', 'automatico: un anello di rami spinosi ferma le macchine che si avvicinano'], i_thorn: ['Rovo', 'automatico: le spine colpiscono le macchine vicine'],
    i_rain: ['Nuvola di pioggia', 'automatico: la pioggia pulisce il suolo intorno a te'], i_boar: ['Cinghiale', 'un alleato carica le macchine!'],
    i_owl: ['Gufo', 'un alleato caccia i droni dal cielo!'], i_bees: ['Alveare', 'uno sciame punge i nemici vicini'],
    i_life: ['Ghianda d\'oro', '+1 vita extra!'], i_seed: ['Seme antico', 'semi più forti (a volte più semi)'],
    i_worm: ['Lombrico amico', 'il suolo respira: purificazione +35%'], i_water: ['Falda d\'acqua pulita', 'energie al massimo'],
    i_pinecone: ['Pigna esplosiva', 'i semi esplodono all\'impatto (danno ad area)'], i_maple: ['Ali d\'acero', 'i semi si dividono in altri semi all\'impatto'],
    i_ivy: ['Edera', 'i semi avvolgono le macchine nei rampicanti (stordimento)'], i_acacia: ['Spina d\'acacia', 'i semi trapassano i nemici'],
    i_nettle: ['Ortica', 'i semi pungono con veleno nel tempo'], i_sap: ['Linfa viva', 'passivo: recuperi cuori lentamente'], i_bark: ['Corteccia di quercia', 'passivo: a volte blocchi i colpi'],
    rar_common: 'Comune', rar_rare: 'Raro', rar_epic: 'Epico', rar_legendary: 'Leggendario', rar_mythic: 'MITICO',
    bonus: p => `+${p}% forza`,
    i_sp_earth: ['Spirito del Suolo', l => `scudo dorato sempre attivo: danni −${[25, 50, 75, 90][l - 1]}%`],
    i_sp_air: ['Spirito dell\'Aria', 'se cadi per sempre, ti riporta in vita con tutti i cuori'],
    i_sp_fire: ['Spirito del Fuoco', l => `tutte le abilità +${[25, 50, 75, 100][l - 1]}% di forza`],
    i_sp_water: ['Spirito dell\'Acqua', l => `ogni 60 s un\'onda pulisce il suolo e colpisce le macchine (+${[25, 50, 75, 100][l - 1]}% potenza)`],
    i_sp_forest: ['Spirito della Foresta · lupo bianco', l => l === 1 ? 'un lupo bianco combatte al tuo fianco' : `il lupo bianco diventa più forte (Lv ${l})`],
    airRevive: '🕊️ Lo Spirito dell\'Aria ti riporta in vita!', airClean: '🕊️ Lo Spirito dell\'Aria spazza via il petrolio!',
    waterWave: '💧 Spirito dell\'Acqua: onda!', wolfRest: '🐺 Il lupo bianco è ferito: riposa per un minuto…', wolfBack: '🐺 Il lupo bianco torna a combattere!',
    underNew: '🪱 Il sottosuolo è cambiato: nuove abilità da trovare!', digWait: n => `⛏️ I tunnel si stanno assestando… ${n}s`,
    platTouch: '⛏️ Livello sotterraneo! Arriva in fondo (a volte c\'è un boss) per vincere un\'abilità · ⬆️ salta (o spingi su la levetta) · 🌰 lancia · ⛏️ risali',
    platKeys: '⛏️ Livello sotterraneo! Arriva in fondo (a volte c\'è un boss) per vincere un\'abilità · W/↑ salta · Spazio lancia · E risali',
    platDone: '🏆 Hai raggiunto il Cuore delle Radici!',
    ubossIn2: '🛡️ Un GUARDIANO DI MELMA protegge l\'abilità!', ubossDown2: '✅ Guardiano sconfitto: la porta di radici si apre!', ubossName2: 'Guardiano di Melma',
    thMush: '🍄 Funghi luminosi: passaci sopra per rimbalzare oltre i burroni!', thFlip: '🔮 Cristalli viola: toccali per camminare sul soffitto!',
    thWater: '💧 Vasche d\'acqua: premi salto per nuotare, e ancora salto per uscire!', thOil: '🛢️ Pozze di petrolio: caderci dentro costa una vita intera!', thPark: '🧗 Assi crepate: si rompono sotto i piedi, sii veloce!',
    bn_spiderq: 'Regina Ragno', allSpirits: '🌟 Hai tutti e cinque gli spiriti! I loro effetti si potenziano, le ricariche si dimezzano e recuperi cuori piano piano quando non vieni ferito.', lore: '🪱 Le creature del sottosuolo non sono cattive: attaccano {N} perché cercano di proteggere la loro casa dagli invasori. Trivelle, tubi e petrolio le hanno spaventate, e per loro chiunque scavi è un intruso.', pipeClean: '🌱 Trivella distrutta da sotto: il suolo intorno guarisce!', zapped: '⚡ Scossa! Sei paralizzato per un attimo', uaiLabel: 'IA sotterranea · addestramento', uaiLead: '🤖 IA sotterranea: prevedo i tuoi salti. I boss ora mirano dove stai andando.', uaiFar: '🤖 IA sotterranea: combatti da lontano. I boss sparano più spesso.', uaiClose: '🤖 IA sotterranea: combatti da vicino. I boss attaccano e caricano più spesso.', uaiGuard: '🤖 IA sotterranea: salti spesso sulle loro teste. I boss hanno imparato ad alzare gli aculei: attento agli aculei rossi!', uaiParry: '🤖 IA sotterranea: i boss hanno imparato a respingere alcuni semi.', uaiRemember: n => `🤖 Questo boss ricorda ${n} ${n === 1 ? 'cosa' : 'cose'} su di te…`, poisoned: '🕷️ Avvelenato! Stai perdendo cuori lentamente…', antidoteGot: '🧪 Antidoto trovato! Lo tieni: cura il veleno da solo', antidoteUsed: '🧪 L\'antidoto ha curato il veleno!', thSpikes: '🪨 Le stalattiti cadono quando ci passi sotto; le stalagmiti fanno male se ci sali sopra.', thHot: '♨️ Sorgenti termali: nuotaci dentro per guarire piano piano. Attento ai getti di vapore!', bn_mother: 'Melma Madre', bn_golem: 'Golem di Pietra', bn_worm: 'Verme Gigante', bn_jelly: 'Regina Medusa', bn_trex: 'Tirannosauro', bn_bonerex: 'T-Rex Scheletro',
    ubIn: n => `☠️ BOSS: ${n}!`, ubDown: n => `💥 ${n} sconfitto! Uno spirito è libero…`,
    noEscape: '🌿 Le radici si sono chiuse: sconfiggi il boss per uscire!', heal3: '❤️ Boss sconfitto: +3 cuori!', thClimb: '🌿 Pareti di muschio: camminaci contro per arrampicarti! Spingi dall\'altra parte per saltare via.', tabManual: '📜 Manuale', tabEnemies: '👾 Nemici', tabAllies: '🐾✨ Alleati e poteri', tabPowers: '✨ Poteri',
    oilDeath: '🛢️ Sei finito nel petrolio: −1 vita!', shopTitle: 'Talpa Mercante', shopSub: 'Scambia le tue ghiande con un\'abilità', buy: 'Compra', sold: 'Venduto', bye: 'Arrivederci', thMerchant: '🧺 In questi tunnel c\'è una Talpa Mercante: porta le ghiande!', acornsLbl: n => `Le tue ghiande: 🌰 ${n}`,
    boy: 'Dafni', girl: 'Cloe', pickHero: 'Scegli il personaggio', glossBtn: '📖 Guida', glossTitle: 'Guida', close: 'Chiudi',
    autoOn: '🎯 Sparo automatico: SÌ', autoOff: '🎯 Sparo automatico: NO', musicOn: '🎵 Musica: SÌ', musicOff: '🎵 Musica: NO',

    ubossIn: '☠️ BOSS RARO: la MELMA MADRE sbarra la strada!', ubossDown: '💥 Melma Madre sconfitta! Uno spirito è libero…', ubossName: 'Melma Madre',
    platMole: '🐾 Nonna Talpa: «Raccogli le ghiande: la Talpa Mercante te le scambia con abilità! Salta sulle melme di petrolio o colpiscile con i semi. I tubi di metallo sono delle trivelle in superficie: colpiscili per danneggiarle!»',
    levelUp: n => `⭐ {N} sale di livello! Livello ${n}: più forte e veloce`,
    harder: (s, h) => `🤖 La OLEUM potenzia le macchine: +${s}% velocità, +${h}% corazza`,
    speedT: n => `⏩ Velocità di gioco ${n}×`, blocked: '🛡️ Parato!',
    i_root: ['Radice antica', '+1 cuore massimo'], i_heart: ['Cuore del bosco', 'Fioritura pronta e più forte!'], i_myco: ['Rete di micorrize', 'purifichi un\'area più grande'],
  },
};
let LANG = store.get('radici_lang') || 'en';
if (!STR[LANG]) LANG = 'en';
let HERO_G = store.get('radici_hero') === 'f' ? 'f' : 'm';
let AUTOFIRE = store.get('radici_auto') === '1';
const heroName = () => HERO_G === 'f' ? (LANG === 'it' ? 'Cloe' : 'Chloe') : (LANG === 'it' ? 'Dafni' : 'Daphnis');
const heroKind = () => HERO_G === 'f' ? (LANG === 'it' ? 'una ninfa dei boschi' : 'a wood nymph') : (LANG === 'it' ? 'un giovane fauno' : 'a young faun');
function t(k, ...a) { const v = k === 'manualHTML' ? MANUAL[LANG] : (STR[LANG][k] ?? STR.en[k]); const o = typeof v === 'function' ? v(...a) : v; return typeof o === 'string' ? o.replace(/\{N\}/g, heroName()).replace(/\{K\}/g, heroKind()) : o; }

// ============================================================ acquerello procedurale
function gauss(r) { return (r() + r() + r() + r() - 2) * 1.2; }
function circlePts(x, y, rad, n, r, j = 0.2) {
  const p = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = rad * (1 + (r() - 0.5) * 2 * j); p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  return p;
}
function deform(pts, it, amt, r) {
  for (let k = 0; k < it; k++) {
    const o = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      o.push(a);
      const L = hyp(b[0] - a[0], b[1] - a[1]);
      o.push([(a[0] + b[0]) / 2 + gauss(r) * amt * L, (a[1] + b[1]) / 2 + gauss(r) * amt * L]);
    }
    pts = o; amt *= 0.7;
  }
  return pts;
}
function pathPts(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); }
function wash(c, pts, col, r, o = {}) {
  const layers = o.layers ?? 14, a = o.alpha ?? 0.07, amt = o.amt ?? 0.3;
  const base = deform(pts, 2, amt * 0.6, r);
  c.fillStyle = rgba(col, a);
  for (let l = 0; l < layers; l++) { pathPts(c, deform(base, 2, amt, r)); c.fill(); }
  if (o.edge !== false) {
    c.strokeStyle = rgba(col.map(v => v * 0.7), o.edgeA ?? 0.14); c.lineWidth = o.edgeW ?? 1.2;
    pathPts(c, deform(base, 1, amt * 0.4, r)); c.stroke();
  }
}
function blob(c, x, y, rad, col, r, o = {}) { wash(c, circlePts(x, y, rad, o.n ?? 9, r, o.j ?? 0.22), col, r, o); }
function splatter(c, cx, cy, rad, cols, r, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = rad * (0.55 + r() * 0.6), s = 0.6 + r() * 2.2;
    c.fillStyle = rgba(pick(cols, r), 0.5 + r() * 0.35);
    c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, TAU); c.fill();
  }
}
const INK = '#2a1f1a', INKC = [42, 31, 26];
// parte di un personaggio: acquerello + inchiostro (con piccolo tremolio per l'effetto "linea viva")
function inkPart(c, path, col, r, box, o = {}) {
  const lw = o.lw ?? 3;
  c.save(); path(c); c.clip();
  c.fillStyle = rgba(col, 0.92); c.fillRect(box.x - 6, box.y - 6, box.w + 12, box.h + 12);
  const m = Math.max(box.w, box.h);
  blob(c, box.x + box.w * 0.72, box.y + box.h * 0.8, m * 0.55, col.map(v => v * 0.66), r, { layers: 7, alpha: 0.14, edge: false });
  blob(c, box.x + box.w * 0.3, box.y + box.h * 0.26, m * 0.26, col.map(v => Math.min(255, v + 75)), r, { layers: 6, alpha: 0.17, edge: false });
  for (let i = 0; i < 3; i++) blob(c, box.x + r() * box.w, box.y + r() * box.h, m * 0.08, [255, 255, 255], r, { layers: 3, alpha: 0.2, edge: false, n: 6 });
  if (o.hatch) { c.strokeStyle = rgba(col.map(v => v * 0.45), 0.35); c.lineWidth = 0.8; for (let k = -m; k < m * 2; k += 4) { c.beginPath(); c.moveTo(box.x + k, box.y + box.h); c.lineTo(box.x + k + box.h * 0.5, box.y + box.h * 0.55); c.stroke(); } }
  c.restore();
  c.lineJoin = 'round'; c.lineCap = 'round';
  const jx = (r() - 0.5) * 1.1, jy = (r() - 0.5) * 1.1;
  c.save(); c.translate(jx, jy);
  c.strokeStyle = rgba(col.map(v => v * 0.6), 0.35); c.lineWidth = lw * 1.8; path(c); c.stroke();
  c.strokeStyle = INK; c.lineWidth = lw; path(c); c.stroke();
  c.restore();
  c.save(); c.globalAlpha = 0.35; c.translate(0.8 - jx, 0.5 - jy); c.strokeStyle = INK; c.lineWidth = lw * 0.55; path(c); c.stroke(); c.restore();
}
function sketchOutline(c, pts, alpha, lw, r) {
  c.strokeStyle = rgba(INKC, alpha); c.lineWidth = lw; c.lineCap = 'round';
  let pen = false;
  for (let i = 0; i <= pts.length; i++) {
    const p = pts[i % pts.length];
    if (!pen) { c.beginPath(); c.moveTo(p[0], p[1]); pen = true; continue; }
    c.lineTo(p[0], p[1]);
    if (r() < 0.12) { c.stroke(); pen = false; }
  }
  if (pen) c.stroke();
}

// ============================================================ sprite 2D
const SPR = { wolf: [], hero: [], trees: [], dead: [], stump: null, flowers: [], oil: [], uoil: [], items: {}, mole: null, ground: null, under: null, seed: null, boar: [], owl: [], rocks: [], branch: [], cloud: null, thorns: null };

// occhio grande in stile cartone: sclera, iride colorata, pupilla e due riflessi
function bigEye(c, x, y, w, h, iris, lash) {
  c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill(); c.stroke();
  const g = c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, rgba(iris.map(v => v * 0.55), 1)); g.addColorStop(1, rgba(iris.map(v => Math.min(255, v * 1.35)), 1));
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y + h * 0.12, w * 0.8, h * 0.82, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(iris.map(v => v * 0.4), 1); c.lineWidth = 0.9; c.stroke();
  c.fillStyle = INK; c.beginPath(); c.ellipse(x, y + h * 0.15, w * 0.42, h * 0.46, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + w * 0.3, y - h * 0.25, w * 0.32, h * 0.26, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x - w * 0.3, y + h * 0.42, w * 0.15, 0, TAU); c.fill();
  c.strokeStyle = INK; c.lineWidth = lash ? 2.4 : 2; c.beginPath(); c.ellipse(x, y, w + 0.4, h + 0.4, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
}
function heroFrame(f, seed, fem) {
  const [cv, c] = mk(192, 240); c.scale(2, 2);
  const r = mulberry32(seed);
  const by = f.bob, HY = 45 + by;
  const SK = fem ? [204, 232, 212] : [206, 146, 100];
  const HAIR = fem ? [78, 170, 164] : [150, 56, 38], HAIRL = fem ? [150, 220, 210] : [200, 98, 64], HAIRD = fem ? [36, 108, 110] : [92, 30, 22];
  const FUR = [124, 52, 40], FURD = [80, 32, 26], HOOF = [30, 24, 22], VEST = [100, 124, 50];
  const DRESS = [246, 247, 240], ALGA = [96, 134, 64], LEAF = [86, 150, 70], HORN = [226, 198, 136];
  function arm(x, y, ang) {
    c.save(); c.translate(x, y); c.rotate(ang);
    if (fem) inkPart(c, k => { k.beginPath(); k.moveTo(-5, -2); k.lineTo(5, -2); k.lineTo(8, 14); k.quadraticCurveTo(0, 17, -8, 14); k.closePath(); }, DRESS, r, { x: -8, y: -3, w: 16, h: 20 }, { lw: 2 });
    else inkPart(c, k => { k.beginPath(); k.ellipse(0, 7, 4.2, 9.5, 0, 0, TAU); }, SK, r, { x: -5, y: -3, w: 10, h: 19 }, { lw: 2.1 });
    inkPart(c, k => { k.beginPath(); k.arc(0, 17, 4.6, 0, TAU); }, SK, r, { x: -5, y: 12, w: 10, h: 10 }, { lw: 2.1 });
    c.restore();
  }
  if (fem) { // gocce e bollicine
    c.strokeStyle = 'rgba(60,140,170,.8)'; c.lineWidth = 1;
    for (const [x, y, s] of [[8, 26, 2.4], [88, 20, 2], [5, 64, 1.8], [90, 58, 2.6], [10, 104, 2.2], [86, 108, 1.6], [92, 86, 1.4]]) { c.fillStyle = 'rgba(175,228,242,.9)'; c.beginPath(); c.arc(x, y + by, s, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - s * 0.3, y - s * 0.3 + by, s * 0.3, 0, TAU); c.fill(); }
    // capelli dietro: grandi ciocche ondulate che si allargano
    inkPart(c, k => { k.beginPath(); k.moveTo(28, 26 + by);
      k.bezierCurveTo(8, 30 + by, 2, 50 + by, 10, 62 + by); k.bezierCurveTo(16, 70 + by, 2, 78 + by, 6, 90 + by); k.bezierCurveTo(9, 100 + by, 18, 98 + by, 16, 108 + by);
      k.quadraticCurveTo(24, 100 + by, 26, 92 + by); k.lineTo(70, 92 + by); k.quadraticCurveTo(72, 100 + by, 80, 108 + by);
      k.bezierCurveTo(78, 98 + by, 87, 100 + by, 90, 90 + by); k.bezierCurveTo(94, 78 + by, 80, 70 + by, 86, 62 + by); k.bezierCurveTo(94, 50 + by, 88, 30 + by, 68, 26 + by); k.closePath(); },
      HAIR, r, { x: 2, y: 22 + by, w: 92, h: 88 }, { hatch: true, lw: 2.3 });
    c.lineWidth = 1.4; for (const [x0, s] of [[12, -1], [18, -1], [78, 1], [84, 1]]) { c.strokeStyle = rgba(HAIRD, 0.85); c.beginPath(); c.moveTo(x0, 40 + by); c.bezierCurveTo(x0 + s * 7, 58 + by, x0 - s * 5, 76 + by, x0 + s * 3, 100 + by); c.stroke(); }
    c.lineWidth = 1.6; for (const [x0, s] of [[15, -1], [81, 1]]) { c.strokeStyle = rgba(HAIRL, 0.9); c.beginPath(); c.moveTo(x0, 46 + by); c.bezierCurveTo(x0 + s * 5, 60 + by, x0 - s * 3, 70 + by, x0 + s * 2, 84 + by); c.stroke(); }
  }
  arm(31, 70 + by, 0.42 + f.armL * 0.08);
  for (const [lx, o] of [[40, f.legL], [56, f.legR]]) {
    if (!fem) {
      inkPart(c, k => { k.beginPath(); k.ellipse(lx, 91 + by * 0.5, 9, 9.5, 0, 0, TAU); }, FUR, r, { x: lx - 9, y: 81, w: 18, h: 19 }, { lw: 2.3, hatch: true });
      inkPart(c, k => { k.beginPath(); k.moveTo(lx - 5, 95 + by * 0.5); k.quadraticCurveTo(lx + 8, 100, lx, 105 + o); k.lineTo(lx - 5, 105 + o); k.quadraticCurveTo(lx + 1, 100, lx - 6, 98 + by * 0.5); k.closePath(); }, FURD, r, { x: lx - 6, y: 95, w: 14, h: 11 }, { lw: 2.2 });
      c.strokeStyle = rgba(FURD, 0.95); c.lineWidth = 1.3; for (let i = 0; i < 4; i++) { const yy = 86 + i * 4 + by * 0.5; c.beginPath(); c.moveTo(lx - 8.5, yy); c.lineTo(lx - 12, yy + 3.5); c.stroke(); c.beginPath(); c.moveTo(lx + 8.5, yy); c.lineTo(lx + 12, yy + 3.5); c.stroke(); }
      inkPart(c, k => { k.beginPath(); k.moveTo(lx - 8, 110 + o); k.lineTo(lx - 6, 104 + o); k.lineTo(lx + 3, 104 + o); k.lineTo(lx + 5, 110 + o); k.closePath(); }, HOOF, r, { x: lx - 8, y: 104 + o, w: 13, h: 6 }, { lw: 2 });
    } else inkPart(c, k => { k.beginPath(); k.ellipse(lx + (lx < 48 ? -1.5 : 1.5), 107 + o, 5.5, 3.4, 0, 0, TAU); }, SK, r, { x: lx - 7, y: 103 + o, w: 14, h: 8 }, { lw: 2.1 });
  }
  if (!fem) {
    inkPart(c, k => { k.beginPath(); k.moveTo(35, 66 + by); k.quadraticCurveTo(48, 62 + by, 61, 66 + by); k.quadraticCurveTo(65, 76 + by, 63, 86 + by); k.quadraticCurveTo(48, 90 + by, 33, 86 + by); k.quadraticCurveTo(31, 76 + by, 35, 66 + by); k.closePath(); }, SK, r, { x: 31, y: 62 + by, w: 34, h: 28 });
    inkPart(c, k => { k.beginPath(); k.moveTo(33, 66 + by); k.quadraticCurveTo(30, 78 + by, 33, 85 + by); k.lineTo(45, 86 + by); k.quadraticCurveTo(43, 74 + by, 46, 65 + by); k.closePath(); }, VEST, r, { x: 30, y: 64 + by, w: 16, h: 22 }, { lw: 2 });
    inkPart(c, k => { k.beginPath(); k.moveTo(63, 66 + by); k.quadraticCurveTo(66, 78 + by, 63, 85 + by); k.lineTo(51, 86 + by); k.quadraticCurveTo(53, 74 + by, 50, 65 + by); k.closePath(); }, VEST, r, { x: 50, y: 64 + by, w: 16, h: 22 }, { lw: 2 });
    c.fillStyle = '#e8c070'; c.strokeStyle = INK; c.lineWidth = 0.9; for (const y of [73, 79]) { c.beginPath(); c.ellipse(45.5, y + by, 1.2, 2.2, 0.3, 0, TAU); c.fill(); c.stroke(); }
  } else {
    inkPart(c, k => { k.beginPath(); k.moveTo(37, 65 + by); k.quadraticCurveTo(48, 62 + by, 59, 65 + by); k.quadraticCurveTo(68, 82 + by, 77, 100 + by);
      for (const [px, py] of [[71, 105], [66, 99], [61, 107], [55, 100], [49, 108], [43, 100], [37, 107], [31, 99], [25, 105], [19, 100]]) k.lineTo(px, py + by);
      k.quadraticCurveTo(28, 82 + by, 37, 65 + by); k.closePath(); }, DRESS, r, { x: 18, y: 62 + by, w: 60, h: 46 }, { lw: 2.2 });
    c.strokeStyle = rgba([160, 196, 206], 0.75); c.lineWidth = 1; for (let i = 0; i < 4; i++) { const x = 38 + i * 7; c.beginPath(); c.moveTo(x + 1, 74 + by); c.quadraticCurveTo(x - 2, 88 + by, x - 4 + i * 2, 100 + by); c.stroke(); }
    c.strokeStyle = rgba(ALGA, 0.95); c.lineWidth = 1.7; for (const [x, s] of [[24, 1], [38, -1], [57, 1], [71, -1]]) { c.beginPath(); c.moveTo(x, 95 + by); c.bezierCurveTo(x + s * 3, 100 + by, x - s * 2, 104 + by, x + s * 2, 111 + by); c.stroke(); }
    c.strokeStyle = rgba([110, 160, 185], 0.9); c.lineWidth = 1.1; c.beginPath(); c.moveTo(44, 66 + by); c.lineTo(48, 71 + by); c.lineTo(52, 66 + by); c.stroke();
    // ciocche davanti alle spalle
    for (const s of [-1, 1]) inkPart(c, k => { k.beginPath(); k.moveTo(48 + s * 22, 52 + by); k.bezierCurveTo(48 + s * 30, 64 + by, 48 + s * 22, 76 + by, 48 + s * 28, 90 + by); k.quadraticCurveTo(48 + s * 22, 86 + by, 48 + s * 19, 76 + by); k.quadraticCurveTo(48 + s * 18, 64 + by, 48 + s * 16, 56 + by); k.closePath(); }, HAIR, r, { x: s < 0 ? 18 : 64, y: 52 + by, w: 14, h: 38 }, { lw: 1.8 });
  }
  if (f.attack) arm(64, 70 + by, Math.PI + 0.55); else arm(65, 70 + by, -0.42 + f.armR * 0.08);
  for (const s of [-1, 1]) {
    if (!fem) inkPart(c, k => { k.beginPath(); k.moveTo(48 + s * 24, HY - 4); k.lineTo(48 + s * 39, HY - 12); k.lineTo(48 + s * 25, HY + 8); k.closePath(); }, SK, r, { x: s < 0 ? 9 : 72, y: HY - 12, w: 15, h: 20 }, { lw: 2.2 });
    else { inkPart(c, k => { k.beginPath(); k.moveTo(48 + s * 24, HY - 4); k.quadraticCurveTo(48 + s * 36, HY - 14, 48 + s * 39, HY - 7); k.quadraticCurveTo(48 + s * 33, HY - 2, 48 + s * 37, HY + 4); k.quadraticCurveTo(48 + s * 30, HY + 7, 48 + s * 25, HY + 8); k.closePath(); }, [150, 212, 202], r, { x: s < 0 ? 8 : 72, y: HY - 14, w: 16, h: 22 }, { lw: 2 });
      c.strokeStyle = rgba(HAIRD, 0.8); c.lineWidth = 0.9; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(48 + s * 26, HY + 1); c.lineTo(48 + s * (33 + i * 1.5), HY - 9 + i * 5); c.stroke(); } }
  }
  inkPart(c, k => { k.beginPath(); k.ellipse(48, HY, 27, 25, 0, 0, TAU); }, SK, r, { x: 21, y: HY - 25, w: 54, h: 50 });
  if (!fem) {
    for (const s of [-1, 1]) {
      inkPart(c, k => { k.beginPath(); k.moveTo(48 + s * 8, HY - 20); k.bezierCurveTo(48 + s * 9, HY - 30, 48 + s * 13, HY - 38, 48 + s * 21, HY - 42); k.bezierCurveTo(48 + s * 19, HY - 34, 48 + s * 18, HY - 28, 48 + s * 17, HY - 19); k.closePath(); }, HORN, r, { x: s < 0 ? 26 : 54, y: HY - 42, w: 16, h: 24 }, { lw: 2.1 });
      c.strokeStyle = rgba([140, 108, 66], 0.95); c.lineWidth = 1.1; for (let i = 0; i < 4; i++) { const yy = HY - 23 - i * 4.5, x0 = 48 + s * (8.5 + i * 1.6), x1 = 48 + s * (16.5 + i * 0.7); c.beginPath(); c.moveTo(x0, yy); c.quadraticCurveTo((x0 + x1) / 2, yy + 2, x1, yy - 1); c.stroke(); }
    }
    inkPart(c, k => { k.beginPath(); k.moveTo(21, HY + 4); for (const [x, y] of [[16, -10], [24, -16], [20, -26], [31, -24], [33, -34], [42, -26], [48, -37], [54, -26], [63, -34], [65, -24], [76, -26], [72, -16], [80, -10], [75, 4]]) k.lineTo(x, HY + y); k.quadraticCurveTo(70, HY - 10, 62, HY - 12); k.lineTo(58, HY - 5); k.lineTo(53, HY - 13); k.lineTo(47, HY - 5); k.lineTo(41, HY - 13); k.lineTo(35, HY - 6); k.quadraticCurveTo(25, HY - 8, 21, HY + 4); k.closePath(); }, HAIR, r, { x: 14, y: HY - 38, w: 68, h: 44 }, { lw: 2.2 });
    c.strokeStyle = rgba(HAIRL, 0.9); c.lineWidth = 1.4; for (const [x, y] of [[30, -22], [42, -28], [56, -28], [67, -22]]) { c.beginPath(); c.moveTo(x, HY + y); c.lineTo(x + 3, HY + y + 8); c.stroke(); }
  } else {
    inkPart(c, k => { k.beginPath(); k.moveTo(20, HY + 14); k.bezierCurveTo(14, HY - 18, 34, HY - 28, 48, HY - 27); k.bezierCurveTo(62, HY - 28, 82, HY - 18, 76, HY + 14); k.quadraticCurveTo(73, HY - 2, 67, HY - 10); k.quadraticCurveTo(60, HY - 6, 55, HY - 14); k.quadraticCurveTo(48, HY - 5, 41, HY - 13); k.quadraticCurveTo(35, HY - 6, 29, HY - 10); k.quadraticCurveTo(23, HY - 2, 20, HY + 14); k.closePath(); }, HAIR, r, { x: 14, y: HY - 28, w: 68, h: 42 });
    c.strokeStyle = rgba(HAIRL, 0.9); c.lineWidth = 1.5; for (const [x, s] of [[32, -1], [42, -1], [55, 1], [64, 1]]) { c.beginPath(); c.moveTo(x, HY - 23); c.quadraticCurveTo(x + s * 4, HY - 18, x + s * 2, HY - 11); c.stroke(); }
    // corona: rametto, foglie, tife e ninfee
    c.strokeStyle = rgba([120, 96, 56], 1); c.lineWidth = 2.2; c.beginPath(); c.moveTo(18, HY - 12); c.quadraticCurveTo(48, HY - 34, 78, HY - 12); c.stroke(); c.strokeStyle = INK; c.lineWidth = 0.7; c.stroke();
    for (const [lx, ly, a] of [[22, -15, -0.9], [30, -22, -0.5], [44, -27, -0.1], [53, -27, 0.2], [66, -22, 0.6], [75, -15, 0.9]]) inkPart(c, k => { k.beginPath(); k.ellipse(lx, HY + ly, 5, 2.3, a, 0, TAU); }, LEAF, r, { x: lx - 5, y: HY + ly - 3, w: 10, h: 6 }, { lw: 1 });
    c.strokeStyle = INK; c.lineWidth = 1.2; for (const [x0, x1, y1] of [[70, 76, -42], [73, 83, -37]]) { c.beginPath(); c.moveTo(x0, HY - 18); c.lineTo(x1, HY + y1); c.stroke(); inkPart(c, k => { k.beginPath(); k.ellipse(x1, HY + y1 + 5, 2.6, 5.5, (x1 - x0) * 0.05, 0, TAU); }, [132, 80, 46], r, { x: x1 - 3, y: HY + y1 - 1, w: 6, h: 11 }, { lw: 1 }); }
    for (const [fx, fy, sc] of [[28, -20, 1.1], [62, -25, 1.25]]) {
      for (let p = 0; p < 9; p++) { const pa = -Math.PI / 2 + (p - 4) * 0.36; c.fillStyle = p % 2 ? '#fffdf4' : '#f2eefc'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.ellipse(fx + Math.cos(pa) * 3.6 * sc, HY + fy + Math.sin(pa) * 3.6 * sc, 1.8 * sc, 4.6 * sc, pa + Math.PI / 2, 0, TAU); c.fill(); c.stroke(); }
      c.fillStyle = '#ffcf3a'; c.beginPath(); c.arc(fx, HY + fy, 2.1 * sc, 0, TAU); c.fill(); c.stroke();
    }
  }
  const BL = fem ? [245, 150, 165] : [235, 100, 80];
  blob(c, 34, HY + 11, 5, BL, r, { layers: 5, alpha: 0.3, edge: false, n: 7 });
  blob(c, 67, HY + 11, 5, BL, r, { layers: 5, alpha: 0.3, edge: false, n: 7 });
  if (fem) { bigEye(c, 41, HY + 2, 5.6, 7.6, [70, 160, 210], true); bigEye(c, 60, HY + 2, 6.2, 7.6, [70, 160, 210], true);
    c.strokeStyle = INK; c.lineWidth = 1.3; for (const [ex, d] of [[41, -1], [60, 1]]) { c.beginPath(); c.moveTo(ex + d * 5, HY - 4); c.lineTo(ex + d * 8, HY - 7); c.stroke(); } }
  else { bigEye(c, 41, HY + 1, 5, 6.8, [120, 70, 36], false); bigEye(c, 60, HY + 1, 5.6, 6.8, [120, 70, 36], false);
    c.strokeStyle = rgba(HAIRD, 1); c.lineWidth = 2; c.beginPath(); c.moveTo(37, HY - 9); c.quadraticCurveTo(41, HY - 11, 45, HY - 8); c.stroke(); c.beginPath(); c.moveTo(56, HY - 8); c.quadraticCurveTo(60, HY - 11, 65, HY - 9); c.stroke(); }
  c.strokeStyle = INK; c.lineWidth = 1.8;
  if (f.attack) { c.fillStyle = '#9a2f2a'; c.beginPath(); c.ellipse(52, HY + 15, 4.5, 3.8, 0, 0, TAU); c.fill(); c.stroke(); }
  else if (!fem) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(44, HY + 12); c.quadraticCurveTo(52, HY + 21, 61, HY + 12); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 0.8; c.beginPath(); c.moveTo(45, HY + 13.5); c.lineTo(60, HY + 13.5); c.stroke(); for (const x of [48.5, 52.5, 56.5]) { c.beginPath(); c.moveTo(x, HY + 13.5); c.lineTo(x, HY + 16.5); c.stroke(); } }
  else { c.lineWidth = 1.6; c.beginPath(); c.arc(52, HY + 11, 3.5, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
  splatter(c, 48, 62, 52, fem ? [[120, 200, 220], [78, 170, 164], [255, 255, 255]] : [HAIR, VEST, HORN, [235, 70, 60]], r, 14);
  return cv;
}
function makeMole() {
  const [cv, c] = mk(160, 160); c.scale(2, 2); const r = mulberry32(9);
  const FUR = [126, 104, 140], PINK = [245, 145, 160];
  inkPart(c, k => { k.beginPath(); k.ellipse(40, 50, 28, 24, 0, 0, TAU); }, FUR, r, { x: 12, y: 26, w: 56, h: 48 }, { hatch: true });
  inkPart(c, k => { k.beginPath(); k.ellipse(40, 58, 15, 12, 0, 0, TAU); }, [220, 200, 212], r, { x: 25, y: 46, w: 30, h: 24 }, { lw: 2 });
  for (const [x, a] of [[16, 0.5], [64, -0.5]]) inkPart(c, k => { k.beginPath(); k.ellipse(x, 62, 8, 5, a, 0, TAU); }, PINK, r, { x: x - 8, y: 57, w: 16, h: 10 }, { lw: 2 });
  inkPart(c, k => { k.beginPath(); k.ellipse(40, 40, 7, 5.5, 0, 0, TAU); }, PINK, r, { x: 33, y: 35, w: 14, h: 11 }, { lw: 2.2 });
  c.strokeStyle = INK; c.lineWidth = 2.2;
  for (const x of [30, 50]) { c.fillStyle = '#ffffffaa'; c.beginPath(); c.arc(x, 31, 6.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x, 31.5, 2, 0, TAU); c.fill(); }
  c.beginPath(); c.moveTo(36.5, 31); c.lineTo(43.5, 31); c.stroke();
  c.beginPath(); c.arc(40, 46, 4, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  splatter(c, 40, 48, 36, [FUR, PINK, [120, 80, 50]], r, 12);
  return cv;
}
function makeBoar(fr) {
  const [cv, c] = mk(170, 120); c.scale(2, 2); const r = mulberry32(40 + fr * 3);
  const B = [184, 128, 86], D = [130, 84, 52], HO = [46, 40, 40];
  c.fillStyle = 'rgba(30,20,15,.25)'; c.beginPath(); c.ellipse(42, 56, 32, 3.5, 0, 0, TAU); c.fill();
  const legs = fr ? [[20, 2], [30, -2], [48, 2], [58, -2]] : [[20, -2], [30, 2], [48, -2], [58, 2]];
  for (const [x, o] of legs) { inkPart(c, k => { k.beginPath(); k.roundRect(x - 4.5 + o, 38, 9, 14, 3); }, x === 30 || x === 58 ? D : B, r, { x: x - 5, y: 38, w: 10, h: 14 }, { lw: 2 }); inkPart(c, k => { k.beginPath(); k.roundRect(x - 5 + o, 50, 10, 5, 1.5); }, HO, r, { x: x - 5, y: 50, w: 10, h: 5 }, { lw: 1.6 }); }
  // coda arricciata con ciuffo
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(13, 30); c.bezierCurveTo(5, 28, 8, 20, 4, 16); c.stroke();
  inkPart(c, k => { k.beginPath(); k.moveTo(4, 17); k.quadraticCurveTo(0, 10, 4, 6); k.quadraticCurveTo(8, 10, 4, 17); k.closePath(); }, D, r, { x: 0, y: 6, w: 8, h: 11 }, { lw: 1.4 });
  inkPart(c, k => { k.beginPath(); k.ellipse(36, 34, 25, 16, 0, 0, TAU); }, B, r, { x: 11, y: 18, w: 50, h: 32 }, { hatch: true });
  c.strokeStyle = rgba(D, 0.9); c.lineWidth = 1.2; for (const [x, y] of [[24, 26], [30, 24], [40, 25], [46, 28]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, y + 4); c.stroke(); }
  // testa grande
  for (const s of [-1, 1]) { const ex = 66 + s * 9; inkPart(c, k => { k.beginPath(); k.moveTo(ex - 5, 18); k.lineTo(ex + s * 2, 3); k.lineTo(ex + 5, 17); k.closePath(); }, B, r, { x: ex - 5, y: 3, w: 10, h: 15 }, { lw: 1.8 }); c.fillStyle = rgba([110, 64, 44], 0.9); c.beginPath(); c.moveTo(ex - 2.5, 16); c.lineTo(ex + s * 1.5, 7); c.lineTo(ex + 2.5, 16); c.closePath(); c.fill(); }
  inkPart(c, k => { k.beginPath(); k.ellipse(66, 28, 16, 14.5, 0, 0, TAU); }, B, r, { x: 50, y: 13, w: 32, h: 30 });
  inkPart(c, k => { k.beginPath(); k.moveTo(58, 16); k.lineTo(61, 9); k.lineTo(64, 15); k.lineTo(67, 7); k.lineTo(70, 15); k.lineTo(74, 10); k.lineTo(74, 17); k.closePath(); }, D, r, { x: 58, y: 7, w: 16, h: 10 }, { lw: 1.5 });
  // occhi grandi e tondi
  for (const ex of [61, 72]) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(ex, 23, 3.9, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(ex + 0.6, 23.6, 2.3, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 1.3, 22.5, 0.9, 0, TAU); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.moveTo(57, 17.5); c.lineTo(62, 17); c.moveTo(71, 17); c.lineTo(76, 17.5); c.stroke();
  // bocca sorridente con lingua
  inkPart(c, k => { k.beginPath(); k.moveTo(62, 38); k.quadraticCurveTo(70, 46, 78, 37); k.closePath(); }, [120, 40, 40], r, { x: 62, y: 37, w: 16, h: 8 }, { lw: 1.5 });
  c.fillStyle = '#ef8a98'; c.beginPath(); c.ellipse(70, 41.5, 3.6, 2, 0, 0, TAU); c.fill();
  // zanne
  for (const [tx, s] of [[61, -1], [79, 1]]) { c.fillStyle = '#fffbea'; c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.moveTo(tx - s * 1, 37); c.quadraticCurveTo(tx + s * 6, 36, tx + s * 5, 26); c.quadraticCurveTo(tx + s * 3, 33, tx - s * 2, 33); c.closePath(); c.fill(); c.stroke(); }
  // grugno rosa
  inkPart(c, k => { k.beginPath(); k.ellipse(70, 32, 8, 6, 0, 0, TAU); }, [236, 150, 150], r, { x: 62, y: 26, w: 16, h: 12 }, { lw: 1.8 });
  c.fillStyle = INK; for (const nx of [67, 73]) { c.beginPath(); c.ellipse(nx, 32, 1.4, 2, 0, 0, TAU); c.fill(); }
  return cv;
}
function makeWolf(fr) {
  const [cv, c] = mk(200, 128); c.scale(2, 2); const r = mulberry32(70 + fr * 3);
  const W = [242, 244, 248], G2 = [214, 222, 232], BL = [150, 196, 232], BLD = [96, 150, 206], PAW = [196, 222, 244];
  const legs = fr ? [[24, 3], [34, -3], [58, 3], [68, -3]] : [[24, -3], [34, 3], [58, -3], [68, 3]];
  for (const [x, o] of legs) { inkPart(c, k => { k.beginPath(); k.roundRect(x - 5.5 + o, 38, 11, 18, 4); }, x === 34 || x === 68 ? G2 : W, r, { x: x - 6, y: 38, w: 12, h: 18 }, { lw: 1.9 }); inkPart(c, k => { k.beginPath(); k.ellipse(x + o + 1, 57, 6.5, 3.6, 0, 0, TAU); }, PAW, r, { x: x - 6, y: 53, w: 14, h: 8 }, { lw: 1.6 }); }
  // coda folta azzurra
  inkPart(c, k => { k.beginPath(); k.moveTo(18, 32); k.bezierCurveTo(4, 32, 0, 20, 4, 8); k.lineTo(7, 14); k.lineTo(9, 4); k.bezierCurveTo(14, 14, 20, 20, 24, 26); k.closePath(); }, BL, r, { x: 0, y: 4, w: 24, h: 28 }, { lw: 1.9 });
  c.strokeStyle = rgba(BLD, 0.9); c.lineWidth = 1.1; for (const [x, y] of [[8, 14], [11, 20], [14, 26]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4, y + 2, x + 7, y + 6); c.stroke(); }
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(8, 10, 2.5, 4, -0.3, 0, TAU); c.fill();
  inkPart(c, k => { k.beginPath(); k.ellipse(44, 34, 28, 15, 0, 0, TAU); }, W, r, { x: 16, y: 19, w: 56, h: 30 });
  c.fillStyle = rgba(G2, 0.9); c.beginPath(); c.ellipse(40, 41, 22, 5, 0, 0, Math.PI); c.fill();
  c.save(); c.translate(72, 34); c.scale(1.2, 1.2); c.translate(-76, -28.5);
  // gorgiera azzurra sul petto
  inkPart(c, k => { k.beginPath(); k.moveTo(62, 26); for (const [x, y] of [[60, 34], [63, 32], [62, 41], [66, 38], [67, 47], [71, 41], [74, 48], [76, 40], [81, 45], [80, 36], [84, 34]]) k.lineTo(x, y); k.closePath(); }, [206, 228, 246], r, { x: 60, y: 26, w: 24, h: 22 }, { lw: 1.6 });
  // orecchie con l'interno rosa
  for (const ex of [70, 87]) { inkPart(c, k => { k.beginPath(); k.moveTo(ex - 6, 16); k.lineTo(ex - 1, 0); k.lineTo(ex + 6, 15); k.closePath(); }, W, r, { x: ex - 6, y: 0, w: 12, h: 16 }, { lw: 1.8 }); c.fillStyle = '#d98ac8'; c.beginPath(); c.moveTo(ex - 3, 14); c.lineTo(ex - 1, 4); c.lineTo(ex + 3, 14); c.closePath(); c.fill(); }
  // testa con ciuffi sulle guance
  inkPart(c, k => { k.beginPath(); k.moveTo(64, 14); k.quadraticCurveTo(78, 6, 92, 14); k.lineTo(96, 22); k.lineTo(93, 25); k.lineTo(96, 30); k.lineTo(91, 31); k.quadraticCurveTo(80, 40, 69, 31); k.lineTo(63, 31); k.lineTo(65, 26); k.lineTo(61, 22); k.closePath(); }, W, r, { x: 61, y: 6, w: 35, h: 32 });
  c.strokeStyle = rgba(BL, 1); c.lineWidth = 1.4; c.beginPath(); c.moveTo(74, 9); c.quadraticCurveTo(78, 14, 76, 18); c.moveTo(80, 9); c.quadraticCurveTo(82, 13, 80, 16); c.stroke();
  for (const ex of [72, 86]) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.ellipse(ex, 21, 4, 4.6, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#38b0e8'; c.beginPath(); c.ellipse(ex, 21.5, 3.1, 3.8, 0, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(ex, 22, 1.8, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 1.2, 20, 1.1, 0, TAU); c.fill(); c.beginPath(); c.arc(ex - 1, 23.5, 0.5, 0, TAU); c.fill(); }
  c.fillStyle = '#2a2730'; c.strokeStyle = INK; c.beginPath(); c.ellipse(79, 27, 2.8, 2, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(78.2, 26.4, 0.7, 0, TAU); c.fill();
  c.fillStyle = '#ef7f9a'; c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); c.moveTo(75, 30); c.quadraticCurveTo(79, 36, 83, 30); c.closePath(); c.fill(); c.stroke();
  c.restore();
  return cv;
}
function makeOwl(fr) {
  const [cv, c] = mk(140, 120); c.scale(2, 2); const r = mulberry32(60 + fr * 5);
  const B = [140, 86, 46], BD = [96, 56, 28], BEL = [206, 160, 108], FACE = [248, 236, 214], OR = [240, 160, 52];
  const wy = fr ? -7 : 6;
  for (const s of [-1, 1]) { inkPart(c, k => { k.beginPath(); k.ellipse(35 + s * 19, 34 + wy * 0.4, 8, 15, s * (0.35 - wy * 0.06), 0, TAU); }, BD, r, { x: 35 + s * 19 - 9, y: 18, w: 18, h: 32 }, { lw: 2 }); c.strokeStyle = rgba(BEL, 0.8); c.lineWidth = 1; for (let i = 0; i < 3; i++) { const yy = 30 + i * 6 + wy * 0.4, xx = 35 + s * 19; c.beginPath(); c.moveTo(xx - 2, yy); c.lineTo(xx, yy + 2); c.lineTo(xx + 2, yy); c.stroke(); } }
  inkPart(c, k => { k.beginPath(); k.ellipse(35, 32, 18, 22, 0, 0, TAU); }, B, r, { x: 17, y: 10, w: 36, h: 44 });
  inkPart(c, k => { k.beginPath(); k.ellipse(35, 42, 11, 11, 0, 0, TAU); }, BEL, r, { x: 24, y: 31, w: 22, h: 22 }, { lw: 1.4 });
  c.strokeStyle = rgba(FACE, 0.9); c.lineWidth = 1.2; for (const [x, y] of [[30, 38], [36, 37], [41, 39], [28, 44], [34, 44], [40, 45], [31, 49], [38, 49]]) { c.beginPath(); c.moveTo(x - 1.8, y); c.quadraticCurveTo(x, y + 2, x + 1.8, y); c.stroke(); }
  // ciuffi
  for (const s of [-1, 1]) inkPart(c, k => { k.beginPath(); k.moveTo(35 + s * 9, 13); k.quadraticCurveTo(35 + s * 18, 9, 35 + s * 21, 3); k.quadraticCurveTo(35 + s * 19, 13, 35 + s * 15, 18); k.closePath(); }, B, r, { x: s < 0 ? 14 : 44, y: 3, w: 12, h: 15 }, { lw: 1.6 });
  c.strokeStyle = rgba(BD, 0.8); c.lineWidth = 1.1; for (const x of [30, 35, 40]) { c.beginPath(); c.moveTo(x - 1.5, 14); c.lineTo(x, 16); c.lineTo(x + 1.5, 14); c.stroke(); }
  // disco facciale a cuore
  inkPart(c, k => { k.beginPath(); k.moveTo(35, 21); k.bezierCurveTo(30, 14, 18, 15, 19, 26); k.bezierCurveTo(20, 33, 30, 35, 35, 36); k.bezierCurveTo(40, 35, 50, 33, 51, 26); k.bezierCurveTo(52, 15, 40, 14, 35, 21); k.closePath(); }, FACE, r, { x: 18, y: 14, w: 34, h: 22 }, { lw: 1.6 });
  for (const x of [28, 42]) { c.strokeStyle = INK; c.lineWidth = 1.4; c.fillStyle = rgba(OR, 1); c.beginPath(); c.arc(x, 25, 6.2, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x, 25, 4.4, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 1.4, 23.4, 1.6, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 1.6, 23.8, 0.8, 0, TAU); c.fill(); }
  c.fillStyle = rgba(OR, 1); c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); c.moveTo(32.5, 30); c.lineTo(37.5, 30); c.lineTo(35, 35); c.closePath(); c.fill(); c.stroke();
  for (const fx of [30, 40]) for (let i = -1; i <= 1; i++) { c.fillStyle = rgba(OR, 1); c.beginPath(); c.ellipse(fx + i * 2.2, 54, 1.2, 2.2, i * 0.3, 0, TAU); c.fill(); c.stroke(); }
  return cv;
}
function makeRock(seed) {
  const [cv, c] = mk(100, 90); c.scale(2, 2); const r = mulberry32(seed);
  const pts = circlePts(25, 24, 17, 8, r, 0.25);
  inkPart(c, k => { k.beginPath(); k.moveTo(pts[0][0], pts[0][1]); for (const p of pts) k.lineTo(p[0], p[1]); k.closePath(); }, [158, 150, 142], r, { x: 7, y: 6, w: 36, h: 36 }, { hatch: true });
  c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(18, 16); c.lineTo(24, 24); c.lineTo(22, 32); c.stroke();
  blob(c, 22, 12, 7, [100, 170, 70], r, { layers: 5, alpha: 0.25, edge: false });
  return cv;
}
function makeBranch(seed) {
  const [cv, c] = mk(150, 70); c.scale(2, 2); const r = mulberry32(seed);
  inkPart(c, k => { k.beginPath(); k.moveTo(3, 15); k.bezierCurveTo(20, 8, 45, 22, 72, 13); k.lineTo(72, 18); k.bezierCurveTo(45, 28, 20, 16, 3, 22); k.closePath(); }, [120, 78, 44], r, { x: 3, y: 8, w: 70, h: 18 }, { lw: 2.2, hatch: true });
  c.fillStyle = rgba([60, 40, 24], 1); c.strokeStyle = INK; c.lineWidth = 1.2;
  for (let i = 0; i < 7; i++) { const x = 8 + i * 9 + r() * 3, up = i % 2 ? -1 : 1, y = up < 0 ? 12 + Math.sin(i) * 2 : 21; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x + 1, y + up * 7); c.lineTo(x + 3, y); c.closePath(); c.fill(); c.stroke(); }
  for (let i = 0; i < 3; i++) { const x = 14 + i * 22; inkPart(c, k => { k.beginPath(); k.ellipse(x, 8, 7, 3.6, -0.5 + r() * 0.4, 0, TAU); }, [84, 176, 66], r, { x: x - 7, y: 4, w: 14, h: 8 }, { lw: 1.6 }); }
  return cv;
}
function makeCloud() {
  const [cv, c] = mk(200, 110); c.scale(2, 2); const r = mulberry32(81);
  inkPart(c, k => { k.beginPath(); k.moveTo(10, 42); k.bezierCurveTo(0, 42, 2, 24, 16, 27); k.bezierCurveTo(16, 10, 40, 8, 44, 20); k.bezierCurveTo(52, 4, 80, 8, 76, 26); k.bezierCurveTo(94, 24, 98, 44, 84, 44); k.closePath(); }, [196, 214, 238], r, { x: 2, y: 6, w: 96, h: 40 });
  return cv;
}
function makeThorns() {
  const [cv, c] = mk(100, 90); c.scale(2, 2); const r = mulberry32(91);
  const spikes = [[-0.5, 26], [-0.2, 34], [0.05, 38], [0.3, 32], [0.55, 24]];
  for (const [a, L] of spikes) {
    c.save(); c.translate(25, 42); c.rotate(a);
    inkPart(c, k => { k.beginPath(); k.moveTo(-5, 0); k.quadraticCurveTo(-2, -L * 0.5, 0, -L); k.quadraticCurveTo(2, -L * 0.5, 5, 0); k.closePath(); }, [96, 150, 56], r, { x: -5, y: -L, w: 10, h: L }, { lw: 2 });
    c.restore();
  }
  blob(c, 25, 42, 10, [90, 60, 36], r, { layers: 6, alpha: 0.2 });
  return cv;
}
function makeItem(type) {
  const [cv, c] = mk(80, 80); c.scale(2, 2); const r = mulberry32(type.length * 31 + type.charCodeAt(0));
  const img = (s, x, y, w, h) => c.drawImage(s, x, y, w, h);
  if (type === 'worm') {
    const P = [240, 132, 150];
    [[8, 28], [14, 22], [20, 26], [26, 20], [32, 16]].forEach(([x, y], i) => inkPart(c, k => { k.beginPath(); k.arc(x, y, i === 4 ? 6 : 5, 0, TAU); }, P, r, { x: x - 6, y: y - 6, w: 12, h: 12 }, { lw: 2 }));
    c.fillStyle = INK; c.beginPath(); c.arc(31, 15, 1.4, 0, TAU); c.arc(34, 15, 1.4, 0, TAU); c.fill();
  } else if (type === 'myco') {
    c.strokeStyle = 'rgba(255,255,240,.85)'; c.lineWidth = 1;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(20, 30); c.quadraticCurveTo(20 + (r() - .5) * 30, 34 + r() * 4, 20 + (r() - .5) * 36, 38); c.stroke(); }
    inkPart(c, k => { k.beginPath(); k.roundRect(15, 18, 10, 14, 4); }, [238, 226, 196], r, { x: 15, y: 18, w: 10, h: 14 }, { lw: 2 });
    inkPart(c, k => { k.beginPath(); k.moveTo(5, 20); k.quadraticCurveTo(8, 4, 20, 4); k.quadraticCurveTo(32, 4, 35, 20); k.quadraticCurveTo(20, 24, 5, 20); k.closePath(); }, [160, 92, 46], r, { x: 5, y: 4, w: 30, h: 20 }, { lw: 2.2 });
  } else if (type === 'seed' || type === 'life') {
    const gold = type === 'life';
    if (gold) blob(c, 20, 22, 17, [255, 230, 120], r, { layers: 8, alpha: 0.13, edge: false });
    inkPart(c, k => { k.beginPath(); k.ellipse(20, 24, 10, 12, 0, 0, TAU); }, gold ? [250, 204, 50] : [214, 150, 64], r, { x: 10, y: 12, w: 20, h: 24 }, { lw: 2.2 });
    inkPart(c, k => { k.beginPath(); k.moveTo(7, 17); k.quadraticCurveTo(20, 2, 33, 17); k.quadraticCurveTo(20, 21, 7, 17); k.closePath(); }, gold ? [196, 122, 24] : [112, 74, 44], r, { x: 7, y: 5, w: 26, h: 16 }, { lw: 2.2, hatch: true });
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 7); c.lineTo(22, 2); c.stroke();
    if (gold) { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 22, 2.2, 0, TAU); c.fill(); }
  } else if (type === 'water') {
    inkPart(c, k => { k.beginPath(); k.moveTo(20, 3); k.quadraticCurveTo(33, 20, 31, 27); k.arc(20, 26, 11, 0.1, Math.PI - 0.1); k.quadraticCurveTo(7, 20, 20, 3); k.closePath(); }, [70, 160, 240], r, { x: 9, y: 3, w: 22, h: 34 }, { lw: 2.2 });
  } else if (type === 'root') {
    inkPart(c, k => { k.beginPath(); k.moveTo(12, 6); k.quadraticCurveTo(30, 4, 28, 12); k.quadraticCurveTo(26, 24, 18, 36); k.quadraticCurveTo(16, 24, 12, 16); k.quadraticCurveTo(8, 10, 12, 6); k.closePath(); }, [226, 136, 60], r, { x: 8, y: 4, w: 22, h: 32 }, { lw: 2.2 });
    c.strokeStyle = INK; c.lineWidth = 1.4; for (const y of [14, 20, 26]) { c.beginPath(); c.moveTo(14, y); c.lineTo(22, y - 1); c.stroke(); }
  } else if (type === 'heart') {
    blob(c, 20, 20, 16, [190, 255, 150], r, { layers: 8, alpha: 0.13, edge: false });
    inkPart(c, k => { k.beginPath(); k.moveTo(20, 4); k.lineTo(32, 20); k.lineTo(20, 36); k.lineTo(8, 20); k.closePath(); }, [70, 210, 100], r, { x: 8, y: 4, w: 24, h: 32 }, { lw: 2.2 });
    c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(17, 15, 2.4, 0, TAU); c.fill();
  } else if (type === 'flood') {
    inkPart(c, k => { k.beginPath(); k.moveTo(3, 34); k.bezierCurveTo(3, 12, 22, 2, 35, 12); k.bezierCurveTo(26, 9, 19, 16, 24, 22); k.bezierCurveTo(28, 26, 37, 24, 37, 34); k.closePath(); }, [50, 140, 235], r, { x: 3, y: 4, w: 34, h: 30 });
    c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(26 + i * 2.5, 12 + (i % 2) * 2, 1.4, 0, TAU); c.fill(); }
  } else if (type === 'slide') img(SPR.rocks[0], 1, 3, 38, 34);
  else if (type === 'branch') { c.save(); c.translate(20, 20); c.rotate(-0.5); c.drawImage(SPR.branch[0], -22, -10, 44, 20); c.restore(); }
  else if (type === 'thorn') { img(SPR.thorns, 2, 0, 36, 32); inkPart(c, k => { k.beginPath(); k.arc(30, 30, 5, 0, TAU); }, [210, 40, 60], r, { x: 25, y: 25, w: 10, h: 10 }, { lw: 1.8 }); }
  else if (type === 'rain') { img(SPR.cloud, 0, 4, 40, 22); c.strokeStyle = '#3b86d8'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(9 + i * 7, 27); c.lineTo(7 + i * 7, 35); c.stroke(); } }
  else if (type === 'boar') img(SPR.boar[0], -2, 6, 44, 31);
  else if (type === 'owl') img(SPR.owl[0], 2, 2, 36, 31);
  else if (type === 'bees') {
    inkPart(c, k => { k.beginPath(); k.moveTo(8, 34); k.quadraticCurveTo(6, 6, 20, 5); k.quadraticCurveTo(34, 6, 32, 34); k.closePath(); }, [244, 192, 56], r, { x: 6, y: 5, w: 28, h: 30 });
    c.strokeStyle = INK; c.lineWidth = 1.6; for (const y of [14, 21, 28]) { c.beginPath(); c.moveTo(9, y); c.quadraticCurveTo(20, y + 2, 31, y); c.stroke(); }
    c.fillStyle = INK; c.beginPath(); c.ellipse(20, 30, 3.5, 3, 0, 0, TAU); c.fill();
  }
  else if (type === 'pinecone') {
    blob(c, 20, 22, 17, [255, 170, 60], r, { layers: 6, alpha: 0.12, edge: false });
    inkPart(c, k => { k.beginPath(); k.ellipse(20, 22, 10, 14, 0, 0, TAU); }, [160, 96, 48], r, { x: 10, y: 8, w: 20, h: 28 }, { lw: 2.2 });
    c.strokeStyle = INK; c.lineWidth = 1.2; for (let y = 12; y < 34; y += 5) { c.beginPath(); c.arc(16, y, 5, 0.2, 1.4); c.stroke(); c.beginPath(); c.arc(24, y, 5, 1.7, 2.9); c.stroke(); }
    c.fillStyle = '#ffd34a'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr = i % 2 ? 3 : 7; c.lineTo(32 + Math.cos(a) * rr, 8 + Math.sin(a) * rr); } c.fill();
  } else if (type === 'maple') {
    for (const sg of [-1, 1]) inkPart(c, k => { k.beginPath(); k.moveTo(20, 30); k.bezierCurveTo(20 + sg * 4, 18, 20 + sg * 18, 4, 20 + sg * 16, 2); k.bezierCurveTo(20 + sg * 8, 6, 20 + sg * 2, 18, 20, 30); k.closePath(); }, [220, 120, 56], r, { x: sg < 0 ? 3 : 20, y: 2, w: 17, h: 28 }, { lw: 2 });
    inkPart(c, k => { k.beginPath(); k.arc(20, 31, 5, 0, TAU); }, [150, 90, 40], r, { x: 15, y: 26, w: 10, h: 10 }, { lw: 2 });
  } else if (type === 'ivy') {
    c.strokeStyle = '#3d7a2e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(4, 36); c.bezierCurveTo(14, 26, 8, 14, 22, 10); c.quadraticCurveTo(32, 8, 36, 2); c.stroke();
    for (const [x, y, a] of [[10, 28, -0.6], [16, 14, 0.4], [30, 8, -0.3]]) inkPart(c, k => { k.beginPath(); k.ellipse(x, y, 7, 5.5, a, 0, TAU); }, [70, 176, 70], r, { x: x - 7, y: y - 6, w: 14, h: 12 }, { lw: 1.8 });
  } else if (type === 'acacia') {
    inkPart(c, k => { k.beginPath(); k.moveTo(6, 36); k.lineTo(36, 3); k.lineTo(14, 38); k.closePath(); }, [238, 228, 196], r, { x: 6, y: 3, w: 30, h: 35 }, { lw: 2 });
    inkPart(c, k => { k.beginPath(); k.ellipse(10, 36, 6, 4, -0.8, 0, TAU); }, [120, 76, 40], r, { x: 4, y: 32, w: 12, h: 8 }, { lw: 1.8 });
  } else if (type === 'nettle') {
    inkPart(c, k => { k.beginPath(); k.moveTo(20, 2); for (let i = 1; i <= 6; i++) { k.lineTo(20 + 9 + (i % 2) * 4 - i * 0.6, 2 + i * 5); } k.lineTo(20, 36); for (let i = 6; i >= 1; i--) { k.lineTo(20 - 9 - (i % 2) * 4 + i * 0.6, 2 + i * 5); } k.closePath(); }, [84, 170, 58], r, { x: 6, y: 2, w: 28, h: 34 }, { lw: 2 });
    c.strokeStyle = 'rgba(40,90,30,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(20, 4); c.lineTo(20, 36); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 0.8; for (let i = 0; i < 10; i++) { const x = 10 + r() * 20, y = 6 + r() * 28; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, y - 2); c.stroke(); }
  } else if (type === 'sap') {
    inkPart(c, k => { k.beginPath(); k.moveTo(20, 3); k.quadraticCurveTo(33, 20, 31, 27); k.arc(20, 26, 11, 0.1, Math.PI - 0.1); k.quadraticCurveTo(7, 20, 20, 3); k.closePath(); }, [240, 160, 36], r, { x: 9, y: 3, w: 22, h: 34 }, { lw: 2.2 });
    c.fillStyle = '#fff7d0'; c.beginPath(); c.arc(16, 22, 2.6, 0, TAU); c.fill();
  } else if (type === 'bark') {
    inkPart(c, k => { k.beginPath(); k.moveTo(8, 6); k.quadraticCurveTo(20, 2, 32, 6); k.quadraticCurveTo(33, 26, 20, 37); k.quadraticCurveTo(7, 26, 8, 6); k.closePath(); }, [146, 94, 54], r, { x: 7, y: 2, w: 26, h: 35 }, { lw: 2.2 });
    c.strokeStyle = 'rgba(60,36,20,.8)'; c.lineWidth = 1.3; for (const x of [14, 20, 26]) { c.beginPath(); c.moveTo(x, 7); c.quadraticCurveTo(x + 2, 18, x - 1, 32); c.stroke(); }
  }
  splatter(c, 20, 20, 18, [[255, 110, 90], [90, 180, 80], [70, 140, 235]], r, 8);
  return cv;
}
function makeTree(seed, blossom, v = 0) {
  const [cv, c] = mk(150, 175); const r = mulberry32(seed), r2 = mulberry32(seed * 7 + v * 131 + 1);
  wash(c, [[66, 172], [70, 104], [81, 104], [86, 172]], [126, 78, 44], r, { layers: 10, alpha: 0.14, amt: 0.1 });
  c.strokeStyle = rgba(INKC, 0.55); c.lineWidth = 1.4;
  const j = () => (r2() - 0.5) * 2;
  c.beginPath(); c.moveTo(67 + j(), 172); c.quadraticCurveTo(71 + j(), 140, 70, 108); c.stroke(); c.beginPath(); c.moveTo(85 + j(), 172); c.quadraticCurveTo(80 + j(), 140, 81, 108); c.stroke();
  c.strokeStyle = rgba([70, 45, 30], 0.4); c.lineWidth = 1; for (let i = 0; i < 6; i++) { const y = 118 + i * 9 + j(); c.beginPath(); c.moveTo(71, y); c.lineTo(80, y + 3); c.stroke(); }
  blob(c, 84, 84, 52, [30, 96, 52], r, { layers: 14, alpha: 0.075 });
  blob(c, 75, 70, 50, pick([[66, 160, 56], [84, 172, 50], [50, 150, 80]], r), r, { layers: 16, alpha: 0.08 });
  for (let i = 0; i < 5; i++) blob(c, 75 + (r() - .5) * 56, 70 + (r() - .5) * 44, 20 + r() * 14, pick([[110, 196, 66], [50, 140, 64], [150, 206, 52], [70, 176, 130]], r), r, { layers: 9, alpha: 0.09 });
  blob(c, 58, 50, 18, [216, 236, 110], r, { layers: 8, alpha: 0.12 });
  if (r() < 0.3) blob(c, 92, 64, 12, [240, 150, 40], r, { layers: 6, alpha: 0.14 });
  if (blossom) for (let i = 0; i < 8; i++) blob(c, 75 + (r() - .5) * 70, 68 + (r() - .5) * 50, 4 + r() * 4, pick([[236, 50, 44], [250, 104, 80], [222, 40, 120]], r), r, { layers: 5, alpha: 0.34, n: 7 });
  // contorno a matita (diverso per ogni variante: linea che "vibra") e tratteggio d'ombra
  sketchOutline(c, deform(circlePts(76, 72, 55, 12, r2, 0.16), 2, 0.07, r2), 0.55, 1.5, r2);
  c.save(); c.beginPath(); c.arc(86, 86, 44, -0.3, 2.2); c.closePath(); c.clip();
  c.strokeStyle = rgba([20, 60, 30], 0.25); c.lineWidth = 1; const o = r2() * 4; for (let k = 20; k < 160; k += 5) { c.beginPath(); c.moveTo(k + o, 140); c.lineTo(k + o + 40, 60); c.stroke(); }
  c.restore();
  splatter(c, 75, 75, 62, [[70, 160, 60], [230, 70, 50], [250, 200, 60], [120, 90, 60]], r2, 12);
  return cv;
}
function makeDead(seed) {
  const [cv, c] = mk(150, 175); const r = mulberry32(seed);
  wash(c, [[68, 172], [71, 100], [80, 100], [84, 172]], [92, 84, 80], r, { layers: 10, alpha: 0.13, amt: 0.1 });
  c.strokeStyle = 'rgba(50,44,42,.85)'; c.lineCap = 'round';
  function br(x, y, a, len, w) {
    if (len < 8) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + (r() - .5) * 8, (y + y2) / 2, x2, y2); c.stroke();
    br(x2, y2, a - 0.4 - r() * 0.3, len * 0.68, w * 0.65); br(x2, y2, a + 0.4 + r() * 0.3, len * 0.68, w * 0.65);
  }
  br(75, 106, -Math.PI / 2, 34, 6);
  for (let i = 0; i < 4; i++) blob(c, 75 + (r() - .5) * 70, 60 + (r() - .5) * 50, 14 + r() * 10, [120, 112, 100], r, { layers: 5, alpha: 0.06 });
  return cv;
}
function makeStump() {
  const [cv, c] = mk(60, 40); const r = mulberry32(5);
  blob(c, 30, 22, 16, [126, 82, 48], r, { layers: 10, alpha: 0.14 });
  c.strokeStyle = rgba(INKC, 0.7); c.lineWidth = 1.2; c.beginPath(); c.ellipse(30, 20, 9, 5, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(30, 20, 4, 2.4, 0, 0, TAU); c.stroke();
  return cv;
}
function makeFlower(seed) {
  const [cv, c] = mk(44, 44); const r = mulberry32(seed);
  blob(c, 22, 27, 12, [70, 166, 60], r, { layers: 8, alpha: 0.13 });
  const col = pick([[236, 46, 40], [250, 100, 70], [220, 40, 110], [250, 200, 40], [255, 130, 170], [150, 90, 230]], r);
  for (let i = 0; i < 6; i++) blob(c, 22 + (r() - .5) * 14, 17 + (r() - .5) * 11, 4 + r() * 3, col, r, { layers: 5, alpha: 0.34, n: 7 });
  c.fillStyle = rgba(col.map(v => v * 0.5), 0.8); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(22 + (r() - .5) * 12, 17 + (r() - .5) * 10, 1, 0, TAU); c.fill(); }
  sketchOutline(c, deform(circlePts(22, 18, 9, 7, r, 0.2), 1, 0.1, r), 0.4, 0.8, r);
  return cv;
}
function makeOil(seed, under) {
  const [cv, c] = mk(100, 100); const r = mulberry32(seed);
  const base = under ? [36, 18, 40] : [30, 24, 36];
  blob(c, 50, 50, 34, base, r, { layers: 16, alpha: 0.09, j: 0.3 });
  blob(c, 50 + (r() - .5) * 20, 50 + (r() - .5) * 20, 20, [12, 10, 16], r, { layers: 10, alpha: 0.12 });
  blob(c, 44, 44, 14, under ? [110, 40, 120] : [80, 70, 150], r, { layers: 5, alpha: 0.05, edge: false });
  return cv;
}
function makeSeedSprite() {
  const [cv, c] = mk(28, 28); const r = mulberry32(3);
  inkPart(c, k => { k.beginPath(); k.ellipse(14, 15, 6, 7.5, 0, 0, TAU); }, [214, 150, 64], r, { x: 8, y: 8, w: 12, h: 15 }, { lw: 1.8 });
  inkPart(c, k => { k.beginPath(); k.moveTo(7, 12); k.quadraticCurveTo(14, 3, 21, 12); k.closePath(); }, [112, 74, 44], r, { x: 7, y: 4, w: 14, h: 8 }, { lw: 1.8 });
  return cv;
}
const PONDS = [[330, 380, 100, 62], [1270, 400, 115, 70], [400, 1240, 105, 66], [1200, 1210, 125, 76], [800, 1430, 90, 52]];
const inPond = (x, y) => PONDS.some(([px, py, rx, ry]) => ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 1);
function drawPond(c, px, py, rx, ry, r) {
  const path = (k, sc) => { k.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, w = 1 + Math.sin(a * 3 + px) * 0.06 + Math.sin(a * 5 + py) * 0.04; const X = px + Math.cos(a) * rx * sc * w, Y = py + Math.sin(a) * ry * sc * w; i ? k.lineTo(X, Y) : k.moveTo(X, Y); } k.closePath(); };
  c.fillStyle = 'rgba(214,190,130,.85)'; path(c, 1.14); c.fill();
  const g = c.createRadialGradient(px - rx * 0.2, py - ry * 0.3, 4, px, py, rx); g.addColorStop(0, '#9fdcf0'); g.addColorStop(0.55, '#4fa8d8'); g.addColorStop(1, '#2f78b0');
  c.fillStyle = g; path(c, 1); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = px + (r() - .5) * rx, y = py + (r() - .5) * ry * 0.8; c.beginPath(); c.ellipse(x, y, 10 + r() * 10, 3, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  for (let i = 0; i < 4; i++) { const a = r() * TAU, x = px + Math.cos(a) * rx * 0.55, y = py + Math.sin(a) * ry * 0.5; c.fillStyle = '#4fa040'; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 11, 0.3, TAU - 0.2); c.closePath(); c.fill(); c.stroke(); if (r() < 0.5) { c.fillStyle = '#ff9ec4'; for (let p = 0; p < 6; p++) { c.beginPath(); c.ellipse(x + Math.cos(p) * 3, y - 3 + Math.sin(p) * 2, 3, 1.6, p, 0, TAU); c.fill(); } } }
  c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.9 + r() * 1.2), x = px + Math.cos(a) * rx * 1.02, y = py + Math.sin(a) * ry * 1.02; c.strokeStyle = '#3d7a2a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 6, y - 22 - r() * 12); c.stroke(); if (r() < 0.4) { c.strokeStyle = '#7a4a26'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x, y - 26); c.stroke(); } }
}
function makeGround() {
  const [cv, c] = mk(WORLD, WORLD); const r = mulberry32(42);
  c.fillStyle = '#f4ecd2'; c.fillRect(0, 0, WORLD, WORLD);
  const cols = [[100, 196, 66], [64, 176, 80], [160, 210, 56], [50, 156, 90], [196, 216, 70], [236, 204, 80], [80, 190, 176], [126, 200, 46]];
  for (let i = 0; i < 240; i++) blob(c, r() * WORLD, r() * WORLD, 70 + r() * 110, pick(cols, r), r, { layers: 9, alpha: 0.055, edgeA: 0.1 });
  blob(c, WORLD / 2, WORLD / 2, 150, [240, 220, 110], r, { layers: 12, alpha: 0.06 });
  for (let i = 0; i < 600; i++) blob(c, r() * WORLD, r() * WORLD, 6 + r() * 16, pick([[50, 130, 50], [110, 180, 60], [40, 110, 70], [200, 170, 70]], r), r, { layers: 3, alpha: 0.11, n: 7, edge: false });
  c.strokeStyle = rgba([30, 70, 30], 0.32); c.lineWidth = 1; c.lineCap = 'round';
  for (let i = 0; i < 1300; i++) { const x = r() * WORLD, y = r() * WORLD; c.beginPath(); c.moveTo(x - 3, y - 4); c.lineTo(x, y); c.lineTo(x + 2, y - 6); c.lineTo(x + 4, y - 1); c.stroke(); }
  for (let i = 0; i < 260; i++) {
    const x = r() * WORLD, y = r() * WORLD, col = pick([[240, 60, 50], [255, 215, 60], [255, 255, 255], [190, 110, 240], [255, 130, 180]], r);
    for (let k = 0; k < 5; k++) { c.fillStyle = rgba(col, 0.75); c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 2.6, y + Math.sin(k * 1.26) * 2.6, 1.9, 0, TAU); c.fill(); }
    c.fillStyle = rgba([240, 180, 40], 0.9); c.beginPath(); c.arc(x, y, 1.3, 0, TAU); c.fill();
  }
  for (const [px, py, rx, ry] of PONDS) drawPond(c, px, py, rx, ry, r);
  const g = c.createRadialGradient(WORLD / 2, WORLD / 2, WORLD * 0.42, WORLD / 2, WORLD / 2, WORLD * 0.75);
  g.addColorStop(0, 'rgba(160,120,80,0)'); g.addColorStop(1, 'rgba(160,120,80,.4)'); c.fillStyle = g; c.fillRect(0, 0, WORLD, WORLD);
  return cv;
}
function makeUnder(trees) {
  const [cv, c] = mk(WORLD, WORLD); const r = mulberry32(77);
  c.fillStyle = '#946a44'; c.fillRect(0, 0, WORLD, WORLD);
  const cols = [[170, 110, 64], [130, 84, 52], [190, 136, 80], [116, 76, 60], [150, 96, 84]];
  for (let y = 0; y < WORLD; y += 50) wash(c, [[-50, y], [WORLD / 2, y - 20 + r() * 40], [WORLD + 50, y], [WORLD + 50, y + 70], [WORLD / 2, y + 60 + r() * 30], [-50, y + 70]], pick(cols, r), r, { layers: 6, alpha: 0.06, amt: 0.12 });
  for (let i = 0; i < 160; i++) blob(c, r() * WORLD, r() * WORLD, 50 + r() * 80, pick(cols, r), r, { layers: 5, alpha: 0.05 });
  for (const tr of trees) {
    c.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      let x = tr.x, y = tr.y, a = r() * TAU, w = 5;
      c.strokeStyle = rgba([226, 180, 116], 0.6);
      for (let s = 0; s < 9; s++) { const nx = x + Math.cos(a) * 14, ny = y + Math.sin(a) * 14; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny; a += (r() - .5) * 0.8; w *= 0.84; }
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = r() * WORLD, y = r() * WORLD, s = 6 + r() * 14;
    blob(c, x, y, s, pick([[160, 154, 146], [186, 166, 130], [126, 120, 126]], r), r, { layers: 6, alpha: 0.18, edgeA: 0.45 });
  }
  c.strokeStyle = rgba([60, 36, 20], 0.25); for (let i = 0; i < 700; i++) { const x = r() * WORLD, y = r() * WORLD; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 1); c.stroke(); }
  return cv;
}
function makePaper() {
  const [cv, c] = mk(256, 256); const id = c.createImageData(256, 256); const r = mulberry32(1);
  for (let i = 0; i < 256 * 256; i++) { const v = 210 + r() * 45; id.data[i * 4] = v; id.data[i * 4 + 1] = v - 4; id.data[i * 4 + 2] = v - 12; id.data[i * 4 + 3] = 255; }
  c.putImageData(id, 0, 0);
  c.strokeStyle = 'rgba(150,130,100,.2)'; for (let i = 0; i < 90; i++) { c.beginPath(); const x = r() * 256, y = r() * 256; c.moveTo(x, y); c.lineTo(x + (r() - .5) * 30, y + (r() - .5) * 30); c.stroke(); }
  return cv.toDataURL();
}

// ============================================================ canvas e camera
const bgC = $('bg'), fgC = $('fg'), glC = $('gl');
const bctx = bgC.getContext('2d'), fctx = fgC.getContext('2d');
const V = { w: 800, h: 450, S: 1, dpr: 1, cx: 0, cy: 0, shake: 0 };
const ALPHA = 0.62, COSA = Math.cos(ALPHA), SINA = Math.sin(ALPHA);
let renderer, scene, camera, sun, shadowPlane;
const g3 = (v, x, y, h = 0) => v.set(x, -y / COSA, h);
function resize() {
  const W = innerWidth, H = innerHeight;
  if (W < 20 || H < 20) return;
  V.dpr = Math.min(devicePixelRatio || 1, 2);
  V.S = Math.min(W, H) / (W > H ? 430 : 440);
  V.w = W / V.S; V.h = H / V.S;
  for (const c of [bgC, fgC]) { c.width = W * V.dpr | 0; c.height = H * V.dpr | 0; }
  if (renderer) {
    renderer.setPixelRatio(Math.min(V.dpr, 2)); renderer.setSize(W, H, false);
    camera.left = -V.w / 2; camera.right = V.w / 2; camera.top = V.h / 2; camera.bottom = -V.h / 2; camera.updateProjectionMatrix();
  }
}
addEventListener('resize', resize);
try { new ResizeObserver(() => resize()).observe(document.getElementById('game')); } catch (e) { }

// ---------- texture procedurali per i materiali "reali"
const TX = {};
function makeTextures() {
  const r = mulberry32(11);
  let [cv, c] = mk(512, 512);
  c.fillStyle = '#ececec'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${70 + r() * 40 | 0},${58 + r() * 30 | 0},44,${r() * 0.07})`; c.beginPath(); c.arc(r() * 512, r() * 512, 2 + r() * 34, 0, TAU); c.fill(); }
  for (let i = 0; i < 160; i++) { const x = r() * 512, y = r() * 512, h = 20 + r() * 140, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(70,50,35,.18)'); g.addColorStop(1, 'rgba(70,50,35,0)'); c.fillStyle = g; c.fillRect(x, y, 1 + r() * 3, h); }
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${150 + r() * 40 | 0},${70 + r() * 25 | 0},30,${0.15 + r() * 0.3})`; c.beginPath(); c.arc(r() * 512, r() * 512, 1 + r() * 6, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.8; for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 40, y + (r() - .5) * 12); c.stroke(); }
  TX.grime = new THREE.CanvasTexture(cv); TX.grime.colorSpace = THREE.SRGBColorSpace; TX.grime.wrapS = TX.grime.wrapT = THREE.RepeatWrapping; TX.grime.anisotropy = 4;
  const grimeCv = cv;
  [cv, c] = mk(256, 256); const id = c.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = 150 + r() * 105; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  c.putImageData(id, 0, 0); c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 200; i++) { c.beginPath(); c.arc(r() * 256, r() * 256, 2 + r() * 14, 0, TAU); c.fill(); }
  TX.rough = new THREE.CanvasTexture(cv); TX.rough.wrapS = TX.rough.wrapT = THREE.RepeatWrapping;
  const S = 256; [cv, c] = mk(S, S);
  c.fillStyle = 'rgb(128,128,128)'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) { const v = 110 + r() * 40 | 0; c.fillStyle = `rgba(${v},${v},${v},.3)`; c.beginPath(); c.arc(r() * S, r() * S, 2 + r() * 10, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgb(50,50,50)'; c.lineWidth = 2.5; for (let k = 0; k <= S; k += 128) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, S); c.stroke(); c.beginPath(); c.moveTo(0, k); c.lineTo(S, k); c.stroke(); }
  c.fillStyle = 'rgb(230,230,230)'; for (let k = 0; k <= S; k += 128) for (let s = 8; s < S; s += 16) { c.beginPath(); c.arc(k + 6, s, 1.8, 0, TAU); c.arc(s, k + 6, 1.8, 0, TAU); c.fill(); }
  const d = c.getImageData(0, 0, S, S).data, [cv2, c2] = mk(S, S), o = c2.createImageData(S, S);
  const hgt = (x, y) => d[(((y + S) % S) * S + ((x + S) % S)) * 4];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = -(hgt(x + 1, y) - hgt(x - 1, y)) / 255 * 3, ny = (hgt(x, y + 1) - hgt(x, y - 1)) / 255 * 3, l = hyp(nx, ny, 1);
    const i = (y * S + x) * 4; o.data[i] = (nx / l * 0.5 + 0.5) * 255; o.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; o.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; o.data[i + 3] = 255;
  }
  c2.putImageData(o, 0, 0);
  TX.normal = new THREE.CanvasTexture(cv2); TX.normal.wrapS = TX.normal.wrapT = THREE.RepeatWrapping;
  [cv, c] = mk(128, 128); c.fillStyle = '#f0b81a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#121212';
  for (let i = -128; i < 256; i += 40) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 20, 0); c.lineTo(i - 108, 128); c.lineTo(i - 128, 128); c.fill(); }
  c.globalCompositeOperation = 'multiply'; c.drawImage(grimeCv, 0, 0, 128, 128); c.globalCompositeOperation = 'source-over';
  TX.haz = new THREE.CanvasTexture(cv); TX.haz.colorSpace = THREE.SRGBColorSpace; TX.haz.wrapS = TX.haz.wrapT = THREE.RepeatWrapping;
  [cv, c] = mk(64, 64); const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  TX.soft = new THREE.CanvasTexture(cv);
}
const paint = (color, metal = 0.45, rough = 0.6, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, clearcoat: metal < 0.7 ? 0.3 : 0.05, clearcoatRoughness: 0.3, envMapIntensity: 0.7, map: TX.grime, roughnessMap: TX.rough, normalMap: TX.normal, normalScale: new THREE.Vector2(o.ns ?? 0.6, o.ns ?? 0.6), ...o.x });
const chrome = () => new THREE.MeshStandardMaterial({ color: 0xe4e8ec, metalness: 1, roughness: 0.14 });
const rubber = () => new THREE.MeshStandardMaterial({ color: 0x18181a, metalness: 0, roughness: 0.92, normalMap: TX.normal, normalScale: new THREE.Vector2(1.2, 1.2) });
const glass = () => new THREE.MeshStandardMaterial({ color: 0x0e1a24, metalness: 0.9, roughness: 0.04, envMapIntensity: 2, transparent: true, opacity: 0.88 });
const glowM = (c, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
function at(p, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m; }
const rbox = (w, h, d, r, mat) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.05, h / 2 - 0.05, d / 2 - 0.05)), mat);
const cyl = (rt, rb, h, mat, seg = 18) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
function beam(a, b, r, mat, seg = 10) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const m = mesh(new THREE.CylinderGeometry(r, r, L, seg), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m; }
function piston(p, a, b, r, dark, chr) { const mid = a.clone().lerp(b, 0.55); p.add(beam(a, mid, r * 1.5, dark)); p.add(beam(mid.clone().lerp(a, 0.15), b, r * 0.8, chr)); }
function trussGeo(h, w, r = 1.3) {
  const geos = [];
  const add = (a, b, rr) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const g = new THREE.CylinderGeometry(rr, rr, L, 6); const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), q, V3(1, 1, 1))); geos.push(g); };
  const hw = w / 2, cs = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]], seg = w * 1.15, n = Math.max(2, Math.floor(h / seg));
  for (const c of cs) add(V3(c[0], 0, c[1]), V3(c[0] * 0.55, h, c[1] * 0.55), r);
  for (let i = 0; i < n; i++) {
    const y0 = i * h / n, y1 = (i + 1) * h / n, s0 = lerp(1, 0.55, y0 / h), s1 = lerp(1, 0.55, y1 / h);
    for (let k = 0; k < 4; k++) { const a = cs[k], b = cs[(k + 1) % 4]; add(V3(a[0] * s0, y0, a[1] * s0), V3(b[0] * s0, y0, b[1] * s0), r * 0.6); add(V3(a[0] * s0, y0, a[1] * s0), V3(b[0] * s1, y1, b[1] * s1), r * 0.5); }
  }
  return mergeGeometries(geos);
}
function makeTrack(len, h, w, rub, stl) {
  const g = new THREE.Group(); const r = h / 2, st = len - h, per = 2 * st + TAU * r, n = Math.floor(per / 4.2);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1.8, w), rub, n); im.castShadow = true; g.add(im);
  const k = Math.max(3, Math.round(st / 14) + 1);
  for (let i = 0; i < k; i++) { const x = -st / 2 + st * i / (k - 1), big = i === 0 || i === k - 1; at(g, cyl(r * (big ? 0.86 : 0.62), r * (big ? 0.86 : 0.62), w * 0.75, stl, 16), x, big ? r : r * 0.66, 0, Math.PI / 2); }
  at(g, rbox(st + 2, h * 0.32, w * 0.4, 1, stl), 0, r, w * 0.45);
  const dm = new THREE.Object3D();
  g.userData.update = off => {
    for (let i = 0; i < n; i++) {
      let s = ((i * per / n + off) % per + per) % per, x, y, rot;
      if (s < st) { x = st / 2 - s; y = 0.9; rot = 0; }
      else if ((s -= st) < Math.PI * r) { const a = s / r; x = -st / 2 - Math.sin(a) * r; y = r - Math.cos(a) * (r - 0.9); rot = -a; }
      else if ((s -= Math.PI * r) < st) { x = -st / 2 + s; y = 2 * r - 0.9; rot = Math.PI; }
      else { s -= st; const a = s / r; x = st / 2 + Math.sin(a) * r; y = r + Math.cos(a) * (r - 0.9); rot = Math.PI - a; }
      dm.position.set(x, y, 0); dm.rotation.set(0, 0, rot); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  g.userData.update(0);
  return g;
}
function rig() { const root = new THREE.Group(); root.rotation.x = Math.PI / 2; const inner = new THREE.Group(); root.add(inner); return { root, inner, spin: [], blink: [], eyes: [], mats: [], tracks: [], exhaust: [] }; }
function lights(p, x, y, zs) { for (const z of zs) { at(p, cyl(2.2, 2.2, 1.5, glowM(0xfff2c0, 2.5), 12), x, y, z, 0, 0, Math.PI / 2); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.soft, color: 0xffe6a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x + 3, y, z); sp.scale.setScalar(12); p.add(sp); } }
let logoTex;
function decal(p, w, h, x, y, z, ry = 0) {
  if (!logoTex) {
    const [cv, c] = mk(256, 80); c.fillStyle = '#111'; c.fillRect(6, 10, 244, 60); c.fillStyle = '#f2c21b'; c.fillRect(6, 10, 14, 60);
    c.fillStyle = '#f4f4f4'; c.font = 'bold 40px Arial, sans-serif'; c.fillText('OLEUM', 30, 52); c.fillStyle = '#2ee6ff'; c.font = 'bold 15px Arial, sans-serif'; c.fillText('AI-DRIVE', 172, 34); c.fillStyle = '#f2c21b'; c.fillText('Nº ' + (10 + (Math.random() * 89 | 0)), 172, 58);
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 140; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.5})`; c.fillRect(Math.random() * 256, Math.random() * 80, 1 + Math.random() * 6, 1 + Math.random() * 3); }
    logoTex = new THREE.CanvasTexture(cv); logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 4;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, roughness: 0.5, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m;
}

function drillMesh() {
  const R = rig(), g = R.inner;
  const red = paint(0xa8231b, 0.35, 0.55), steel = paint(0x8a9098, 0.85, 0.4), dark = paint(0x2a2c30, 0.5, 0.75), yel = paint(0xd8a018, 0.4, 0.55), rub = rubber(), chr = chrome();
  R.mats = [red, steel, dark, yel];
  for (const z of [-22, 22]) { const tr = makeTrack(82, 18, 11, rub, steel); tr.position.z = z; g.add(tr); R.tracks.push(tr); }
  at(g, rbox(74, 10, 34, 2, dark), 0, 19, 0);
  at(g, rbox(42, 22, 42, 3, red), -14, 35, 0); decal(g, 34, 10.6, -14, 36, 21.1); decal(g, 34, 10.6, -14, 36, -21.1, Math.PI);
  at(g, rbox(10, 3, 42, 1, steel), -14, 47, 0);
  for (let i = 0; i < 5; i++) at(g, rbox(1.2, 10, 28, 0.4, dark), -30 + i * 4, 36, 0);
  at(g, rbox(18, 20, 18, 3, red), 20, 34, -11);
  at(g, mesh(new THREE.BoxGeometry(0.8, 11, 14), glass()), 29.4, 37, -11);
  at(g, mesh(new THREE.BoxGeometry(14, 11, 0.8), glass()), 20, 37, -20.4);
  lights(g, 30, 27, [-17, -5]);
  at(g, rbox(6, 4, 40, 1, new THREE.MeshStandardMaterial({ map: TX.haz, metalness: 0.4, roughness: 0.5 })), 36, 20, 0);
  at(g, cyl(1.8, 1.8, 18, dark, 10), -28, 54, 15); at(g, cyl(2.3, 2.3, 2, chr, 10), -28, 63, 15); R.exhaust.push(V3(-28, 65, 15));
  const mast = new THREE.Group(); mast.position.set(-30, 47, 0); g.add(mast); R.mast = mast;
  at(mast, mesh(trussGeo(96, 12), yel), 0, 0, 0);
  const pipe = at(mast, cyl(1.8, 1.8, 92, chr, 10), 0, 46, 0); R.spin.push(pipe);
  at(mast, rbox(16, 7, 16, 2, red), 0, 96, 0);
  const lamp = at(mast, mesh(new THREE.SphereGeometry(3.2, 12, 8), glowM(0xff2a2a, 4)), 0, 102, 0); R.blink.push(lamp);
  mast.rotation.z = -Math.PI / 2 + 0.06;
  const eye = at(g, mesh(new THREE.SphereGeometry(2.6, 14, 10), glowM(0x2ee6ff)), 29.6, 30, -3); R.eyes.push(eye);
  return R;
}
function dozerMesh() {
  const R = rig(), g = R.inner;
  const body = paint(0xe3a01b, 0.35, 0.5), dark = paint(0x26282c, 0.5, 0.75), steel = paint(0x9aa0a8, 0.9, 0.35), rub = rubber(), chr = chrome(), gl = glass();
  R.mats = [body, dark, steel];
  for (const z of [-21, 21]) { const tr = makeTrack(70, 18, 10, rub, steel); tr.position.z = z; g.add(tr); R.tracks.push(tr); }
  at(g, rbox(62, 10, 30, 2, dark), 0, 19, 0);
  at(g, rbox(36, 17, 32, 3, body), -12, 32, 0); decal(g, 28, 8.8, -12, 31, 16.1); decal(g, 28, 8.8, -12, 31, -16.1, Math.PI);
  for (let i = 0; i < 6; i++) at(g, rbox(1, 1.5, 24, 0.4, dark), -24 + i * 4, 41, 0);
  at(g, rbox(3, 13, 26, 1, dark), -30.5, 31, 0);
  for (const [x, z] of [[7, -13], [7, 13], [23, -13], [23, 13]]) at(g, rbox(2.2, 24, 2.2, 0.6, body), x, 40, z);
  at(g, rbox(21, 2.6, 30, 1, body), 15, 53, 0);
  at(g, mesh(new THREE.BoxGeometry(0.6, 19, 24), gl), 23, 40, 0);
  at(g, mesh(new THREE.BoxGeometry(14, 19, 0.6), gl), 15, 40, -13);
  at(g, mesh(new THREE.BoxGeometry(14, 19, 0.6), gl), 15, 40, 13);
  at(g, rbox(8, 8, 8, 1, dark), 12, 32, 0);
  const bladeM = paint(0x8e949c, 0.85, 0.45, { x: { side: THREE.DoubleSide } }); R.mats.push(bladeM);
  at(g, mesh(new THREE.CylinderGeometry(15, 15, 54, 20, 1, true, -Math.PI / 2 - 0.55, 1.1), bladeM), 52, 17, 0, Math.PI / 2, 0, 0);
  for (const z of [-27, 27]) at(g, rbox(10, 16, 1.5, 0.5, steel), 40, 17, z);
  for (const z of [-15, 15]) { at(g, rbox(22, 4, 4, 1, steel), 28, 14, z); piston(g, V3(10, 32, z), V3(36, 22, z), 1.4, dark, chr); }
  lights(g, 23.5, 52, [-9, 9]);
  const bc = at(g, mesh(new THREE.CylinderGeometry(2.6, 2.6, 4, 12), glowM(0xff8a1c, 4)), 8, 57, 9); R.blink.push(bc);
  const v = at(g, mesh(new THREE.BoxGeometry(1, 2, 16), glowM(0x2ee6ff)), 25.5, 52, 0); R.eyes.push(v);
  at(g, cyl(1.8, 1.8, 16, dark, 10), -22, 47, 10); at(g, cyl(2.2, 2.2, 2, chr, 10), -22, 55, 10); R.exhaust.push(V3(-22, 57, 10));
  return R;
}
function droneMesh() {
  const R = rig(), g = R.inner;
  const shell = paint(0x2a2d33, 0.6, 0.35, { ns: 0.3 }), arm = paint(0x55595f, 0.8, 0.4), chr = chrome(), propM = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }), blur = new THREE.MeshBasicMaterial({ color: 0x8899aa, transparent: true, opacity: 0.18, depthWrite: false });
  R.mats = [shell, arm];
  at(g, rbox(24, 8, 17, 3, shell), 0, 0, 0);
  at(g, rbox(16, 4, 12, 2, arm), -1, 5, 0);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a) * 24, z = Math.sin(a) * 24;
    g.add(beam(V3(0, 1, 0), V3(x, 2, z), 1.5, arm));
    at(g, cyl(3, 3, 5, arm, 14), x, 3, z);
    const p = new THREE.Group(); p.position.set(x, 6, z); g.add(p);
    at(p, mesh(new THREE.BoxGeometry(20, 0.5, 2.2), propM), 0, 0, 0);
    p.add(new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.2, 24), blur));
    R.spin.push(p);
    const led = at(g, mesh(new THREE.SphereGeometry(1.2, 8, 6), glowM(i < 2 ? 0x30ff60 : 0xff3030, 4)), x, 0, z); R.blink.push(led);
  }
  for (const z of [-7, 7]) { g.add(beam(V3(-6, -3, z), V3(-8, -10, z * 1.3), 0.8, chr)); g.add(beam(V3(6, -3, z), V3(8, -10, z * 1.3), 0.8, chr)); at(g, cyl(0.9, 0.9, 22, chr, 8), 0, -10, z * 1.3, 0, 0, Math.PI / 2); }
  at(g, mesh(new THREE.SphereGeometry(4, 16, 12), arm), 10, -5, 0);
  at(g, cyl(2, 2, 2, glass(), 14), 13.5, -5, 0, 0, 0, Math.PI / 2);
  at(g, cyl(4, 4, 13, paint(0x0b0b0d, 0.5, 0.15), 16), -3, -6, 0, Math.PI / 2, 0, 0);
  const ring = at(g, mesh(new THREE.TorusGeometry(5, 0.8, 8, 24), glowM(0x2ee6ff)), 0, 7.5, 0, Math.PI / 2, 0, 0); R.eyes.push(ring);
  return R;
}
function pumpMesh() {
  const R = rig(), g = R.inner;
  const yel = paint(0xc9921a, 0.45, 0.55), dark = paint(0x24262a, 0.55, 0.7), red = paint(0x8e1b16, 0.4, 0.55), steel = paint(0x8c939b, 0.9, 0.38), rub = rubber(), chr = chrome(), oil = paint(0x0a0a0c, 0.4, 0.25);
  R.mats = [yel, dark, red, steel, oil];
  for (const z of [-46, 46]) { const tr = makeTrack(150, 26, 16, rub, steel); tr.position.z = z; g.add(tr); R.tracks.push(tr); }
  at(g, rbox(160, 12, 104, 3, dark), 0, 31, 0);
  for (const s of [-1, 1]) for (const zz of [-1, 1]) g.add(beam(V3(s * 24, 37, zz * 26), V3(0, 112, zz * 6), 3, yel));
  at(g, rbox(14, 8, 18, 2, steel), 0, 114, 0);
  const wb = new THREE.Group(); wb.position.set(0, 118, 0); g.add(wb); R.beam = wb;
  at(wb, rbox(150, 9, 10, 2, yel), 4, 0, 0);
  at(wb, mesh(new THREE.CylinderGeometry(24, 24, 12, 24, 1, false, -0.9, 1.8), red), 70, -6, 0, Math.PI / 2, 0, Math.PI / 2);
  const rod = at(g, cyl(1.4, 1.4, 70, chr, 8), 92, 70, 0); R.rod = rod;
  at(g, cyl(5, 6, 14, red, 16), 92, 44, 0); at(g, cyl(9, 9, 3, steel, 16), 92, 52, 0);
  for (const z of [-7, 7]) at(g, mesh(new THREE.TorusGeometry(3.5, 0.8, 8, 16), red), 92, 46, z);
  const crank = new THREE.Group(); crank.position.set(-56, 60, 0); g.add(crank); R.crank = crank;
  for (const z of [-18, 18]) { at(crank, rbox(46, 12, 7, 2, dark), 10, 0, z); at(crank, rbox(18, 20, 8, 2, red), 30, 0, z); }
  at(g, rbox(28, 26, 30, 3, steel), -56, 50, 0);
  at(g, cyl(20, 20, 40, oil, 28), -40, 57, -32); at(g, mesh(new THREE.TorusGeometry(20.3, 1, 6, 28), steel), -40, 50, -32, Math.PI / 2); at(g, mesh(new THREE.TorusGeometry(20.3, 1, 6, 28), steel), -40, 66, -32, Math.PI / 2);
  at(g, mesh(trussGeo(150, 26, 1.8), yel), -62, 37, 36);
  const lamp = at(g, mesh(new THREE.SphereGeometry(4, 12, 8), glowM(0xff2a2a, 4)), -62, 190, 36); R.blink.push(lamp);
  at(g, rbox(30, 26, 26, 3, red), 46, 50, 34); at(g, mesh(new THREE.BoxGeometry(0.8, 12, 20), glass()), 61.2, 54, 34);
  const eye = at(g, mesh(new THREE.BoxGeometry(1, 4, 20), glowM(0x2ee6ff)), 61.4, 44, 34); R.eyes.push(eye);
  at(g, cyl(2.4, 2.4, 30, dark, 10), 30, 52, -40); R.exhaust.push(V3(30, 68, -40));
  R.root.scale.setScalar(0.95);
  return R;
}
function excMesh() {
  const R = rig(), g = R.inner;
  const org = paint(0xd2461c, 0.35, 0.5), dark = paint(0x25272b, 0.55, 0.72), steel = paint(0x8e949c, 0.9, 0.4), rub = rubber(), chr = chrome(), gl = glass();
  R.mats = [org, dark, steel];
  for (const z of [-36, 36]) { const tr = makeTrack(116, 26, 16, rub, steel); tr.position.z = z; g.add(tr); R.tracks.push(tr); }
  at(g, rbox(80, 12, 56, 3, dark), 0, 26, 0);
  at(g, cyl(22, 22, 8, steel, 24), 0, 36, 0);
  const house = new THREE.Group(); house.position.set(0, 40, 0); g.add(house); R.house = house;
  at(house, rbox(78, 26, 62, 4, org), -8, 13, 0); decal(house, 50, 15.6, -10, 13, 31.1); decal(house, 50, 15.6, -10, 13, -31.1, Math.PI);
  at(house, rbox(22, 26, 60, 4, dark), -50, 13, 0);
  for (let i = 0; i < 6; i++) at(house, rbox(1.2, 1.5, 22, 0.4, dark), -34 + i * 4, 26.5, 16);
  at(house, rbox(26, 30, 22, 3, org), 18, 41, -18);
  at(house, mesh(new THREE.BoxGeometry(0.8, 22, 18), gl), 31.4, 43, -18);
  at(house, mesh(new THREE.BoxGeometry(20, 22, 0.8), gl), 18, 43, -29.4);
  const eye = at(house, mesh(new THREE.BoxGeometry(1, 3, 18), glowM(0x2ee6ff)), 31.6, 55, -18); R.eyes.push(eye);
  const bc = at(house, mesh(new THREE.CylinderGeometry(3, 3, 4, 12), glowM(0xff8a1c, 4)), 10, 58, -18); R.blink.push(bc);
  at(house, cyl(2.2, 2.2, 22, dark, 10), -30, 36, -20); R.exhaust.push(V3(-30, 90, -20));
  const boom = new THREE.Group(); boom.position.set(26, 22, 10); house.add(boom); R.boom = boom;
  at(boom, rbox(96, 14, 14, 3, org), 48, 0, 0);
  piston(boom, V3(-6, -10, 9), V3(40, 4, 9), 2.2, dark, chr); piston(boom, V3(-6, -10, -9), V3(40, 4, -9), 2.2, dark, chr);
  const stick = new THREE.Group(); stick.position.set(96, 0, 0); boom.add(stick); R.stick = stick;
  at(stick, rbox(70, 10, 10, 2.5, org), 35, 0, 0);
  piston(stick, V3(-30, 12, 0), V3(10, 7, 0), 1.8, dark, chr);
  const bucket = new THREE.Group(); bucket.position.set(70, 0, 0); stick.add(bucket); R.bucket = bucket;
  at(bucket, rbox(4, 26, 30, 1, steel), 6, -12, 0);
  for (const z of [-15, 15]) at(bucket, rbox(18, 26, 2, 0.8, steel), 14, -12, z);
  at(bucket, rbox(18, 3, 30, 1, steel), 14, -24, 0);
  for (let i = 0; i < 5; i++) at(bucket, mesh(new THREE.ConeGeometry(2, 7, 8), chr), 25, -24, -12 + i * 6, 0, 0, -Math.PI / 2);
  boom.rotation.z = 0.55; stick.rotation.z = -1.6; bucket.rotation.z = -0.6;
  R.root.scale.setScalar(0.9);
  return R;
}
function spiderMesh() {
  const R = rig(), g = R.inner;
  const shell = paint(0x2b2e33, 0.75, 0.38), red = paint(0x7d1410, 0.5, 0.45), steel = paint(0x8e949c, 0.9, 0.35), chr = chrome(), oilGlass = new THREE.MeshStandardMaterial({ color: 0x050407, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.92, envMapIntensity: 2 });
  R.mats = [shell, red, steel];
  const body = new THREE.Group(); body.position.y = 34; g.add(body); R.body = body;
  const abd = at(body, mesh(new THREE.SphereGeometry(30, 32, 20), shell), -16, 6, 0); abd.scale.set(1.35, 0.72, 1);
  at(body, mesh(new THREE.TorusGeometry(26, 2.6, 10, 40), new THREE.MeshStandardMaterial({ map: TX.haz, metalness: 0.4, roughness: 0.5 })), -16, 6, 0, Math.PI / 2);
  at(body, mesh(new THREE.SphereGeometry(16, 28, 18, 0, TAU, 0, Math.PI / 2), oilGlass), -18, 24, 0);
  at(body, mesh(new THREE.TorusGeometry(16, 1.4, 8, 30), steel), -18, 24, 0, Math.PI / 2);
  at(body, rbox(30, 18, 30, 6, red), 22, 2, 0);
  for (let i = 0; i < 6; i++) { const e = at(body, mesh(new THREE.SphereGeometry(i < 2 ? 2.8 : 1.7, 10, 8), glowM(0xff2020, 5)), 37.4, 6 + (i % 2) * 5 - (i > 3 ? 4 : 0), -8 + (i >> 1) * 8); R.blink.push(e); }
  const ai = at(body, mesh(new THREE.TorusGeometry(4, 0.8, 8, 20), glowM(0x2ee6ff)), 37.5, -3, 0, 0, Math.PI / 2); R.eyes.push(ai);
  for (const z of [-7, 7]) at(body, cyl(2, 2.6, 16, chr, 10), 40, -6, z, 0, 0, Math.PI / 2 + 0.4);
  R.legs = [];
  [0.55, 1.57, 2.55, -0.55, -1.57, -2.55].forEach((a, i) => {
    const hip = new THREE.Group(); hip.position.set(Math.cos(a) * 18 - 4, 0, -Math.sin(a) * 22); hip.rotation.y = a; body.add(hip);
    at(hip, mesh(new THREE.SphereGeometry(5, 14, 10), steel), 0, 0, 0);
    const up = new THREE.Group(); hip.add(up); at(up, rbox(44, 7, 7, 2, shell), 22, 0, 0); piston(up, V3(4, 5, 0), V3(36, 4, 0), 1.2, red, chr);
    const kn = new THREE.Group(); kn.position.x = 44; up.add(kn); at(kn, mesh(new THREE.SphereGeometry(4.2, 12, 8), steel), 0, 0, 0);
    at(kn, rbox(52, 5, 5, 1.6, shell), 26, 0, 0); at(kn, mesh(new THREE.ConeGeometry(3, 10, 10), chr), 54, 0, 0, 0, 0, -Math.PI / 2);
    R.legs.push({ hip, up, kn, base: a, ph: i % 2 ? Math.PI : 0 });
  });
  return R;
}
function pipeMesh(big) {
  const root = new THREE.Group(); const s = big ? 1.6 : 1;
  const steel = paint(0x8e96a0, 0.95, 0.3), oil = glowM(0x6a1a8a, 0.8);
  const inner = new THREE.Group(); inner.rotation.x = Math.PI / 2; root.add(inner);
  at(inner, cyl(9 * s, 9 * s, 220, steel, 20), 0, -110, 0);
  for (let i = 0; i < 6; i++) at(inner, mesh(new THREE.TorusGeometry(10 * s, 2, 8, 22), steel), 0, -10 - i * 34, 0, Math.PI / 2);
  at(inner, cyl(13 * s, 13 * s, 6, steel, 20), 0, -2, 0);
  at(inner, cyl(4 * s, 4 * s, 222, oil, 10), 0, -110, 0);
  return { root, mats: [steel] };
}
const BOSSES = ['pump', 'exc', 'spider'];
const ETYPES = {
  drill: { hp: 14, speed: 52, rad: 44, make: drillMesh },
  doz: { hp: 9, speed: 72, rad: 38, make: dozerMesh },
  drone: { hp: 4, speed: 115, rad: 24, make: droneMesh },
  pump: { hp: 150, speed: 32, rad: 80, boss: 1, make: pumpMesh },
  exc: { hp: 170, speed: 46, rad: 70, boss: 1, make: excMesh },
  spider: { hp: 130, speed: 72, rad: 60, boss: 1, make: spiderMesh },
};

let oilGeo, oilMat, debrisGeo, debrisMat;
function disposeObj(o) { o.traverse(n => { if (n.geometry && n.geometry !== oilGeo && n.geometry !== debrisGeo) n.geometry.dispose(); if (n.material && n.material !== oilMat && n.material !== debrisMat) n.material.dispose(); }); }
function initThree() {
  renderer = new THREE.WebGLRenderer({ canvas: glC, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-400, 400, 225, -225, 1, 6000);
  camera.rotation.x = ALPHA;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  sun = new THREE.DirectionalLight(0xfff0d8, 3.2); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -1000; sc.right = 1000; sc.top = 1000; sc.bottom = -1000; sc.near = 10; sc.far = 4000;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.8; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  scene.add(new THREE.HemisphereLight(0xd8ecff, 0x4a3828, 0.55));
  shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(WORLD + 1200, (WORLD + 1200) / COSA), new THREE.ShadowMaterial({ opacity: 0.34 }));
  shadowPlane.position.set(WORLD / 2, -WORLD / 2 / COSA, 0); shadowPlane.receiveShadow = true; scene.add(shadowPlane);
  resize();
}

// ---------- effetti 3D: fumo, fuoco, detriti
const FX3 = [], DEB = [];
function puff(pos, o) {
  if (FX3.length > 240) return;
  const m = new THREE.SpriteMaterial({ map: TX.soft, color: o.color ?? 0x555555, transparent: true, opacity: o.op ?? 0.5, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(o.size ?? 10); scene.add(s);
  FX3.push({ s, life: o.life ?? 1.5, max: o.life ?? 1.5, grow: o.grow ?? 1.2, v: new THREE.Vector3(o.vx ?? 0, o.vy ?? 0, o.vz ?? 25), op: o.op ?? 0.5 });
}
function explode(x, y, big = 1) {
  const p = g3(new THREE.Vector3(), x, y, 15 * big);
  for (let i = 0; i < 10 * big; i++) puff(p.clone().add(V3((rnd() - .5) * 30 * big, (rnd() - .5) * 30 * big, rnd() * 20 * big)), { color: pick([0xff7a1a, 0xffb020, 0xff4a10]), add: true, op: 0.9, size: (18 + rnd() * 20) * big, life: 0.5 + rnd() * 0.4, grow: 2.2, vz: 40 });
  for (let i = 0; i < 14 * big; i++) puff(p.clone().add(V3((rnd() - .5) * 40 * big, (rnd() - .5) * 40 * big, rnd() * 30 * big)), { color: pick([0x1c1a1a, 0x2a2828, 0x3a3634]), op: 0.75, size: (16 + rnd() * 22) * big, life: 1.6 + rnd() * 1.4, grow: 1.1, vz: 30 + rnd() * 30, vx: (rnd() - .5) * 20 });
  for (let i = 0; i < 8 * big; i++) {
    const m = new THREE.Mesh(debrisGeo, debrisMat); m.castShadow = true; m.position.copy(p); m.scale.setScalar(0.6 + rnd() * 1.4 * big); scene.add(m);
    DEB.push({ m, v: V3((rnd() - .5) * 220, (rnd() - .5) * 220, 120 + rnd() * 200), w: V3(rnd() * 10, rnd() * 10, rnd() * 10), life: 2.5 });
  }
}
function updateFX3(dt) {
  for (const f of FX3) { f.life -= dt; f.s.position.addScaledVector(f.v, dt); f.s.scale.multiplyScalar(1 + f.grow * dt); f.s.material.opacity = f.op * Math.max(0, f.life / f.max); }
  for (let i = FX3.length - 1; i >= 0; i--) if (FX3[i].life <= 0) { scene.remove(FX3[i].s); FX3[i].s.material.dispose(); FX3.splice(i, 1); }
  for (const d of DEB) {
    d.life -= dt; d.v.z -= 420 * dt; d.m.position.addScaledVector(d.v, dt);
    if (d.m.position.z < 1) { d.m.position.z = 1; d.v.z *= -0.35; d.v.x *= 0.6; d.v.y *= 0.6; d.w.multiplyScalar(0.6); }
    d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; if (d.life < 0.5) d.m.scale.multiplyScalar(1 - dt * 3);
  }
  for (let i = DEB.length - 1; i >= 0; i--) if (DEB[i].life <= 0) { scene.remove(DEB[i].m); DEB.splice(i, 1); }
}

// ============================================================ stato di gioco
const POOLS = {
  common: ['worm', 'water', 'seed', 'myco', 'root'],
  rare: ['thorn', 'rain', 'bees', 'ivy', 'nettle', 'sap', 'flood', 'slide', 'branch'],
  epic: ['pinecone', 'maple', 'acacia', 'bark', 'boar', 'owl', 'heart'],
  legendary: ['life'],
};
const SPIRITS = ['sp_earth', 'sp_air', 'sp_fire', 'sp_water', 'sp_forest'];
const RAR_OF = {}; for (const [r, l] of Object.entries(POOLS)) for (const ty of l) RAR_OF[ty] = r; for (const sp of SPIRITS) RAR_OF[sp] = 'mythic';
const RCOL = { common: '#f4f1e6', rare: '#4aa3ff', epic: '#a65cff', legendary: '#ffa424', mythic: '#ffe060' };
const RB = { common: 0.03, rare: 0.06, epic: 0.1, legendary: 0.15, mythic: 0.2 };
const SP_COL = { earth: '#f2c230', air: '#ffffff', fire: '#c8182c', water: '#58c8f5', forest: '#d8f5cf' };
const PCT4 = [1.25, 1.5, 1.75, 2];
// con tutti e cinque gli spiriti: effetti più forti e ricariche dimezzate
const allSp = () => !!(H?.sp && H.sp.earth && H.sp.air && H.sp.fire && H.sp.water && H.sp.forest);
const SPB = () => allSp() ? 1.35 : 1, SPCD = () => allSp() ? 0.5 : 1;
const firePow = () => (H.sp?.fire ? PCT4[H.sp.fire - 1] : 1) * (allSp() ? 1.25 : 1);
function rollSpirit() {
  const av = SPIRITS.filter(sp => sp === 'sp_air' ? !H.sp.air : (H.sp[sp.slice(3)] || 0) < 4);
  return av.length ? { type: pick(av), rar: 'mythic' } : { type: 'life', rar: 'legendary' };
}
function rollItem(luck = 0) {
  const r = rnd() * (1 - luck);
  let rar = r < 0.04 ? 'legendary' : r < 0.16 ? 'epic' : r < 0.45 ? 'rare' : 'common';
  if (rar === 'mythic') {
    const av = SPIRITS.filter(sp => sp === 'sp_air' ? !H.sp.air : (H.sp[sp.slice(3)] || 0) < 4);
    if (av.length) return { type: pick(av), rar };
    rar = 'legendary';
  }
  return { type: pick(POOLS[rar]), rar };
}
let G, H, AI, baseTrees = [];
const input = { mx: 0, my: 0, atk: false, keys: {} };

function clearScene() {
  if (!G) return;
  for (const e of G.enemies || []) { scene.remove(e.R.root); disposeObj(e.R.root); if (e.pipe) { scene.remove(e.pipe.root); disposeObj(e.pipe.root); } }
  for (const b of G.blobs || []) scene.remove(b.mesh);
  for (const f of FX3) { scene.remove(f.s); f.s.material.dispose(); } FX3.length = 0;
  for (const d of DEB) scene.remove(d.m); DEB.length = 0;
}
function newGame() {
  clearScene(); document.body.classList.remove('plat'); glC.style.visibility = '';
  G = {
    mode: 'play', paused: false, t: 0, P: new Float32Array(NT), trees: [], flowers: [], enemies: [], seeds: [], blobs: [], haz: [], parts: [], items: [],
    fx: [], walls: [], allies: [], bees: [], drops: [], wolf: null, underCount: 0,
    wave: -1, waveState: 'break', waveT: 4, queue: [], waveAge: 0, spreadT: 0, poll: 0, dispP: 0, eid: 0,
    stats: { kills: 0, items: 0, flowers: 0, bosses: 0, waves: 0 }, killsSince: 0, bossNext: 14, bossIdx: 0,
    tun: mk(400, 400), hint: 0, filterKey: '',
  };
  G.trees = baseTrees.map(tr => ({ ...tr, health: 1, cut: false, regrow: 0 }));
  for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) { const e = Math.min(x, y, GN - 1 - x, GN - 1 - y); if (e < 2) G.P[y * GN + x] = 0.2 + rnd() * 0.15; }
  H = { poison: 0, poisonRate: 0, antidote: 0,
    x: WORLD / 2, y: WORLD / 2 + 40, vx: 0, vy: 0, face: 1, hp: 5, maxHp: 5, lives: 3, speed: 180, cd: 0, rate: 0.34, dmg: 1, multi: 1, seedLv: 0, purify: 0.55, pr: 1, under: false, inv: 0, down: 0, anim: 0, atkT: 0, charge: 0.3, digT: 0,
    ab: {}, sp: { earth: 0, air: 0, fire: 0, water: 0, forest: 0 }, waterT: 60, digCD: 0, lv: 1, sm: { boom: 0, split: 0, vine: 0, pierce: 0, poison: 0 }, pas: { sap: 0, bark: 0 }, pw: { flood: 0, slide: 0, branch: 0 }, pcd: { flood: 20, slide: 8, branch: 6 }, auto: { thorn: 0, rain: 0, bees: 0 }, thornT: 2, rainT: 12,
  };
  UAI = { lead: 0, acc: 0.25, samples: [], sampleT: 0, exp: 0, train: 0, dist: 300, stomps: 0, seeds: 0, flags: {} };
  AI = { heat: new Float32Array(NT), heatMax: 1, heatT: 0, leadK: 0, acc: 0.25, samples: [], sampleT: 0, exp: 0, train: 0, range: 300, dodge: 0, underT: 0, totalT: 0, flags: {} };
  showHUD(true);
  toast(t('start'));
  setTimeout(() => G.mode === 'play' && toast(isTouch ? t('ctlTouch') : t('ctlKeys')), 2300);
}
function genTrees() {
  const r = mulberry32(2026); const arr = [];
  let tries = 0;
  while (arr.length < 112 && tries++ < 5000) {
    const x = 90 + r() * (WORLD - 180), y = 110 + r() * (WORLD - 200);
    if (hyp(x - WORLD / 2, y - WORLD / 2) < 120) continue;
    if (PONDS.some(([px, py, rx, ry]) => ((x - px) / (rx + 50)) ** 2 + ((y - py) / (ry + 40)) ** 2 < 1)) continue;
    if (arr.some(o => hyp(o.x - x, o.y - y) < 86)) continue;
    arr.push({ x, y, v: (r() * SPR.trees.length) | 0, s: 0.8 + r() * 0.35 });
  }
  baseTrees = arr;
}
function spawnItem(type, near) {
  const it = type ? { type, rar: RAR_OF[type] } : rollItem(near ? 0.05 : 0);
  let x, y, k = 0;
  do {
    if (near) { const a = rnd() * TAU, d = 150 + rnd() * 480; x = H.x + Math.cos(a) * d; y = H.y + Math.sin(a) * d; }
    else { x = 120 + rnd() * (WORLD - 240); y = 120 + rnd() * (WORLD - 240); }
    x = clamp(x, 80, WORLD - 80); y = clamp(y, 80, WORLD - 80);
  } while (k++ < 30 && G.items.some(i => hyp(i.x - x, i.y - y) < 80));
  G.items.push({ ...it, x, y, t: rnd() * 10 });
}
// il sottosuolo si rigenera a ogni discesa
function regenUnder() {
  G.items = []; G.tun[1].clearRect(0, 0, 400, 400);
  const first = !G.underCount; G.underCount = (G.underCount || 0) + 1;
  const n = 8;
  for (let i = 0; i < n; i++) spawnItem(null, true);
  if (first) { G.items[0] = { ...G.items[0], type: 'pinecone', rar: 'epic' }; G.items[1] = { ...G.items[1], type: 'flood', rar: 'rare' }; }
  const a = rnd() * TAU; G.items.push({ type: 'mole', x: clamp(H.x + Math.cos(a) * 90, 60, WORLD - 60), y: clamp(H.y + Math.sin(a) * 70 + 30, 60, WORLD - 60), t: 0, talked: !first });
  if (!first) toast(t('underNew'));
}
function dropItem(x, y, luck = 0) {
  if (G.drops.length >= 16) G.drops.shift();
  G.drops.push({ ...rollItem(luck), x: clamp(x, 30, WORLD - 30), y: clamp(y, 40, WORLD - 20), t: 0, life: 25, ph: rnd() * 10 });
}
// ============================================================ UI
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (!isTouch) document.body.classList.add('desk');
function toast(msg, cls = '') {
  const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = msg;
  const box = $('toasts'); box.appendChild(d); while (box.children.length > (innerHeight < 430 ? 1 : 2)) box.firstChild.remove();
  setTimeout(() => d.classList.add('out'), 3500); setTimeout(() => d.remove(), 4100);
}
function flash(col, a = 0.7) { const f = $('flash'); f.style.transition = 'none'; f.style.background = col; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .8s'; f.style.opacity = 0; }); }
function showHUD(on) {
  for (const id of ['hud', 'bPause', 'bSpeed']) $(id).classList.toggle('hidden', !on);
  $('controls').classList.toggle('hidden', !on || !isTouch);
  $('keys').classList.toggle('hidden', !on || isTouch);
}
function bestRec() { try { return JSON.parse(store.get('radici_best') || 'null'); } catch (e) { return null; } }
const hudCache = {};
function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = t(el.dataset.t); });
  for (const id of ['lang1', 'lang2', 'lang3']) $(id).textContent = LANG === 'en' ? '🇮🇹 Italiano' : '🇬🇧 English';
  for (const id of ['autoBtn', 'autoBtn2']) if ($(id)) $(id).textContent = t(AUTOFIRE ? 'autoOn' : 'autoOff');
  for (const id of ['musicBtn', 'musicBtn2']) if ($(id)) $(id).textContent = t(MUSIC ? 'musicOn' : 'musicOff');
  if (!$('gloss').classList.contains('hidden')) openGloss();
  document.querySelectorAll('#glossTabs .tab').forEach(b => { b.textContent = t({ manual: 'tabManual', enemies: 'tabEnemies', allies: 'tabAllies', powers: 'tabPowers' }[b.dataset.tab]); });
  const b = bestRec(); $('best').innerHTML = b ? t('best', b.wave, b.kills) : '';
  for (const k in hudCache) delete hudCache[k];
  if (G?.mode === 'lose') fillEnd();
  if (G?.paused) $('pauseInfo').textContent = t('pauseInfo', G.wave + 1, G.stats.kills, G.poll.toFixed(0));
}
function toggleLang() { LANG = LANG === 'en' ? 'it' : 'en'; store.set('radici_lang', LANG); applyLang(); }
for (const id of ['lang1', 'lang2', 'lang3']) $(id).addEventListener('click', toggleLang);

// ============================================================ audio
let AC, master, hum;
function initAudio() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = 0.5; try { const comp = AC.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 8; master.connect(comp).connect(AC.destination); } catch (e) { master.connect(AC.destination); }
  const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 48; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180;
  hum = AC.createGain(); hum.gain.value = 0; o.connect(f).connect(hum).connect(master); o.start();
}
// ---------- musica di sottofondo leggera, generata (pentatonica, 72 bpm)
let MUSIC = store.get('radici_music') !== '0', musicG = null, mNext = 0, mStep = 0;
const MNOTE = n => 220 * Math.pow(2, n / 12);
const MCHORDS = [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]]; // la-, fa, do, sol (relativi a La)
const MPENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19];
function mVoice(freq, t, dur, vol, type = 'sine', att = 0.05) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(musicG); o.start(t); o.stop(t + dur + 0.05);
}
function musicTick() {
  if (!AC || !MUSIC || document.hidden || AC.state !== 'running') return;
  if (!musicG) { musicG = AC.createGain(); musicG.gain.value = 0.55; musicG.connect(master); }
  const step = 60 / 72 / 2; // crome
  if (mNext < AC.currentTime) mNext = AC.currentTime + 0.05;
  while (mNext < AC.currentTime + 1.5) {
    const bar = Math.floor(mStep / 8) % 4, beat = mStep % 8, ch = MCHORDS[bar], under = !!G?.plat, dark = (G?.dispP || 0) > 50;
    const tr = under ? -12 : 0, t = mNext;
    if (beat === 0) for (const n of ch) mVoice(MNOTE(n + tr), t, step * 8.5, dark ? 0.018 : 0.024, 'sine', 0.6);
    if (beat === 0 || beat === 4) mVoice(MNOTE(ch[0] - 12 + tr), t, step * 3.5, 0.03, 'triangle', 0.02);
    if (beat % 2 === 0 || rnd() < 0.25) { if (rnd() < (dark ? 0.35 : 0.6)) { const n = MPENTA[(rnd() * MPENTA.length) | 0]; mVoice(MNOTE(n + 12 + tr), t, step * 2.2, 0.022, under ? 'sine' : 'triangle', 0.01); } }
    mNext += step; mStep++;
  }
}
setInterval(musicTick, 200);
// sblocco dell'audio: a ogni tocco, clic o tasto riattiva il contesto audio se il browser l'ha sospeso (iPhone, cambio app, rotazione)
function unlockAudio() {
  initAudio(); if (!AC) return;
  if (AC.state !== 'running') AC.resume().catch(() => {});
  if (!unlockAudio.done) { try { const bf = AC.createBuffer(1, 1, 22050), src = AC.createBufferSource(); src.buffer = bf; src.connect(AC.destination); src.start(0); unlockAudio.done = true; } catch (e) { } }
}
for (const ev of ['touchend', 'click', 'keydown', 'mouseup', 'pointerup']) addEventListener(ev, unlockAudio, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && AC.state !== 'running') AC.resume().catch(() => {}); });
function setMusic(on) {
  MUSIC = on; store.set('radici_music', on ? '1' : '0');
  if (musicG && AC) musicG.gain.setTargetAtTime(on ? 0.55 : 0, AC.currentTime, 0.2);
  for (const id of ['musicBtn', 'musicBtn2']) if ($(id)) $(id).textContent = t(on ? 'musicOn' : 'musicOff');
}
function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
  if (!AC) return; const tt = AC.currentTime + delay; const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, tt); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), tt + dur);
  g.gain.setValueAtTime(vol, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + dur); o.connect(g).connect(master); o.start(tt); o.stop(tt + dur + 0.02);
}
function noise(dur, vol = 0.2, fq = 800, delay = 0) {
  if (!AC) return;
  // un solo buffer di rumore creato una volta (prima veniva ricalcolato a ogni suono e faceva scattare il gioco)
  if (!noise.buf) { const n = AC.sampleRate * 2 | 0; noise.buf = AC.createBuffer(1, n, AC.sampleRate); const d = noise.buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = AC.currentTime + delay, s = AC.createBufferSource(); s.buffer = noise.buf; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fq; const g = AC.createGain();
  g.gain.setValueAtTime(vol, t0); g.gain.linearRampToValueAtTime(0, t0 + dur);
  s.connect(f).connect(g).connect(master); s.start(t0, Math.random() * 1.2, Math.min(dur, 2)); s.stop(t0 + dur + 0.02);
}
const SND = {
  throw: () => tone(700, 0.08, 'triangle', 0.12, 400),
  hit: () => { tone(220, 0.12, 'square', 0.07, -120); noise(0.08, 0.15, 3000); },
  boom: () => { noise(0.6, 0.45, 600); tone(80, 0.6, 'sine', 0.35, -50); },
  item: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, 0, i * 0.07)); },
  life: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'sine', 0.13, 0, i * 0.09)); },
  dig: () => noise(0.25, 0.25, 400),
  hurt: () => tone(300, 0.25, 'sawtooth', 0.12, -200),
  bloom: () => { [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.6, 'sine', 0.1, 0, i * 0.05)); },
  flood: () => { noise(1.4, 0.35, 900); [262, 330, 392].forEach((f, i) => tone(f, 0.8, 'sine', 0.08, 120, i * 0.1)); },
  rock: () => { noise(0.3, 0.35, 300); tone(70, 0.3, 'sine', 0.25, -30); },
  branch: () => { for (let i = 0; i < 6; i++) noise(0.07, 0.2, 2500, i * 0.06); tone(180, 0.5, 'triangle', 0.08, 200); },
  thorn: () => { noise(0.1, 0.2, 4000); tone(500, 0.1, 'square', 0.05, 300); },
  wave: () => { tone(110, 0.6, 'sawtooth', 0.12, 20); tone(165, 0.6, 'sawtooth', 0.08, 20, 0.15); },
  boss: () => { [110, 104, 98, 82].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.14, 0, i * 0.28)); },
  bird: () => { const f = 2000 + rnd() * 1500; tone(f, 0.08, 'sine', 0.04, 600); tone(f * 1.1, 0.07, 'sine', 0.035, -500, 0.11); },
  grunt: () => { tone(120, 0.2, 'sawtooth', 0.1, -40); noise(0.15, 0.1, 500); },
  hoot: () => { tone(420, 0.25, 'sine', 0.08, -60); tone(400, 0.3, 'sine', 0.07, -60, 0.3); },
};

// ============================================================ logica
function pollute(x, y, rad, amt) {
  const tx = (x / TILE) | 0, ty = (y / TILE) | 0, R = Math.ceil(rad);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const X = tx + i, Y = ty + j; if (X < 0 || Y < 0 || X >= GN || Y >= GN) continue;
    const d = hyp(i, j); if (d > rad + 0.5) continue;
    const k = Y * GN + X, f = 1 - d / (rad + 1);
    const before = G.P[k]; G.P[k] = clamp(before + amt * f, 0, 1);
    if (amt < 0) H.charge = Math.min(1, H.charge + (before - G.P[k]) * 0.05);
  }
}
function particle(x, y, col, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = o.ang !== undefined ? o.ang + (rnd() - .5) * (o.spread ?? 1) : rnd() * TAU, s = (o.speed ?? 80) * (0.3 + rnd());
    const life = (o.life ?? 0.7) * (0.6 + rnd() * 0.6);
    G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up ?? 0), life, max: life, col: Array.isArray(col[0]) ? pick(col) : col, size: (o.size ?? 3) * (0.6 + rnd() * 0.8), under: o.under ?? H.under, kind: o.kind ?? 'dot', rot: rnd() * TAU, grav: o.grav ?? 60 });
  }
}
function zapHero() { H.zap = 1; toast(t('zapped'), 'boss'); tone(1400, 0.3, 'square', 0.06, -900); noise(0.3, 0.12, 4000); }
function poisonHero() {
  if (H.antidote > 0) { H.antidote--; toast(t('antidoteUsed'), 'power'); return; }
  H.lastHurt = G.t; const amt = H.maxHp * 0.3; H.poison = Math.max(H.poison || 0, amt); H.poisonRate = amt / 8; H.inv = Math.max(H.inv, 1.2); SND.hurt(); toast(t('poisoned'), 'boss');
}
function hurtHero(n = 1, force = false) {
  if (H.inv > 0 || H.down > 0 || (H.under && !force) || G.mode !== 'play') return;
  if (H.pas.bark && rnd() < Math.min(0.6, 0.2 * H.pas.bark)) { H.inv = 0.7; SND.thorn(); particle(H.x, H.y - 30, [[160, 110, 60], [255, 230, 150]], 10, { speed: 120, kind: 'star', size: 4 }); toast(t('blocked')); return; }
  if (H.sp.earth) n *= 1 - Math.min(0.95, [0.25, 0.5, 0.75, 0.9][H.sp.earth - 1] + (allSp() ? 0.15 : 0));
  H.hp -= n; H.lastHurt = G.t; H.inv = 1.6; V.shake = 8; SND.hurt(); flash('radial-gradient(circle,#0000 40%,#a0101088)', 0.8);
  particle(H.x, H.y - 25, [[220, 60, 50], [40, 30, 30]], 10, { speed: 120 });
  if (H.hp <= 0.01) heroFall();
}
function heroFall() {
  H.hp = 0; H.lives--; H.poison = 0;
  if (H.lives <= 0) { if (H.sp.air) { airRevive(); return; } endGame(); return; }
  H.down = 2.5; toast(t('down', H.lives)); if (G.plat) endPlat(false);
}
function airRevive() {
  const full = allSp(); H.sp.air = 0; H.lives = full ? 2 : 1; H.hp = H.maxHp; H.inv = full ? 6 : 3; H.down = 0; V.shake = 8;
  flash('radial-gradient(circle,#fff 0,#ffffffcc 50%,#cfe8ff88 100%)', 1); SND.life(); SND.bloom();
  particle(H.x, H.y - 30, [[255, 255, 255], [210, 235, 255]], 60, { speed: 280, kind: 'petal', size: 5, life: 1.3 });
  for (const e of G.enemies) if (hyp(e.x - H.x, e.y - H.y) < 260 && !ETYPES[e.type].boss) { const d = hyp(e.x - H.x, e.y - H.y) || 1; e.x += (e.x - H.x) / d * 120; e.y += (e.y - H.y) / d * 120; stun(e, 1.5); }
  toast(t('airRevive'), 'power mythic');
}
function updateHero(dt) {
  H.inv = Math.max(0, H.inv - dt); H.cd -= dt; H.atkT -= dt; H.digT -= dt;
  if (H.pas.sap && H.hp < H.maxHp && H.down <= 0) { H.sapT = (H.sapT || 0) + dt; if (H.sapT > Math.max(3.5, 12 - H.pas.sap * 2.5)) { H.sapT = 0; H.hp++; particle(H.x, H.y - 40, [[250, 170, 40], [120, 220, 90]], 8, { speed: 60, up: 60, size: 3 }); } }
  if (H.down > 0) { H.down -= dt; if (H.down <= 0) { H.hp = H.maxHp; H.x = WORLD / 2; H.y = WORLD / 2 + 40; H.under = false; H.inv = 2.5; } return; }
  let mx = input.mx, my = input.my;
  const k = input.keys;
  if (k.ArrowLeft || k.KeyA) mx -= 1; if (k.ArrowRight || k.KeyD) mx += 1; if (k.ArrowUp || k.KeyW) my -= 1; if (k.ArrowDown || k.KeyS) my += 1;
  const m = hyp(mx, my); if (m > 1) { mx /= m; my /= m; }
  const wet = !H.under && inPond(H.x, H.y); if (wet && hyp(H.vx, H.vy) > 30 && rnd() < 0.3) particle(H.x + (rnd() - .5) * 20, H.y, [[220, 245, 255], [120, 190, 230]], 1, { speed: 50, size: 3, under: false });
  const sp = H.speed * (H.under ? 0.72 : wet ? 0.65 : 1);
  H.vx = lerp(H.vx, mx * sp, Math.min(1, dt * 14)); H.vy = lerp(H.vy, my * sp, Math.min(1, dt * 14));
  H.x = clamp(H.x + H.vx * dt, 20, WORLD - 20); H.y = clamp(H.y + H.vy * dt, 40, WORLD - 10);
  if (Math.abs(H.vx) > 10) H.face = H.vx > 0 ? 1 : -1;
  const moving = hyp(H.vx, H.vy) > 20; H.anim += dt * (moving ? 10 : 2);
  if (H.under && moving) {
    const [, tc] = G.tun; tc.fillStyle = 'rgba(60,38,26,.1)'; tc.beginPath(); tc.arc(H.x / 4, H.y / 4, 5, 0, TAU); tc.fill();
    if (rnd() < dt * 12) particle(H.x, H.y - 10, [[120, 84, 56], [90, 60, 40]], 1, { speed: 40, size: 3 });
  }
  pollute(H.x, H.y, H.pr, -H.purify * (H.under ? 1.35 : 1) * dt);
  const autoShot = AUTOFIRE && G.enemies.some(e => hyp(e.x - H.x, e.y - H.y) < 360);
  if ((input.atk || autoShot) && H.cd <= 0) {
    if (!H.under) fire();
    else {
      let best = null, bd = 70;
      for (const e of G.enemies) if (e.pipe && e.state === 'pump') { const d = hyp(e.x - H.x, clamp(H.y, e.y - 10, e.y + 140) - H.y); if (d < bd) { bd = d; best = e; } }
      if (best) { damage(best, H.dmg * 2 * (AI.flags.armor ? 0.5 : 1)); particle(H.x, H.y - 20, [[220, 220, 230], [90, 30, 110]], 8, { speed: 120 }); H.cd = 0.28; H.atkT = 0.2; }
      else { H.cd = 0.25; H.atkT = 0.15; SND.dig(); particle(H.x + H.face * 14, H.y - 10, [[150, 106, 70], [110, 76, 50]], 6, { speed: 90 }); }
    }
  }
  if (!H.under) for (const d of G.drops) if (hyp(d.x - H.x, d.y - H.y) < 36) collect(d);
  G.drops = G.drops.filter(d => !d.got && (d.t += dt) < d.life);
  H.digCD = Math.max(0, H.digCD - dt);
  if (H.under) for (const it of G.items) {
    if (it.type === 'mole') { if (!it.talked && hyp(it.x - H.x, it.y - H.y) < 70) { it.talked = true; toast(t('mole')); } continue; }
    if (hyp(it.x - H.x, it.y - H.y) < 34) collect(it);
  }
  G.items = G.items.filter(i => !i.got);
}
function collect(it) {
  it.got = true; G.stats.items++;
  const ty = it.type, rar = it.rar || RAR_OF[ty] || 'common';
  const lv = H.ab[ty] = (H.ab[ty] || 0) + 1;
  const rc = RCOL[rar], rgb = [parseInt(rc.slice(1, 3), 16), parseInt(rc.slice(3, 5), 16), parseInt(rc.slice(5, 7), 16)];
  particle(it.x, it.y - 10, [rgb, [255, 255, 255], [255, 240, 120]], rar === 'mythic' ? 50 : 22, { speed: rar === 'mythic' ? 260 : 150, kind: 'star', size: rar === 'mythic' ? 6 : 4, under: H.under });
  switch (ty) {
    case 'worm': H.purify *= 1.3; break;
    case 'myco': H.pr = Math.min(3.5, H.pr + 0.6); break;
    case 'seed': H.dmg += 0.5; H.seedLv++; if (H.seedLv % 2 === 0) H.multi = Math.min(5, H.multi + 1); break;
    case 'water': H.hp = H.maxHp; H.charge = Math.min(1, H.charge + 0.25); break;
    case 'root': H.maxHp = Math.min(10, H.maxHp + 1); H.hp = Math.min(H.maxHp, H.hp + 1); break;
    case 'heart': H.charge = 1; break;
    case 'life': H.lives++; flash('radial-gradient(circle,#fff6c0 0,#ffe06088 60%,#0000 100%)', 0.8); break;
    case 'flood': case 'slide': case 'branch': H.pw[ty] = Math.min(ty === 'flood' ? 5 : 8, H.pw[ty] + 1); H.pcd = H.pcd || {}; H.pcd[ty] = Math.min(H.pcd[ty] ?? 3, 3); break;
    case 'thorn': case 'rain': case 'bees': H.auto[ty]++; if (ty === 'rain') H.rainT = Math.min(H.rainT, 2); if (ty === 'bees') for (let i = 0; i < 5; i++) G.bees.push({ x: H.x, y: H.y - 30, a: rnd() * TAU, tx: H.x, ty: H.y }); break;
    case 'boar': case 'owl': addAlly(ty); break;
    case 'pinecone': case 'maple': case 'ivy': case 'acacia': case 'nettle': H.sm[SM_MAP[ty]]++; break;
    case 'sap': case 'bark': H.pas[ty]++; break;
    case 'sp_earth': H.sp.earth = Math.min(4, H.sp.earth + 1); break;
    case 'sp_fire': H.sp.fire = Math.min(4, H.sp.fire + 1); break;
    case 'sp_water': H.sp.water = Math.min(4, H.sp.water + 1); H.waterT = Math.min(H.waterT, 6); break;
    case 'sp_air': H.sp.air = 1; break;
    case 'sp_forest': H.sp.forest = Math.min(4, H.sp.forest + 1); if (!G.wolf) spawnWolf(); else { G.wolf.rest = 0; G.wolf.hp = wolfMax(); } break;
  }
  if (ty.startsWith('sp_') && allSp() && !H.allSpSeen) { H.allSpSeen = true; H.waterT = Math.min(H.waterT, 30); setTimeout(() => { toast(t('allSpirits'), 'power mythic'); flash('radial-gradient(circle,#fff 0,#ffe06088 55%,#0000 100%)', 0.9); SND.bloom(); }, 1200); }
  // più l'abilità è rara, più il personaggio diventa forte
  const bonus = RB[rar]; H.dmg *= 1 + bonus;
  if (rar === 'legendary' || rar === 'mythic') { H.maxHp = Math.min(10, H.maxHp + 1); H.hp = Math.min(H.maxHp, H.hp + 1); }
  const shown = ty.startsWith('sp_') ? (ty === 'sp_air' ? 1 : H.sp[ty.slice(3)]) : lv;
  const [name, desc] = t('i_' + ty), d = typeof desc === 'function' ? desc(shown) : desc;
  toast(`✨ <span class="rar ${rar}">${t('rar_' + rar)}</span> <b>${name}</b>${shown > 1 ? ' Lv ' + shown : ''}: ${d} <i>(${t('bonus', Math.round(bonus * 100))})</i>`, 'power ' + rar);
  if (rar === 'mythic') { SND.life(); flash(`radial-gradient(circle,#fff 0,${rc}aa 55%,#0000 100%)`, 0.9); V.shake = 5; }
  else if (rar === 'legendary' || ty === 'life') SND.life(); else SND.item();
}
const SM_MAP = { pinecone: 'boom', maple: 'split', ivy: 'vine', acacia: 'pierce', nettle: 'poison' };
function popBtn(p) { const el = $({ flood: 'pwFlood', slide: 'pwSlide', branch: 'pwBranch' }[p]); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function fire() {
  H.cd = H.rate; H.atkT = 0.18; SND.throw();
  let tgt = null, bd = 380;
  for (const e of G.enemies) { const d = hyp(e.x - H.x, e.y - H.y); if (d < bd) { bd = d; tgt = e; } }
  const a = tgt ? Math.atan2(tgt.y - 15 - (H.y - 25), tgt.x - H.x) : (Math.abs(H.vx) + Math.abs(H.vy) > 20 ? Math.atan2(H.vy, H.vx) : (H.face > 0 ? 0 : Math.PI));
  if (tgt) { H.face = tgt.x > H.x ? 1 : -1; AI.range = lerp(AI.range, bd, 0.08); }
  for (let i = 0; i < H.multi; i++) {
    const aa = a + (i - (H.multi - 1) / 2) * 0.18;
    G.seeds.push({ x: H.x + H.face * 10, y: H.y - 25, vx: Math.cos(aa) * 540, vy: Math.sin(aa) * 540, life: 0.75, tgt: i === 0 ? tgt : null, dmg: H.dmg, rot: 0, pierce: H.sm.pierce, hits: new Set(), main: true });
  }
}
function plantFlower(x, y) {
  if (x < 10 || y < 10 || x > WORLD - 10 || y > WORLD - 10) return;
  G.flowers.push({ x, y, v: (rnd() * SPR.flowers.length) | 0, a: 0, dead: false, life: 45 });
  G.stats.flowers++;
  if (G.flowers.length > 160) G.flowers.shift();
}
function damage(e, n, quiet) {
  if (e.dead) return;
  n *= firePow(); e.hp -= n; e.flash = 0.12; if (!quiet) SND.hit();
  if (e.type === 'drone') AI.dodge = Math.min(0.6, AI.dodge + 0.03);
  if (e.hp <= 0) {
    e.dead = true; G.stats.kills++; SND.boom();
    if (H.under && (e.type === 'drill' || e.type === 'pump')) { pollute(e.x, e.y, 5, -0.7); for (const tr of G.trees) if (tr.cut && hyp(tr.x - e.x, tr.y - e.y) < 260) tr.regrow = Math.max(tr.regrow || 0, 22 + rnd() * 3); for (let i = 0; i < 8; i++) plantFlower(e.x + (rnd() - .5) * 220, e.y + (rnd() - .5) * 180); toast(t('pipeClean'), 'power'); }
    const boss = ETYPES[e.type].boss;
    V.shake = boss ? 18 : 8;
    explode(e.x, e.y, boss ? 2.4 : e.type === 'drone' ? 0.6 : 1);
    particle(e.x, e.y - 20, [[30, 25, 30], [250, 150, 40], [250, 220, 90]], boss ? 40 : 16, { speed: 200, size: 5, under: false });
    for (let i = 0; i < (boss ? 14 : 3); i++) plantFlower(e.x + (rnd() - .5) * (boss ? 200 : 60), e.y + (rnd() - .5) * (boss ? 200 : 60));
    H.charge = Math.min(1, H.charge + (boss ? 0.5 : 0.07));
    if (boss) { G.stats.bosses++; toast(t('bossDown', t('b' + e.type)), 'boss'); dropItem(e.x, e.y, 0.88); pollute(e.x, e.y, 5, -0.6); }
    else G.killsSince++;
  }
}
function stun(e, s) { e.stun = Math.max(e.stun || 0, ETYPES[e.type].boss ? s * 0.3 : s); }

// ---------- poteri attivi
// tutti i poteri sono automatici: si caricano e partono da soli, il livello cresce trovandoli nel sottosuolo
function autoPower(p) {
  const L = H.pw[p];
  if (p === 'flood') {
    const n = Math.min(5, L), dirs = ['down', 'up', 'right', 'left'].sort(() => rnd() - .5);
    for (let i = 0; i < n; i++) G.fx.push({ type: 'sweep', dir: dirs[i % 4], t: 0, delay: i * 0.45, dur: 2.6 + 0.45 * i, vx: V.cx, vy: V.cy, vw: V.w, vh: V.h, dmg: 3.5 * (1 + 0.12 * (L - 1)), hit: new Set() });
    SND.flood(); V.shake = 5; toast(t('flood'));
  } else if (p === 'slide') {
    const tg = G.enemies.filter(e => hyp(e.x - H.x, e.y - H.y) < 420).sort((a, b) => hyp(a.x - H.x, a.y - H.y) - hyp(b.x - H.x, b.y - H.y)).slice(0, 4 + L * 2);
    const rocks = [];
    tg.forEach((e, i) => rocks.push({ x: e.x + (rnd() - .5) * 20, y: e.y + (rnd() - .5) * 20, d: i * 0.12, h: 520, v: (rnd() * 3) | 0, s: 1.3 + rnd() * 0.5, land: false, dmg: 7 * (1 + 0.25 * (L - 1)) }));
    for (let i = 0; i < 6 + 3 * L; i++) { const a = rnd() * TAU, d = 80 + rnd() * 230; rocks.push({ x: H.x + Math.cos(a) * d, y: H.y + Math.sin(a) * d, d: 0.1 + rnd() * 1, h: 520, v: (rnd() * 3) | 0, s: 0.8 + rnd() * 0.7, land: false, dmg: 7 * (1 + 0.25 * (L - 1)) }); }
    G.fx.push({ type: 'slide', rocks, t: 0, dur: 4 }); toast(t('slide')); V.shake = 4; noise(1.5, 0.2, 200);
  } else if (p === 'branch') {
    G.walls.push({ x: H.x, y: H.y, R: 125 + 12 * L, t: 0, life: 8 + 3 * L, segs: 20 + 2 * L, seed: (rnd() * 100) | 0 });
    SND.branch(); toast(t('branch')); V.shake = 5;
    particle(H.x, H.y, [[90, 170, 60], [120, 80, 50], [160, 210, 70]], 40, { speed: 260, kind: 'leaf', size: 5, life: 1 });
  }
}
const PW_CD = { flood: L => 75, slide: L => Math.max(12, 28 - 3 * L), branch: L => Math.max(14, 34 - 3 * L) };
function updateAutoPowers(dt) {
  if (H.down > 0) return;
  H.pcd = H.pcd || { flood: 20, slide: 8, branch: 6 };
  for (const p of ['flood', 'slide', 'branch']) {
    if (!H.pw[p]) continue;
    H.pcd[p] -= dt;
    if (H.pcd[p] > 0 || H.under) continue;
    const near = r => G.enemies.some(e => hyp(e.x - H.x, e.y - H.y) < r && (p !== 'branch' || e.type !== 'drone'));
    if (p === 'flood' ? G.enemies.length > 0 : near(p === 'slide' ? 400 : 190)) { autoPower(p); H.pcd[p] = PW_CD[p](H.pw[p]); }
  }
  if (H.charge >= 1 && (G.enemies.some(e => hyp(e.x - H.x, e.y - H.y) < 280) || G.poll > 30)) special();
}
function special() {
  if (H.charge < 1 || H.down > 0 || G.mode !== 'play') return;
  H.charge = 0; SND.bloom(); flash('radial-gradient(circle,#fff 0,#e6ffd0 50%,#ff9ec4aa 100%)', 0.85); V.shake = 6;
  const BL = 1 + 0.25 * (H.ab.heart || 0);
  pollute(H.x, H.y, 6, -0.75);
  for (const e of G.enemies) if (hyp(e.x - H.x, e.y - H.y) < 260 * Math.min(1.6, BL)) damage(e, 12 * BL);
  if (!H.under) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = 60 + rnd() * 170; plantFlower(H.x + Math.cos(a) * d, H.y + Math.sin(a) * d); }
  particle(H.x, H.y - 20, [[255, 110, 160], [255, 230, 110], [130, 230, 100], [255, 255, 255], [170, 120, 255]], 80, { speed: 320, size: 5, kind: 'petal', life: 1.3 });
  for (const tr of G.trees) if (!tr.cut && hyp(tr.x - H.x, tr.y - H.y) < 260) tr.health = 1;
  G.fx.push({ type: 'bloomring', x: H.x, y: H.y, t: 0, dur: 0.9 });
  toast(t('bloom'));
}
function addAlly(type) {
  const ex = G.allies.find(a => a.type === type);
  if (ex) { ex.life = Math.max(ex.life, 50); ex.lv++; return; }
  const a = rnd() * TAU;
  G.allies.push({ type, x: H.x + Math.cos(a) * 300, y: H.y + Math.sin(a) * 300, life: 50, cd: 0, state: 'follow', t: 0, face: 1, lv: 1, h: 60 });
  if (type === 'boar') SND.grunt(); else SND.hoot();
}

// ---------- poteri automatici, alleati, effetti
function nearestEnemy(x, y, maxD, filter) { let best = null, bd = maxD; for (const e of G.enemies) { if (filter && !filter(e)) continue; const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } } return best; }
function wolfMax() { return (12 + 4 * H.lv + 8 * (H.sp.forest - 1)) * SPB(); }
function wolfDmg() { return (3 + 1.2 * H.lv + 2.5 * (H.sp.forest - 1)) * SPB(); }
function spawnWolf() { G.wolf = { x: H.x - 60, y: H.y + 20, hp: wolfMax(), rest: 0, cd: 0, face: 1, target: null, t: 0, run: false }; SND.hoot(); }
function hurtWolf(n) {
  const w = G.wolf; if (!w || w.rest > 0) return;
  w.hp -= n; w.flash = 0.15;
  if (w.hp <= 0) { w.rest = 60 * SPCD(); toast(t('wolfRest')); particle(w.x, w.y - 20, [[255, 255, 255], [200, 240, 200]], 20, { speed: 140, kind: 'leaf', size: 4, under: false }); }
}
function updateSpirits(dt) {
  if (H.sp.water) {
    H.waterT -= dt;
    if (H.waterT <= 0) {
      H.waterT = 60 * SPCD(); const p = PCT4[H.sp.water - 1] * SPB();
      G.fx.push({ type: 'flood', x: H.x, y: H.y, t: 0, dur: 1.6, R: 240 * p, dmg: 6 * p, hit: new Set() });
      SND.flood(); V.shake = 6; flash('radial-gradient(circle,#0000 30%,#58c8f566 100%)', 0.8); toast(t('waterWave'));
    }
  }
  const w = G.wolf; if (!w || !H.sp.forest) return;
  w.flash = (w.flash || 0) - dt;
  if (w.rest > 0) { w.rest -= dt; if (w.rest <= 0) { w.hp = wolfMax(); w.x = H.x - 60; w.y = H.y + 20; toast(t('wolfBack')); SND.hoot(); particle(w.x, w.y - 20, [[255, 255, 255], [180, 240, 170]], 20, { speed: 160, kind: 'star', size: 4, under: false }); } return; }
  w.t += dt; w.cd -= dt;
  if (!w.target || w.target.dead || hyp(w.target.x - H.x, w.target.y - H.y) > 520) w.target = H.under ? null : nearestEnemy(H.x, H.y, 460);
  let tx, ty, sp;
  if (w.target) { tx = w.target.x; ty = w.target.y + 5; sp = 340; } else { tx = H.x - 55 * H.face; ty = H.y + 18; sp = 250; }
  const dx = tx - w.x, dy = ty - w.y, d = hyp(dx, dy);
  w.run = d > 12; if (d > 6) { const s2 = Math.min(d, sp * dt); w.x += dx / d * s2; w.y += dy / d * s2; if (Math.abs(dx) > 2) w.face = dx > 0 ? 1 : -1; }
  if (w.target && d < w.target.rad + 16 && w.cd <= 0) {
    const e = w.target; damage(e, wolfDmg()); stun(e, 0.4); w.cd = 0.7; SND.grunt();
    particle(e.x, e.y - 15, [[255, 255, 255], [200, 240, 255]], 8, { speed: 140, kind: 'star', size: 3, under: false });
    hurtWolf(0.7 * (e.pow || 1) * (ETYPES[e.type].boss ? 2 : 1));
  }
}
function updatePowers(dt) {
  updateSpirits(dt); updateAutoPowers(dt);
  if (H.auto.thorn && H.down <= 0) {
    H.thornT -= dt;
    if (H.thornT <= 0) {
      const L = H.auto.thorn, e = nearestEnemy(H.x, H.y, 140 + L * 25, e => e.type !== 'drone');
      if (e) {
        H.thornT = Math.max(1.2, 3.6 - L * 0.5);
        G.fx.push({ type: 'thorn', x: e.x, y: e.y, t: 0, dur: 0.9 });
        damage(e, 3 + L * 1.5); stun(e, 0.8); SND.thorn();
        particle(e.x, e.y, [[96, 150, 56], [120, 80, 50]], 10, { speed: 140, kind: 'leaf', size: 4, under: false });
      } else H.thornT = 0.3;
    }
  }
  if (H.auto.rain) {
    H.rainT -= dt;
    if (H.rainT <= 0) { H.rainT = Math.max(8, 20 - H.auto.rain * 3); G.fx.push({ type: 'rain', x: H.x, y: H.y, t: 0, dur: 5 + H.auto.rain }); }
  }
  if (H.auto.bees) {
    for (const b of G.bees) {
      b.a += dt * (3 + rnd());
      if (b.target && !b.target.dead && hyp(b.target.x - H.x, b.target.y - H.y) < 220) { b.tx = b.target.x + Math.cos(b.a * 3) * 18; b.ty = b.target.y - 25 + Math.sin(b.a * 2) * 12; }
      else { b.target = null; b.tx = H.x + Math.cos(b.a) * 34; b.ty = H.y - 40 + Math.sin(b.a * 1.3) * 18; }
      b.x = lerp(b.x, b.tx, Math.min(1, dt * 6)); b.y = lerp(b.y, b.ty, Math.min(1, dt * 6));
    }
    H.beeT = (H.beeT || 0) - dt;
    if (H.beeT <= 0) {
      H.beeT = 0.5; const e = nearestEnemy(H.x, H.y, 190);
      if (e) { damage(e, 0.45 * H.auto.bees); for (const b of G.bees) if (rnd() < 0.6) b.target = e; }
    }
  }
  for (const a of G.allies) {
    a.life -= dt; a.t += dt; a.cd -= dt;
    if (a.type === 'boar') {
      const tg = a.target && !a.target.dead ? a.target : (a.cd <= 0 ? nearestEnemy(a.x, a.y, 520, e => e.type !== 'drone') : null);
      a.target = tg;
      let tx, ty, sp;
      if (tg) { tx = tg.x; ty = tg.y; sp = 300; } else { tx = H.x - 50 * H.face; ty = H.y + 10; sp = 200; }
      const dx = tx - a.x, dy = ty - a.y, d = hyp(dx, dy);
      if (d > 8) { const s = Math.min(d, sp * dt); a.x += dx / d * s; a.y += dy / d * s; if (Math.abs(dx) > 3) a.face = dx > 0 ? 1 : -1; if (rnd() < dt * 15) particle(a.x, a.y, [[150, 110, 70], [120, 90, 60]], 1, { speed: 40, size: 3, under: false }); }
      if (tg && d < tg.rad + 14) {
        damage(tg, 6 + a.lv * 2); stun(tg, 1.2); SND.grunt(); V.shake = 5;
        if (!ETYPES[tg.type].boss) { const k = 70 / Math.max(1, d); tg.x += dx * k * 0.5; tg.y += dy * k * 0.5; }
        particle(tg.x, tg.y - 10, [[250, 230, 120], [255, 255, 255]], 14, { speed: 200, kind: 'star', size: 4, under: false });
        a.target = null; a.cd = 1.4; a.x -= dx / Math.max(1, d) * 40; a.y -= dy / Math.max(1, d) * 40;
      }
    } else {
      if (a.state === 'follow') {
        const ang = a.t * 1.4; const tx = H.x + Math.cos(ang) * 90, ty = H.y - 60 + Math.sin(ang) * 40;
        a.x = lerp(a.x, tx, Math.min(1, dt * 3)); a.y = lerp(a.y, ty, Math.min(1, dt * 3)); a.h = lerp(a.h, 70, dt * 3); a.face = Math.cos(ang) < 0 ? 1 : -1;
        if (a.cd <= 0) { const e = nearestEnemy(a.x, a.y, 450, e => e.type === 'drone') || nearestEnemy(a.x, a.y, 300); if (e) { a.state = 'dive'; a.target = e; } }
      } else {
        const e = a.target;
        if (!e || e.dead) { a.state = 'follow'; continue; }
        const dx = e.x - a.x, dy = e.y - 30 - a.y, d = hyp(dx, dy) || 1;
        const s = Math.min(d, 420 * dt); a.x += dx / d * s; a.y += dy / d * s; a.face = dx > 0 ? 1 : -1; a.h = lerp(a.h, 20, dt * 4);
        if (d < 26) { damage(e, 4 + a.lv * 1.5); stun(e, 0.8); SND.hoot(); particle(e.x, e.y - 30, [[200, 160, 110], [255, 255, 255]], 12, { speed: 160, kind: 'leaf', size: 4, under: false }); a.state = 'follow'; a.cd = 2.6; }
      }
    }
  }
  G.allies = G.allies.filter(a => a.life > 0);
  for (const f of G.fx) {
    f.t += dt;
    const u = f.t / f.dur;
    if (f.type === 'flood') {
      const rad = f.R * (1 - Math.pow(1 - Math.min(1, u * 1.25), 3));
      pollute(f.x, f.y, rad / TILE, -1.4 * dt);
      for (const e of G.enemies) {
        const d = hyp(e.x - f.x, e.y - f.y);
        if (d < rad + 15 && !f.hit.has(e)) { f.hit.add(e); damage(e, f.dmg ?? 6); stun(e, 1); if (!ETYPES[e.type].boss && e.state !== 'pump') { const k = 80 / Math.max(1, d); e.x = clamp(e.x + (e.x - f.x) * k, 20, WORLD - 20); e.y = clamp(e.y + (e.y - f.y) * k, 20, WORLD - 20); } }
      }
      if (rnd() < 0.8) { const a = rnd() * TAU; particle(f.x + Math.cos(a) * rad, f.y + Math.sin(a) * rad * 0.9, [[80, 170, 255], [200, 240, 255], [255, 255, 255]], 3, { speed: 120, ang: a, spread: 0.8, size: 4, life: 0.6, up: 60, under: false }); }
      for (const tr of G.trees) if (!tr.cut && hyp(tr.x - f.x, tr.y - f.y) < rad) tr.health = Math.min(1, tr.health + dt);
      for (const fl of G.flowers) if (hyp(fl.x - f.x, fl.y - f.y) < rad) fl.life = 45;
    } else if (f.type === 'sweep') {
      const u2 = clamp((f.t - f.delay) / (f.dur - f.delay), 0, 1); if (f.t < f.delay) continue;
      const vert = f.dir === 'down' || f.dir === 'up', len = vert ? f.vh : f.vw, pos = (f.dir === 'down' || f.dir === 'right') ? -60 + u2 * (len + 120) : len + 60 - u2 * (len + 120);
      const band = 70;
      f.pos = pos;
      for (const e of G.enemies) {
        const c = vert ? e.y - f.vy : e.x - f.vx, o = vert ? e.x - f.vx : e.y - f.vy;
        if (!f.hit.has(e) && Math.abs(c - pos) < band * 0.6 + e.rad * 0.3 && o > -40 && o < (vert ? f.vw : f.vh) + 40) {
          f.hit.add(e); damage(e, f.dmg); stun(e, 0.6);
          if (!ETYPES[e.type].boss && e.state !== 'pump') { const pd = f.dir === 'down' ? [0, 1] : f.dir === 'up' ? [0, -1] : f.dir === 'right' ? [1, 0] : [-1, 0]; e.x = clamp(e.x + pd[0] * 60, 20, WORLD - 20); e.y = clamp(e.y + pd[1] * 60, 20, WORLD - 20); }
        }
      }
      // pulisce la fascia attraversata
      const a0 = vert ? f.vy + pos - band / 2 : f.vx + pos - band / 2, a1 = a0 + band, b0 = vert ? f.vx : f.vy, b1 = b0 + (vert ? f.vw : f.vh);
      for (let q = Math.max(0, (a0 / TILE) | 0); q <= Math.min(GN - 1, (a1 / TILE) | 0); q++) for (let w = Math.max(0, (b0 / TILE) | 0); w <= Math.min(GN - 1, (b1 / TILE) | 0); w++) { const k = vert ? q * GN + w : w * GN + q; G.P[k] = Math.max(0, G.P[k] - 1.1 * dt); }
      if (rnd() < 0.9) { const o = rnd() * (vert ? f.vw : f.vh); const px = vert ? f.vx + o : f.vx + pos, py = vert ? f.vy + pos : f.vy + o; particle(px, py, [[80, 170, 255], [210, 240, 255], [255, 255, 255]], 2, { speed: 90, size: 4, life: 0.6, up: 40, under: false }); }
    } else if (f.type === 'slide') {
      for (const r of f.rocks) {
        if (f.t < r.d || r.land) continue;
        r.h -= (900 + (f.t - r.d) * 1600) * dt;
        if (r.h <= 0) {
          r.h = 0; r.land = true; r.lt = f.t; SND.rock(); V.shake = Math.max(V.shake, 6);
          particle(r.x, r.y, [[170, 140, 100], [130, 110, 90], [200, 180, 140]], 18, { speed: 170, size: 7, life: 0.9, grav: -20, kind: 'dust', under: false });
          particle(r.x, r.y, [[120, 120, 120], [90, 80, 70]], 8, { speed: 220, size: 3, up: 120, under: false });
          for (const e of G.enemies) if (hyp(e.x - r.x, e.y - r.y) < 52 * r.s + e.rad * 0.4) { damage(e, r.dmg ?? 8); stun(e, 1.6); }
        }
      }
    } else if (f.type === 'rain') {
      f.x = lerp(f.x, H.x, dt * 2); f.y = lerp(f.y, H.y, dt * 2);
      if (u > 0.1 && u < 0.92) {
        pollute(f.x, f.y, 4, -0.35 * dt);
        for (const e of G.enemies) if (hyp(e.x - f.x, e.y - f.y) < 190) e.slow = 0.25;
        for (const tr of G.trees) if (!tr.cut && hyp(tr.x - f.x, tr.y - f.y) < 190) tr.health = Math.min(1, tr.health + dt * 0.3);
      }
    }
  }
  G.fx = G.fx.filter(f => f.t < f.dur);
  for (const w of G.walls) {
    w.t += dt;
    if (w.t > w.life) continue;
    for (const e of G.enemies) {
      if (e.type === 'drone' || e.state === 'pump') continue;
      const dx = e.x - w.x, dy = e.y - w.y, d = hyp(dx, dy) || 1, lim = w.R + e.rad * 0.5;
      if (d < lim) { e.x = w.x + dx / d * lim; e.y = w.y + dy / d * lim; e.wallHurt = (e.wallHurt || 0) + dt; if (e.wallHurt > 0.5) { e.wallHurt = 0; damage(e, 2); particle(e.x, e.y - 10, [[110, 160, 60], [120, 80, 50]], 4, { speed: 80, kind: 'leaf', under: false }); } }
    }
  }
  G.walls = G.walls.filter(w => w.t < w.life + 0.8);
}

// ---------- IA che impara
function heatAt(x, y) { return AI.heat[tileOf(x, y)] / AI.heatMax; }
function updateAI(dt) {
  AI.totalT += dt; if (H.under) AI.underT += dt;
  AI.heatT += dt;
  if (AI.heatT > 0.25) {
    AI.heatT = 0;
    const tt = tileOf(H.x, H.y);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = tt + j * GN + i; if (k >= 0 && k < NT) AI.heat[k] += (i || j) ? 0.4 : 1; }
    let mx = 1; for (let i = 0; i < NT; i++) { AI.heat[i] *= 0.997; if (AI.heat[i] > mx) mx = AI.heat[i]; } AI.heatMax = mx;
  }
  AI.sampleT += dt;
  if (!H.under && H.down <= 0 && AI.sampleT > 0.3) { AI.sampleT = 0; AI.samples.push({ t: G.t, x: H.x, y: H.y, vx: H.vx, vy: H.vy }); }
  while (AI.samples.length && AI.samples[0].t < G.t - 0.9) {
    const s = AI.samples.shift(); const T = G.t - s.t;
    const px = s.x + s.vx * T * AI.leadK, py = s.y + s.vy * T * AI.leadK;
    const ex = H.x - px, ey = H.y - py, vx = s.vx * T, vy = s.vy * T, vv = vx * vx + vy * vy;
    if (vv > 200) AI.leadK = clamp(AI.leadK + 0.12 * (ex * vx + ey * vy) / vv, 0, 1.3);
    AI.acc = lerp(AI.acc, 1 - Math.min(1, hyp(ex, ey) / 120), 0.04);
    AI.exp += 1;
  }
  AI.train = 1 - Math.exp(-AI.exp / 300);
  const F = AI.flags, ur = AI.underT / Math.max(1, AI.totalT);
  if (!F.heat && AI.train > 0.18) { F.heat = 1; }
  if (!F.lead && AI.train > 0.35 && AI.leadK > 0.4) { F.lead = 1; }
  if (!F.range && AI.train > 0.3 && G.stats.kills > 3) { F.range = 1; }
  if (!F.dodge && AI.dodge > 0.24) { F.dodge = 1; }
  if (!F.armor && AI.totalT > 35 && ur > 0.22) { F.armor = 1; }
}
function chooseDrillSpot(self, center) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 40; k++) {
    const x = 140 + rnd() * (WORLD - 280), y = 140 + rnd() * (WORLD - 280);
    if (inPond(x, y) || PONDS.some(([px, py, rx, ry]) => hyp(x - px, y - py) < rx + 50)) continue;
    let s = hyp(x - H.x, y - H.y) / WORLD * (0.3 + AI.train * 1.6) - heatAt(x, y) * AI.train * 2.2 + rnd() * 0.6 * (1.1 - AI.train);
    if (center) s -= hyp(x - WORLD / 2, y - WORLD / 2) / WORLD;
    for (const tr of G.trees) if (!tr.cut && Math.abs(tr.x - x) < 130 && Math.abs(tr.y - y) < 130) s += 0.03;
    for (const e of G.enemies) if (e !== self && e.tx !== undefined && hyp(e.tx - x, e.ty - y) < 260) s -= 1;
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}
function chooseTree(e) {
  let best = null, bs = -1e9;
  for (const tr of G.trees) {
    if (tr.cut || tr.health < 0.3 || tr.claimed) continue;
    const s = -hyp(tr.x - e.x, tr.y - e.y) / 700 - heatAt(tr.x, tr.y) * AI.train * 1.5 + rnd() * 0.25;
    if (s > bs) { bs = s; best = tr; }
  }
  if (best) best.claimed = true;
  return best;
}
function spawnEnemy(type) {
  const side = (rnd() * 4) | 0, u = 100 + rnd() * (WORLD - 200);
  const [x, y] = [[u, -40], [WORLD + 40, u], [u, WORLD + 40], [-40, u]][side];
  const d = ETYPES[type];
  const W = Math.max(0, G.wave), hpS = (d.boss ? 1 + G.stats.bosses * 0.4 : 1.4) * (1 + W * 0.2), spdS = 1.1 + Math.min(1, W * 0.08);
  const e = { type, x, y, hp: d.hp * hpS, maxHp: d.hp * hpS, speed: d.speed * spdS, pow: 1 + Math.floor(W / 3), rad: d.rad, heading: 0, state: 'move', t: 0, flash: 0, cd: 1 + rnd() * 2, id: ++G.eid, orbit: rnd() * TAU, bob: rnd() * 10, dist: 0, slow: 0, stun: 0, smokeT: 0 };
  e.R = d.make(); scene.add(e.R.root);
  e.R.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (type === 'drill' || type === 'pump') { [e.tx, e.ty] = chooseDrillSpot(e, type === 'pump'); e.pipe = pipeMesh(type === 'pump'); e.pipe.root.visible = false; scene.add(e.pipe.root); }
  if (d.boss) { toast(t('bossIn', t('b' + type)), 'boss'); SND.boss(); V.shake = 10; flash('radial-gradient(circle,#0000 30%,#60000088 100%)', 0.9); G.boss = e; }
  G.enemies.push(e);
  return e;
}
function moveTo(e, tx, ty, spd, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = hyp(dx, dy); if (d < 1) return d;
  const s = Math.min(d, spd * dt); e.x += dx / d * s; e.y += dy / d * s; e.dist += s;
  e.heading = angLerp(e.heading, Math.atan2(-dy / COSA, dx), dt * 5); return d;
}
function cutTree(tr) { tr.cut = true; tr.health = 0; tr.regrow = 0; tr.claimed = false; pollute(tr.x, tr.y, 1, 0.4); particle(tr.x, tr.y - 40, [[90, 170, 60], [60, 120, 60], [120, 80, 50]], 16, { speed: 120, kind: 'leaf', size: 5, under: false }); }
// ---------- attacchi dei boss OLEUM: avvisi a terra, poi colpo (bisogna spostarsi)
function addBlast(x, y, r, T, dmg, col = 'oil') { G.haz.push({ kind: 'blast', x: clamp(x, 30, WORLD - 30), y: clamp(y, 40, WORLD - 20), r, t: T, T, dmg, col }); }
function bossAttack(e, dt, vis, spd) {
  if (e.atkT === undefined) e.atkT = 3;
  if (e.dash) { // carica dell'Escavatore: prima la linea rossa, poi parte
    const d = e.dash;
    if (d.warn > 0) { d.warn -= dt; e.heading = Math.atan2(-(d.ty - e.y) / COSA, d.tx - e.x); return true; }
    d.left -= dt; const dx = d.tx - e.x, dy = d.ty - e.y, L = hyp(dx, dy);
    if (L < 12 || d.left <= 0) { e.dash = null; V.shake = 10; SND.rock(); particle(e.x, e.y, [[150, 120, 90], [110, 90, 70]], 20, { speed: 200, size: 6, under: false }); return true; }
    const st = Math.min(L, 560 * dt); e.x += dx / L * st; e.y += dy / L * st;
    for (const tr of G.trees) if (!tr.cut && hyp(tr.x - e.x, tr.y - e.y) < e.rad * 0.7) cutTree(tr);
    if (rnd() < 0.6) particle(e.x, e.y, [[150, 120, 90], [190, 170, 130]], 1, { speed: 60, size: 6, kind: 'dust', under: false });
    return true;
  }
  if (e.rockQ > 0 && vis && (e.rockT -= dt) <= 0) { e.rockQ--; e.rockT = 0.45; addBlast(H.x + H.vx * 0.4, H.y + H.vy * 0.4, 58, 1.0, e.pow, 'rock'); }
  if (!vis || (e.atkT -= dt) > 0) return false;
  const pw = e.pow, d = hyp(H.x - e.x, H.y - e.y);
  if (d > 900) { e.atkT = 1; return false; }
  const pickA = e.type === 'pump' ? pick(['rain', 'ring', 'rain']) : e.type === 'exc' ? pick(['dash', 'rocks', 'dash']) : pick(['cross', 'ring', 'cross']);
  if (pickA === 'rain') { // pioggia di petrolio: un cerchio su di te e altri intorno
    addBlast(H.x + H.vx * 0.5, H.y + H.vy * 0.5, 62, 1.2, pw);
    for (let i = 0; i < 5 + Math.min(4, G.stats.bosses); i++) { const a = rnd() * TAU, rr = 90 + rnd() * 170; addBlast(H.x + Math.cos(a) * rr, H.y + Math.sin(a) * rr, 56, 1.2 + rnd() * 0.6, pw); }
    e.atkT = 4.2; tone(200, 0.5, 'sawtooth', 0.08, -100);
  } else if (pickA === 'ring') { // onda d'urto che si allarga: allontanati!
    G.haz.push({ kind: 'ring', x: e.x, y: e.y, r: 20, rmax: 560, v: 230, warn: 0.8, dmg: pw, hit: false, col: e.type === 'spider' ? 'web' : 'oil' });
    e.atkT = 5; tone(90, 0.8, 'sawtooth', 0.12, -40);
  } else if (pickA === 'dash') {
    const L2 = Math.max(1, d), reach = Math.min(620, d + 160);
    e.dash = { tx: clamp(e.x + (H.x - e.x) / L2 * reach, 40, WORLD - 40), ty: clamp(e.y + (H.y - e.y) / L2 * reach, 40, WORLD - 40), warn: 0.9, left: 1.6 };
    e.atkT = 4; noise(0.6, 0.2, 400); return true;
  } else if (pickA === 'rocks') { // massi che ti inseguono
    e.rockQ = 4; e.rockT = 0;
    e.atkT = 4.5;
  } else { // croce di mine attorno a te
    const horiz = rnd() < 0.5;
    for (let i = -3; i <= 3; i++) addBlast(H.x + (horiz ? i * 85 : 0), H.y + (horiz ? 0 : i * 70), 48, 1.1 + Math.abs(i) * 0.12, pw);
    for (let i = -2; i <= 2; i++) if (i) addBlast(H.x + (horiz ? 0 : i * 85), H.y + (horiz ? i * 70 : 0), 48, 1.3 + Math.abs(i) * 0.12, pw);
    e.atkT = 4;
  }
  return false;
}
function updateHaz(dt) {
  for (const h of G.haz) {
    if (h.kind === 'blast') {
      h.t -= dt;
      if (h.t <= 0) {
        h.done = true; noise(0.25, 0.15, 600);
        particle(h.x, h.y, h.col === 'rock' ? [[150, 140, 125], [100, 90, 80]] : [[20, 15, 25], [60, 40, 70], [255, 140, 40]], 14, { speed: 180, size: 5, under: false });
        if (!H.under && hyp(H.x - h.x, (H.y - h.y) / 0.75) < h.r) hurtHero(h.dmg);
        if (h.col !== 'rock') pollute(h.x, h.y, 1, 0.08);
      }
    } else {
      if (h.warn > 0) { h.warn -= dt; continue; }
      h.r += h.v * dt; if (h.r >= h.rmax) h.done = true;
      const d = hyp(H.x - h.x, (H.y - h.y) / 0.75);
      if (!h.hit && !H.under && Math.abs(d - h.r) < 20) { h.hit = true; hurtHero(h.dmg); }
    }
  }
  G.haz = G.haz.filter(h => !h.done);
}
function drawHaz(f) {
  for (const h of G.haz) {
    if (h.kind === 'blast') {
      const u = 1 - h.t / h.T, pulse = 0.5 + 0.5 * Math.sin(G.t * 20);
      f.fillStyle = 'rgba(255,60,40,.14)'; f.beginPath(); f.ellipse(h.x, h.y, h.r, h.r * 0.75, 0, 0, TAU); f.fill(); f.strokeStyle = `rgba(230,30,20,${0.7 + 0.3 * pulse})`; f.lineWidth = 5; f.setLineDash([12, 6]); f.beginPath(); f.ellipse(h.x, h.y, h.r, h.r * 0.75, 0, 0, TAU); f.stroke(); f.setLineDash([]);
      f.fillStyle = h.col === 'rock' ? 'rgba(120,90,60,.35)' : 'rgba(200,30,20,.28)'; f.beginPath(); f.ellipse(h.x, h.y, h.r * u, h.r * 0.75 * u, 0, 0, TAU); f.fill();
      if (h.col === 'rock' && u > 0.4) { const fy = h.y - (1 - u) * 400; f.fillStyle = '#7d7266'; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.arc(h.x, fy - 20, 14 + u * 4, 0, TAU); f.fill(); f.stroke(); }
    } else {
      if (h.warn > 0) { f.fillStyle = `rgba(255,80,40,${0.25 + 0.25 * Math.sin(G.t * 25)})`; f.beginPath(); f.ellipse(h.x, h.y, 70, 52, 0, 0, TAU); f.fill(); continue; }
      f.strokeStyle = h.col === 'web' ? 'rgba(235,235,250,.85)' : 'rgba(40,20,50,.8)'; f.lineWidth = 14; f.beginPath(); f.ellipse(h.x, h.y, h.r, h.r * 0.75, 0, 0, TAU); f.stroke();
      f.strokeStyle = 'rgba(255,120,60,.8)'; f.lineWidth = 3; f.stroke();
    }
  }
  for (const e of G.enemies) if (e.dash && e.dash.warn > 0) { f.strokeStyle = `rgba(230,40,30,${0.3 + 0.3 * Math.sin(G.t * 25)})`; f.lineWidth = e.rad * 1.2; f.lineCap = 'round'; f.beginPath(); f.moveTo(e.x, e.y); f.lineTo(e.dash.tx, e.dash.ty); f.stroke(); f.lineCap = 'butt'; }
}
function updateEnemies(dt) {
  const heroVisible = !H.under && H.down <= 0;
  for (const e of G.enemies) {
    e.t += dt; e.flash -= dt; e.cd -= dt;
    if (e.poison > 0) { e.poison -= dt; e.ptick = (e.ptick || 0) + dt; if (e.ptick > 0.5) { e.ptick = 0; damage(e, e.pdps * 0.5, true); particle(e.x, e.y - 20, [[170, 220, 70], [120, 70, 160]], 4, { speed: 50, up: 40, size: 3, under: false }); } if (e.dead) continue; }
    if (e.stun > 0) { e.stun -= dt; continue; }
    const sl = e.slow > 0 ? 0.5 : 1; e.slow -= dt;
    const spd = e.speed * sl;
    if (ETYPES[e.type].boss && bossAttack(e, dt, heroVisible, spd)) continue;
    if (e.type === 'drill' || e.type === 'pump') {
      if (e.state === 'move') { if (moveTo(e, e.tx, e.ty, spd, dt) < 4) { e.state = 'deploy'; e.st = 2.4; } }
      else if (e.state === 'deploy') { e.st -= dt; if (e.st <= 0) { e.state = 'pump'; if (e.type === 'drill') toast(t('drill')); } }
      else {
        const big = e.type === 'pump';
        pollute(e.x, e.y, big ? 4 : 3, (big ? 0.11 : 0.072) * dt * sl * (1 + Math.min(1, G.wave * 0.06)));
        if (big && e.cd <= 0) { e.cd = 13; if (G.enemies.filter(x => x.type === 'drone').length < 6) { const dr = spawnEnemy('drone'); dr.x = e.x; dr.y = e.y; } }
        if (big && !H.under && (e.shot = (e.shot ?? 3) - dt) <= 0 && hyp(H.x - e.x, H.y - e.y) < 520) { e.shot = 3.2; for (let i = 0; i < 4; i++) throwOil(e.x, e.y - 20, 90, H.x + H.vx * 0.6 + (rnd() - .5) * 110, H.y + H.vy * 0.6 + (rnd() - .5) * 90, e.pow); }
      }
    } else if (e.type === 'doz') {
      if (!e.tree || e.tree.cut) e.tree = chooseTree(e);
      const dh = hyp(H.x - e.x, H.y - e.y);
      const fast = (H.under && AI.flags.armor) ? 1.35 : 1;
      if (heroVisible && dh < 110) {
        moveTo(e, H.x, H.y, spd * 1.25, dt);
        if (dh < 34 && e.cd <= 0) { e.cd = 1.2; hurtHero(e.pow); const k = 50 / Math.max(1, dh); H.x = clamp(H.x + (H.x - e.x) * k * 0.5, 20, WORLD - 20); H.y = clamp(H.y + (H.y - e.y) * k * 0.5, 40, WORLD - 10); }
      } else if (e.tree) {
        if (moveTo(e, e.tree.x - 30, e.tree.y, spd * fast, dt) < 6) {
          e.cut = (e.cut || 0) + dt;
          if (rnd() < dt * 8) particle(e.tree.x, e.tree.y - 30, [[90, 160, 70], [120, 80, 50]], 1, { speed: 70, kind: 'leaf', size: 4, under: false });
          if (e.cut > 2.2) { cutTree(e.tree); e.tree = null; e.cut = 0; }
        } else e.cut = 0;
      }
    } else if (e.type === 'drone') {
      const pref = clamp(lerp(210, AI.range + 50, AI.train), 160, 360);
      e.orbit += dt * 0.5;
      let tx, ty;
      if (heroVisible) { tx = H.x + Math.cos(e.orbit) * pref; ty = H.y + Math.sin(e.orbit) * pref * 0.8; }
      else { if (!e.wander || hyp(e.wander[0] - e.x, e.wander[1] - e.y) < 20) e.wander = [200 + rnd() * (WORLD - 400), 200 + rnd() * (WORLD - 400)]; [tx, ty] = e.wander; }
      moveTo(e, clamp(tx, 30, WORLD - 30), clamp(ty, 30, WORLD - 30), spd, dt);
      for (const s of G.seeds) {
        const d = hyp(s.x - e.x, s.y - (e.y - 30));
        if (d < 100 && !s.dodged?.has(e.id)) { (s.dodged ??= new Set()).add(e.id); if (rnd() < AI.dodge) { const n = hyp(s.vx, s.vy); e.x += -s.vy / n * 45; e.y += s.vx / n * 45; } }
      }
      if (e.cd <= 0) {
        e.cd = (2.4 + rnd()) / (1 + Math.min(0.6, G.wave * 0.05));
        let tx2, ty2;
        if (heroVisible) { const T = 0.9, k = AI.leadK * Math.min(1, AI.train * 2); tx2 = H.x + H.vx * T * k; ty2 = H.y + H.vy * T * k; }
        else { const f = G.flowers.length ? pick(G.flowers) : pick(G.trees); tx2 = f.x; ty2 = f.y; }
        throwOil(e.x, e.y, 40, tx2, ty2, e.pow);
      }
    } else if (e.type === 'exc') {
      for (const tr of G.trees) if (!tr.cut && hyp(tr.x - e.x, tr.y - e.y) < e.rad * 0.8) cutTree(tr);
      if (e.state === 'wind') { e.st -= dt; if (e.st <= 0) { e.state = 'slam'; e.st = 0.3; } }
      else if (e.state === 'slam') {
        e.st -= dt;
        if (e.st <= 0) {
          e.state = 'move'; e.cd = 3.2; V.shake = 14; SND.rock(); noise(0.5, 0.4, 250);
          if (hyp(H.x - e.sx, H.y - e.sy) < 95) hurtHero(1 + e.pow);
          for (const tr of G.trees) if (!tr.cut && hyp(tr.x - e.sx, tr.y - e.sy) < 95) cutTree(tr);
          pollute(e.sx, e.sy, 2, 0.3);
          particle(e.sx, e.sy, [[150, 120, 90], [110, 90, 70], [190, 170, 130]], 30, { speed: 240, size: 8, life: 1, grav: -10, kind: 'dust', under: false });
          for (let i = 0; i < 8; i++) puff(g3(new THREE.Vector3(), e.sx + (rnd() - .5) * 60, e.sy + (rnd() - .5) * 60, 5), { color: 0x8a7a66, op: 0.55, size: 24, life: 1.4, grow: 1.4, vz: 20 });
        }
      } else {
        const tgt = heroVisible && hyp(H.x - e.x, H.y - e.y) < 600 ? H : (e.tree && !e.tree.cut ? e.tree : (e.tree = chooseTree(e)));
        if (tgt) {
          const d = moveTo(e, tgt.x, tgt.y, spd, dt);
          if (tgt === H && d < 170 && e.cd <= 0) { e.state = 'wind'; e.st = 1.1; e.sx = H.x; e.sy = H.y; e.heading = Math.atan2(-(H.y - e.y) / COSA, H.x - e.x); }
        }
      }
    } else if (e.type === 'spider') {
      if (rnd() < dt * 2) pollute(e.x, e.y, 0, 0.05);
      e.orbit += dt * 0.35;
      let tx, ty;
      if (heroVisible) { tx = H.x + Math.cos(e.orbit) * 270; ty = H.y + Math.sin(e.orbit) * 220; }
      else { if (!e.wander || hyp(e.wander[0] - e.x, e.wander[1] - e.y) < 30) e.wander = [200 + rnd() * (WORLD - 400), 200 + rnd() * (WORLD - 400)]; [tx, ty] = e.wander; }
      moveTo(e, clamp(tx, 60, WORLD - 60), clamp(ty, 60, WORLD - 60), spd, dt);
      if (e.cd <= 0) {
        e.cd = 2.6;
        const T = 0.9, k = AI.leadK * Math.min(1, AI.train * 2);
        const bx = heroVisible ? H.x + H.vx * T * k : e.x + (rnd() - .5) * 300, by = heroVisible ? H.y + H.vy * T * k : e.y + (rnd() - .5) * 300;
        for (let i = -1; i <= 1; i++) throwOil(e.x + 30, e.y - 10, 50, bx + i * 55, by + (rnd() - .5) * 40, e.pow);
      }
    }
  }
  // i boss OLEUM fanno male se ti toccano
  if (!H.under) for (const e of G.enemies) if (ETYPES[e.type].boss && !e.dead) { const d = hyp(H.x - e.x, H.y - e.y); if (d < e.rad * 0.85 && H.inv <= 0) { hurtHero(1 + e.pow); const k = (e.rad - d + 30) / Math.max(1, d); H.x = clamp(H.x + (H.x - e.x) * k, 20, WORLD - 20); H.y = clamp(H.y + (H.y - e.y) * k, 40, WORLD - 10); } }
  for (let i = 0; i < G.enemies.length; i++) for (let j = i + 1; j < G.enemies.length; j++) {
    const a = G.enemies[i], b = G.enemies[j]; if ((a.type === 'drone') !== (b.type === 'drone')) continue;
    const d = hyp(a.x - b.x, a.y - b.y), m = (a.rad + b.rad) * 0.8;
    if (d < m && d > 0.1 && a.state !== 'pump' && b.state !== 'pump') { const p = (m - d) / 2 / d; a.x -= (b.x - a.x) * p; a.y -= (b.y - a.y) * p; b.x += (b.x - a.x) * p; b.y += (b.y - a.y) * p; }
  }
  for (const e of G.enemies) if (e.dead) { scene.remove(e.R.root); disposeObj(e.R.root); if (e.pipe) { scene.remove(e.pipe.root); disposeObj(e.pipe.root); } if (e.tree) e.tree.claimed = false; if (G.boss === e) G.boss = null; }
  G.enemies = G.enemies.filter(e => !e.dead);
}
function throwOil(x, y, h0, tx, ty, pow = 1) {
  const m = new THREE.Mesh(oilGeo, oilMat); m.castShadow = true; scene.add(m);
  G.blobs.push({ x0: x, y0: y, h0, x1: tx, y1: ty, t: 0, T: 0.9, mesh: m, x, y, h: h0, pow });
}
function updateBlobs(dt) {
  for (const b of G.blobs) {
    b.t += dt; const u = Math.min(1, b.t / b.T);
    b.x = lerp(b.x0, b.x1, u); b.y = lerp(b.y0, b.y1, u); b.h = Math.sin(u * Math.PI) * 110 + (1 - u) * b.h0;
    if (u >= 1) {
      b.done = true; scene.remove(b.mesh);
      pollute(b.x, b.y, 1, 0.2);
      particle(b.x, b.y, [[20, 15, 25], [50, 30, 60]], 10, { speed: 90, size: 4, under: false });
      if (hyp(b.x - H.x, b.y - H.y) < 32) hurtHero(b.pow);
      if (G.wolf && hyp(b.x - G.wolf.x, b.y - G.wolf.y) < 34) hurtWolf(1.5 * b.pow);
      for (const f of G.flowers) if (hyp(f.x - b.x, f.y - b.y) < 40) f.dead = true;
    }
  }
  G.blobs = G.blobs.filter(b => !b.done);
}
function seedHit(s, e) {
  damage(e, s.dmg); s.hits.add(e);
  particle(s.x, s.y, [[210, 150, 70], [255, 230, 120]], 5, { speed: 90, under: false });
  const M = H.sm;
  if (M.boom) {
    const R = 45 + M.boom * 15; G.fx.push({ type: 'pop', x: s.x, y: s.y, t: 0, dur: 0.45, R });
    for (const o of G.enemies) if (o !== e && hyp(o.x - s.x, o.y - s.y) < R + o.rad * 0.5) damage(o, s.dmg * (0.4 + 0.25 * M.boom), true);
    particle(s.x, s.y, [[255, 150, 40], [255, 220, 90], [120, 200, 70]], 12, { speed: 190, size: 4, under: false }); noise(0.15, 0.15, 1200);
  }
  if (M.vine) { stun(e, 0.35 + 0.25 * M.vine); G.fx.push({ type: 'vine', e, t: 0, dur: 0.6 + 0.25 * M.vine }); }
  if (M.poison) { e.poison = 3; e.pdps = 0.5 + 0.4 * M.poison; }
  if (M.split && s.main) {
    const n = 1 + M.split, base = Math.atan2(s.vy, s.vx);
    for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.65; G.seeds.push({ x: s.x, y: s.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, life: 0.38, tgt: null, dmg: s.dmg * 0.5, rot: 0, pierce: 0, hits: new Set([e]), main: false, small: true }); }
  }
}
function drawSeed(f, s) {
  const M = H.sm, col = M.boom ? '#ff9a2a' : M.poison ? '#b6e04a' : M.vine ? '#4fc04f' : M.pierce ? '#ffffff' : null;
  if (col) { f.fillStyle = col; f.globalAlpha = 0.5; f.beginPath(); f.arc(s.x - s.vx * 0.02, s.y - s.vy * 0.02, s.small ? 5 : 8, 0, TAU); f.fill(); f.globalAlpha = 0.25; f.beginPath(); f.arc(s.x - s.vx * 0.045, s.y - s.vy * 0.045, s.small ? 3 : 6, 0, TAU); f.fill(); f.globalAlpha = 1; }
  const sz = s.small ? 10 : 16;
  f.save(); f.translate(s.x, s.y); f.rotate(s.rot); f.drawImage(SPR.seed, -sz / 2, -sz / 2, sz, sz); f.restore();
}
function updateSeeds(dt) {
  for (const s of G.seeds) {
    s.life -= dt; s.rot += dt * 14;
    if (s.tgt && !s.tgt.dead) { const a = Math.atan2(s.tgt.y - 15 - s.y, s.tgt.x - s.x), sp = hyp(s.vx, s.vy), na = angLerp(Math.atan2(s.vy, s.vx), a, dt * 4); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    for (const e of G.enemies) if (!s.hits.has(e) && hyp(e.x - s.x, e.y - (e.type === 'drone' ? 30 : 15) - s.y) < e.rad) { seedHit(s, e); if (s.pierce > 0) s.pierce--; else { s.life = -1; s.hit = true; } break; }
    if (s.life <= 0 && !s.hit && s.main) { plantFlower(s.x, s.y + 20); pollute(s.x, s.y + 20, 0, -0.1); }
  }
  G.seeds = G.seeds.filter(s => s.life > 0);
}
function updateWorld(dt) {
  for (const [px, py, rx] of PONDS) pollute(px, py, rx / 40 + 1.5, -0.03 * dt);
  for (const f of G.flowers) {
    f.a = Math.min(1, f.a + dt * 2); f.life -= dt;
    const k = tileOf(f.x, f.y); if (G.P[k] > 0.8) f.dead = true;
    if (!f.dead) G.P[k] = Math.max(0, G.P[k] - 0.05 * dt); else f.a -= dt * 3;
  }
  G.flowers = G.flowers.filter(f => !(f.dead && f.a <= 0) && f.life > 0);
  for (const tr of G.trees) {
    const p = G.P[tileOf(tr.x, tr.y)];
    if (tr.cut) { if (p < 0.2) { tr.regrow += dt; if (tr.regrow > 25) { tr.cut = false; tr.health = 0.3; toast(t('regrow')); } } continue; }
    if (p > 0.65) tr.health = Math.max(0, tr.health - dt * 0.12); else if (p < 0.3) tr.health = Math.min(1, tr.health + dt * 0.05);
  }
  G.spreadT += dt;
  if (G.spreadT >= 0.5) {
    G.spreadT = 0; const P = G.P, add = new Float32Array(NT);
    for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) {
      const i = y * GN + x, p = P[i];
      if (p > 0.5) { const s = (p - 0.5) * 0.026; if (x > 0) add[i - 1] += s; if (x < GN - 1) add[i + 1] += s; if (y > 0) add[i - GN] += s; if (y < GN - 1) add[i + GN] += s; }
    }
    for (const tr of G.trees) if (!tr.cut && tr.health > 0.6) { const k = tileOf(tr.x, tr.y); if (P[k] < 0.5) add[k] -= 0.006; }
    let sum = 0; for (let i = 0; i < NT; i++) { P[i] = clamp(P[i] + add[i], 0, 1); sum += P[i]; }
    G.poll = sum / NT * 100;
  }
}
function levelUp() {
  H.lv++; H.dmg *= 1.12; H.speed = Math.min(260, H.speed * 1.04); H.rate = Math.max(0.16, H.rate * 0.94); H.purify *= 1.06;
  if (H.lv % 2 === 0) H.maxHp = Math.min(10, H.maxHp + 1);
  H.hp = H.maxHp; SND.life();
  particle(H.x, H.y - 30, [[255, 220, 80], [255, 255, 255], [140, 230, 110]], 30, { speed: 200, kind: 'star', size: 5 });
  G.fx.push({ type: 'lvl', x: H.x, y: H.y, t: 0, dur: 1.3 });
  toast(t('levelUp', H.lv), 'power');
}
function waveComp(n) { return { drill: Math.min(10, 3 + Math.floor(n * 0.6)), doz: Math.min(12, 3 + Math.floor(n * 0.8)), drone: Math.min(14, 2 + n) }; }
function updateWaves(dt) {
  if (!G.boss && G.killsSince >= G.bossNext) {
    G.killsSince = 0; G.bossNext = 10 + G.stats.bosses * 2;
    spawnEnemy(BOSSES[G.bossIdx++ % BOSSES.length]);
  }
  if (G.waveState === 'break') {
    G.waveT -= dt;
    if (G.waveT <= 0) {
      G.wave++; G.waveState = 'fight'; G.waveAge = 0; G.queue = [];
      for (const [k, n] of Object.entries(waveComp(G.wave))) for (let i = 0; i < n; i++) G.queue.push(k);
      G.queue.sort(() => rnd() - .5); G.qT = 0.5; SND.wave(); toast(t('waveStart', G.wave + 1)); if (G.wave > 0) setTimeout(() => G.mode === 'play' && toast(t('harder', Math.round((0.1 + Math.min(1, G.wave * 0.08)) * 100), 40 + G.wave * 28), 'ai'), 1400);
    }
  } else {
    G.waveAge += dt; G.qT -= dt;
    if (G.queue.length && G.qT <= 0) { spawnEnemy(G.queue.shift()); G.qT = Math.max(0.6, 1.6 - G.wave * 0.1); }
    const normal = G.enemies.filter(e => !ETYPES[e.type].boss).length;
    if (!G.queue.length && (normal === 0 || G.waveAge > 75)) {
      G.stats.waves = G.wave + 1; levelUp();
      G.waveState = 'break'; G.waveT = normal === 0 ? 7 : 2;
      H.hp = Math.min(H.maxHp, H.hp + 1);
      if (normal === 0) toast(t('waveClear', G.wave + 1));
    }
  }
}
function updateParticles(dt) {
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy = p.vy * 0.94 + (p.kind === 'leaf' || p.kind === 'petal' ? 30 : p.grav) * dt; p.rot += dt * 3; }
  G.parts = G.parts.filter(p => p.life > 0);
  if (G.parts.length > 600) G.parts.splice(0, G.parts.length - 600);
}
let birdT = 2;
function update(dt) {
  G.t += dt;
  if (allSp() && !(H.poison > 0) && H.down <= 0 && G.t - (H.lastHurt ?? -99) > 5 && H.hp < H.maxHp) { H.hp = Math.min(H.maxHp, H.hp + 0.3 * dt); if (rnd() < dt * 3) { const px = G.plat ? G.plat.P.x : H.x, py = G.plat ? G.plat.P.y - 40 : H.y - 40; particle(px + (rnd() - .5) * 26, py, [[255, 120, 150], [255, 220, 230]], 1, { speed: 20, up: 50, kind: 'star', size: 3, under: !!G.plat }); } }
  if (H.poison > 0) { const d = Math.min(H.poison, H.poisonRate * dt); H.poison -= d; H.hp -= d; if (H.hp <= 0.01 && H.down <= 0) { SND.hurt(); heroFall(); if (G.mode !== 'play') return; } if (rnd() < dt * 10) { const px = G.plat ? G.plat.P.x : H.x, py = G.plat ? G.plat.P.y - 40 : H.y - 40; particle(px + (rnd() - .5) * 24, py, [[120, 230, 90], [60, 170, 60]], 1, { speed: 30, up: 40, size: 3, under: !!G.plat }); } }
  if (G.plat) { updatePlat(dt); updateParticles(dt); if (G.mode !== 'play') return; if (G.plat) dt *= 0.35; }
  else { updateHero(dt); if (G.mode !== 'play') return; }
  updateAI(dt); updateEnemies(dt); updateHaz(dt); updatePowers(dt); updateSeeds(dt); updateBlobs(dt); updateWorld(dt); updateWaves(dt); if (!G.plat) updateParticles(dt);
  if (G.mode !== 'play') return;
  G.dispP = lerp(G.dispP, G.poll, Math.min(1, dt * 3));
  if (AC) { hum.gain.value = clamp((G.dispP - 30) / 70, 0, 1) * 0.12; birdT -= dt; if (birdT < 0) { birdT = 1.5 + rnd() * 4; if (G.dispP < 35 && !H.under) SND.bird(); } }
  if (G.poll >= 99.5) { if (H.sp.air) { H.sp.air = 0; for (let i = 0; i < NT; i++) G.P[i] *= 0.5; G.poll *= 0.5; flash('radial-gradient(circle,#fff 0,#ffffffcc 50%,#cfe8ff88 100%)', 1); SND.flood(); toast(t('airClean'), 'power mythic'); } else endGame(); }
}
function fillEnd() {
  const s = G.stats;
  $('endTitle').textContent = t('endTitle');
  $('endText').textContent = t('endText');
  $('endStats').innerHTML = t('endStats', s.waves, s.kills, s.bosses, s.flowers, s.items, (AI.train * 100) | 0, (AI.acc * 100) | 0) + (G.newBest ? `<br><b>${t('newBest')}</b>` : '');
}
function endGame() {
  if (G.mode !== 'play') return;
  G.mode = 'lose'; G.endT = 0;
  const b = bestRec();
  if (!b || G.stats.waves > b.wave || (G.stats.waves === b.wave && G.stats.kills > b.kills)) { G.newBest = true; store.set('radici_best', JSON.stringify({ wave: G.stats.waves, kills: G.stats.kills })); }
  setTimeout(() => { fillEnd(); $('end').classList.remove('hidden'); $('end').classList.add('lose'); showHUD(false); }, 2200);
}

// ============================================================ rendering
function applyFilter(p, mode) {
  const sat = p < 25 ? lerp(1.8, 1.3, p / 25) : p < 75 ? lerp(1.3, 0, (p - 25) / 50) : 0;
  let bri = p < 80 ? 1 : Math.max(0, 1 - (p - 80) / 20);
  const con = 1 + clamp((p - 60) / 100, 0, 0.3);
  if (mode === 'lose') bri = Math.min(bri, Math.max(0, 1 - G.endT));
  const key = `${sat.toFixed(2)}|${bri.toFixed(2)}|${con.toFixed(2)}`;
  if (key === G.filterKey) return; G.filterKey = key;
  const f = `saturate(${sat.toFixed(2)}) brightness(${bri.toFixed(2)}) contrast(${con.toFixed(2)})`;
  bgC.style.filter = fgC.style.filter = $('paper').style.filter = f;
  glC.style.filter = `saturate(${Math.min(1.05, sat).toFixed(2)}) brightness(${bri.toFixed(2)}) contrast(${con.toFixed(2)})`;
}
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).innerHTML = v; } }
function drawHUD() {
  const p = G.dispP;
  setText('ptxt', p.toFixed(0) + '%');
  $('pfill').style.width = Math.min(100, p) + '%';
  setText('wave', G.wave < 0 ? t('prep') : t('wave', G.wave + 1) + (G.waveState === 'break' && G.wave >= 0 ? ' ✓' : ''));
  $('hearts').classList.toggle('poison', H.poison > 0); if (hudCache.ant !== (H.antidote || 0)) { hudCache.ant = H.antidote || 0; $('antN').textContent = hudCache.ant; $('antBox').classList.toggle('hidden', !hudCache.ant); }
  { const full = Math.floor(H.hp + 0.001), part = H.hp - full > 0.05 ? 1 : 0; setText('hearts', H.maxHp > 6 ? `❤️ ${(Math.round(H.hp * 10) / 10)}<small>/${H.maxHp}</small>` : '❤️'.repeat(Math.max(0, full)) + (part ? '💔' : '') + '🤍'.repeat(Math.max(0, H.maxHp - full - part))); }
  setText('lives', `Lv ${H.lv} · ${t('lives')}: ${'🍃'.repeat(Math.min(6, Math.max(0, H.lives)))}${H.lives > 6 ? '+' + (H.lives - 6) : ''}`);
  const uw = false; setText('aitxt', (((uw ? UAI.train : AI.train) * 100) | 0) + '%'); setText('acctxt', (((uw ? UAI.acc : AI.acc) * 100) | 0) + '%'); if (hudCache.uw !== uw) { hudCache.uw = uw; document.querySelector('#ai [data-t="aiLabel"]').textContent = t(uw ? 'uaiLabel' : 'aiLabel'); }
  setText('layer', H.under ? t('under') : t('surface'));
  setText('digIco', H.under ? '🌳' : '⛏️'); setText('atkIco', '🌰');
  $('ring').style.strokeDashoffset = 283 * (1 - H.charge);
  $('bSp').classList.toggle('ready', H.charge >= 1); $('bSp').classList.toggle('off', H.charge < 1);
  const au = [];
  const SPI = { earth: '🌕', fire: '🔥', water: '💧', air: '🕊️', forest: '🐺' };
  for (const k of ['earth', 'fire', 'water', 'air', 'forest']) if (H.sp[k]) au.push(`<b style="color:${k === 'air' ? '#7aa' : SP_COL[k] === '#d8f5cf' ? '#4a8' : SP_COL[k]}">${SPI[k]}${k === 'air' ? '' : H.sp[k]}${k === 'water' ? ' ' + Math.ceil(H.waterT) + 's' : ''}${k === 'forest' && G.wolf?.rest > 0 ? ' 💤' + Math.ceil(G.wolf.rest) + 's' : ''}</b>`);
  for (const [p, ic] of [['flood', '🌊'], ['slide', '🪨'], ['branch', '🌿']]) if (H.pw[p]) au.push(`${ic}${H.pw[p]} ${Math.max(0, Math.ceil(H.pcd[p]))}s`);
  au.push(`🌸 ${Math.floor(H.charge * 100)}%`);
  if (hudCache.acorn !== (G.acorns || 0)) { const pv = hudCache.acorn; hudCache.acorn = G.acorns || 0; $('acornN').textContent = hudCache.acorn; if (pv !== undefined && hudCache.acorn > pv) { const el = $('acornBox'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
  if (H.auto.thorn) au.push(`🌵${H.auto.thorn}`); if (H.auto.rain) au.push(`🌧️${H.auto.rain}`); if (H.auto.bees) au.push(`🐝${H.auto.bees}`); if (H.ab.worm) au.push(`🪱${H.ab.worm}`); if (H.ab.myco) au.push(`🍄${H.ab.myco}`); if (H.ab.seed) au.push(`🌰+${H.ab.seed}`);
  const sm = [['boom', '💥'], ['split', '🍁'], ['vine', '🪴'], ['pierce', '🗡️'], ['poison', '☘️']].filter(([k]) => H.sm[k]).map(([k, ic]) => ic + H.sm[k]).join(' '); if (sm) au.unshift('🌰 ' + sm);
  if (H.pas.sap) au.push(`🍯${H.pas.sap}`); if (H.pas.bark) au.push(`🛡️${H.pas.bark}`);
  for (const a of G.allies) au.push(`${a.type === 'boar' ? '🐗' : '🦉'} ${Math.ceil(a.life)}s`);
  setText('autos', au.map(s => `<span>${s}</span>`).join(''));
  const bo = G.boss && !G.boss.dead ? G.boss : null;
  $('bossbar').classList.toggle('hidden', !bo);
  if (bo) { setText('bossName', '☠️ ' + t('b' + bo.type)); $('bossFill').style.width = Math.max(0, bo.hp / bo.maxHp * 100) + '%'; }
}
function syncPowerBtns() {
  for (const [p, id] of [['flood', 'pwFlood'], ['slide', 'pwSlide'], ['branch', 'pwBranch']]) {
    const el = $(id), n = H.pw[p], s = n ? String(n) : '';
    const ne = el.querySelector('.n'); if (ne.textContent !== s) ne.textContent = s; el.classList.toggle('off', !n);
  }
}
const camT = new THREE.Vector3(), eyeCol = new THREE.Color();
function render(dt) {
  if (!G) return;
  if (G.plat) { renderPlat(dt); applyFilter(G.dispP, G.mode); drawHUD(); return; }
  const S = V.S * V.dpr;
  let tx = clamp(H.x - V.w / 2, 0, Math.max(0, WORLD - V.w)), ty = clamp(H.y - 30 - V.h / 2, 0, Math.max(0, WORLD - V.h));
  if (V.w > WORLD) tx = (WORLD - V.w) / 2; if (V.h > WORLD) ty = (WORLD - V.h) / 2;
  if (!isFinite(V.cx) || !isFinite(V.cy)) { V.cx = tx; V.cy = ty; }
  V.cx = lerp(V.cx, tx, Math.min(1, dt * 8)); V.cy = lerp(V.cy, ty, Math.min(1, dt * 8));
  V.shake = Math.max(0, V.shake - dt * 30);
  const cx = V.cx + (rnd() - .5) * V.shake, cy = V.cy + (rnd() - .5) * V.shake;
  const under = H.under;
  const bv = Math.floor(G.t * 7) % 3;
  // ---- sfondo
  const b = bctx; b.setTransform(1, 0, 0, 1, 0, 0); b.fillStyle = under ? '#4a3424' : '#cbbd9a'; b.fillRect(0, 0, bgC.width, bgC.height);
  b.setTransform(S, 0, 0, S, -cx * S, -cy * S);
  const x0 = Math.max(0, cx | 0), y0 = Math.max(0, cy | 0), w = Math.min(WORLD - x0, V.w + 2), h = Math.min(WORLD - y0, V.h + 2);
  b.drawImage(under ? SPR.under : SPR.ground, x0, y0, w, h, x0, y0, w, h);
  if (under) b.drawImage(G.tun[0], 0, 0, 400, 400, 0, 0, WORLD, WORLD);
  const tx0 = Math.max(0, ((cx - 60) / TILE) | 0), ty0 = Math.max(0, ((cy - 60) / TILE) | 0), tx1 = Math.min(GN - 1, ((cx + V.w + 60) / TILE) | 0), ty1 = Math.min(GN - 1, ((cy + V.h + 60) / TILE) | 0);
  const oilS = under ? SPR.uoil : SPR.oil;
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const p = G.P[y * GN + x]; if (p < 0.04) continue;
    b.globalAlpha = Math.min(1, p * 1.15); b.drawImage(oilS[(x * 7 + y * 13) % oilS.length], x * TILE - 30, y * TILE - 30, 100, 100);
  }
  b.globalAlpha = 1;
  if (!under) {
    for (const f of G.flowers) { b.globalAlpha = clamp(f.a, 0, 1) * Math.min(1, f.life / 3); b.drawImage(SPR.flowers[f.v], f.x - 16, f.y - 22, 32, 32); }
    b.globalAlpha = 1;
    for (const f of G.fx) {
      const u = f.t / f.dur;
      if (f.type === 'flood') drawFlood(b, f, u);
      else if (f.type === 'sweep' && f.pos !== undefined && f.t >= f.delay) drawSweep(b, f);
      else if (f.type === 'pop') { const rr = f.R * easeOutBack(Math.min(1, u * 1.6)); b.fillStyle = `rgba(255,150,40,${0.35 * (1 - u)})`; b.strokeStyle = `rgba(255,220,90,${1 - u})`; b.lineWidth = 4; b.beginPath(); b.arc(f.x, f.y, rr, 0, TAU); b.fill(); b.stroke(); }
      else if (f.type === 'bloomring') { b.strokeStyle = `rgba(255,120,170,${1 - u})`; b.lineWidth = 14 * (1 - u) + 2; b.beginPath(); b.arc(f.x, f.y, 40 + u * 240, 0, TAU); b.stroke(); }
    }
    for (const e of G.enemies) { if (e.type === 'drone') continue; const gr = b.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.rad * 1.1); gr.addColorStop(0, 'rgba(20,15,15,.45)'); gr.addColorStop(1, 'rgba(20,15,15,0)'); b.fillStyle = gr; b.beginPath(); b.ellipse(e.x, e.y, e.rad * 1.15, e.rad * 0.55, 0, 0, TAU); b.fill(); }
    for (const e of G.enemies) if (e.type === 'exc' && (e.state === 'wind' || e.state === 'slam')) {
      const k = e.state === 'wind' ? 1 - e.st / 1.1 : 1;
      b.fillStyle = `rgba(200,30,20,${0.12 + 0.2 * k})`; b.strokeStyle = `rgba(160,20,10,${0.5 + 0.5 * Math.sin(G.t * 30)})`; b.lineWidth = 3; b.setLineDash([10, 8]);
      b.beginPath(); b.arc(e.sx, e.sy, 95, 0, TAU); b.fill(); b.stroke(); b.setLineDash([]);
    }
    for (const fx of G.fx) if (fx.type === 'slide') for (const r of fx.rocks) if (fx.t >= r.d && !r.land) {
      const k = 1 - r.h / 520; b.fillStyle = `rgba(40,30,30,${0.1 + k * 0.3})`; b.beginPath(); b.ellipse(r.x, r.y, 30 * r.s * k + 4, 12 * r.s * k + 2, 0, 0, TAU); b.fill();
    }
    for (const a of G.allies) if (a.type === 'owl') { b.fillStyle = 'rgba(40,30,35,.18)'; b.beginPath(); b.ellipse(a.x, a.y + a.h, 16, 6, 0, 0, TAU); b.fill(); }
  }
  if (H.down <= 0) { b.fillStyle = 'rgba(40,30,35,.25)'; b.beginPath(); b.ellipse(H.x, H.y, 20, 7, 0, 0, TAU); b.fill(); }
  if (H.sp.earth && H.down <= 0) { const k = 0.45 + 0.2 * Math.sin(G.t * 3); b.strokeStyle = `rgba(242,194,48,${k})`; b.lineWidth = 2 + H.sp.earth; b.beginPath(); b.ellipse(H.x, H.y - 2, 30 + H.sp.earth * 3, 12 + H.sp.earth, 0, 0, TAU); b.stroke(); b.fillStyle = `rgba(242,194,48,${k * 0.18})`; b.fill(); }

  // ---- primo piano disegnato
  const f = fctx; f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fgC.width, fgC.height);
  f.setTransform(S, 0, 0, S, -cx * S, -cy * S);
  const vis = (x, y, m) => x > cx - m && x < cx + V.w + m && y > cy - m && y < cy + V.h + m * 1.5;
  const draws = [];
  if (!under) drawHaz(f);
  if (!under) {
    for (const tr of G.trees) if (vis(tr.x, tr.y, 90)) draws.push({ y: tr.y, tr });
    for (const a of G.allies) if (a.type === 'boar') draws.push({ y: a.y, ally: a });
    for (const dr of G.drops) if (vis(dr.x, dr.y, 40)) draws.push({ y: dr.y + 1e6, drop: dr });
    if (G.wolf && G.wolf.rest <= 0 && H.sp.forest) draws.push({ y: G.wolf.y, wolf: G.wolf });
    for (const fx of G.fx) if (fx.type === 'slide') for (const r of fx.rocks) if (r.land) draws.push({ y: r.y, rock: r, fx });
    for (const fx of G.fx) if (fx.type === 'thorn') draws.push({ y: fx.y, thorn: fx });
    for (const w2 of G.walls) for (let i = 0; i < w2.segs; i++) { const a = i / w2.segs * TAU; draws.push({ y: w2.y + Math.sin(a) * w2.R, wall: w2, i, a }); }
  } else for (const it of G.items) if (vis(it.x, it.y, 40)) draws.push({ y: it.y, it });
  draws.push({ y: H.y, hero: true });
  draws.sort((a, c) => a.y - c.y);
  for (const d of draws) {
    if (d.tr) {
      const tr = d.tr, s = tr.s, tb = Math.floor(G.t * 4 + tr.v * 1.7) % 2;
      if (tr.cut) { f.drawImage(SPR.stump, tr.x - 22 * s, tr.y - 22 * s, 44 * s, 30 * s); continue; }
      const heroBehind = H.y < tr.y && H.y > tr.y - 130 * s && Math.abs(H.x - tr.x) < 55 * s, behind = (G.wolf && G.wolf.rest <= 0 && G.wolf.y < tr.y + 10 && G.wolf.y > tr.y - 150 * s && Math.abs(G.wolf.x - tr.x) < 70 * s) || G.enemies.some(e => e.y < tr.y + 10 && e.y > tr.y - 150 * s && Math.abs(e.x - tr.x) < 60 * s + e.rad * 0.6);
      const al = behind ? 0.16 : heroBehind ? 0.45 : 1;
      if (tr.health > 0.01) { f.globalAlpha = al * tr.health; f.drawImage(SPR.trees[tr.v][tb], tr.x - 75 * s, tr.y - 170 * s, 150 * s, 175 * s); }
      if (tr.health < 0.99) { f.globalAlpha = al * (1 - tr.health); f.drawImage(SPR.dead[tr.v % SPR.dead.length], tr.x - 75 * s, tr.y - 170 * s, 150 * s, 175 * s); }
      f.globalAlpha = 1;
    } else if (d.it) {
      const it = d.it;
      if (it.type === 'mole') { f.drawImage(SPR.mole, it.x - 30, it.y - 50 + Math.sin(G.t * 2) * 2, 60, 60); continue; }
      const bob = Math.sin(G.t * 3 + it.t) * 3;
      f.globalAlpha = 0.35 + 0.25 * Math.sin(G.t * 4 + it.t); f.fillStyle = RCOL[it.rar] || '#fff6b0'; f.beginPath(); f.arc(it.x, it.y - 14 + bob, 24, 0, TAU); f.fill(); f.globalAlpha = 1;
      if (it.type.startsWith('sp_')) drawSpiritIcon(f, it.x, it.y - 18 + bob, it.type, 1.3); else f.drawImage(SPR.items[it.type], it.x - 19, it.y - 33 + bob, 38, 38);
    } else if (d.ally) {
      const a = d.ally, fr = Math.floor(G.t * 10) % 2;
      f.fillStyle = 'rgba(40,30,35,.22)'; f.beginPath(); f.ellipse(a.x, a.y, 22, 7, 0, 0, TAU); f.fill();
      f.save(); f.translate(a.x, a.y); if (a.face < 0) f.scale(-1, 1); f.drawImage(SPR.boar[fr], -40, -50, 85, 60); f.restore();
    } else if (d.rock) {
      const r = d.rock, age = d.fx.t - r.lt, a = clamp(1 - (age - 2) / 0.8, 0, 1);
      f.globalAlpha = a; f.drawImage(SPR.rocks[r.v], r.x - 25 * r.s, r.y - 40 * r.s, 50 * r.s, 45 * r.s); f.globalAlpha = 1;
    } else if (d.thorn) {
      const u = d.thorn.t / d.thorn.dur, sc = u < 0.3 ? easeOutBack(u / 0.3) : 1 - Math.max(0, (u - 0.6) / 0.4);
      f.save(); f.translate(d.thorn.x, d.thorn.y + 6); f.scale(1, Math.max(0.01, sc)); f.drawImage(SPR.thorns, -34, -60, 68, 62); f.restore();
    } else if (d.wall) {
      const w2 = d.wall, g = clamp(w2.t * 3 - d.i * 0.04, 0, 1), fade = w2.t > w2.life ? 1 - (w2.t - w2.life) / 0.8 : 1;
      if (g <= 0) continue;
      const sc = easeOutBack(g) * fade, x = w2.x + Math.cos(d.a) * w2.R, y = w2.y + Math.sin(d.a) * w2.R;
      f.save(); f.translate(x, y); f.rotate(d.a + Math.PI / 2 + Math.sin(G.t * 2 + d.i) * 0.05); f.scale(sc, sc);
      f.drawImage(SPR.branch[(d.i + w2.seed) % 3], -36, -26, 72, 34); f.restore();
    } else if (d.drop) {
      const dr = d.drop, bob = Math.sin(G.t * 3 + dr.ph) * 3, blink = dr.t > dr.life - 5 && Math.sin(G.t * 18) > 0;
      if (blink) continue;
      const pulse = 0.35 + 0.25 * Math.sin(G.t * 5 + dr.ph);
      f.globalAlpha = pulse; f.fillStyle = RCOL[dr.rar]; f.beginPath(); f.arc(dr.x, dr.y - 14 + bob, dr.rar === 'mythic' ? 30 : 22, 0, TAU); f.fill();
      f.globalAlpha = 0.9; f.strokeStyle = RCOL[dr.rar]; f.lineWidth = 2; f.beginPath(); f.ellipse(dr.x, dr.y + 2, 16, 6, 0, 0, TAU); f.stroke(); f.globalAlpha = 1;
      if (dr.type.startsWith('sp_')) drawSpiritIcon(f, dr.x, dr.y - 18 + bob, dr.type, 1.3);
      else f.drawImage(SPR.items[dr.type], dr.x - 17, dr.y - 32 + bob, 34, 34);
    } else if (d.wolf) {
      const w = d.wolf, fr = w.run ? Math.floor(G.t * 12) % 2 : 0;
      f.fillStyle = 'rgba(40,30,35,.22)'; f.beginPath(); f.ellipse(w.x, w.y, 24, 7, 0, 0, TAU); f.fill();
      f.save(); f.translate(w.x, w.y); if (w.face < 0) f.scale(-1, 1); if (w.flash > 0) f.globalAlpha = 0.5; f.drawImage(SPR.wolf[fr], -44, -58, 100, 64); f.restore(); f.globalAlpha = 1;
      const mx = wolfMax(); if (w.hp < mx) { f.fillStyle = '#0006'; f.fillRect(w.x - 20, w.y - 66, 40, 5); f.fillStyle = '#9ff09a'; f.fillRect(w.x - 20, w.y - 66, 40 * Math.max(0, w.hp / mx), 5); }
    } else if (d.hero) { drawSpirits(f, H.x, H.y, -1); drawHeroNow(f, bv); drawSpirits(f, H.x, H.y, 1); }
  }
  if (!under) {
    for (const s of G.seeds) drawSeed(f, s);
    for (const fx of G.fx) if (fx.type === 'slide') for (const r of fx.rocks) if (fx.t >= r.d && !r.land) {
      f.strokeStyle = 'rgba(80,60,40,.3)'; f.lineWidth = 2; f.beginPath(); f.moveTo(r.x, r.y - r.h - 30); f.lineTo(r.x, r.y - r.h - 90); f.stroke();
      f.save(); f.translate(r.x, r.y - r.h); f.rotate(r.h * 0.01); const s = r.s * (1 + r.h / 900); f.drawImage(SPR.rocks[r.v], -25 * s, -25 * s, 50 * s, 45 * s); f.restore();
    }
    for (const a of G.allies) if (a.type === 'owl') { const fr = Math.floor(G.t * 8) % 2; f.save(); f.translate(a.x, a.y); if (a.face < 0) f.scale(-1, 1); f.drawImage(SPR.owl[fr], -32, -30, 64, 55); f.restore(); }
    for (const be of G.bees) drawBee(f, be);
    for (const fx of G.fx) if (fx.type === 'rain') drawRain(f, fx);
  }
  for (const fx of G.fx) {
    const u = fx.t / fx.dur;
    if (fx.type === 'vine' && !under && !fx.e.dead) {
      const e = fx.e, rr = e.rad * 0.75, a = Math.min(1, (1 - u) * 3);
      f.save(); f.globalAlpha = a; f.lineCap = 'round';
      for (let k = 0; k < 3; k++) { f.strokeStyle = k === 1 ? '#2f7a2a' : '#4fb043'; f.lineWidth = 3.5; f.beginPath(); for (let i = 0; i <= 30; i++) { const an = i / 30 * TAU * 1.2 + k * 2.1, r2 = rr * (0.8 + 0.25 * Math.sin(i * 0.9 + k)); f.lineTo(e.x + Math.cos(an) * r2, e.y - 18 + Math.sin(an) * r2 * 0.55 - i * 0.6); } f.stroke(); }
      f.fillStyle = '#6cc64a'; f.strokeStyle = INK; f.lineWidth = 1; for (let i = 0; i < 6; i++) { const an = i * 1.3 + fx.t; f.beginPath(); f.ellipse(e.x + Math.cos(an) * rr, e.y - 18 + Math.sin(an) * rr * 0.55, 5, 3, an, 0, TAU); f.fill(); f.stroke(); }
      f.restore();
    } else if (fx.type === 'lvl') {
      f.save(); f.globalAlpha = 1 - u; f.strokeStyle = '#ffd34a'; f.lineWidth = 5 * (1 - u) + 1; f.beginPath(); f.ellipse(H.x, H.y - 10 - u * 60, 30 + u * 40, (30 + u * 40) * 0.45, 0, 0, TAU); f.stroke();
      f.fillStyle = '#fff3b0'; f.font = 'bold 22px "Caveat Brush", cursive'; f.textAlign = 'center'; f.fillText('LV ' + H.lv, H.x, H.y - 90 - u * 30); f.restore();
    }
  }
  for (const p of G.parts) {
    if (p.under !== under) continue;
    const a = clamp(p.life / p.max, 0, 1);
    f.globalAlpha = p.kind === 'dust' ? a * 0.5 : a; f.fillStyle = rgba(p.col, 0.9);
    if (p.kind === 'leaf' || p.kind === 'petal') { f.save(); f.translate(p.x, p.y); f.rotate(p.rot); f.beginPath(); f.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, TAU); f.fill(); f.restore(); }
    else if (p.kind === 'star') { f.save(); f.translate(p.x, p.y); f.rotate(p.rot); f.beginPath(); for (let i = 0; i < 5; i++) { const an = i / 5 * TAU; f.lineTo(Math.cos(an) * p.size, Math.sin(an) * p.size); f.lineTo(Math.cos(an + 0.63) * p.size * 0.4, Math.sin(an + 0.63) * p.size * 0.4); } f.fill(); f.restore(); }
    else if (p.kind === 'dust') { f.beginPath(); f.arc(p.x, p.y, p.size * (2 - a), 0, TAU); f.fill(); }
    else { f.beginPath(); f.arc(p.x, p.y, p.size, 0, TAU); f.fill(); }
  }
  f.globalAlpha = 1;
  for (const e of G.enemies) {
    if (ETYPES[e.type].boss && !under) continue;
    if (under && !(e.pipe && e.state === 'pump')) continue;
    if (e.hp >= e.maxHp) continue;
    const yy = under ? e.y + 30 : e.y - (e.type === 'drone' ? 95 : e.type === 'drill' ? 120 : 85), ww = 40;
    f.fillStyle = '#0d1a22cc'; f.fillRect(e.x - ww / 2 - 1, yy - 1, ww + 2, 6); f.fillStyle = '#2ee6ff'; f.fillRect(e.x - ww / 2, yy, ww * Math.max(0, e.hp / e.maxHp), 4);
  }
  if (!under) for (const e of G.enemies) {
    if (!(e.state === 'pump' || ETYPES[e.type].boss)) continue;
    if (vis(e.x, e.y, -10)) continue;
    const ccx = cx + V.w / 2, ccy = cy + V.h / 2, a = Math.atan2(e.y - ccy, e.x - ccx);
    const ex = clamp(e.x, cx + 26, cx + V.w - 26), ey = clamp(e.y, cy + 90, cy + V.h - 26);
    f.save(); f.translate(ex, ey); f.rotate(a); f.fillStyle = ETYPES[e.type].boss ? '#b01010' : '#2a1f1a'; f.globalAlpha = 0.6 + 0.4 * Math.sin(G.t * 6);
    f.beginPath(); f.moveTo(14, 0); f.lineTo(-8, -10); f.lineTo(-4, 0); f.lineTo(-8, 10); f.closePath(); f.fill(); f.restore();
  }
  f.globalAlpha = 1;
  if (under) {
    const g = f.createRadialGradient(H.x, H.y - 20, 60, H.x, H.y - 20, 240);
    g.addColorStop(0, 'rgba(25,14,8,0)'); g.addColorStop(1, 'rgba(25,14,8,.9)'); f.fillStyle = g; f.fillRect(cx - 10, cy - 10, V.w + 20, V.h + 20);
    for (const it of G.items) { if (it.type === 'mole') continue; const dd = hyp(it.x - H.x, it.y - H.y); if (dd > 200 && dd < 750) { f.globalAlpha = (0.4 + 0.4 * Math.sin(G.t * 5 + it.t)) * (1 - dd / 750); f.fillStyle = RCOL[it.rar] || '#fff2a0'; f.beginPath(); f.arc(it.x, it.y - 14, it.rar === 'mythic' ? 7 : 4.5, 0, TAU); f.fill(); } }
    f.globalAlpha = 1;
  }
  // ---- 3D realistico
  const Tx = cx + V.w / 2, Ty = -(cy + V.h / 2) / COSA;
  camera.position.set(Tx, Ty - SINA * 2500, COSA * 2500);
  camT.set(Tx, Ty, 0); sun.target.position.copy(camT); sun.position.set(Tx - 600, Ty + 500, 1400);
  shadowPlane.visible = !under;
  eyeCol.setHSL(lerp(0.52, 0.85, AI.train || 0), 1, 0.55);
  for (const e of G.enemies) {
    const R = e.R; R.root.visible = !under;
    g3(R.root.position, e.x, e.y, 0);
    R.inner.rotation.y = e.heading;
    const moving = e.state === 'move' && !(e.stun > 0);
    for (const tk of R.tracks) tk.userData.update(e.dist * 0.9);
    if (e.type === 'drone') { R.root.position.z = 46 + Math.sin(G.t * 3 + e.bob) * 4; R.inner.rotation.z = Math.sin(G.t * 2 + e.bob) * 0.08; R.inner.rotation.x = Math.cos(G.t * 1.7 + e.bob) * 0.06; }
    if (e.type === 'drill') R.mast.rotation.z = lerp(R.mast.rotation.z, e.state === 'move' ? -Math.PI / 2 + 0.06 : 0, dt * 1.5);
    if (e.type === 'pump' && e.state === 'pump') { R.beam.rotation.z = Math.sin(G.t * 2) * 0.28; R.crank.rotation.z = G.t * 2 - Math.PI / 2; R.rod.position.y = 70 + Math.sin(G.t * 2) * 18; }
    if (e.type === 'exc') {
      if (e.state === 'wind') { R.boom.rotation.z = lerp(R.boom.rotation.z, 0.95, dt * 5); R.stick.rotation.z = lerp(R.stick.rotation.z, -1.0, dt * 5); }
      else if (e.state === 'slam') { R.boom.rotation.z = lerp(R.boom.rotation.z, -0.05, dt * 18); R.stick.rotation.z = lerp(R.stick.rotation.z, -0.9, dt * 18); }
      else { R.boom.rotation.z = lerp(R.boom.rotation.z, 0.5 + Math.sin(G.t * 1.2) * 0.08, dt * 3); R.stick.rotation.z = lerp(R.stick.rotation.z, -1.6, dt * 3); R.bucket.rotation.z = -0.6 + Math.sin(G.t * 1.2) * 0.2; }
    }
    if (e.type === 'spider') {
      const gp = e.dist * 0.09;
      R.body.position.y = 34 + Math.sin(gp * 2) * 1.5;
      for (const L of R.legs) { const ph = gp + L.ph, lift = Math.max(0, Math.sin(ph)); L.hip.rotation.y = L.base + Math.cos(ph) * 0.22; L.up.rotation.z = 0.5 + lift * 0.35; L.kn.rotation.z = -1.95 - lift * 0.2; }
    }
    const spinRate = e.type === 'drone' ? 45 : e.state === 'pump' ? 18 : 0;
    for (const s of R.spin) s.rotation.y += dt * spinRate;
    for (const bl of R.blink) bl.visible = Math.sin(G.t * 8 + e.id) > -0.3;
    for (const ey of R.eyes) { ey.material.color.copy(eyeCol); ey.material.emissive.copy(eyeCol); }
    const fl = e.flash > 0 ? 0.45 : 0, st = e.stun > 0 && e.flash <= 0 ? 0.15 : 0;
    for (const m of R.mats) m.emissive.setRGB(fl + st * 0.4, fl + st * 0.6, fl + st);
    if (e.pipe) { e.pipe.root.visible = under && e.state === 'pump'; g3(e.pipe.root.position, e.x, e.y, 0); for (const m of e.pipe.mats) m.emissive.setRGB(fl, fl, fl); }
    if (!under && moving && R.tracks.length && dt > 0 && G.mode === 'play') {
      e.dustT = (e.dustT || 0) - dt;
      if (e.dustT <= 0) { e.dustT = 0.12; const hx = Math.cos(e.heading), hy = -Math.sin(e.heading) * COSA, rr = e.rad * 0.8; for (const sd of [-1, 1]) puff(g3(new THREE.Vector3(), e.x - hx * rr + hy * sd * rr * 0.45, e.y - hy * rr - hx * sd * rr * 0.45, 3), { color: 0x9a8462, op: 0.3, size: 8 + e.rad * 0.1, life: 1, grow: 1.1, vz: 8 }); }
    }
    e.smokeT -= dt;
    if (!under && R.exhaust.length && e.smokeT <= 0 && G.mode === 'play' && dt > 0) {
      e.smokeT = moving ? 0.18 : 0.45;
      R.root.updateMatrixWorld();
      for (const p of R.exhaust) puff(R.inner.localToWorld(p.clone()), { color: 0x3a3836, op: 0.26, size: 5, life: 1.1, grow: 0.8, vz: 32, vx: 8 });
    }
    if (!under && e.state === 'pump' && dt > 0 && rnd() < dt * 2.5) puff(g3(new THREE.Vector3(), e.x + 20, e.y, 4), { color: 0x120e14, op: 0.32, size: 8, life: 1, grow: 0.7, vz: 10 });
  }
  for (const o of G.blobs) { o.mesh.visible = !under; g3(o.mesh.position, o.x, o.y, o.h); }
  updateFX3(dt);
  for (const fx of FX3) fx.s.visible = !under;
  for (const d of DEB) d.m.visible = !under;
  renderer.render(scene, camera);
  applyFilter(G.mode === 'menu' ? 0 : G.dispP, G.mode);
  if (G.mode !== 'menu') drawHUD();
}
function drawSweep(b, f) {
  const vert = f.dir === 'down' || f.dir === 'up', fw = (f.dir === 'down' || f.dir === 'right') ? 1 : -1, band = 70, pos = f.pos;
  const L = vert ? f.vw : f.vh, o0 = (vert ? f.vx : f.vy) - 40, o1 = o0 + L + 80;
  const fade = clamp(1.2 - Math.abs((f.t - f.delay) / (f.dur - f.delay) - 0.5) * 0.6, 0, 1);
  const P = (along, off) => vert ? [off, (vert ? f.vy : f.vx) + along] : [(vert ? f.vy : f.vx) + along, off];
  b.save(); b.globalAlpha = 0.85 * fade;
  // corpo dell'onda: fascia blu con bordo ondulato
  const g = vert ? b.createLinearGradient(0, f.vy + pos - fw * band, 0, f.vy + pos + fw * 12) : b.createLinearGradient(f.vx + pos - fw * band, 0, f.vx + pos + fw * 12, 0);
  g.addColorStop(0, 'rgba(60,150,240,0)'); g.addColorStop(0.6, 'rgba(70,160,245,.45)'); g.addColorStop(1, 'rgba(170,225,255,.85)');
  b.fillStyle = g; b.beginPath();
  for (let o = o0; o <= o1; o += 12) { const w = Math.sin(o * 0.05 + f.t * 8) * 7; const [x, y] = P(pos + fw * (12 + w), o); b.lineTo(x, y); }
  for (let o = o1; o >= o0; o -= 24) { const [x, y] = P(pos - fw * band * 1.4, o); b.lineTo(x, y); }
  b.closePath(); b.fill();
  // cresta di schiuma
  for (const [lw, col, sh] of [[9, '#2f8de8', 0], [5, '#a8dcff', 3], [3, '#ffffff', 7]]) {
    b.strokeStyle = col; b.lineWidth = lw; b.beginPath();
    for (let o = o0; o <= o1; o += 10) { const w = Math.sin(o * 0.05 + f.t * 8) * 7; const [x, y] = P(pos + fw * (12 + w - sh), o); b.lineTo(x, y); }
    b.stroke();
  }
  b.fillStyle = '#fff'; for (let o = o0; o <= o1; o += 23) { const w = Math.sin(o * 0.05 + f.t * 8) * 7; const [x, y] = P(pos + fw * (18 + w + Math.sin(o) * 6), o); b.beginPath(); b.arc(x, y, 2 + (o % 3), 0, TAU); b.fill(); }
  b.restore();
}
function drawFlood(b, f, u) {
  const rad = f.R * (1 - Math.pow(1 - Math.min(1, u * 1.25), 3)), fade = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
  b.save();
  b.globalAlpha = 0.28 * fade; b.fillStyle = '#5ab4ff'; b.beginPath();
  for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, rr = rad * (1 + 0.05 * Math.sin(a * 7 + f.t * 9)); b.lineTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr * 0.9); }
  b.fill();
  for (let k = 0; k < 4; k++) {
    const rr0 = rad - k * 16;
    if (rr0 <= 0) continue;
    b.globalAlpha = (0.65 - k * 0.13) * fade; b.strokeStyle = ['#ffffff', '#a8dcff', '#2f8de8', '#1a5fb0'][k]; b.lineWidth = [5, 10, 14, 6][k];
    b.beginPath();
    for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, rr = rr0 * (1 + 0.04 * Math.sin(a * 9 - f.t * 12 + k)); b.lineTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr * 0.9); }
    b.stroke();
  }
  b.globalAlpha = 0.9 * fade; b.fillStyle = '#fff';
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + f.t, rr = rad + Math.sin(i * 3.7 + f.t * 8) * 6; b.beginPath(); b.arc(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr * 0.9, 2 + (i % 3), 0, TAU); b.fill(); }
  b.restore();
}
function drawRain(f, fx) {
  const u = fx.t / fx.dur, a = u < 0.1 ? u / 0.1 : u > 0.9 ? (1 - u) / 0.1 : 1;
  f.save(); f.globalAlpha = a;
  f.strokeStyle = 'rgba(60,140,230,.7)'; f.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const s = (i * 97.13) % 1, x = fx.x + ((i * 53.7) % 380) - 190, y0 = fx.y - 150 + ((fx.t * 600 + s * 400) % 330);
    if (hyp(x - fx.x, y0 - fx.y) > 200) continue;
    f.beginPath(); f.moveTo(x, y0); f.lineTo(x - 3, y0 + 14); f.stroke();
  }
  f.drawImage(SPR.cloud, fx.x - 110, fx.y - 205 + Math.sin(G.t * 1.5) * 5, 200, 110);
  f.drawImage(SPR.cloud, fx.x - 10, fx.y - 190 + Math.sin(G.t * 1.2 + 1) * 5, 150, 82);
  f.restore();
}
function drawBee(f, be) {
  f.save(); f.translate(be.x, be.y);
  f.fillStyle = 'rgba(255,255,255,.8)'; const wf = Math.sin(G.t * 60) * 2;
  f.beginPath(); f.ellipse(-1, -4 - wf * 0.3, 3, Math.max(0.5, 2 + wf * 0.5), -0.4, 0, TAU); f.fill(); f.beginPath(); f.ellipse(2, -4 - wf * 0.3, 3, Math.max(0.5, 2 + wf * 0.5), 0.4, 0, TAU); f.fill();
  f.fillStyle = '#f2be2a'; f.strokeStyle = INK; f.lineWidth = 1; f.beginPath(); f.ellipse(0, 0, 4.5, 3.2, 0, 0, TAU); f.fill(); f.stroke();
  f.fillStyle = INK; f.fillRect(-1, -3, 1.6, 6);
  f.restore();
}
function drawDrop(f, x, y, col, s = 1) {
  f.save(); f.translate(x, y); f.scale(s, s);
  f.globalAlpha = 0.3 + 0.15 * Math.sin(G.t * 6 + x); f.fillStyle = col; f.beginPath(); f.arc(0, 3, 15, 0, TAU); f.fill(); f.globalAlpha = 1;
  const g = f.createRadialGradient(-3, 0, 1, 0, 3, 12); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, col); g.addColorStop(1, col === '#ffffff' ? '#b8cde0' : col);
  f.beginPath(); f.moveTo(0, -13); f.bezierCurveTo(5, -5, 10, 1, 10, 6); f.arc(0, 6, 10, 0, Math.PI); f.bezierCurveTo(-10, 1, -5, -5, 0, -13); f.closePath();
  f.fillStyle = g; f.fill(); f.strokeStyle = INK; f.lineWidth = 1.6; f.stroke();
  f.fillStyle = 'rgba(255,255,255,.85)'; f.beginPath(); f.ellipse(-3.5, 2, 2, 3.5, -0.3, 0, TAU); f.fill();
  f.restore();
}
function drawSpiritIcon(f, x, y, ty, s = 1) {
  if (ty !== 'sp_forest') { drawDrop(f, x, y, SP_COL[ty.slice(3)], s); return; }
  const gg = f.createRadialGradient(x, y, 0, x, y, 22 * s); gg.addColorStop(0, 'rgba(200,255,190,.75)'); gg.addColorStop(1, 'rgba(200,255,190,0)'); f.fillStyle = gg; f.fillRect(x - 22 * s, y - 22 * s, 44 * s, 44 * s);
  f.drawImage(SPR.wolf[0], x - 22 * s, y - 15 * s, 44 * s, 28 * s);
}
function drawSpirits(f, ox = H.x, oy = H.y, part = 0) {
  const list = [];
  for (const k of ['earth', 'fire', 'water', 'air']) if (H.sp[k]) list.push(k);
  if (H.sp.forest && G.wolf && G.wolf.rest > 0) list.push('forest');
  list.forEach((k, i) => {
    const a = G.t * 1.6 + i * TAU / list.length, x = ox + Math.cos(a) * 46, y = oy - 26 + Math.sin(a) * 14 + Math.sin(G.t * 4 + i) * 3;
    if (part && Math.sign(Math.sin(a) || 1) !== part) return;
    if (k === 'water' && H.waterT < 4) f.globalAlpha = 0.6 + 0.4 * Math.sin(G.t * 20);
    drawSpiritIcon(f, x, y, 'sp_' + k, 0.75 + (k === 'forest' ? 0 : H.sp[k] * 0.06));
    f.globalAlpha = 1;
    if (rnd() < 0.15 && !G.plat) particle(x, y, [[255, 255, 255], k === 'fire' ? [255, 120, 60] : k === 'earth' ? [250, 210, 80] : k === 'water' ? [120, 210, 255] : [230, 240, 255]], 1, { speed: 15, size: 1.5, life: 0.5, grav: -20 });
  });
}
function drawHeroNow(f, bv) { drawHeroAt(f, H.x, H.y, H.face, hyp(H.vx, H.vy) > 20, bv); }
function drawHeroAt(f, hx, hy, face, moving, bv, air) {
  if (H.down > 0) f.globalAlpha = 0.5;
  if (H.inv > 0 && Math.sin(G.t * 40) > 0) f.globalAlpha = 0.4;
  const fr = H.atkT > 0 ? 4 : air ? 1 : moving ? ((H.anim | 0) % 4) : 0;
  f.save(); f.translate(hx, hy); if (face < 0) f.scale(-1, 1);
  if (H.down > 0) f.rotate(1.3);
  const sq = moving ? 1 + Math.sin(H.anim * 2) * 0.03 : 1 + Math.sin(G.t * 3) * 0.015;
  f.scale(1 / sq, sq);
  f.drawImage(SPR.hero[fr][bv], -32, -75, 64, 80);
  f.restore(); f.globalAlpha = 1;
}

// ============================================================ sottosuolo: livello a piattaforme visto di lato
const PT = 40, PLH = 12;
let platBg = null;
function makePlatBg() {
  const [cv, c] = mk(1024, PLH * PT); const r = mulberry32(555);
  const g = c.createLinearGradient(0, 0, 0, PLH * PT); g.addColorStop(0, '#2a1a10'); g.addColorStop(1, '#4e331d'); c.fillStyle = g; c.fillRect(0, 0, 1024, PLH * PT);
  for (let i = 0; i < 26; i++) blob(c, r() * 1024, r() * PLH * PT, 40 + r() * 90, pick([[96, 64, 40], [70, 46, 30], [118, 80, 50]], r), r, { layers: 6, alpha: 0.09 });
  c.lineCap = 'round';
  for (let i = 0; i < 18; i++) { let x = r() * 1024, y = 0, w = 5; c.strokeStyle = rgba([170, 125, 80], 0.35); for (let k = 0; k < 14; k++) { const nx = x + (r() - .5) * 30, ny = y + 20; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny; w *= 0.88; } }
  for (let i = 0; i < 46; i++) { const x = r() * 1024, y = r() * PLH * PT, col = pick([[90, 200, 255], [140, 255, 170], [255, 220, 120]], r), gg = c.createRadialGradient(x, y, 0, x, y, 12); gg.addColorStop(0, rgba(col, 0.7)); gg.addColorStop(1, rgba(col, 0)); c.fillStyle = gg; c.fillRect(x - 12, y - 12, 24, 24); }
  return cv;
}
const PLAT_THEMES = ['classic', 'mushroom', 'flip', 'water', 'oil', 'parkour', 'climb', 'thermal', 'thermal'];
const THEME_TINT = { classic: null, mushroom: 'rgba(40,150,150,.18)', flip: 'rgba(120,60,170,.22)', water: 'rgba(40,110,190,.25)', oil: 'rgba(40,10,50,.3)', parkour: 'rgba(190,120,50,.15)', climb: 'rgba(60,150,70,.16)', thermal: 'rgba(235,130,70,.16)' };
function nextBoss(pool) {
  if (!G.bossBag || !G.bossBag.length) { G.bossBag = pool.filter(k => k !== 'mini').sort(() => rnd() - 0.5); if (rnd() < 0.5) G.bossBag.splice((rnd() * G.bossBag.length) | 0, 0, 'mini'); }
  return G.bossBag.shift();
}
function genPlat(first) {
  const r = rnd, LW = 84 + Math.min(40, G.underCount * 5);
  const theme = window.__theme || (first ? 'classic' : pick(PLAT_THEMES));
  const BOSS_POOL = ['mini', 'mother', 'golem', 'worm', 'trex', 'bonerex', 'jelly', 'spiderq'];
  const hasBoss = window.__forceBoss !== undefined ? !!window.__forceBoss || window.__forceBoss === false : first || rnd() < 0.5;
  const bossKind = window.__bossKind || (window.__forceBoss === true ? pick(BOSS_POOL.filter(k => k !== 'mini')) : window.__forceBoss === false ? 'mini' : !hasBoss ? 'none' : first ? 'mini' : nextBoss(BOSS_POOL));
  const mother = bossKind !== 'mini' && bossKind !== 'none';
  const AR = LW - 24, END = bossKind === 'none' ? LW - 9 : AR - 4;
  const solid = new Uint8Array(LW * PLH), ground = new Array(LW).fill(0), ceil = new Array(LW).fill(1);
  const flips = [], pools = [], frags = [], mush = [], noSlime = new Set(), cliffs = [], cliffSet = new Set(), keep = new Set();
  const water = false, WL = PLH - 6, basins = [], feats = new Set(), stalacK = [], stalag = [], vents = [], antid = [];
  // 1) terreno di base
  let h = 3, c = 1;
  for (let x = 0; x < LW; x++) {
    if (x > 4 && r() < 0.22) h = clamp(h + (r() < 0.5 ? -1 : 1), 2, 6);
    if (r() < 0.2) c = clamp(c + (r() < 0.5 ? -1 : 1), 1, 2);
    ground[x] = x < 3 ? 3 : h; ceil[x] = c;
  }
  // 2) caratteristiche: ognuna ha la stessa probabilità di comparire
  const FEATS = ['gap', 'mushroom', 'flip', 'water', 'water', 'oil', 'fragile', 'climb', 'mossover', 'spikes', 'combo', ...(theme === 'thermal' ? ['hot', 'hot', 'vent', 'vent'] : [])];
  const flat = (a, b, v) => { for (let x = Math.max(0, a); x <= Math.min(LW - 1, b); x++) ground[x] = v; };
  let x = 10;
  while (x < END - 12) {
    const G0 = ground[x - 1] || 3, ft = first ? 'gap' : (window.__feat || pick(FEATS));
    feats.add(ft);
    if (ft === 'flip') {
      const w = 7 + (r() * 3 | 0);
      flat(x - 4, x - 1, G0); flat(x + w, x + w + 4, G0);
      for (let k = x; k < x + w; k++) { ground[k] = 0; noSlime.add(k); pools.push(k); }
      for (let k = x - 3; k < x + w + 3; k++) { ceil[k] = 3; noSlime.add(k); }
      flips.push({ x: (x - 2) * PT + 20, y: 0, dir: -1 }, { x: (x + w + 1) * PT + 20, y: 0, dir: 1 }); for (let k = x - 4; k < x + w + 5; k++) keep.add(k);
      x += w + 10; continue;
    }
    if (ft === 'spikes') {
      const w = 9; flat(x - 2, x + w + 1, G0);
      for (const o of [2, 5, 8]) stalag.push({ x: (x + o) * PT + 20, y: (PLH - G0) * PT });
      for (const o of [0, 3, 6]) stalacK.push(x + o);
      for (let k = x - 1; k < x + w + 1; k++) { noSlime.add(k); keep.add(k); }
      x += w + 5; continue;
    }
    if (ft === 'combo') { // fossa di stalagmiti con assi crepate e una stalattite sopra
      const w = 6, GG = Math.max(G0, 3); flat(x - 3, x - 1, GG); flat(x + w, x + w + 2, GG);
      for (let k = x; k < x + w; k++) { ground[k] = 1; noSlime.add(k); stalag.push({ x: k * PT + 20, y: (PLH - 1) * PT }); }
      for (const k of [x + 1, x + 2, x + 4]) frags.push({ x: k, row: PLH - GG });
      stalacK.push(x + 3); for (let k = x - 3; k < x + w + 3; k++) keep.add(k);
      x += w + 5; continue;
    }
    if (ft === 'vent') {
      const w = 7; flat(x - 1, x + w, G0);
      vents.push({ x: (x + 3) * PT + 20, k: x + 3, t: 2 + r() * 4, on: 0 });
      for (let k = x + 2; k < x + 5; k++) noSlime.add(k);
      x += w + 4; continue;
    }
    if (ft === 'water' || ft === 'hot') {
      const hot = ft === 'hot', w = Math.max(5, Math.min(hot ? 5 + (r() * 3 | 0) : 9 + (r() * 8 | 0), END - 8 - x)), GW = Math.max(G0, 4);
      flat(x - 3, x - 1, GW); flat(x + w, x + w + 2, GW);
      for (let k = x; k < x + w; k++) { ground[k] = 1; noSlime.add(k); }
      basins.push({ x, w, top: PLH - GW, hot }); for (let k = x - 3; k < x + w + 3; k++) keep.add(k);
      x += w + 6; continue;
    }
    if (ft === 'mossover') { // parete di muschio con una sporgenza muschiosa: parete, testa in giù, di nuovo parete
      const T = 8; flat(x - 9, x - 1, 3); for (let k = x - 9; k < x; k++) { ceil[k] = 1; noSlime.add(k); }
      for (let k = x; k < x + 6; k++) { ground[k] = T; ceil[k] = 1; noSlime.add(k); keep.add(k); }
      cliffs.push({ x, from: 3, to: T, over: 4 }); cliffSet.add(x); cliffSet.add(x + 6);
      x += 12; continue;
    }
    if (ft === 'climb') {
      const top = Math.min(G0 + 4 + (r() < 0.5 ? 1 : 0), 8);
      flat(x - 3, x - 1, G0); for (let k = x; k < x + 6; k++) { ground[k] = top; ceil[k] = 1; noSlime.add(k); }
      cliffs.push({ x, from: G0, to: top }); cliffSet.add(x); cliffSet.add(x + 6); for (let k = x - 3; k < x; k++) noSlime.add(k);
      x += 12; continue;
    }
    if (ft === 'mushroom') {
      const w = 4;
      flat(x - 5, x - 1, 3); flat(x + w, x + w + 3, 3);
      for (let k = x - 6; k < x + w + 3; k++) ceil[k] = 1;
      for (let k = x; k < x + w; k++) ground[k] = 0;
      mush.push({ x: x - 1, row: PLH - 3 }); for (let k = x - 2; k < x + w + 1; k++) noSlime.add(k);
      x += w + 7; continue;
    }
    if (ft === 'fragile') {
      const w = 4 + (r() * 2 | 0);
      flat(x - 3, x - 1, G0); flat(x + w, x + w + 2, G0);
      for (let k = x; k < x + w; k++) { ground[k] = 0; noSlime.add(k); }
      const mid = x + (w >> 1) - 1; for (let k = mid; k < mid + 2; k++) frags.push({ x: k, row: PLH - G0 });
      x += w + 5 + (r() * 3 | 0); continue;
    }
    { // burrone o pozza di petrolio
      const w = 2 + (r() < 0.4 ? 1 : 0), GG = ft === 'oil' ? Math.max(3, G0) : G0;
      flat(x - 3, x - 1, GG); flat(x + w, x + w + 2, GG);
      for (let k = x; k < x + w; k++) { ground[k] = 0; noSlime.add(k); if (ft === 'oil') pools.push(k); }
      x += w + 5 + (r() * 4 | 0);
    }
  }
  // 3) arena del guardiano e raccordi
  for (let k = END; k < LW; k++) { ground[k] = 3; ceil[k] = 1; }
  for (let k = 1; k < END; k++) if (ground[k] && ground[k - 1] && Math.abs(ground[k] - ground[k - 1]) > 1 && !water && !cliffSet.has(k) && !keep.has(k)) ground[k] = ground[k - 1] + Math.sign(ground[k] - ground[k - 1]);
  for (let k = END - 1; k > 4; k--) { if (!ground[k] || !ground[k + 1] || cliffSet.has(k + 1) || keep.has(k)) continue; if (Math.abs(ground[k] - ground[k + 1]) > 1) ground[k] = ground[k + 1] + Math.sign(ground[k] - ground[k + 1]); else if (k < END - 8) break; }
  if (water) { for (let k = END - 6; k < END; k++) ground[k] = Math.max(ground[k], k - (END - 6) + 1); }
  // arena della Regina Medusa: una vasca vera, con sponde alte quanto l'acqua
  if (bossKind === 'jelly') {
    for (let i = 0; i < 6; i++) ground[AR - 6 + i] = Math.max(ground[AR - 6 + i], 3 + i);
    for (let k = AR; k < LW - 6; k++) ground[k] = 1;
    for (let k = LW - 6; k < LW; k++) ground[k] = 8;
  }
  // 4) riempimento delle caselle
  for (let k = 0; k < LW; k++) {
    for (let y = PLH - ground[k]; y < PLH; y++) solid[y * LW + k] = y > PLH - ground[k] + 1 && r() < 0.3 ? 2 : 1;
    for (let y = 0; y < ceil[k]; y++) solid[y * LW + k] = 2;
  }
  if (water) for (let k = 0; k < END - 1; k++) for (let y = WL; y < PLH; y++) if (!solid[y * LW + k]) solid[y * LW + k] = 6;
  for (const k of pools) solid[(PLH - 1) * LW + k] = 7;
  for (const bs of basins) bs.top = Math.max(bs.top, PLH - Math.min(ground[bs.x - 1] || 0, ground[bs.x + bs.w] || 0));
  for (const bs of basins) for (let k = bs.x; k < bs.x + bs.w; k++) for (let y = bs.top; y < PLH; y++) if (!solid[y * LW + k]) solid[y * LW + k] = bs.hot ? 9 : 6;
  for (const m of mush) solid[m.row * LW + m.x] = 4;
  for (const cf of cliffs) { for (let y = PLH - cf.to; y < PLH - cf.from; y++) solid[y * LW + cf.x] = 8; if (cf.over) for (let k = cf.x - cf.over; k < cf.x; k++) solid[(PLH - cf.to) * LW + k] = 10; }
  if (bossKind !== 'none' && bossKind !== 'jelly') for (const mx2 of [AR + 2, LW - 8]) solid[(PLH - 3) * LW + mx2] = 4;
  for (const fr of frags) solid[fr.row * LW + fr.x] = 5;
  // piattaforme di radici
  const plats = [];
  if (theme !== 'flip') for (let x = 6; x < END - 6; x += 5 + (r() * 4 | 0)) {
    const gx = ground[x] || ground[x - 1] || ground[x + 3] || 3, w = 3 + (r() * 2 | 0), row = PLH - gx - 3 - (r() < 0.35 ? 1 : 0);
    if (row <= 3 || (water && row >= WL - 1)) continue;
    let ok = true; for (let k = 0; k < w; k++) if (solid[row * LW + x + k]) ok = false;
    // spazio per saltare anche sui gradini vicino ai bordi della piattaforma
    for (let k = -2; k < w + 2; k++) { const gk = ground[x + k]; if (gk && PLH - gk - row < 3) ok = false; if (k >= 0 && k < w && gk && gk !== ground[x]) ok = false; }
    for (let k = -4; k < w + 4; k++) if (!water && x + k >= 0 && x + k < LW && !ground[x + k]) ok = false;
    // mai piattaforme vicino alle pareti di muschio: bloccherebbero la salita
    for (const cf of cliffs) if (x + w > cf.x - 4 - (cf.over ? 7 : 0) && x < cf.x + 9) ok = false;
    if (!ok) continue;
    const mossy = r() < 0.3; for (let k = 0; k < w; k++) solid[row * LW + x + k] = mossy ? 10 : 3;
    plats.push({ x, w, row });
  }
  // 5) oggetti, melme, tubi
  const spores = [], items = [], slimes = [], pipes = [];
  for (let k = 3; k < END - 2; k++) {
    if (ground[k] && r() < 0.28) spores.push({ x: k * PT + PT / 2, y: (PLH - ground[k]) * PT - 30 - (r() < 0.3 ? 46 : 0), ph: r() * 6 });
    if (theme === 'flip' && ceil[k] === 3 && r() < 0.5) spores.push({ x: k * PT + PT / 2, y: 3 * PT + 26, ph: r() * 6 });
  }
  for (const p of plats) if (r() < 0.6) for (let k = 0; k < p.w; k++) spores.push({ x: (p.x + k) * PT + PT / 2, y: p.row * PT - 26, ph: r() * 6 });
  const nS = 4 + Math.min(9, G.underCount + Math.max(0, G.wave));
  for (let i = 0; i < nS * 2 && slimes.length < nS; i++) {
    const k = 12 + (r() * (END - 16) | 0);
    if (water) { if (k < END - 2) slimes.push(makeCritter('jelly', k * PT + 20, (WL + 2) * PT)); continue; }
    if (!ground[k] || noSlime.has(k)) continue;
    const ty = pick(['slime', 'raptor', 'bone', 'worm', 'rock', 'spider']);
    if (ty === 'spider') { const sp = makeCritter('spider', k * PT + 20, ceil[k] * PT + 70); sp.top = ceil[k] * PT; sp.floor = (PLH - ground[k]) * PT; slimes.push(sp); continue; }
    if (ty !== 'worm') { let a = k, b = k; while (a > 0 && ground[a - 1] === ground[k] && !noSlime.has(a - 1)) a--; while (b < LW - 1 && ground[b + 1] === ground[k] && !noSlime.has(b + 1)) b++; if (b - a + 1 < 4) continue; }
    slimes.push(makeCritter(ty, k * PT + 20, (PLH - ground[k]) * PT));
  }
  for (const bs of basins) if (!bs.hot) for (let i = 0; i < 1 + (r() < 0.5 ? 1 : 0); i++) { const j = makeCritter('jelly', (bs.x + 2 + r() * (bs.w - 4)) * PT, (bs.top + 2) * PT); j.by = Math.min((bs.top + 2.2) * PT, (PLH - 2.2) * PT); slimes.push(j); }
  for (let k = 8; k < END - 3; k++) if (ground[k] && !noSlime.has(k) && ceil[k] < 3 && r() < 0.05) stalacK.push(k);
  const stalac = [...new Set(stalacK)].filter(k => k > 4 && k < LW - 8).map(k => ({ x: k * PT + 20, y: ceil[k] * PT + 34, st: 'idle', t: 0, vy: 0 }));
  if ((bossKind === 'spiderq' && r() < 0.5) || (slimes.some(sl => sl.type === 'spider') && r() < 0.25) || r() < 0.04) { const ks = []; for (let k = 10; k < END - 4; k++) if (ground[k] && ground[k - 1] === ground[k] && ground[k + 1] === ground[k] && !noSlime.has(k)) ks.push(k); if (ks.length) { const k = pick(ks, r); antid.push({ x: k * PT + 20, y: (PLH - ground[k]) * PT - 30, got: false }); } }
  G.enemies.filter(e => e.pipe && e.state === 'pump').slice(0, 3).forEach((e, i) => { const k = Math.floor(END * (0.3 + i * 0.22)); pipes.push({ x: k * PT + 20, top: ceil[k] * PT, bot: Math.max(ceil[k] * PT + 60, (PLH - (ground[k] || 3) - 2.3) * PT), e }); });
  for (let i = stalag.length - 1; i >= 0; i--) { const sg = stalag[i], k = Math.floor(sg.x / PT); if (!ground[k] || solid[(PLH - ground[k] - 1) * LW + k]) stalag.splice(i, 1); else sg.y = (PLH - ground[k]) * PT; }
  for (const fl of flips) { const k = Math.floor(fl.x / PT); fl.y = fl.dir < 0 ? (PLH - ground[k]) * PT - 24 : ceil[k] * PT + 24; }
  const sx = LW - 4, start = { x: 2 * PT + 20, y: (PLH - ground[2]) * PT, g: 1 };
  const ub = G.ubCount || 0, bossHp = mother ? 45 + 15 * ub : 14 + 4 * G.underCount + 2 * Math.max(0, G.wave);
  const L = { LW, theme, solid, ground, ceil, spores, items, slimes, pipes, flips, frag: {}, flipCD: 0, stalac, stalag, vents, antid, fog: 0, fish: basins.filter(bs => !bs.hot).flatMap(bs => Array.from({ length: 2 + (r() * 2 | 0) }, () => ({ x0: (bs.x + 0.5) * PT, x1: (bs.x + bs.w - 0.5) * PT, top: bs.top * PT, bot: (PLH - 1.3) * PT, x: (bs.x + 1 + r() * (bs.w - 2)) * PT, y: (bs.top + 1.2) * PT, vx: (r() < 0.5 ? -1 : 1) * (40 + r() * 40), vy: 0, air: false, t: 1 + r() * 5, ph: r() * 6, col: pick([[255, 150, 50], [250, 210, 70], [190, 205, 220], [255, 110, 110]], r) }))), fogT: 6 + r() * 5,
    shrine: { x: sx * PT + 20, y: (PLH - ground[sx]) * PT, got: false, it: rollItem(0.35) },
    P: { x: start.x, y: start.y, vx: 0, vy: 0, on: true, coy: 0, jb: 0, face: 1, g: 1, safe: { ...start } }, seeds: [], cam: 0, camY: 0, t: 0, sporeN: 0, done: 0,
    mole: first ? { x: 5 * PT, y: (PLH - ground[5]) * PT, talked: false } : null,
    boss: { kind: mother ? 'mother' : 'mini', sc: mother ? 1 : 0.62, x: (LW - 12) * PT, y: (PLH - 3) * PT, vx: 0, vy: 0, on: true, hp: bossHp, maxHp: bossHp, alive: true, active: false, cd: 1.5, shoot: 3, spawn: 5, face: -1, flash: 0, arena: AR * PT, gate: (LW - 6) * PT },
    globs: [] };
  if (bossKind === 'none') { L.boss.kind = 'none'; L.boss.alive = false; }
  if (mother) { const rk = bossKind; L.boss.kind = rk; L.boss.sc = 1; L.boss.hp = L.boss.maxHp = Math.round(bossHp * UB_HP[rk]); }
  Object.assign(L.boss, { gy: (PLH - 3) * PT, ux: L.boss.x, st: 2, state: ['golem', 'trex', 'bonerex'].includes(L.boss.kind) ? 'walk' : undefined, chargeCD: 3, jaw: 0, t2: 0, cy: 5 * PT, col: 'pink' });
  L.waves = [];
  if (L.boss.kind === 'jelly') { L.boss.cy = 6.5 * PT; L.boss.y = L.boss.cy; for (let k = AR; k < LW - 6; k++) for (let y = PLH - 8; y < PLH - 1; y++) if (!solid[y * LW + k]) solid[y * LW + k] = 6; }
  if (!first && (window.__forceMerchant || rnd() < 0.35)) {
    for (let k = Math.floor(END * 0.4); k < END - 6; k++) if (ground[k] && ground[k - 1] === ground[k] && ground[k + 1] === ground[k] && !noSlime.has(k) && !water) {
      const pool2 = [...POOLS.epic, ...POOLS.legendary];
      const offers = [], used = new Set();
      for (let i = 0; i < 3; i++) {
        const q = rnd(), tier = q < 0.55 ? 'common' : q < 0.9 ? 'rare' : 'legendary', pl = tier === 'legendary' ? pool2 : POOLS[tier];
        let ty, tries = 0; do { ty = pick(pl); } while (used.has(ty) && tries++ < 12); used.add(ty);
        offers.push({ price: { common: 10, rare: 30, legendary: 50 }[tier], it: { type: ty, rar: tier } });
      }
      offers.sort((a, b) => a.price - b.price);
      L.merchant = { x: k * PT + 20, y: (PLH - ground[k]) * PT, near: false, offers };
      L.slimes = L.slimes.filter(sl => Math.abs(sl.x - L.merchant.x) > 160);
      break;
    }
  }
  L.feats = feats;
  L.img = renderPlatLevel(L);
  return L;
}
function platS(L, x, y) { return (x < 0 || x >= L.LW || y < 0) ? 1 : y >= PLH ? 0 : L.solid[y * L.LW + x]; }
const SOLID_DRAW = v => (v >= 1 && v <= 3) || v === 8 || v === 10;
const MOSS = v => v === 8 || v === 10;
function platSolidAt(L, px, py) {
  if (L.boss && L.boss.alive && px >= L.boss.gate && px < L.boss.gate + PT && py < PLH * PT) return 1;
  const x = Math.floor(px / PT), y = Math.floor(py / PT);
  if (x < 0 || x >= L.LW || y < 0) return 1; if (y >= PLH) return 0;
  const v = L.solid[y * L.LW + x];
  if (v === 6 || v === 7 || v === 9) return 0; if (v === 5 && L.frag[y * L.LW + x]?.broken) return 0;
  return v;
}
function platLiq(L, px, py) { const x = Math.floor(px / PT), y = Math.floor(py / PT); if (x < 0 || x >= L.LW || y < 0 || y >= PLH) return 0; const v = L.solid[y * L.LW + x]; return v === 6 || v === 9 ? 6 : v === 7 ? 7 : 0; }
function platHot(L, px, py) { const x = Math.floor(px / PT), y = Math.floor(py / PT); return x >= 0 && x < L.LW && y >= 0 && y < PLH && L.solid[y * L.LW + x] === 9; }
function renderPlatLevel(L) {
  const [cv, c] = mk(L.LW * PT, PLH * PT); const r = mulberry32(G.underCount * 77 + 3);
  const SD = (x, y) => { const v = platS(L, x, y); return SOLID_DRAW(v); };
  for (let y = 0; y < PLH; y++) for (let x = 0; x < L.LW; x++) {
    const v = platS(L, x, y), X = x * PT, Y = y * PT;
    if (v === 4) { // fungo luminoso che fa rimbalzare
      const col = pick(['#4fd6e6', '#b48cff', '#7ef0a0'], r), gg = c.createRadialGradient(X + 20, Y + 10, 2, X + 20, Y + 10, 34); gg.addColorStop(0, col + 'aa'); gg.addColorStop(1, col + '00');
      c.fillStyle = gg; c.fillRect(X - 14, Y - 24, 68, 68);
      c.fillStyle = '#f1e9d4'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(X + 14, Y + 14, 12, 26, 4); c.fill(); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(X - 2, Y + 18); c.bezierCurveTo(X, Y - 6, X + 40, Y - 6, X + 42, Y + 18); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(X + 6 + k * 9, Y + 6 + (k % 2) * 4, 2.2, 0, TAU); c.fill(); }
      continue;
    }
    if (!SOLID_DRAW(v)) continue;
    const depth = y - (PLH - (L.ground[x] || 0));
    if (v === 8) { c.fillStyle = '#8a6a40'; c.fillRect(X, Y, PT + 1, PT + 1); const mg = c.createLinearGradient(X, 0, X + 18, 0); mg.addColorStop(0, '#4fbf4a'); mg.addColorStop(1, 'rgba(79,191,74,0)'); c.fillStyle = mg; c.fillRect(X - 2, Y, 20, PT + 1); c.strokeStyle = '#2f7a2a'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(X + 2 + k * 5, Y); c.quadraticCurveTo(X - 4 + k * 5 + r() * 6, Y + 20, X + 2 + k * 5, Y + PT); c.stroke(); } c.fillStyle = '#6cd860'; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(X + 3 + r() * 8, Y + 6 + k * 9, 4, 2.4, 0.6, 0, TAU); c.fill(); } continue; }
    const col = v === 2 ? [122, 112, 104] : v === 3 || v === 10 ? [140, 90, 50] : depth <= 0 ? [184, 126, 72] : [Math.max(80, 150 - depth * 7), Math.max(54, 100 - depth * 5), Math.max(36, 62 - depth * 3)];
    c.fillStyle = rgba(col, 1); c.fillRect(X, Y, PT + 1, PT + 1);
    for (let k = 0; k < 4; k++) { c.fillStyle = rgba(col.map(q => q * (0.78 + r() * 0.4)), 0.55); c.beginPath(); c.ellipse(X + r() * PT, Y + r() * PT, 3 + r() * 7, 2 + r() * 5, r() * 3, 0, TAU); c.fill(); }
    if (v === 2) { c.strokeStyle = 'rgba(50,45,40,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X + 5, Y + 8 + r() * 10); c.lineTo(X + 20, Y + 18); c.lineTo(X + 32, Y + 32); c.stroke(); }
    if (v === 3 || v === 10) { c.strokeStyle = 'rgba(70,40,20,.65)'; c.lineWidth = 1.5; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(X, Y + 8 + k * 10); c.bezierCurveTo(X + 12, Y + 4 + k * 10 + r() * 6, X + 26, Y + 12 + k * 10, X + PT, Y + 8 + k * 10); c.stroke(); } }
  }
  // muschio sotto e ai lati delle piattaforme muschiose
  for (let y = 0; y < PLH; y++) for (let x = 0; x < L.LW; x++) {
    if (platS(L, x, y) !== 10) continue; const X = x * PT, Y = y * PT;
    const faces = [[!SD(x, y + 1), (g2) => { g2.addColorStop(0, 'rgba(79,191,74,0)'); g2.addColorStop(1, '#4fbf4a'); }, c.createLinearGradient(0, Y + PT - 16, 0, Y + PT), [X, Y + PT - 16, PT + 1, 18]],
      [!SD(x - 1, y), (g2) => { g2.addColorStop(0, '#4fbf4a'); g2.addColorStop(1, 'rgba(79,191,74,0)'); }, c.createLinearGradient(X, 0, X + 16, 0), [X - 2, Y, 18, PT + 1]],
      [!SD(x + 1, y), (g2) => { g2.addColorStop(0, 'rgba(79,191,74,0)'); g2.addColorStop(1, '#4fbf4a'); }, c.createLinearGradient(X + PT - 16, 0, X + PT, 0), [X + PT - 16, Y, 18, PT + 1]]];
    for (const [on, stops, g2, rect] of faces) if (on) { stops(g2); c.fillStyle = g2; c.fillRect(...rect); }
    if (!SD(x, y + 1)) for (let k = 0; k < 5; k++) { c.fillStyle = rgba(pick([[70, 170, 60], [110, 200, 80], [60, 150, 70]], r), 0.95); const lx = X + 4 + r() * (PT - 8); c.beginPath(); c.ellipse(lx, Y + PT + 2, 3.5, 6, (r() - .5) * 0.6, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.8; c.stroke(); }
    for (const sd2 of [-1, 1]) if (!SD(x + sd2, y)) for (let k = 0; k < 3; k++) { c.fillStyle = rgba(pick([[70, 170, 60], [110, 200, 80]], r), 0.95); const ly = Y + 6 + r() * (PT - 12); c.beginPath(); c.ellipse(X + (sd2 > 0 ? PT + 2 : -2), ly, 5, 3, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.8; c.stroke(); }
  }
  c.lineCap = 'round';
  for (let y = 0; y < PLH; y++) for (let x = 0; x < L.LW; x++) {
    if (!SD(x, y)) continue;
    const X = x * PT, Y = y * PT, j = () => (r() - .5) * 2.5;
    if (!SD(x, y - 1) && platS(L, x, y - 1) !== 6) {
      c.fillStyle = rgba(pick([[96, 180, 64], [120, 200, 70], [160, 210, 80]], r), 0.95);
      for (let k = 0; k < 7; k++) { const gx = X + r() * PT; c.beginPath(); c.moveTo(gx - 3, Y + 3); c.lineTo(gx + (r() - .5) * 4, Y - 5 - r() * 7); c.lineTo(gx + 3, Y + 3); c.fill(); }
    }
    c.strokeStyle = INK; c.lineWidth = 2.4;
    if (!SD(x, y - 1)) { c.beginPath(); c.moveTo(X, Y + j()); c.lineTo(X + PT / 2, Y + j()); c.lineTo(X + PT, Y + j()); c.stroke(); }
    if (!SD(x, y + 1)) {
      c.beginPath(); c.moveTo(X, Y + PT + j()); c.lineTo(X + PT, Y + PT + j()); c.stroke();
      if (r() < 0.45) { const rx = X + r() * PT; c.strokeStyle = rgba([210, 170, 115], 0.75); c.lineWidth = 2; c.beginPath(); c.moveTo(rx, Y + PT); c.quadraticCurveTo(rx + (r() - .5) * 14, Y + PT + 12, rx + (r() - .5) * 8, Y + PT + 14 + r() * 18); c.stroke(); c.strokeStyle = INK; c.lineWidth = 2.4; }
    }
    if (!SD(x - 1, y)) { c.beginPath(); c.moveTo(X + j(), Y); c.lineTo(X + j(), Y + PT); c.stroke(); }
    if (!SD(x + 1, y)) { c.beginPath(); c.moveTo(X + PT + j(), Y); c.lineTo(X + PT + j(), Y + PT); c.stroke(); }
  }
  return cv;
}
const THEME_MSG = { climb: 'thClimb', mushroom: 'thMush', flip: 'thFlip', water: 'thWater', oil: 'thOil', parkour: 'thPark' };
function startPlat() {
  if (!platBg) platBg = makePlatBg();
  const first = !G.underCount; G.underCount = (G.underCount || 0) + 1;
  G.plat = genPlat(first);
  document.body.classList.add('plat'); glC.style.visibility = 'hidden';
  toast(first ? t(isTouch ? 'platTouch' : 'platKeys') : t('underNew'));
  G.seenFeat = G.seenFeat || {}; let delay = 900;
  for (const ft of G.plat.feats) { const key = { mossover: 'thClimb', mushroom: 'thMush', flip: 'thFlip', water: 'thWater', oil: 'thOil', fragile: 'thPark', climb: 'thClimb', spikes: 'thSpikes', combo: 'thSpikes', hot: 'thHot', vent: 'thHot' }[ft]; if (key && !G.seenFeat[ft]) { G.seenFeat[ft] = 1; const d = delay; setTimeout(() => G.plat && toast(t(key)), d); delay += 2600; } }
  if (G.plat.merchant) setTimeout(() => G.plat && toast(t('thMerchant')), 2200);
}
function endPlat(won) {
  if (!G.plat) return;
  G.plat = null; H.under = false; H.digCD = won ? 3 : 5; input.jump = false;
  document.body.classList.remove('plat'); glC.style.visibility = '';
  flash('radial-gradient(circle,#0000 20%,#fff8e0 90%)', 0.9);
}
function respawnPlat(L) { const P = L.P; P.x = L.P.safe.x; P.y = L.P.safe.y; P.g = L.P.safe.g || 1; P.vx = P.vy = 0; H.inv = Math.max(H.inv, 1.5); }
function oilDeath(L) {
  if (H.inv > 0.5 && L.oilT > 0) return; L.oilT = 1;
  SND.hurt(); noise(0.4, 0.3, 300); V.shake = 10; flash('radial-gradient(circle,#0000 30%,#1a0a24dd 100%)', 1);
  particle(L.P.x, L.P.y - 10, [[20, 12, 28], [80, 50, 120]], 24, { speed: 200, size: 5 });
  H.lives--; toast(t('oilDeath'));
  if (H.lives <= 0) { if (H.sp.air) { airRevive(); respawnPlat(L); return; } endGame(); return; }
  H.hp = H.maxHp; respawnPlat(L);
}
function updatePlat(dt) {
  const L = G.plat, P = L.P; L.t += dt; L.flipCD -= dt; L.oilT = (L.oilT || 0) - dt;
  H.inv = Math.max(0, H.inv - dt); H.cd -= dt; H.atkT -= dt; H.digT -= dt;
  const k = input.keys; let mx = input.mx;
  if (k.ArrowLeft || k.KeyA) mx -= 1; if (k.ArrowRight || k.KeyD) mx += 1; mx = clamp(mx, -1, 1);
  H.zap = Math.max(0, (H.zap || 0) - dt); const zapped = H.zap > 0; if (zapped) { mx = 0; if (rnd() < 0.5) particle(P.x + (rnd() - .5) * 30, P.y - 20 - rnd() * 30, [[255, 255, 150], [140, 220, 255]], 1, { speed: 80, kind: 'star', size: 3, life: 0.2 }); }
  const jumpHeld = !zapped && !!(k.ArrowUp || k.KeyW || k.KeyZ || input.jump || input.my < -0.6);
  const pressed = jumpHeld && !L.jh; if (pressed) P.jb = 0.15; L.jh = jumpHeld;
  const hw = 12, hh = 44, g = P.g;
  const inWater = platLiq(L, P.x, P.y - 22) === 6;
  const spd = 210 * Math.min(1.3, H.speed / 180) * (inWater ? 0.72 : 1);
  P.vx = lerp(P.vx, mx * spd, Math.min(1, dt * (P.on ? 14 : inWater ? 5 : 7)));
  if (Math.abs(mx) > 0.1) P.face = mx > 0 ? 1 : -1;
  P.jb -= dt; P.coy -= dt;
  if (P.wall) {
    const side = P.wall; P.wallT = (P.wallT || 0) - dt; const grace = P.wallT > 0; const upIn = (k.ArrowUp || k.KeyW || k.KeyZ || input.jump || input.my < -0.4 || mx * side > 0.3 || (grace && mx * side < -0.3)) ? 1 : 0, downIn = (k.ArrowDown || k.KeyS || input.my > 0.4) ? 1 : 0;
    P.vx = 0; P.vy = (downIn - upIn) * 170; P.face = -side; H.anim += dt * (P.vy ? 10 : 2);
    if (mx * side < -0.3 && !downIn && !grace) { P.wall = 0; P.vx = -side * 260; P.vy = -430; L.wallCD = 0.35; tone(320, 0.12, 'square', 0.05, 280); }
    else {
      P.y += P.vy * dt;
      if (P.vy < 0 && platSolidAt(L, P.x, P.y - hh)) { const cv = platSolidAt(L, P.x, P.y - hh); P.y = Math.floor((P.y - hh) / PT) * PT + PT + hh; if (cv === 10) { P.wall = 0; P.g = -1; P.mossG = 1; P.vy = 0; P.on = true; P.face = -side; tone(500, 0.1, 'sine', 0.05, 200); } }
      if (P.wall && P.vy > 0 && platSolidAt(L, P.x, P.y)) { P.y = Math.floor(P.y / PT) * PT; P.wall = 0; P.on = true; }
      else if (P.wall && !MOSS(platSolidAt(L, P.x + side * (hw + 3), P.y - 34)) && !MOSS(platSolidAt(L, P.x + side * (hw + 3), P.y - 6))) { P.wall = 0; P.vy = -400; P.vx = side * 150; }
      if (rnd() < dt * 8 && P.vy) particle(P.x + side * 12, P.y - 22, [[90, 190, 80], [140, 220, 110]], 1, { speed: 40, size: 2.5, kind: 'leaf' });
    }
  } else {
  if (inWater) {
    if (pressed) { const headOut = platLiq(L, P.x, P.y - hh - 6) !== 6; P.vy = headOut ? -640 : -330; if (!headOut) particle(P.x, P.y - 40, [[220, 240, 255], [160, 210, 255]], 4, { speed: 40, up: 60, size: 3 }); else tone(320, 0.12, 'square', 0.05, 280); }
    P.vy += 520 * dt; P.vy = clamp(P.vy, -650, 170);
    if (rnd() < dt * 3) particle(P.x + P.face * 8, P.y - 40, [[230, 245, 255]], 1, { speed: 20, up: 50, size: 2.5, grav: -40 });
  } else {
    L.bounceT = (L.bounceT || 0) - dt;
    if (P.jb > 0 && P.coy > 0 && L.bounceT <= 0) { P.vy = -700 * g; P.jb = 0; P.coy = 0; P.on = false; tone(320, 0.12, 'square', 0.05, 280); }
    if (P.vy * g >= 0) P.bouncing = false;
    P.vy += 1700 * g * dt; if (!jumpHeld && !P.bouncing && P.vy * g < -200) P.vy += 2600 * g * dt; P.vy = clamp(P.vy, -1100, 1100);
  }
  H.anim += dt * (Math.abs(P.vx) > 20 ? 10 : 2);
  P.x += P.vx * dt;
  for (const yy of [P.y - 3, P.y - hh / 2, P.y - hh + 3]) {
    if (platSolidAt(L, P.x + hw, yy)) { P.x = Math.floor((P.x + hw) / PT) * PT - hw - 0.01; P.vx = 0; }
    if (platSolidAt(L, P.x - hw, yy)) { P.x = Math.floor((P.x - hw) / PT) * PT + PT + hw + 0.01; P.vx = 0; }
  }
  P.y += P.vy * dt; P.on = false;
  if (P.vy > 0) {
    for (const xx of [P.x - hw + 2, P.x + hw - 2]) {
      const v = platSolidAt(L, xx, P.y);
      if (v) {
        P.y = Math.floor(P.y / PT) * PT;
        if (v === 4 && g === 1) { P.vy = -950; P.coy = 0; P.jb = 0; L.bounceT = 0.25; P.bouncing = true; tone(220, 0.25, 'sine', 0.12, 500); particle(xx, P.y, [[120, 240, 230], [200, 160, 255]], 10, { speed: 120, kind: 'star', size: 3 }); break; }
        P.vy = 0; if (g === 1) P.on = true;
        if (v === 5) { const idx = Math.floor(P.y / PT) * L.LW + Math.floor(xx / PT); if (!L.frag[idx]) L.frag[idx] = { t: 0.7 }; }
      }
    }
  } else if (P.vy < 0) {
    for (const xx of [P.x - hw + 2, P.x + hw - 2]) { const cv = platSolidAt(L, xx, P.y - hh); if (cv) { P.y = Math.floor((P.y - hh) / PT) * PT + PT + hh; P.vy = 0; if (g === -1) P.on = true; else if (cv === 10 && !inWater) { P.g = -1; P.mossG = 1; P.on = true; tone(500, 0.1, 'sine', 0.05, 200); } } }
  }
  if ((L.wallCD = (L.wallCD || 0) - dt) <= 0 && g === 1 && !inWater) {
    if (mx > 0.3 && MOSS(platSolidAt(L, P.x + hw + 3, P.y - 22))) { P.wall = 1; P.vy = 0; P.on = false; }
    else if (mx < -0.3 && MOSS(platSolidAt(L, P.x - hw - 3, P.y - 22))) { P.wall = -1; P.vy = 0; P.on = false; }
  }
  }
  // appeso sotto il muschio: se finisce il muschio passi alla parete laterale, altrimenti cadi
  if (P.mossG) {
    if (P.g !== -1) P.mossG = 0;
    else if (pressed) { P.g = 1; P.mossG = 0; P.jb = 0; P.vy = 60; }
    else if (!P.on) {
      const d = Math.sign(P.vx) || P.face || 1, probe = platSolidAt(L, P.x - d * (hw + 8), P.y - hh - 6);
      P.g = 1; P.mossG = 0; P.vy = 0;
      if (MOSS(probe)) { const tx = Math.floor((P.x - d * (hw + 8)) / PT), ty = Math.floor((P.y - hh - 6) / PT); P.wall = -d; P.wallT = 0.6; P.x = (tx + (d > 0 ? 1 : 0)) * PT + d * (hw + 2); P.y = (ty + 1) * PT + 14; P.face = d; }
    }
  }
  if (P.on) {
    P.coy = 0.1;
    const fy = g === 1 ? P.y + 2 : P.y - hh - 2;
    if (platSolidAt(L, P.x - 44, fy) && platSolidAt(L, P.x + 44, fy) && platSolidAt(L, P.x, fy) && !platLiq(L, P.x, P.y - 22) && !P.mossG) P.safe = { x: P.x, y: P.y, g };
  } else if (inWater) P.coy = 0.1;
  // pedane fragili
  for (const key in L.frag) { const fr = L.frag[key]; if (!fr.broken) { fr.t -= dt; if (fr.t <= 0) { fr.broken = true; fr.rt = 4; const fx = (key % L.LW) * PT + 20, fy = Math.floor(key / L.LW) * PT + 20; particle(fx, fy, [[140, 90, 50], [100, 64, 36]], 14, { speed: 150, size: 4 }); noise(0.2, 0.2, 900); } } else { fr.rt -= dt; if (fr.rt <= 0) delete L.frag[key]; } }
  // cristalli che capovolgono la gravità
  // stalattiti, stalagmiti, sorgenti termali, getti di vapore e antidoti
  for (const st of L.stalac) {
    if (st.st === 'idle') { if (Math.abs(P.x - st.x) < 70 && P.y > st.y && P.g === 1) { st.st = 'shake'; st.t = 0.5; tone(180, 0.3, 'triangle', 0.05, -60); } }
    else if (st.st === 'shake') { st.t -= dt; if (st.t <= 0) { st.st = 'fall'; st.vy = 0; } }
    else if (st.st === 'fall') {
      st.vy += 1500 * dt; st.y += st.vy * dt;
      if (Math.abs(P.x - st.x) < 16 && st.y > P.y - 44 && st.y - 30 < P.y) { st.st = 'gone'; particle(st.x, st.y, [[150, 140, 125], [100, 90, 80]], 12, { speed: 140, size: 4 }); if (H.inv <= 0) { hurtHero(1, true); if (!G.plat) return; } }
      else if (platSolidAt(L, st.x, st.y) || st.y > PLH * PT) { st.st = 'gone'; SND.rock(); particle(st.x, st.y, [[150, 140, 125], [100, 90, 80]], 14, { speed: 160, size: 4 }); }
    }
  }
  if (P.g === 1 && H.inv <= 0) for (const sg of L.stalag) if (Math.abs(P.x - sg.x) < 15 && P.y > sg.y - 30 && P.y <= sg.y + 2) { hurtHero(1, true); if (!G.plat) return; P.vy = -560; P.on = false; break; }
  if (platHot(L, P.x, P.y - 10)) { if (H.hp < H.maxHp) { H.hp = Math.min(H.maxHp, H.hp + 0.45 * dt); if (rnd() < dt * 4) particle(P.x + (rnd() - .5) * 20, P.y - 50, [[255, 110, 140], [255, 200, 210]], 1, { speed: 20, up: 50, kind: 'star', size: 3 }); } }
  for (const v of L.vents) {
    if (v.on > 0) { v.on -= dt; if (rnd() < 0.7) particle(v.x + (rnd() - .5) * 14, (PLH - L.ground[v.k]) * PT - 6, [[255, 255, 255], [225, 232, 240]], 1, { speed: 40, up: 380, size: 7, life: 0.9 });
      if (Math.abs(P.x - v.x) < 24 && P.y > (PLH - L.ground[v.k]) * PT - 150 && H.inv <= 0) { hurtHero(1, true); if (!G.plat) return; P.vy = -760; P.on = false; } }
    else if ((v.t -= dt) <= 0) { v.on = 1.4; v.t = 5 + rnd() * 3; noise(0.8, 0.12, 2000); if (Math.abs(P.x - v.x) < 520) L.fog = Math.max(L.fog, 1.3); }
  }
  if (L.theme === 'thermal' && (L.fogT -= dt) <= 0) { L.fogT = 8 + rnd() * 5; L.fog = 1.3; noise(0.9, 0.1, 1800); }
  L.fog = Math.max(0, L.fog - dt);
  for (const a of L.antid) if (!a.got && Math.abs(P.x - a.x) < 24 && Math.abs(P.y - 22 - a.y) < 34) { a.got = true; SND.item(); particle(a.x, a.y, [[120, 240, 120], [255, 255, 255]], 14, { speed: 120, kind: 'star', size: 3 }); if (H.poison > 0) { H.poison = 0; toast(t('antidoteUsed'), 'power'); } else { H.antidote = Math.min(3, (H.antidote || 0) + 1); toast(t('antidoteGot'), 'power'); } }
  // pesciolini che saltano fuori dall'acqua
  for (const fi of L.fish) {
    if (!fi.air) {
      fi.x += fi.vx * dt; if (fi.x < fi.x0 || fi.x > fi.x1) { fi.vx = -fi.vx; fi.x = clamp(fi.x, fi.x0, fi.x1); }
      fi.y = lerp(fi.y, clamp(fi.top + 30 + (Math.sin(L.t * 0.7 + fi.ph) * 0.5 + 0.5) * (fi.bot - fi.top - 30), fi.top + 14, fi.bot), dt * 2);
      if ((fi.t -= dt) <= 0) { fi.air = true; fi.y = fi.top + 4; fi.vy = -(420 + rnd() * 180); particle(fi.x, fi.top, [[230, 248, 255], [140, 200, 240]], 8, { speed: 90, up: 80, size: 3 }); }
    } else {
      fi.vy += 1300 * dt; fi.y += fi.vy * dt; fi.x = clamp(fi.x + fi.vx * 0.8 * dt, fi.x0, fi.x1);
      if (fi.vy > 0 && fi.y > fi.top + 6) { fi.air = false; fi.t = 2.5 + rnd() * 5; particle(fi.x, fi.top, [[230, 248, 255], [140, 200, 240]], 10, { speed: 110, up: 60, size: 3 }); tone(900 + rnd() * 300, 0.06, 'sine', 0.03, -500); }
    }
  }
  // camminando sul soffitto non si può superare il cristallo di ritorno né arrivare in fondo al livello
  if (P.g < 0 && !P.mossG && (L.flips.some(cr => cr.dir > 0 && P.x > cr.x + 2 * PT && P.x < cr.x + 10 * PT) || P.x > (L.boss.kind !== 'none' ? L.boss.arena - PT : (L.LW - 6) * PT))) { P.g = 1; P.vy = 0; P.on = false; L.flipCD = 0.6; tone(600, 0.3, 'sine', 0.1, -300); }
  for (const cr of L.flips) if (L.flipCD <= 0 && P.g !== cr.dir && hyp(cr.x - P.x, cr.y - (P.y - 22)) < 34) { P.g = cr.dir; L.flipCD = 0.6; P.vy = 0; P.on = false; tone(600, 0.3, 'sine', 0.1, -300); particle(cr.x, cr.y, [[200, 150, 255], [255, 255, 255]], 16, { speed: 160, kind: 'star', size: 3 }); }
  // petrolio: si perde una vita intera
  if (platLiq(L, P.x, P.y - 6) === 7 || platLiq(L, P.x, P.y - hh + 6) === 7) { oilDeath(L); if (!G.plat) return; }
  if ((g === 1 && P.y > PLH * PT + 80) || (g === -1 && P.y - hh < -80)) { hurtHero(1, true); if (!G.plat) return; respawnPlat(L); }
  // semi
  let autoShot = false;
  if (AUTOFIRE) {
    let best = null, bd = 340;
    for (const sl of L.slimes) if (sl.alive && Math.abs(sl.y - 12 - (P.y - 22)) < 60) { const d = Math.abs(sl.x - P.x); if (d < bd) { bd = d; best = sl.x; } }
    if (L.boss.alive && L.boss.active && Math.abs(L.boss.x - P.x) < 420) best = L.boss.x;
    for (const pi of L.pipes) if (!pi.e.dead && Math.abs(pi.x - P.x) < 300 && P.y - 22 > pi.top && P.y - 22 < pi.bot) best = best ?? pi.x;
    if (best !== null) { autoShot = true; if (Math.abs(input.mx) < 0.1 && !k.ArrowLeft && !k.ArrowRight && !k.KeyA && !k.KeyD) P.face = best > P.x ? 1 : -1; }
  }
  if (!zapped && (input.atk || autoShot) && H.cd <= 0) { H.cd = H.rate; H.atkT = 0.18; SND.throw(); L.seeds.push({ x: P.x + P.face * 14, y: P.y - 22, vx: P.face * 560, life: 0.55, rot: 0 }); }
  for (const sd of L.seeds) {
    sd.life -= dt; sd.x += sd.vx * dt; sd.rot += dt * 14;
    if (platSolidAt(L, sd.x, sd.y)) { sd.life = 0; particle(sd.x, sd.y, [[210, 150, 70], [150, 106, 70]], 5, { speed: 80 }); continue; }
    for (const sl of L.slimes) if (seedHitsCritter(sd, sl)) { hitCritter(sl, 1); sd.life = 0; break; }
    for (const pi of L.pipes) if (!pi.e.dead && Math.abs(sd.x - pi.x) < 16 && sd.y > pi.top && sd.y < pi.bot) { damage(pi.e, H.dmg * 2 * (AI.flags.armor ? 0.5 : 1)); particle(sd.x, sd.y, [[230, 230, 240], [90, 30, 110]], 8, { speed: 120 }); sd.life = 0; }
  }
  if (!updateCritters(L, dt, P, g, inWater, hh)) return;
  updateUBoss(L, dt); if (!G.plat) return;
  L.seeds = L.seeds.filter(sd => sd.life > 0);
  for (const sp of L.spores) if (!sp.got && hyp(sp.x - P.x, sp.y - (P.y - 22)) < 28) { sp.got = true; L.sporeN++; G.acorns = (G.acorns || 0) + 1; H.charge = Math.min(1, H.charge + 0.02); tone(880 + (L.sporeN % 5) * 110, 0.08, 'triangle', 0.06);  particle(sp.x, sp.y, [[255, 240, 140], [180, 255, 160]], 5, { speed: 70, kind: 'star', size: 3 }); }
  for (const it of L.items) if (!it.got && hyp(it.x - P.x, it.y - (P.y - 22)) < 30) collect(it);
  if (L.merchant) { const near = Math.abs(L.merchant.x - P.x) < 46 && Math.abs(L.merchant.y - P.y) < 60; if (near && !L.merchant.near) openShop(); L.merchant.near = near; }
  if (L.mole && !L.mole.talked && Math.abs(L.mole.x - P.x) < 80) { L.mole.talked = true; toast(t('platMole')); }
  const sh = L.shrine;
  if (!sh.got && !L.boss.alive && P.x > sh.x - 34) { sh.got = true; collect({ ...sh.it, x: sh.x, y: sh.y - 70 }); toast(t('platDone'), 'power legendary'); SND.bloom(); L.done = 1.8; particle(sh.x, sh.y - 60, [[255, 240, 140], [160, 255, 160], [255, 255, 255]], 50, { speed: 260, kind: 'petal', size: 5, life: 1.2 }); }
  if (L.done > 0) { L.done -= dt; if (L.done <= 0) endPlat(true); }
}
function drawUBossBody(f, B, x, y) {
  const sc = B.sc, sq = B.on ? 1 + Math.sin(G.t * 5) * 0.05 : 0.85, w = 62 * sc / sq, h = 70 * sc * sq;
  f.fillStyle = 'rgba(0,0,0,.35)'; f.beginPath(); f.ellipse(x, y, w, 8 * sc, 0, 0, TAU); f.fill();
  const g = f.createRadialGradient(x - 18 * sc, y - h - 6, 3, x, y - h / 2, 80 * sc); g.addColorStop(0, B.flash > 0 ? '#ffffff' : B.kind === 'mother' ? '#9a86c8' : '#7aa6b8'); g.addColorStop(0.22, '#2a1d3a'); g.addColorStop(1, '#040207');
  f.fillStyle = g; f.beginPath(); f.moveTo(x - w, y); f.bezierCurveTo(x - w * 1.05, y - h * 1.5, x + w * 1.05, y - h * 1.5, x + w, y); f.closePath(); f.fill();
  f.strokeStyle = 'rgba(150,100,230,.4)'; f.lineWidth = 3 * sc; f.beginPath(); f.arc(x, y - h * 0.45, w * 0.8, Math.PI * 1.12, Math.PI * 1.62); f.stroke();
  f.fillStyle = 'rgba(255,255,255,.75)'; f.beginPath(); f.ellipse(x - w * 0.35, y - h * 1.0, 9 * sc, 5 * sc, -0.4, 0, TAU); f.fill();
  const cy = y - h * 1.08, mg = f.createLinearGradient(x - 30 * sc, 0, x + 30 * sc, 0); mg.addColorStop(0, '#4d535b'); mg.addColorStop(0.4, '#eef2f5'); mg.addColorStop(1, '#3b4047');
  f.fillStyle = mg;
  if (B.kind === 'mother') { f.beginPath(); f.moveTo(x - 28, cy + 6); for (let i = 0; i <= 4; i++) { f.lineTo(x - 28 + i * 14, cy - 12); f.lineTo(x - 21 + i * 14, cy); } f.lineTo(x + 28, cy + 6); f.closePath(); f.fill(); }
  else { f.beginPath(); f.roundRect(x - 22 * sc, y - h * 0.82, 44 * sc, 9 * sc, 3); f.fill(); }
  const ay = B.kind === 'mother' ? cy : y - h * 0.78, ai = f.createRadialGradient(x, ay, 0, x, ay, 12 * sc); ai.addColorStop(0, '#d8fbff'); ai.addColorStop(0.4, '#2ee6ff'); ai.addColorStop(1, 'rgba(46,230,255,0)'); f.fillStyle = ai; f.fillRect(x - 12 * sc, ay - 12 * sc, 24 * sc, 24 * sc);
  for (const s2 of [-1, 1]) { const ex = x + B.face * 14 * sc + s2 * 13 * sc, ey = y - h * 0.58, eg = f.createRadialGradient(ex, ey, 0, ex, ey, 10 * sc); eg.addColorStop(0, '#ff5038'); eg.addColorStop(1, 'rgba(255,60,40,0)'); f.fillStyle = eg; f.fillRect(ex - 10 * sc, ey - 10 * sc, 20 * sc, 20 * sc); f.fillStyle = '#fff'; f.beginPath(); f.arc(ex, ey, 2 * sc, 0, TAU); f.fill(); }
}
function drawSlime(f, sl) {
  const w = 20 + Math.sin(G.t * 6 + sl.ph) * 2, h = 17 - Math.sin(G.t * 6 + sl.ph) * 2, x = sl.x, y = sl.y;
  if (!sl.fly) { f.fillStyle = 'rgba(0,0,0,.3)'; f.beginPath(); f.ellipse(x, y, w + 2, 4, 0, 0, TAU); f.fill(); }
  const g = f.createRadialGradient(x - 6, y - h - 2, 1, x, y - h / 2, 26); g.addColorStop(0, '#7d6aa6'); g.addColorStop(0.25, '#211830'); g.addColorStop(1, '#040207');
  f.fillStyle = g; f.beginPath(); f.moveTo(x - w, y); f.bezierCurveTo(x - w, y - h * 1.7, x + w, y - h * 1.7, x + w, y); f.closePath(); f.fill();
  if (sl.fly) { f.strokeStyle = '#2a1d3a'; f.lineWidth = 2.5; for (let i = -2; i <= 2; i++) { f.beginPath(); f.moveTo(x + i * 7, y); f.quadraticCurveTo(x + i * 7 + Math.sin(G.t * 5 + i) * 5, y + 10, x + i * 6, y + 18); f.stroke(); } }
  f.strokeStyle = 'rgba(140,90,220,.35)'; f.lineWidth = 2; f.beginPath(); f.arc(x, y - h * 0.4, w * 0.75, Math.PI * 1.15, Math.PI * 1.6); f.stroke();
  f.fillStyle = 'rgba(255,255,255,.75)'; f.beginPath(); f.ellipse(x - 7, y - h * 1.05, 4, 2.4, -0.4, 0, TAU); f.fill();
  const ex = x + Math.sign(sl.vx || 1) * 7, ey = y - h * 0.65, gg = f.createRadialGradient(ex, ey, 0, ex, ey, 8); gg.addColorStop(0, 'rgba(255,60,40,1)'); gg.addColorStop(1, 'rgba(255,60,40,0)');
  f.fillStyle = gg; f.fillRect(ex - 8, ey - 8, 16, 16); f.fillStyle = '#fff'; f.beginPath(); f.arc(ex, ey, 1.6, 0, TAU); f.fill();
}
// ---------- creature sotterranee (nemici piccoli)
const CRIT = { climb: ['slime', 'raptor'], classic: ['slime', 'raptor', 'worm'], mushroom: ['slime', 'raptor', 'bone'], flip: ['slime'], water: ['jelly'], oil: ['slime', 'worm', 'rock'], parkour: ['slime', 'bone', 'rock'] };
const JELLY_COL = { pink: ['#ffb3dc', '#e0479a', '#7a1450'], green: ['#b6ffc4', '#38b866', '#0f5a2c'], blue: ['#a8e2ff', '#3a8fe0', '#123f7a'] };
const CRIT_H = { spider: 24, slime: 30, raptor: 40, bone: 40, rock: 36, worm: 54, jelly: 30 };
function makeCritter(type, x, y) {
  const sp = { spider: 0, slime: 55, raptor: 150, bone: 125, rock: 35, worm: 0, jelly: 50 }[type] * (1 + Math.max(0, G.wave) * 0.04);
  return { type, x, y, by: y, vx: (rnd() < 0.5 ? -1 : 1) * sp, alive: true, ph: rnd() * 6, hp: type === 'rock' ? 3 : type === 'bone' ? 2 : 1, fly: type === 'jelly', col: type === 'jelly' ? pick(['pink', 'green', 'blue']) : null, flash: 0, wt: rnd() * 3.6 };
}
function critterOut(sl) { if (sl.type !== 'worm') return 1; const p = sl.wt % 3.6; return p < 2 ? 0 : p < 2.3 ? (p - 2) / 0.3 : p < 3.3 ? 1 : (3.6 - p) / 0.3; }
function hitCritter(sl, n) { sl.hp -= n; sl.flash = 0.12; if (sl.hp <= 0) killSlime(sl); else SND.hit(); }
function killSlime(sl) {
  sl.alive = false; SND.hit(); H.charge = Math.min(1, H.charge + 0.03);
  const cols = sl.type === 'bone' ? [[240, 232, 210], [200, 190, 170]] : sl.type === 'rock' ? [[140, 135, 130], [90, 170, 70]] : sl.type === 'raptor' ? [[110, 140, 60], [220, 60, 50]] : sl.type === 'worm' ? [[220, 140, 140], [120, 80, 60]] : sl.type === 'jelly' ? [[255, 255, 255], [160, 220, 255]] : [[20, 15, 25], [90, 60, 140], [255, 80, 60]];
  particle(sl.x, sl.y - 14, cols, 16, { speed: 170, size: 4 });
}
function updateCritters(L, dt, P, g, inWater, hh) {
  for (const sl of L.slimes) {
    if (!sl.alive) continue; sl.flash -= dt;
    const dir = Math.sign(sl.vx) || 1;
    if (sl.type === 'worm') sl.wt += dt;
    else if (sl.type === 'spider') { const top = (sl.top ?? 40) + 40, near = Math.abs(P.x - sl.x) < 150, ty = near ? clamp(P.y - 6, top, sl.floor ?? PLH * PT) : top + 10; sl.y += clamp(ty - sl.y, -110 * dt, 240 * dt); }
    else if (sl.fly) { if (platSolidAt(L, sl.x + dir * 22, sl.by)) sl.vx = -sl.vx; sl.x += sl.vx * dt; sl.y = sl.by + Math.sin(L.t * 1.6 + sl.ph) * 44; }
    else {
      const blocked = d => platSolidAt(L, sl.x + d * 18, sl.y - 10) || !platSolidAt(L, sl.x + d * 18, sl.y + 4);
      if (blocked(dir)) { if (!blocked(-dir)) sl.vx = -sl.vx; else if (platSolidAt(L, sl.x, sl.y - 10)) sl.x -= dir * 60 * dt; else sl.vx = -sl.vx; }
      if (!blocked(Math.sign(sl.vx) || 1)) sl.x += sl.vx * dt;
    }
    const out = critterOut(sl); if (out < 0.5) continue;
    const ch = CRIT_H[sl.type] * out;
    if (Math.abs(P.x - sl.x) < 24 && P.y > sl.y - ch && P.y - hh < sl.y + (sl.fly ? 18 : 0)) {
      if (sl.type !== 'jelly' && g === 1 && !inWater && P.vy > 60 && P.y < sl.y - ch + 18) { hitCritter(sl, sl.type === 'rock' ? 1 : 2); P.vy = -480; }
      else if (H.inv <= 0) { if (sl.type === 'jelly') zapHero(); if (sl.type === 'spider') poisonHero(); else { hurtHero(1 + Math.floor(Math.max(0, G.wave) / 3), true); if (!G.plat) return false; } P.vx = (P.x < sl.x ? -1 : 1) * 260; P.vy = -320 * g; }
    }
  }
  return true;
}
function seedHitsCritter(sd, sl) { if (!sl.alive) return false; const out = critterOut(sl); if (out < 0.5) return false; return Math.abs(sd.x - sl.x) < 22 && sd.y > sl.y - CRIT_H[sl.type] * out - 4 && sd.y < sl.y + (sl.fly ? 20 : 4); }

// ---------- disegni (semi-realistici, con ombre e luci)
function drawDino(f, x, y, face, t, bone, s, rex, jaw = 0, flashOn = false) {
  f.save(); f.translate(x, y); f.scale(face * s, s);
  const legC = bone ? '#efe6cf' : '#46552c';
  f.lineCap = 'round'; f.lineJoin = 'round';
  for (const [lx, ph] of [[-3, 0], [7, Math.PI]]) { const a = Math.sin(t * 14 + ph) * 0.55; f.strokeStyle = bone ? '#cfc4a8' : '#2e3a1c'; f.lineWidth = bone ? 3.2 : 6; f.beginPath(); f.moveTo(lx, -20); f.lineTo(lx + Math.sin(a) * 9, -9); f.lineTo(lx + Math.sin(a) * 9 + 6, 0); f.stroke(); if (!bone) { f.strokeStyle = legC; f.lineWidth = 3.4; f.stroke(); } }
  if (!bone) {
    const g = f.createLinearGradient(0, -40, 0, -12); g.addColorStop(0, flashOn ? '#ffffff' : '#9cb556'); g.addColorStop(0.6, '#5f7a32'); g.addColorStop(1, '#3a4a1f');
    f.fillStyle = g; f.strokeStyle = '#1e260f'; f.lineWidth = 1.4;
    f.beginPath(); f.moveTo(-40, -31); f.quadraticCurveTo(-20, -36, -6, -36); f.quadraticCurveTo(10, -38, 14, -32); f.quadraticCurveTo(10, -16, -4, -16); f.quadraticCurveTo(-18, -18, -40, -31); f.closePath(); f.fill(); f.stroke();
    const hw = rex ? 1.35 : 1;
    f.beginPath(); f.moveTo(8, -34); f.quadraticCurveTo(16, -48 * hw + 6, 30 * hw, -44 * hw + 6); f.lineTo(36 * hw, -38 * hw + 6); f.quadraticCurveTo(26, -32, 14, -26); f.closePath(); f.fill(); f.stroke();
    f.fillStyle = '#c98a6a'; f.beginPath(); f.moveTo(14, -28); f.lineTo(34 * hw, -37 * hw + 6 + jaw * 8); f.quadraticCurveTo(22, -24 + jaw * 6, 14, -26); f.closePath(); f.fill(); f.stroke();
    f.fillStyle = '#fffbea'; for (let i = 0; i < 5; i++) { const tx = 18 + i * 3.4 * hw; f.beginPath(); f.moveTo(tx, -34 * hw + 6 + i * 0.6); f.lineTo(tx + 1.2, -31 * hw + 6 + i * 0.6); f.lineTo(tx + 2.4, -34 * hw + 6 + i * 0.6); f.fill(); }
    f.strokeStyle = 'rgba(30,38,15,.55)'; f.lineWidth = 2; for (let i = 0; i < 4; i++) { f.beginPath(); f.moveTo(-28 + i * 9, -33); f.lineTo(-24 + i * 9, -24); f.stroke(); }
    f.fillStyle = '#ffd34a'; f.beginPath(); f.ellipse(22 * hw, -41 * hw + 6, 2.6, 2.2, 0, 0, TAU); f.fill(); f.fillStyle = '#111'; f.fillRect(21.6 * hw, -43 * hw + 6, 0.9, 4);
    f.fillStyle = 'rgba(255,255,255,.35)'; f.beginPath(); f.ellipse(-8, -33, 10, 2.5, -0.1, 0, TAU); f.fill();
    if (rex) { f.strokeStyle = '#2e3a1c'; f.lineWidth = 2.4; f.beginPath(); f.moveTo(8, -24); f.lineTo(13, -20); f.lineTo(15, -22); f.stroke(); }
    else { f.strokeStyle = '#2e3a1c'; f.lineWidth = 2; f.beginPath(); f.moveTo(8, -24); f.lineTo(15, -18); f.lineTo(18, -19); f.stroke(); }
  } else {
    f.strokeStyle = flashOn ? '#ffffff' : '#ece3c9'; f.lineWidth = 3; f.beginPath(); f.moveTo(-42, -30); f.quadraticCurveTo(-18, -38, 10, -32); f.stroke();
    f.lineWidth = 2.2; for (let i = 0; i < 5; i++) { const rx = -16 + i * 5.5; f.beginPath(); f.moveTo(rx, -35); f.quadraticCurveTo(rx + 4, -26, rx + 1, -19); f.stroke(); }
    for (let i = 0; i < 5; i++) { f.beginPath(); f.moveTo(-40 + i * 6, -31); f.lineTo(-40 + i * 6, -35); f.stroke(); }
    const hw = rex ? 1.35 : 1;
    const sg = f.createLinearGradient(0, -50 * hw, 0, -26); sg.addColorStop(0, '#fffaf0'); sg.addColorStop(1, '#bdb293');
    f.fillStyle = sg; f.strokeStyle = '#6a6250'; f.lineWidth = 1.4;
    f.beginPath(); f.moveTo(8, -34); f.quadraticCurveTo(16, -48 * hw + 6, 30 * hw, -44 * hw + 6); f.lineTo(36 * hw, -38 * hw + 6); f.quadraticCurveTo(26, -32, 14, -28); f.closePath(); f.fill(); f.stroke();
    f.beginPath(); f.moveTo(14, -27); f.lineTo(34 * hw, -36 * hw + 6 + jaw * 8); f.lineTo(30 * hw, -33 * hw + 6 + jaw * 8); f.lineTo(14, -24); f.closePath(); f.fill(); f.stroke();
    const ex = 21 * hw, ey = -40 * hw + 6, eg = f.createRadialGradient(ex, ey, 0, ex, ey, 6); eg.addColorStop(0, '#ff4a2a'); eg.addColorStop(0.4, '#7a0d0d'); eg.addColorStop(1, 'rgba(0,0,0,0)');
    f.fillStyle = '#1a1410'; f.beginPath(); f.ellipse(ex, ey, 3.6, 3, 0, 0, TAU); f.fill(); f.fillStyle = eg; f.fillRect(ex - 6, ey - 6, 12, 12);
    f.strokeStyle = '#ece3c9'; f.lineWidth = 2; f.beginPath(); f.moveTo(8, -24); f.lineTo(14, -19); f.stroke();
  }
  f.restore();
}
function drawSpider(f, x, y, s, t, flashOn) {
  f.save(); f.translate(x, y); f.scale(s, s); f.lineCap = 'round'; f.lineJoin = 'round';
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = (-0.9 + i * 0.55) + Math.sin(t * 2 + i * 1.3 + (side > 0 ? 1 : 0)) * 0.12, kx = side * (10 + Math.cos(a) * 9), ky = -6 + Math.sin(a) * 9, ex = side * (17 + i * 1.5), ey = 8 + i * 1.5;
    f.strokeStyle = '#120b08'; f.lineWidth = 3.4; f.beginPath(); f.moveTo(side * 3, -2 + i * 1.4); f.lineTo(kx, ky); f.lineTo(ex, ey); f.stroke();
    f.strokeStyle = '#4a3224'; f.lineWidth = 1.8; f.stroke();
    f.strokeStyle = 'rgba(200,170,140,.5)'; f.lineWidth = 0.6; f.beginPath(); f.moveTo(kx, ky); f.lineTo(kx + side * 2, ky - 2); f.stroke();
  }
  let g = f.createRadialGradient(-2, 2, 1, 0, 6, 12); g.addColorStop(0, flashOn ? '#ffffff' : '#6b4a36'); g.addColorStop(0.55, '#2a1a12'); g.addColorStop(1, '#0c0705');
  f.fillStyle = g; f.strokeStyle = '#050302'; f.lineWidth = 1; f.beginPath(); f.ellipse(0, 7, 10, 9, 0, 0, TAU); f.fill(); f.stroke();
  f.fillStyle = '#c8191f'; f.beginPath(); f.moveTo(-3, 4); f.lineTo(3, 4); f.lineTo(0, 7.5); f.lineTo(3, 11); f.lineTo(-3, 11); f.lineTo(0, 7.5); f.closePath(); f.fill();
  g = f.createRadialGradient(-1, -5, 0.5, 0, -4, 7); g.addColorStop(0, flashOn ? '#ffffff' : '#7a5640'); g.addColorStop(1, '#1a100a');
  f.fillStyle = g; f.beginPath(); f.ellipse(0, -4, 6.5, 5.5, 0, 0, TAU); f.fill(); f.stroke();
  f.fillStyle = '#ff3b2f'; for (const [ex, ey, r2] of [[-2.2, -6.5, 1.3], [2.2, -6.5, 1.3], [-4, -5, 0.8], [4, -5, 0.8]]) { f.beginPath(); f.arc(ex, ey, r2, 0, TAU); f.fill(); }
  f.fillStyle = 'rgba(255,255,255,.7)'; f.beginPath(); f.arc(-2.6, -7, 0.4, 0, TAU); f.arc(1.8, -7, 0.4, 0, TAU); f.fill();
  f.fillStyle = 'rgba(255,255,255,.18)'; f.beginPath(); f.ellipse(-3, 3, 3, 2, -0.5, 0, TAU); f.fill();
  f.restore();
}
function drawGolem(f, x, y, s, t, raise, flashOn, mini) {
  f.save(); f.translate(x, y); f.scale(s, s);
  const stone = (px, py, w, h, r) => { const g = f.createLinearGradient(px, py, px + w, py + h); g.addColorStop(0, flashOn ? '#ffffff' : '#a9a49c'); g.addColorStop(0.5, '#77726b'); g.addColorStop(1, '#45413c'); f.fillStyle = g; f.strokeStyle = '#25221f'; f.lineWidth = 1.6; f.beginPath(); f.roundRect(px, py, w, h, r); f.fill(); f.stroke(); };
  const step = Math.sin(t * 4) * 2;
  stone(-18, -26, 14, 26, 4); stone(4, -26, 14, 26, 4);
  stone(-24, -66, 48, 42, 10);
  const ar = raise ? -1 : 0;
  f.save(); f.translate(-24, -60); f.rotate(0.25 + ar * 2.4); stone(-12, -2, 12, 36, 5); f.restore();
  f.save(); f.translate(24, -60); f.rotate(-0.25 - ar * 2.4); stone(0, -2, 12, 36, 5); f.restore();
  stone(-13, -86 + step * 0.3, 26, 22, 6);
  f.fillStyle = 'rgba(90,170,70,.85)'; for (const [mx, my, mr] of [[-14, -66, 6], [10, -60, 5], [-6, -86, 5], [16, -40, 4]]) { f.beginPath(); f.ellipse(mx, my, mr, mr * 0.6, 0, 0, TAU); f.fill(); }
  f.strokeStyle = '#ff9a2a'; f.lineWidth = 1.6; f.shadowColor = '#ff7a1a'; f.shadowBlur = 8;
  f.beginPath(); f.moveTo(-6, -58); f.lineTo(0, -48); f.lineTo(-4, -38); f.moveTo(8, -52); f.lineTo(12, -44); f.stroke();
  f.fillStyle = mini ? '#ffd24a' : '#ff6a1a'; for (const ex of [-5, 5]) { f.beginPath(); f.arc(ex, -76 + step * 0.3, 2.4, 0, TAU); f.fill(); }
  f.shadowBlur = 0; f.restore();
}
function drawJelly(f, x, y, r, cols, t, flashOn) {
  const [c1, c2, c3] = cols;
  const glow = f.createRadialGradient(x, y - r * 0.2, 0, x, y - r * 0.2, r * 1.8); glow.addColorStop(0, c1 + '66'); glow.addColorStop(1, c1 + '00'); f.fillStyle = glow; f.fillRect(x - r * 1.8, y - r * 2, r * 3.6, r * 3.6);
  f.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const tx = x - r * 0.7 + i * r * 0.28; f.strokeStyle = c2 + 'cc'; f.lineWidth = Math.max(1.5, r * 0.08); f.beginPath(); f.moveTo(tx, y); for (let k = 1; k <= 6; k++) f.lineTo(tx + Math.sin(t * 3 + i + k * 0.8) * r * 0.15, y + k * r * 0.22); f.stroke(); }
  const g = f.createRadialGradient(x - r * 0.3, y - r * 0.6, r * 0.1, x, y - r * 0.2, r * 1.1); g.addColorStop(0, flashOn ? '#ffffff' : c1); g.addColorStop(0.55, c2 + 'dd'); g.addColorStop(1, c3 + 'cc');
  f.fillStyle = g; f.beginPath(); f.moveTo(x - r, y); f.bezierCurveTo(x - r, y - r * 1.3, x + r, y - r * 1.3, x + r, y);
  for (let k = 0; k <= 8; k++) f.lineTo(x + r - k * r / 4, y + Math.sin(k * 1.7 + t * 4) * r * 0.08 + (k % 2) * r * 0.08); f.closePath(); f.fill();
  f.strokeStyle = 'rgba(255,255,255,.5)'; f.lineWidth = Math.max(1, r * 0.05); f.beginPath(); f.arc(x, y - r * 0.15, r * 0.55, Math.PI * 1.1, Math.PI * 1.9); f.stroke();
  f.fillStyle = 'rgba(255,255,255,.75)'; f.beginPath(); f.ellipse(x - r * 0.4, y - r * 0.68, r * 0.18, r * 0.09, -0.5, 0, TAU); f.fill();
}
function drawWormBody(f, pts, r0, flashOn) {
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i], r = r0 * (1 - i / (pts.length + 4) * 0.55);
    const g = f.createRadialGradient(p.x - r * 0.3, p.y - r * 0.4, r * 0.1, p.x, p.y, r); g.addColorStop(0, flashOn ? '#ffffff' : '#f0b2a6'); g.addColorStop(0.6, '#b86a63'); g.addColorStop(1, '#5e2f2c');
    f.fillStyle = g; f.beginPath(); f.arc(p.x, p.y, r, 0, TAU); f.fill();
    f.strokeStyle = 'rgba(70,30,28,.6)'; f.lineWidth = Math.max(1, r * 0.08); f.beginPath(); f.arc(p.x, p.y, r * 0.8, -2.4, -0.7); f.stroke();
  }
  const h = pts[0]; if (!h) return;
  f.fillStyle = '#2a0f0e'; f.beginPath(); f.arc(h.x, h.y, r0 * 0.55, 0, TAU); f.fill();
  f.fillStyle = '#fff6e4'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; f.beginPath(); f.moveTo(h.x + Math.cos(a) * r0 * 0.55, h.y + Math.sin(a) * r0 * 0.55); f.lineTo(h.x + Math.cos(a + 0.15) * r0 * 0.3, h.y + Math.sin(a + 0.15) * r0 * 0.3); f.lineTo(h.x + Math.cos(a + 0.3) * r0 * 0.55, h.y + Math.sin(a + 0.3) * r0 * 0.55); f.fill(); }
}
function drawCritter(f, sl) {
  const fl = sl.flash > 0;
  if (sl.type === 'spider') { f.strokeStyle = 'rgba(235,235,245,.7)'; f.lineWidth = 1; f.beginPath(); f.moveTo(sl.x, sl.top ?? 40); f.lineTo(sl.x, sl.y - 14); f.stroke(); drawSpider(f, sl.x, sl.y - 12, 1, G.t * 3 + sl.ph, fl); return; }
  if (sl.type === 'slime') { drawSlime(f, sl); return; }
  if (sl.type === 'jelly') { drawJelly(f, sl.x, sl.y, 18, JELLY_COL[sl.col], G.t + sl.ph, fl); return; }
  if (sl.type === 'raptor' || sl.type === 'bone') { f.fillStyle = 'rgba(0,0,0,.28)'; f.beginPath(); f.ellipse(sl.x, sl.y, 20, 4, 0, 0, TAU); f.fill(); drawDino(f, sl.x, sl.y, Math.sign(sl.vx) || 1, G.t + sl.ph, sl.type === 'bone', 1, false, Math.max(0, Math.sin(G.t * 5 + sl.ph)) * 0.6, fl); return; }
  if (sl.type === 'rock') { f.fillStyle = 'rgba(0,0,0,.28)'; f.beginPath(); f.ellipse(sl.x, sl.y, 18, 4, 0, 0, TAU); f.fill(); drawGolem(f, sl.x, sl.y, 0.42, G.t + sl.ph, false, fl, true); return; }
  if (sl.type === 'worm') {
    const out = critterOut(sl); if (out <= 0) { if ((sl.wt % 3.6) > 1.5) { f.fillStyle = 'rgba(120,80,50,.8)'; f.beginPath(); f.ellipse(sl.x + (rnd() - .5) * 2, sl.y, 14, 4, 0, 0, TAU); f.fill(); } return; }
    const pts = []; for (let i = 0; i < 6; i++) pts.push({ x: sl.x + Math.sin(G.t * 4 + i * 0.6) * 3 * i * 0.4, y: sl.y - out * (48 - i * 8) });
    f.save(); f.beginPath(); f.rect(sl.x - 40, sl.y - 120, 80, 120); f.clip(); drawWormBody(f, pts, 10, fl); f.restore();
    f.fillStyle = 'rgba(110,70,40,.9)'; f.beginPath(); f.ellipse(sl.x, sl.y, 16, 4, 0, 0, TAU); f.fill();
  }
}

// ---------- boss del sottosuolo
const RARE_UB = ['mother', 'golem', 'worm', 'trex', 'bonerex'];
const UB_HP = { spiderq: 1.1, mother: 1, golem: 1.35, worm: 0.8, jelly: 1, trex: 1.25, bonerex: 1.45 };
function bossBoxes(B) {
  const x = B.x, y = B.y;
  switch (B.kind) {
    case 'golem': return [{ x: x - 42, y: y - 140, w: 84, h: 140, stomp: true }];
    case 'worm': return B.state === 'jump' && B.hy < B.gy + 10 ? [{ x: B.hx - 34, y: B.hy - 34, w: 68, h: 68, stomp: true }] : [];
    case 'jelly': return [{ x: x - 58, y: y - 50, w: 116, h: 90, stomp: true }];
    case 'spiderq': return [{ x: x - 64, y: y - 96, w: 128, h: 96, stomp: true }];
    case 'trex': case 'bonerex': return [{ x: x - 90 + B.face * 22, y: y - 140, w: 180, h: 140, stomp: true }];
    default: { const w = 54 * B.sc + 6, h = 70 * B.sc; return [{ x: x - w, y: y - h, w: 2 * w, h, stomp: true }]; }
  }
}
const UB_AI = {
  slime(L, B, P, dt) {
    const big = B.kind === 'mother';
    if (B.on && B.cd <= 0) { B.cd = big ? 1.3 : 1.6; B.vy = (big ? -560 : -480) - rnd() * 140; B.vx = clamp((P.x - B.x) * 0.9, -230, 230); B.on = false; }
    B.vy += 1500 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.x = clamp(B.x, B.arena + 50, B.gate - 40);
    if (B.y >= B.gy) { if (!B.on) { V.shake = big ? 7 : 3; noise(0.2, 0.25, 300); particle(B.x, B.gy, [[30, 20, 40], [120, 80, 170]], 12, { speed: 160, size: 4 }); } B.y = B.gy; B.vy = 0; B.vx = 0; B.on = true; }
    if (B.shoot <= 0) { B.shoot = big ? 3.2 : 4; for (let i = big ? -1 : 0; i <= (big ? 1 : 0); i++) L.globs.push({ x: B.x, y: B.y - 70 * B.sc, vx: (aimX(P) - B.x) * 0.9 + i * 90, vy: -520 + Math.abs(i) * 60 }); tone(160, 0.3, 'sawtooth', 0.08, -60); }
    if (big && B.spawn <= 0) { B.spawn = 6; if (L.slimes.filter(s => s.alive && s.x > B.arena).length < 3) L.slimes.push(makeCritter('slime', B.x, B.gy)); }
  },
  golem(L, B, P, dt) {
    if (B.state === 'raise') { B.st -= dt; if (B.st <= 0) { B.state = 'walk'; V.shake = 12; noise(0.5, 0.4, 200); tone(60, 0.5, 'sine', 0.3, -20); for (const d of [-1, 1]) L.waves.push({ x: B.x + d * 50, dir: d, life: 2.2 }); particle(B.x, B.gy, [[150, 140, 130], [110, 90, 70]], 24, { speed: 220, size: 6, kind: 'dust', grav: -10 }); } return; }
    B.face = P.x < B.x ? -1 : 1; B.x = clamp(B.x + B.face * 45 * dt, B.arena + 60, B.gate - 60);
    if (B.cd <= 0) { B.cd = 3.4; B.state = 'raise'; B.st = 0.8; }
    if (B.shoot <= 0) { B.shoot = 4.2; L.globs.push({ x: B.x, y: B.y - 150, vx: (aimX(P) - B.x) * 0.9, vy: -560, kind: 'rock' }); }
    if (B.spawn <= 0) { B.spawn = 9; if (L.slimes.filter(s => s.alive && s.x > B.arena).length < 2) L.slimes.push(makeCritter('rock', clamp(B.x + B.face * 60, B.arena + 60, B.gate - 60), B.gy)); }
  },
  worm(L, B, P, dt) {
    if (B.state === 'under' || !B.state) {
      B.state = 'under'; const d = P.x - B.ux; B.ux = clamp(B.ux + Math.sign(d) * Math.min(Math.abs(d), 170 * dt), B.arena + 40, B.gate - 40);
      if (rnd() < dt * 10) particle(B.ux, B.gy, [[140, 100, 60], [100, 70, 40]], 1, { speed: 60, up: 60, size: 3 });
      B.st -= dt; if (B.st <= 0) { B.state = 'tele'; B.st = 0.7; }
    } else if (B.state === 'tele') {
      B.st -= dt; V.shake = Math.max(V.shake, 3); if (rnd() < dt * 30) particle(B.ux + (rnd() - .5) * 40, B.gy, [[140, 100, 60], [100, 70, 40]], 1, { speed: 120, up: 120, size: 4 });
      if (B.st <= 0) { B.state = 'jump'; B.hx = B.ux; B.hy = B.gy + 40; B.hvx = (P.x > B.ux ? 1 : -1) * 150; B.hvy = -1000; B.trail = []; noise(0.4, 0.35, 400); }
    } else {
      B.hvy += 1500 * dt; B.hx = clamp(B.hx + B.hvx * dt, B.arena + 30, B.gate - 30); B.hy += B.hvy * dt;
      B.trail.unshift({ x: B.hx, y: B.hy }); if (B.trail.length > 16) B.trail.pop();
      if (B.hvy > 0 && B.hy > B.gy + 70) { B.state = 'under'; B.st = 1.4 + rnd(); B.ux = B.hx; particle(B.hx, B.gy, [[140, 100, 60], [100, 70, 40]], 20, { speed: 200, size: 5 }); V.shake = 6; }
    }
    B.x = B.state === 'jump' ? B.hx : B.ux;
    if (B.spawn <= 0) { B.spawn = 7; if (L.slimes.filter(s => s.alive && s.x > B.arena).length < 3) L.slimes.push(makeCritter('worm', B.arena + 80 + rnd() * (B.gate - B.arena - 160), B.gy)); }
  },
  spiderq(L, B, P, dt) {
    const hang = PT * 1 + 120;
    if (!B.state || B.state === 'walk') {
      B.state = 'walk'; B.x = clamp(B.x + Math.sign(P.x - B.x) * 130 * dt, B.arena + 90, B.gate - 90); B.y = lerp(B.y, hang, Math.min(1, dt * 4));
      if (B.cd <= 0 && Math.abs(P.x - B.x) < 110) { B.state = 'drop'; B.vy = 0; }
      if (B.shoot <= 0) { B.shoot = 2.6; for (let i = -1; i <= 1; i++) L.globs.push({ x: B.x, y: B.y - 20, vx: (aimX(P, 0.6) - B.x) * 0.9 + i * 110, vy: -260, kind: 'venom', g: 900 }); tone(300, 0.2, 'sawtooth', 0.06, -150); }
    } else if (B.state === 'drop') { B.vy += 1700 * dt; B.y += B.vy * dt; if (B.y >= B.gy) { B.y = B.gy; B.state = 'ground'; B.st = 1.8; V.shake = 9; SND.rock(); } }
    else if (B.state === 'ground') { B.st -= dt; B.x = clamp(B.x + Math.sign(P.x - B.x) * 70 * dt, B.arena + 90, B.gate - 90); if (B.st <= 0) B.state = 'rise'; }
    else if (B.state === 'rise') { B.y -= 280 * dt; if (B.y <= hang) { B.y = hang; B.state = 'walk'; B.cd = 2.4; } }
    if (B.spawn <= 0) { B.spawn = 7; if (L.slimes.filter(sl => sl.alive && sl.x > B.arena).length < 3) { const sp = makeCritter('spider', clamp(B.x + (rnd() - .5) * 300, B.arena + 60, B.gate - 60), PT + 80); sp.top = PT; sp.floor = B.gy; L.slimes.push(sp); } }
  },
  jelly(L, B, P, dt) {
    B.t2 += dt; const cx = (B.arena + B.gate) / 2;
    B.x = cx + Math.sin(B.t2 * 0.55) * ((B.gate - B.arena) / 2 - 100); B.y = B.cy + Math.sin(B.t2 * 1.1) * 60;
    B.col = ['pink', 'green', 'blue'][Math.floor(B.t2 / 4) % 3];
    if (B.shoot <= 0) { B.shoot = 2.6; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + B.t2; L.globs.push({ x: B.x, y: B.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, kind: 'sting', g: 0, life: 2.6, col: B.col }); } tone(500, 0.2, 'sine', 0.08, 300); }
    if (B.spawn <= 0) { B.spawn = 6; if (L.slimes.filter(s => s.alive && s.x > B.arena).length < 4) { const j = makeCritter('jelly', B.x, B.y); j.by = B.y + 40; L.slimes.push(j); } }
  },
  rex(L, B, P, dt) {
    const bone = B.kind === 'bonerex'; B.chargeCD -= dt; B.jaw = Math.max(0, B.jaw - dt * 3);
    if (B.state === 'walk') {
      if ((B.away = (B.away || 0) - dt) <= 0) B.face = P.x < B.x ? -1 : 1;
      const nx = clamp(B.x + B.face * 70 * dt, B.arena + 110, B.gate - 110); if (nx === B.x && B.away > 0) B.face = -B.face; B.x = nx; B.stepT = (B.stepT || 0) + dt; if (B.stepT > 0.45) { B.stepT = 0; V.shake = Math.max(V.shake, 2); }
      if (Math.abs(P.x - B.x) < 190 && B.cd <= 0 && Math.sign(P.x - B.x) === B.face) { B.state = 'bite'; B.st = 0.6; B.cd = 1.3; B.bit = false; }
      else if (B.chargeCD <= 0) { B.state = 'roar'; B.st = 0.9; B.chargeCD = 6; tone(90, 0.8, 'sawtooth', 0.18, -40); noise(0.8, 0.25, 500); }
    } else if (B.state === 'bite') {
      B.st -= dt; B.jaw = 1;
      if (B.st < 0.3 && !B.bit) { B.bit = true; const hx = B.x + B.face * 95; if (Math.abs(P.x - hx) < 70 && P.y > B.y - 170 && P.y - 44 < B.y - 50 && H.inv <= 0) { hurtHero(1 + Math.floor(Math.max(0, G.wave) / 3), true); if (!G.plat) return; P.vx = B.face * 360; P.vy = -380; } }
      if (B.st <= 0) B.state = 'walk';
    } else if (B.state === 'roar') { B.st -= dt; B.jaw = 1; V.shake = Math.max(V.shake, 5); if (B.st <= 0) B.state = 'charge'; }
    else if (B.state === 'charge') { B.x += B.face * 380 * dt; B.stepT = (B.stepT || 0) + dt; if (B.stepT > 0.2) { B.stepT = 0; V.shake = Math.max(V.shake, 4); } if (B.x < B.arena + 110 || B.x > B.gate - 110) { B.x = clamp(B.x, B.arena + 110, B.gate - 110); B.state = 'stun'; B.st = 0.7; B.face = -B.face; B.away = 1.6; V.shake = 12; noise(0.4, 0.4, 300); } }
    else if (B.state === 'stun') { B.st -= dt; if (B.st <= 0) B.state = 'walk'; }
    if (bone && B.shoot <= 0) { B.shoot = 3.5; L.globs.push({ x: B.x + B.face * 80, y: B.y - 160, vx: (aimX(P) - B.x) * 0.8, vy: -520, kind: 'bone' }); }
    if (B.spawn <= 0) { B.spawn = 8; if (L.slimes.filter(s => s.alive && s.x > B.arena).length < 2) L.slimes.push(makeCritter(bone ? 'bone' : 'raptor', clamp(B.x - B.face * 90, B.arena + 60, B.gate - 60), B.gy)); }
  },
};
UB_AI.mother = UB_AI.mini = UB_AI.slime; UB_AI.trex = UB_AI.bonerex = UB_AI.rex;
const ubName = B => t(B.kind === 'mini' ? 'ubossName2' : 'bn_' + B.kind);
function hitUBoss(L, n) {
  const B = L.boss; if (!B || !B.alive) return;
  B.hp -= n * firePow(); B.flash = 0.12; SND.hit();
  if (B.hp <= 0) {
    const rare = B.kind !== 'mini';
    B.alive = false; SND.boom(); V.shake = rare ? 16 : 9;
    const bx = B.kind === 'worm' ? (B.hx ?? B.x) : B.x, by = B.kind === 'worm' ? Math.min(B.hy ?? B.gy, B.gy) : B.y - 40;
    particle(bx, by, B.kind === 'bonerex' ? [[240, 232, 210], [200, 190, 170], [255, 80, 50]] : B.kind === 'golem' ? [[150, 140, 130], [90, 170, 70], [255, 140, 40]] : [[20, 15, 25], [110, 70, 170], [255, 90, 60], [255, 230, 120]], rare ? 70 : 30, { speed: 280, size: 6 });
    for (const sl of L.slimes) if (sl.alive && sl.x > B.arena) killSlime(sl);
    L.globs = []; L.waves = [];
    H.hp = Math.min(H.maxHp, H.hp + 3); setTimeout(() => toast(t('heal3')), 600); particle(L.P.x, L.P.y - 30, [[255, 90, 110], [255, 200, 210]], 16, { speed: 120, kind: 'star', size: 4 });
    if (rare) { G.ubCount = (G.ubCount || 0) + 1; G.stats.bosses++; L.items.push({ ...rollSpirit(), x: clamp(bx, B.arena + 40, B.gate - 40), y: B.gy - 50, ph: 0 }); toast(t('ubDown', ubName(B)), 'power mythic'); flash('radial-gradient(circle,#fff 0,#ffe06088 55%,#0000 100%)', 0.9); }
    else { toast(t('ubossDown2'), 'power'); L.items.push({ ...rollItem(0.35), x: clamp(bx, B.arena + 40, B.gate - 40), y: B.gy - 50, ph: 0 }); }
  }
}
// ---------- IA dei boss sotterranei: impara da tutti gli scontri della partita
let UAI = { lead: 0, acc: 0.25, samples: [], sampleT: 0, exp: 0, train: 0, dist: 300, stomps: 0, seeds: 0, flags: {} };
const aimX = (P, T = 0.8) => P.x + P.vx * T * UAI.lead;
function learnUBoss(L, B, P, dt) {
  UAI.sampleT += dt;
  if (UAI.sampleT > 0.25) { UAI.sampleT = 0; UAI.samples.push({ t: L.t, x: P.x, vx: P.vx }); UAI.dist = lerp(UAI.dist, Math.abs(P.x - B.x), 0.03); }
  while (UAI.samples.length && UAI.samples[0].t < L.t - 0.8) {
    const sm = UAI.samples.shift(), T = L.t - sm.t, v = sm.vx * T;
    if (Math.abs(v) > 15) { const e = P.x - (sm.x + v * UAI.lead); UAI.lead = clamp(UAI.lead + 0.15 * e / v, 0, 1.3); }
    UAI.acc = lerp(UAI.acc, 1 - Math.min(1, Math.abs(P.x - (sm.x + v * UAI.lead)) / 90), 0.05); UAI.exp++;
  }
  UAI.train = 1 - Math.exp(-UAI.exp / 160);
  const F = UAI.flags;
  if (!F.lead && UAI.train > 0.3 && UAI.lead > 0.45) { F.lead = 1; toast(t('uaiLead'), 'ai'); }
  if (!F.far && !F.close && UAI.train > 0.25) { if (UAI.dist > 300) { F.far = 1; toast(t('uaiFar'), 'ai'); } else if (UAI.dist < 170) { F.close = 1; toast(t('uaiClose'), 'ai'); } }
  if (!F.guard && UAI.stomps >= 5 && UAI.stomps > UAI.seeds * 0.15) { F.guard = 1; toast(t('uaiGuard'), 'ai'); }
  if (!F.parry && UAI.seeds >= 30) { F.parry = 1; toast(t('uaiParry'), 'ai'); }
  // abilità imparate
  if (F.far) B.shoot -= dt * 0.6;
  if (F.close) B.cd -= dt * 0.5;
  if (F.guard) { B.guardT = (B.guardT ?? 4) - dt; if (B.guardT <= 0) { if (B.guard > 0) { B.guard = 0; B.guardT = 3.5 + rnd() * 2; } else { B.guard = 1; B.guardT = 1.8; tone(700, 0.25, 'square', 0.05, 300); } } }
}
function updateUBoss(L, dt) {
  const B = L.boss, P = L.P; B.flash -= dt;
  if (B.alive && !B.active && P.x > B.arena) { B.active = true; toast(B.kind === 'mini' ? t('ubossIn2') : t('ubIn', ubName(B)), 'boss'); SND.boss(); V.shake = B.kind === 'mini' ? 5 : 10; }
  if (B.alive && B.active) {
    B.cd -= dt; B.shoot -= dt; B.spawn -= dt; if (B.kind !== 'rex' && B.kind !== 'trex' && B.kind !== 'bonerex' && B.kind !== 'golem') B.face = P.x < B.x ? -1 : 1;
    if (P.x < B.arena + 14) { P.x = B.arena + 14; if (P.vx < 0) P.vx = 0; }
    UB_AI[B.kind](L, B, P, dt); if (!G.plat || !B.alive) return;
    for (const bx of bossBoxes(B)) {
      if (P.x + 12 > bx.x && P.x - 12 < bx.x + bx.w && P.y > bx.y && P.y - 44 < bx.y + bx.h) {
        if (bx.stomp && P.g === 1 && P.vy > 60 && P.y < bx.y + 26 && B.guard > 0) { if (H.inv <= 0) { hurtHero(1, true); if (!G.plat) return; } P.vy = -560; P.vx = (P.x < B.x ? -1 : 1) * 300; }
        else if (bx.stomp && P.g === 1 && P.vy > 60 && P.y < bx.y + 26) { hitUBoss(L, 4 + H.dmg * 2); P.vy = -640; UAI.stomps++; }
        else if (H.inv <= 0) { if (B.kind === 'spiderq') poisonHero(); if (B.kind === 'jelly') zapHero(); hurtHero(1 + Math.floor(Math.max(0, G.wave) / 3), true); if (!G.plat) return; P.vx = (P.x < bx.x + bx.w / 2 ? -1 : 1) * 320; P.vy = -360; }
      }
      for (const sd of L.seeds) if (sd.life > 0 && sd.x > bx.x && sd.x < bx.x + bx.w && sd.y > bx.y && sd.y < bx.y + bx.h) { UAI.seeds++; if (UAI.flags.parry && rnd() < Math.min(0.3, 0.1 + UAI.train * 0.25)) { sd.life = 0; particle(sd.x, sd.y, [[255, 240, 150], [255, 255, 255]], 6, { speed: 140, kind: 'star', size: 3 }); tone(1200, 0.06, 'square', 0.04, -400); continue; } hitUBoss(L, H.dmg); sd.life = 0; particle(sd.x, sd.y, [[210, 150, 70], [255, 240, 200]], 5, { speed: 90 }); }
    }
  }
  for (const w of L.waves) { w.life -= dt; w.x += w.dir * 330 * dt; if (P.on && P.g === 1 && Math.abs(P.x - w.x) < 22 && P.y > B.gy - 10 && H.inv <= 0) { hurtHero(1, true); if (!G.plat) return; P.vy = -420; } if (w.x < B.arena - 40 || w.x > B.gate + 40) w.life = 0; }
  L.waves = L.waves.filter(w => w.life > 0);
  for (const gl of L.globs) {
    gl.vy += (gl.g ?? 1300) * dt; gl.x += gl.vx * dt; gl.y += gl.vy * dt; gl.rot = (gl.rot || 0) + dt * 10;
    if (gl.life !== undefined && (gl.life -= dt) <= 0) gl.dead = true;
    if (Math.abs(gl.x - P.x) < 18 && gl.y > P.y - 46 && gl.y < P.y) { gl.dead = true; if (gl.kind === 'venom') { if (H.inv <= 0) poisonHero(); } else { if (gl.kind === 'sting' && H.inv <= 0) zapHero(); hurtHero(1, true); if (!G.plat) return; } }
    if (platSolidAt(L, gl.x, gl.y) || gl.y > PLH * PT) { gl.dead = true; particle(gl.x, gl.y, gl.kind === 'rock' ? [[140, 135, 130], [100, 95, 90]] : gl.kind === 'bone' ? [[240, 232, 210]] : [[20, 15, 25], [90, 60, 140]], 8, { speed: 100, size: 3 }); }
  }
  L.globs = L.globs.filter(g2 => !g2.dead);
}
function drawUBoss(f, L) {
  const B = L.boss;
  for (const gl of L.globs) {
    if (gl.kind === 'rock') { f.save(); f.translate(gl.x, gl.y); f.rotate(gl.rot); f.drawImage(SPR.rocks[0], -14, -13, 28, 26); f.restore(); }
    else if (gl.kind === 'bone') { f.save(); f.translate(gl.x, gl.y); f.rotate(gl.rot); f.strokeStyle = '#ece3c9'; f.lineWidth = 5; f.lineCap = 'round'; f.beginPath(); f.moveTo(-12, 0); f.lineTo(12, 0); f.stroke(); f.fillStyle = '#ece3c9'; for (const ex of [-12, 12]) for (const ey of [-3, 3]) { f.beginPath(); f.arc(ex, ey, 3.5, 0, TAU); f.fill(); } f.restore(); }
    else if (gl.kind === 'venom') { const g = f.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, 9); g.addColorStop(0, '#eaffc0'); g.addColorStop(0.45, '#6fd23a'); g.addColorStop(1, 'rgba(40,120,30,0)'); f.fillStyle = g; f.fillRect(gl.x - 9, gl.y - 9, 18, 18); }
    else if (gl.kind === 'sting') { const c = JELLY_COL[gl.col]; const g = f.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, 10); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, c[1]); g.addColorStop(1, c[1] + '00'); f.fillStyle = g; f.fillRect(gl.x - 10, gl.y - 10, 20, 20); }
    else { const g = f.createRadialGradient(gl.x - 2, gl.y - 2, 1, gl.x, gl.y, 9); g.addColorStop(0, '#8a76b8'); g.addColorStop(0.4, '#1a1224'); g.addColorStop(1, '#050308'); f.fillStyle = g; f.beginPath(); f.arc(gl.x, gl.y, 8, 0, TAU); f.fill(); }
  }
  for (const w of L.waves) { for (let k = 0; k < 3; k++) { f.fillStyle = `rgba(150,120,90,${0.5 - k * 0.15})`; f.beginPath(); f.ellipse(w.x - w.dir * k * 14, B.gy - 8 - k * 4, 16 - k * 3, 12 - k * 2, 0, 0, TAU); f.fill(); } }
  if (!B.alive) return;
  const fl = B.flash > 0;
  if (B.kind === 'mini' || B.kind === 'mother') drawUBossBody(f, B, B.x, B.y);
  else if (B.kind === 'golem') { f.fillStyle = 'rgba(0,0,0,.35)'; f.beginPath(); f.ellipse(B.x, B.y, 56, 9, 0, 0, TAU); f.fill(); drawGolem(f, B.x, B.y, 1.62, B.state === 'walk' ? G.t : 0, B.state === 'raise', fl, false); }
  else if (B.kind === 'jelly') drawJelly(f, B.x, B.y, 60, JELLY_COL[B.col || 'pink'], G.t, fl);
  else if (B.kind === 'spiderq') { f.strokeStyle = 'rgba(235,235,245,.75)'; f.lineWidth = 2; f.beginPath(); f.moveTo(B.x, PT); f.lineTo(B.x, B.y - 60); f.stroke(); if (B.state === 'ground') { f.fillStyle = 'rgba(0,0,0,.35)'; f.beginPath(); f.ellipse(B.x, B.gy, 70, 9, 0, 0, TAU); f.fill(); } drawSpider(f, B.x, B.y - 64, 4.2, B.state === 'walk' || B.state === 'ground' ? G.t * 5 : G.t, fl); }
  else if (B.kind === 'worm') {
    if (B.state === 'jump' && B.trail?.length) { f.save(); f.beginPath(); f.rect(B.arena - 60, 0, B.gate - B.arena + 120, B.gy + 6); f.clip(); drawWormBody(f, B.trail, 34, fl); f.restore(); }
    const ux = B.state === 'jump' ? B.hx : B.ux; f.fillStyle = 'rgba(110,70,40,.9)'; f.beginPath(); f.ellipse(ux + (B.state === 'tele' ? (rnd() - .5) * 6 : 0), B.gy, B.state === 'tele' ? 46 : 30, B.state === 'tele' ? 12 : 7, 0, 0, TAU); f.fill();
  } else { f.fillStyle = 'rgba(0,0,0,.35)'; f.beginPath(); f.ellipse(B.x, B.y, 110, 12, 0, 0, TAU); f.fill(); drawDino(f, B.x, B.y, B.face, B.state === 'walk' || B.state === 'charge' ? G.t * (B.state === 'charge' ? 1.8 : 0.7) : 0, B.kind === 'bonerex', 3.0, true, B.jaw || 0, fl); if (B.state === 'stun') { f.fillStyle = '#ffe27a'; for (let k = 0; k < 3; k++) { const a = G.t * 4 + k * 2.1; f.beginPath(); f.arc(B.x + B.face * 100 + Math.cos(a) * 26, B.y - 145 + Math.sin(a) * 8, 5, 0, TAU); f.fill(); } } }
  if (B.guard > 0) for (const bx of bossBoxes(B)) { f.fillStyle = '#d0201a'; f.strokeStyle = INK; f.lineWidth = 2; const n = Math.max(3, Math.round(bx.w / 22)); for (let i = 0; i < n; i++) { const x0 = bx.x + i * bx.w / n; f.beginPath(); f.moveTo(x0, bx.y + 4); f.lineTo(x0 + bx.w / n / 2, bx.y - 20 - Math.sin(G.t * 20 + i) * 3); f.lineTo(x0 + bx.w / n, bx.y + 4); f.closePath(); f.fill(); f.stroke(); } }
  f.lineCap = 'round';
  for (const gx0 of B.active ? [B.gate, B.arena - PT] : [B.gate]) for (let i = 0; i < 5; i++) { const gx = gx0 + 6 + i * 7; for (const [lw, col] of [[8, INK], [5, '#7a4a26']]) { f.strokeStyle = col; f.lineWidth = lw; f.beginPath(); f.moveTo(gx, PT); f.bezierCurveTo(gx + 8, PT * 4, gx - 8, PT * 7, gx + (i % 2 ? 4 : -4), (PLH - 3) * PT); f.stroke(); } }
}

function drawPipe(f, pi, t0) {
  const g = f.createLinearGradient(pi.x - 12, 0, pi.x + 12, 0); g.addColorStop(0, '#454b53'); g.addColorStop(0.32, '#eef2f5'); g.addColorStop(0.55, '#9aa2ab'); g.addColorStop(1, '#30353b');
  f.fillStyle = g; f.fillRect(pi.x - 12, pi.top, 24, pi.bot - pi.top);
  for (let y = pi.top + 20; y < pi.bot; y += 46) { f.fillRect(pi.x - 15, y, 30, 7); f.fillStyle = 'rgba(0,0,0,.35)'; f.fillRect(pi.x - 15, y + 6, 30, 2); f.fillStyle = g; }
  f.fillRect(pi.x - 16, pi.bot - 10, 32, 12);
  const dy = (t0 * 90) % 60; f.fillStyle = '#1a0f22'; f.beginPath(); f.ellipse(pi.x, pi.bot + 4 + dy, 3, 5, 0, 0, TAU); f.fill();
}
function renderPlat(dt) {
  const L = G.plat, P = L.P, S = V.S * V.dpr, lh = PLH * PT;
  const tc = clamp(P.x - V.w * 0.4, 0, Math.max(0, L.LW * PT - V.w));
  const tyy = V.h >= lh ? (lh - V.h) / 2 : clamp(P.y - V.h * 0.6, 0, lh - V.h);
  if (!isFinite(L.cam) || L.t < 0.05) { L.cam = tc; L.camY = tyy; }
  L.cam = lerp(L.cam, tc, Math.min(1, dt * 8)); L.camY = lerp(L.camY, tyy, Math.min(1, dt * 8));
  V.shake = Math.max(0, V.shake - dt * 30);
  const cx = L.cam + (rnd() - .5) * V.shake, cy = L.camY + (rnd() - .5) * V.shake;
  const b = bctx; b.setTransform(1, 0, 0, 1, 0, 0); b.fillStyle = '#1c120b'; b.fillRect(0, 0, bgC.width, bgC.height);
  b.setTransform(S, 0, 0, S, 0, 0);
  const ph = Math.max(V.h, lh) * 1.05, off = -((cx * 0.4) % 1024);
  for (let x = off - 1024; x < V.w + 1024; x += 1024) b.drawImage(platBg, x, -cy * 0.3 - (ph - V.h) * 0.1, 1024, ph);
  if (THEME_TINT[L.theme]) { b.fillStyle = THEME_TINT[L.theme]; b.fillRect(0, 0, V.w, V.h); }
  b.setTransform(S, 0, 0, S, -cx * S, -cy * S);
  const x0 = Math.max(0, cx | 0), w = Math.min(L.img.width - x0, V.w + 2);
  if (w > 0) b.drawImage(L.img, x0, 0, w, lh, x0, 0, w, lh);
  const f = fctx; f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fgC.width, fgC.height);
  f.setTransform(S, 0, 0, S, -cx * S, -cy * S);
  const vis = x => x > cx - 80 && x < cx + V.w + 80;
  const tx0 = Math.max(0, (cx / PT | 0) - 1), tx1 = Math.min(L.LW - 1, ((cx + V.w) / PT | 0) + 1);
  // pedane fragili
  for (let y = 0; y < PLH; y++) for (let x = tx0; x <= tx1; x++) {
    const idx = y * L.LW + x; if (L.solid[idx] !== 5) continue;
    const fr = L.frag[idx]; if (fr?.broken) continue;
    const X = x * PT + (fr ? (rnd() - .5) * 3 : 0), Y = y * PT;
    f.fillStyle = '#a7743e'; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.roundRect(X + 1, Y + 1, PT - 2, 16, 4); f.fill(); f.stroke();
    f.strokeStyle = 'rgba(60,30,10,.8)'; f.lineWidth = 1.3; f.beginPath(); f.moveTo(X + 10, Y + 3); f.lineTo(X + 16, Y + 10); f.lineTo(X + 13, Y + 16); f.moveTo(X + 27, Y + 2); f.lineTo(X + 24, Y + 9); f.stroke();
  }
  for (const pi of L.pipes) {
    if (pi.e.dead || !vis(pi.x)) continue;
    drawPipe(f, pi, L.t);
    f.fillStyle = '#0d1a22cc'; f.fillRect(pi.x - 22, pi.bot + 16, 44, 6); f.fillStyle = '#2ee6ff'; f.fillRect(pi.x - 21, pi.bot + 17, 42 * Math.max(0, pi.e.hp / pi.e.maxHp), 4);
  }
  for (const cr of L.flips) if (vis(cr.x)) {
    const gg = f.createRadialGradient(cr.x, cr.y, 0, cr.x, cr.y, 30); gg.addColorStop(0, 'rgba(220,180,255,.9)'); gg.addColorStop(1, 'rgba(160,90,255,0)'); f.fillStyle = gg; f.fillRect(cr.x - 30, cr.y - 30, 60, 60);
    f.save(); f.translate(cr.x, cr.y + Math.sin(L.t * 3) * 3); f.fillStyle = '#c9a2ff'; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.moveTo(0, -16); f.lineTo(10, 0); f.lineTo(0, 16); f.lineTo(-10, 0); f.closePath(); f.fill(); f.stroke();
    f.fillStyle = '#fff'; f.font = 'bold 14px sans-serif'; f.textAlign = 'center'; f.fillText(cr.dir < 0 ? '⇅' : '⇅', 0, 5); f.restore(); f.textAlign = 'left';
  }
  for (const sp of L.spores) if (!sp.got && vis(sp.x)) {
    const y = sp.y + Math.sin(L.t * 3 + sp.ph) * 3, gg = f.createRadialGradient(sp.x, y, 0, sp.x, y, 13); gg.addColorStop(0, 'rgba(255,245,150,.9)'); gg.addColorStop(1, 'rgba(160,255,140,0)');
    f.fillStyle = gg; f.fillRect(sp.x - 13, y - 13, 26, 26); f.drawImage(SPR.seed, sp.x - 6, y - 6, 12, 12);
  }
  for (const it of L.items) if (!it.got && vis(it.x)) {
    const y = it.y + Math.sin(L.t * 3 + it.ph) * 4;
    f.globalAlpha = 0.4 + 0.25 * Math.sin(L.t * 5 + it.ph); f.fillStyle = RCOL[it.rar]; f.beginPath(); f.arc(it.x, y, 24, 0, TAU); f.fill(); f.globalAlpha = 1;
    if (it.type.startsWith('sp_')) drawSpiritIcon(f, it.x, y - 4, it.type, 1.3); else f.drawImage(SPR.items[it.type], it.x - 18, y - 18, 36, 36);
  }
  const sh = L.shrine;
  if (vis(sh.x)) {
    const gg = f.createRadialGradient(sh.x, sh.y - 60, 4, sh.x, sh.y - 60, 90); gg.addColorStop(0, 'rgba(255,250,200,.85)'); gg.addColorStop(1, 'rgba(160,255,170,0)'); f.fillStyle = gg; f.fillRect(sh.x - 90, sh.y - 150, 180, 180);
    f.lineCap = 'round';
    for (const [lw, col] of [[16, INK], [12, '#8a5a30']]) { f.strokeStyle = col; f.lineWidth = lw; f.beginPath(); f.moveTo(sh.x - 44, sh.y); f.bezierCurveTo(sh.x - 60, sh.y - 90, sh.x - 10, sh.y - 140, sh.x, sh.y - 120); f.moveTo(sh.x + 44, sh.y); f.bezierCurveTo(sh.x + 60, sh.y - 90, sh.x + 10, sh.y - 140, sh.x, sh.y - 120); f.stroke(); }
    f.fillStyle = '#6cc64a'; f.strokeStyle = INK; f.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, lx = sh.x + Math.cos(a + Math.PI) * 46, ly = sh.y - 70 - Math.sin(a) * 55; f.beginPath(); f.ellipse(lx, ly, 7, 4, a, 0, TAU); f.fill(); f.stroke(); }
    if (!sh.got) { const y = sh.y - 62 + Math.sin(L.t * 2.5) * 6; f.globalAlpha = 0.5; f.fillStyle = RCOL[sh.it.rar]; f.beginPath(); f.arc(sh.x, y, 28, 0, TAU); f.fill(); f.globalAlpha = 1; f.drawImage(SPR.items[sh.it.type], sh.x - 22, y - 22, 44, 44); }
  }
  if (L.mole && vis(L.mole.x)) f.drawImage(SPR.mole, L.mole.x - 30, L.mole.y - 56 + Math.sin(L.t * 2) * 2, 60, 60);
  if (L.merchant && vis(L.merchant.x)) {
    const M = L.merchant, bob = Math.sin(L.t * 2) * 2;
    const gg = f.createRadialGradient(M.x, M.y - 40, 4, M.x, M.y - 40, 70); gg.addColorStop(0, 'rgba(255,220,130,.5)'); gg.addColorStop(1, 'rgba(255,220,130,0)'); f.fillStyle = gg; f.fillRect(M.x - 70, M.y - 110, 140, 140);
    f.fillStyle = '#b07a3e'; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.ellipse(M.x + 24, M.y - 22 + bob, 15, 17, 0.2, 0, TAU); f.fill(); f.stroke();
    f.beginPath(); f.moveTo(M.x + 14, M.y - 38 + bob); f.quadraticCurveTo(M.x + 24, M.y - 46 + bob, M.x + 34, M.y - 37 + bob); f.stroke();
    f.drawImage(SPR.mole, M.x - 32, M.y - 60 + bob, 64, 64);
    f.fillStyle = '#7a4a26'; f.beginPath(); f.moveTo(M.x - 20, M.y - 50 + bob); f.lineTo(M.x + 20, M.y - 50 + bob); f.lineTo(M.x + 12, M.y - 58 + bob); f.lineTo(M.x - 12, M.y - 58 + bob); f.closePath(); f.fill(); f.stroke();
    f.fillStyle = '#fff8e0'; f.beginPath(); f.roundRect(M.x - 20, M.y - 92 + bob, 40, 22, 6); f.fill(); f.stroke(); f.drawImage(SPR.seed, M.x - 16, M.y - 89 + bob, 16, 16); f.fillStyle = INK; f.font = 'bold 13px sans-serif'; f.fillText('?', M.x + 4, M.y - 76 + bob);
  }
  for (const sg of L.stalag) if (vis(sg.x)) { const g = f.createLinearGradient(sg.x - 14, 0, sg.x + 14, 0); g.addColorStop(0, '#5d5248'); g.addColorStop(0.45, '#b4a896'); g.addColorStop(1, '#4a4038'); f.fillStyle = g; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.moveTo(sg.x - 14, sg.y + 1); f.quadraticCurveTo(sg.x - 5, sg.y - 12, sg.x, sg.y - 31); f.quadraticCurveTo(sg.x + 5, sg.y - 12, sg.x + 14, sg.y + 1); f.closePath(); f.fill(); f.stroke(); f.strokeStyle = 'rgba(255,255,255,.35)'; f.lineWidth = 1.2; f.beginPath(); f.moveTo(sg.x - 3, sg.y - 6); f.lineTo(sg.x - 1, sg.y - 22); f.stroke(); }
  for (const st of L.stalac) if (st.st !== 'gone' && vis(st.x)) { const sx = st.x + (st.st === 'shake' ? (rnd() - .5) * 4 : 0), ty = st.y, by2 = ty - 34; const g = f.createLinearGradient(sx - 12, 0, sx + 12, 0); g.addColorStop(0, '#5d5248'); g.addColorStop(0.45, '#c2b6a2'); g.addColorStop(1, '#4a4038'); f.fillStyle = g; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.moveTo(sx - 12, by2); f.quadraticCurveTo(sx - 4, by2 + 12, sx, ty); f.quadraticCurveTo(sx + 4, by2 + 12, sx + 12, by2); f.closePath(); f.fill(); f.stroke(); if (rnd() < 0.01 && st.st === 'idle') particle(sx, ty, [[170, 210, 240]], 1, { speed: 5, size: 2 }); }
  for (const v of L.vents) if (vis(v.x)) { const gy = (PLH - L.ground[v.k]) * PT; f.fillStyle = '#6b5a4a'; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.moveTo(v.x - 22, gy + 1); f.quadraticCurveTo(v.x - 14, gy - 14, v.x - 6, gy - 12); f.lineTo(v.x + 6, gy - 12); f.quadraticCurveTo(v.x + 14, gy - 14, v.x + 22, gy + 1); f.closePath(); f.fill(); f.stroke(); f.fillStyle = v.on > 0 ? '#fff6e0' : v.t < 1 ? '#ff9a5a' : '#2a1d16'; f.beginPath(); f.ellipse(v.x, gy - 12, 6, 2.5, 0, 0, TAU); f.fill(); if (v.on > 0) { const gg = f.createLinearGradient(0, gy - 160, 0, gy); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(255,255,255,.85)'); f.fillStyle = gg; f.fillRect(v.x - 16, gy - 160, 32, 148); } }
  for (const a of L.antid) if (!a.got && vis(a.x)) { const ay = a.y + Math.sin(L.t * 3) * 4; const gl2 = f.createRadialGradient(a.x, ay, 0, a.x, ay, 24); gl2.addColorStop(0, 'rgba(150,255,150,.55)'); gl2.addColorStop(1, 'rgba(150,255,150,0)'); f.fillStyle = gl2; f.fillRect(a.x - 24, ay - 24, 48, 48); f.fillStyle = 'rgba(235,250,255,.9)'; f.strokeStyle = INK; f.lineWidth = 2; f.beginPath(); f.moveTo(a.x - 3, ay - 12); f.lineTo(a.x + 3, ay - 12); f.lineTo(a.x + 3, ay - 5); f.quadraticCurveTo(a.x + 10, ay, a.x + 9, ay + 6); f.quadraticCurveTo(a.x, ay + 11, a.x - 9, ay + 6); f.quadraticCurveTo(a.x - 10, ay, a.x - 3, ay - 5); f.closePath(); f.fill(); f.stroke(); f.fillStyle = '#4fd65a'; f.beginPath(); f.moveTo(a.x - 8, ay + 2); f.quadraticCurveTo(a.x, ay + 10, a.x + 8, ay + 2); f.quadraticCurveTo(a.x, ay + 4, a.x - 8, ay + 2); f.fill(); f.fillStyle = '#a0643a'; f.fillRect(a.x - 3.5, ay - 16, 7, 5); }
  for (const fi of L.fish) if (vis(fi.x)) {
    f.save(); f.translate(fi.x, fi.y); const ang = fi.air ? Math.atan2(fi.vy, fi.vx * 0.8) : 0; f.rotate(fi.vx < 0 && !fi.air ? Math.PI : ang); if (fi.vx < 0 && fi.air) f.scale(1, -1);
    const sw = Math.sin(L.t * 12 + fi.ph) * 2;
    f.fillStyle = rgba(fi.col, 1); f.strokeStyle = INK; f.lineWidth = 1.5;
    f.beginPath(); f.moveTo(-9, 0); f.lineTo(-17, -6 + sw); f.lineTo(-16, 6 + sw); f.closePath(); f.fill(); f.stroke();
    const g = f.createLinearGradient(0, -6, 0, 6); g.addColorStop(0, rgba(fi.col.map(v => v * 0.75), 1)); g.addColorStop(0.5, rgba(fi.col, 1)); g.addColorStop(1, '#fff8ea'); f.fillStyle = g;
    f.beginPath(); f.ellipse(0, 0, 11, 6, 0, 0, TAU); f.fill(); f.stroke();
    f.fillStyle = '#fff'; f.beginPath(); f.arc(6, -1.5, 2.2, 0, TAU); f.fill(); f.fillStyle = INK; f.beginPath(); f.arc(6.6, -1.5, 1.2, 0, TAU); f.fill();
    f.strokeStyle = rgba(fi.col.map(v => v * 0.6), 1); f.lineWidth = 1; f.beginPath(); f.moveTo(-1, -5); f.quadraticCurveTo(1, 0, -1, 5); f.stroke();
    f.restore();
  }
  for (const sl of L.slimes) if (sl.alive && vis(sl.x)) drawCritter(f, sl);
  drawUBoss(f, L);
  const hh = 44;
  if (P.on) { f.fillStyle = 'rgba(0,0,0,.3)'; f.beginPath(); f.ellipse(P.x, P.g === 1 ? P.y : P.y - hh, 16, 4, 0, 0, TAU); f.fill(); }
  if (P.g === 1 && !P.wall) drawSpirits(f, P.x, P.y, -1);
  if (P.wall) { f.save(); f.translate(P.x, P.y - 22); f.rotate(-P.wall * Math.PI / 2); drawHeroAt(f, 0, 12, P.wall * (P.vy <= 0 ? 1 : -1), Math.abs(P.vy) > 20, Math.floor(G.t * 7) % 3, false); f.restore(); }
  else if (P.g === 1) drawHeroAt(f, P.x, P.y, P.face, Math.abs(P.vx) > 20 && P.on, Math.floor(G.t * 7) % 3, !P.on);
  else { f.save(); f.translate(P.x, P.y - hh); f.scale(1, -1); drawHeroAt(f, 0, -2, P.face, Math.abs(P.vx) > 20 && P.on, Math.floor(G.t * 7) % 3, !P.on); f.restore(); }
  drawSpirits(f, P.x, P.y, P.g === 1 && !P.wall ? 1 : 0);
  for (const sd of L.seeds) { f.save(); f.translate(sd.x, sd.y); f.rotate(sd.rot); f.drawImage(SPR.seed, -8, -8, 16, 16); f.restore(); }
  for (const p of G.parts) {
    if (!p.under) continue;
    f.globalAlpha = clamp(p.life / p.max, 0, 1); f.fillStyle = rgba(p.col, 0.9);
    if (p.kind === 'star' || p.kind === 'petal' || p.kind === 'leaf') { f.save(); f.translate(p.x, p.y); f.rotate(p.rot); f.beginPath(); f.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, TAU); f.fill(); f.restore(); }
    else { f.beginPath(); f.arc(p.x, p.y, p.size, 0, TAU); f.fill(); }
  }
  f.globalAlpha = 1;
  // liquidi sopra a tutto: acqua trasparente e petrolio lucido
  for (let y = 0; y < PLH; y++) for (let x = tx0; x <= tx1; x++) {
    const v = L.solid[y * L.LW + x]; if (v !== 6 && v !== 7 && v !== 9) continue;
    const X = x * PT, Y = y * PT, top = y === 0 || L.solid[(y - 1) * L.LW + x] !== v;
    if (v === 9) { f.fillStyle = 'rgba(80,215,200,.42)'; f.fillRect(X, Y, PT + 0.5, PT + 0.5); if (top) { f.strokeStyle = 'rgba(240,255,250,.9)'; f.lineWidth = 3; f.beginPath(); for (let k = 0; k <= PT; k += 5) f.lineTo(X + k, Y + 2 + Math.sin((X + k) * 0.1 + L.t * 2) * 2); f.stroke(); if (rnd() < 0.05) particle(X + rnd() * PT, Y, [[255, 255, 255], [230, 240, 245]], 1, { speed: 10, up: 60, size: 5, life: 1.2 }); } }
    else if (v === 6) { f.fillStyle = 'rgba(70,160,235,.34)'; f.fillRect(X, Y, PT + 0.5, PT + 0.5); if (top) { f.strokeStyle = 'rgba(230,248,255,.9)'; f.lineWidth = 3; f.beginPath(); for (let k = 0; k <= PT; k += 5) f.lineTo(X + k, Y + 2 + Math.sin((X + k) * 0.08 + L.t * 3) * 2.5); f.stroke(); } }
    else {
      const g = f.createLinearGradient(0, Y, 0, Y + PT); g.addColorStop(0, '#2a1d3a'); g.addColorStop(1, '#050308'); f.fillStyle = g; f.fillRect(X, Y, PT + 0.5, PT + 0.5);
      if (top) { f.strokeStyle = 'rgba(160,110,230,.7)'; f.lineWidth = 2; f.beginPath(); for (let k = 0; k <= PT; k += 5) f.lineTo(X + k, Y + 2 + Math.sin((X + k) * 0.1 + L.t * 2) * 2); f.stroke(); if (rnd() < 0.03) particle(X + rnd() * PT, Y, [[40, 25, 60]], 1, { speed: 20, up: 40, size: 3 }); }
    }
  }
  f.setTransform(S, 0, 0, S, 0, 0);
  const vg = f.createRadialGradient(V.w / 2, V.h / 2, Math.min(V.w, V.h) * 0.35, V.w / 2, V.h / 2, Math.max(V.w, V.h) * 0.75); vg.addColorStop(0, 'rgba(20,10,5,0)'); vg.addColorStop(1, 'rgba(20,10,5,.55)'); f.fillStyle = vg; f.fillRect(0, 0, V.w, V.h);
  if (L.fog > 0) { const a = Math.min(1, L.fog / 0.3) * 0.95; f.fillStyle = `rgba(246,246,244,${a})`; f.fillRect(0, 0, V.w, V.h); f.fillStyle = `rgba(255,255,255,${a * 0.8})`; for (let i = 0; i < 7; i++) { f.beginPath(); f.arc((i * 173 + L.t * 40) % (V.w + 200) - 100, V.h * (0.2 + (i % 3) * 0.3), 120, 0, TAU); f.fill(); } }
  if (L.boss.alive && L.boss.active) { const B = L.boss; f.fillStyle = 'rgba(0,0,0,.5)'; f.fillRect(V.w * 0.25, 104, V.w * 0.5, 10); f.fillStyle = '#c0182c'; f.fillRect(V.w * 0.25 + 1, 105, (V.w * 0.5 - 2) * Math.max(0, B.hp / B.maxHp), 8); f.fillStyle = '#ffd8c8'; f.font = '18px "Caveat Brush", cursive'; f.textAlign = 'center'; f.fillText('☠️ ' + ubName(B), V.w / 2, 99); f.textAlign = 'left'; }
  const prog = clamp(P.x / sh.x, 0, 1); f.fillStyle = 'rgba(0,0,0,.4)'; f.fillRect(V.w * 0.3, V.h - 14, V.w * 0.4, 6); f.fillStyle = '#ffe27a'; f.fillRect(V.w * 0.3, V.h - 14, V.w * 0.4 * prog, 6);
}

// ============================================================ input e pausa
function setPause(on) {
  if (!G || G.mode !== 'play' || G.paused === on || (G.shop && on)) return;
  G.paused = on;
  $('pause').classList.toggle('hidden', !on);
  input.atk = false; input.mx = input.my = 0; input.keys = {};
  stickId = null; stick.style.display = 'none';
  if (on) { $('pauseInfo').textContent = t('pauseInfo', G.wave + 1, G.stats.kills, G.poll.toFixed(0)); AC?.suspend(); }
  else { AC?.resume(); last = performance.now(); }
}
addEventListener('keydown', e => {
  if (G?.mode !== 'play') return;
  if (G.shop) { if (e.code === 'Escape' || e.code === 'KeyE') closeShop(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { setPause(!G.paused); e.preventDefault(); return; }
  if (G.paused) return;
  input.keys[e.code] = true;
  if (e.code === 'Space' || e.code === 'KeyJ') { input.atk = true; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'KeyK') toggleDig();
  if (e.code === 'KeyF') cycleSpeed();
});
addEventListener('keyup', e => { input.keys[e.code] = false; if (e.code === 'Space' || e.code === 'KeyJ') input.atk = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); });
function toggleDig() {
  if (H.down > 0 || H.digT > 0 || G.paused) return;
  if (!H.under && H.digCD > 0) { toast(t('digWait', Math.ceil(H.digCD))); return; }
  if (G.plat && G.plat.boss.alive && G.plat.boss.active) { toast(t('noEscape')); return; }
  H.digT = 0.5; SND.dig(); V.shake = 4;
  if (!H.under) { H.under = true; startPlat(); flash('radial-gradient(circle,#0000 20%,#3a2414 90%)', 0.9); }
  else { endPlat(false); particle(H.x, H.y - 5, [[150, 106, 70], [110, 76, 50]], 18, { speed: 140, size: 4, under: false }); }
}
const ctr = $('controls'), stick = $('stick'), knob = $('knob');
let stickId = null, sox = 0, soy = 0;
ctr.addEventListener('pointerdown', e => {
  if (e.target.closest('.btn') || G?.paused) return;
  if (e.clientX > innerWidth * 0.6 || stickId !== null) return;
  stickId = e.pointerId; sox = e.clientX; soy = e.clientY;
  stick.style.display = 'block'; stick.style.left = sox - 48 + 'px'; stick.style.top = soy - 48 + 'px'; knob.style.transform = '';
});
ctr.addEventListener('pointermove', e => {
  if (e.pointerId !== stickId) return;
  let dx = e.clientX - sox, dy = e.clientY - soy; const d = hyp(dx, dy), m = 40; if (d > m) { dx *= m / d; dy *= m / d; }
  knob.style.transform = `translate(${dx}px,${dy}px)`; input.mx = dx / m; input.my = dy / m;
});
const endStick = e => { if (e.pointerId !== stickId) return; stickId = null; stick.style.display = 'none'; input.mx = input.my = 0; };
ctr.addEventListener('pointerup', endStick); ctr.addEventListener('pointercancel', endStick);
function bindBtn(id, down, up) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (G?.paused && id !== 'bPause') return; el.classList.add('active'); try { el.setPointerCapture(e.pointerId); } catch (_) { } down(); });
  const u = () => { el.classList.remove('active'); up?.(); };
  el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
}
bindBtn('bAtk', () => { input.atk = true; }, () => { input.atk = false; });
bindBtn('bDig', toggleDig);
bindBtn('bJump', () => { input.jump = true; }, () => { input.jump = false; });
bindBtn('bPause', () => setPause(!G.paused));
bindBtn('bSpeed', cycleSpeed);
$('resume').addEventListener('click', () => setPause(false));
$('quit').addEventListener('click', () => { setPause(false); if (G.plat) endPlat(false); clearScene(); G.mode = 'menu'; G.enemies = []; G.blobs = []; G.haz = []; showHUD(false); $('menu').classList.remove('hidden'); applyLang(); });
addEventListener('contextmenu', e => e.preventDefault());

// ============================================================ guida ai nemici e scelte del menu
const GLOSS = [
  ['drill', { en: ['Tracked drill', 'Drives to a spot the AI picks (far from you) and pumps oil into the soil. Its pipe reaches the underground: hit it there for double damage.'], it: ['Trivella cingolata', 'Va dove decide l\'IA (lontano da te) e pompa petrolio nel suolo. Il suo tubo arriva nel sottosuolo: colpiscilo lì per fare il doppio dei danni.'] }],
  ['doz', { en: ['Bulldozer', 'Cuts down trees (every felled tree pollutes the soil) and rams you if you get close.'], it: ['Ruspa', 'Abbatte gli alberi (ogni albero tagliato inquina il suolo) e ti travolge se ti avvicini.'] }],
  ['drone', { en: ['Drone', 'Circles you and throws oil where it predicts you will be. It learns to dodge seeds.'], it: ['Drone', 'Ti gira intorno e lancia petrolio dove prevede che sarai. Impara a schivare i semi.'] }],
  ['pump', { en: ['Oil Titan · boss', 'A giant pumpjack: it pollutes a huge area and launches drones.'], it: ['Titano del Petrolio · boss', 'Un\'enorme pompa: inquina un\'area vastissima e lancia droni.'] }],
  ['exc', { en: ['Colossus Excavator · boss', 'A red circle marks where its arm will slam: get out fast! It flattens trees.'], it: ['Escavatore Colosso · boss', 'Un cerchio rosso segna dove colpirà il braccio: scappa! Abbatte gli alberi.'] }],
  ['spider', { en: ['OLEUM Spider · boss', 'Walks on six legs and fires volleys of three oil balls.'], it: ['Ragno OLEUM · boss', 'Cammina su sei zampe e spara raffiche di tre palle di petrolio.'] }],
  ['slime', { en: ['Oil slime · underground', 'Patrols the tunnels (in flooded caves it swims). Jump on it or hit it with seeds.'], it: ['Melma di petrolio · sottosuolo', 'Pattuglia i tunnel (nelle caverne allagate nuota). Saltaci sopra o colpiscila con i semi.'] }],
  ['guard', { en: ['Slime Guardian · underground', 'One of the underground bosses: it guards the ability at the end of the level. Beat it to open the root gate.'], it: ['Guardiano di Melma · sottosuolo', 'Uno dei boss sotterranei: protegge l\'abilità alla fine del livello. Sconfiggilo per aprire la porta di radici.'] }],
  ['mother', { en: ['Mother Slime · boss', 'Jumps, throws oil and spawns slimes. It frees a spirit.'], it: ['Melma Madre · boss', 'Salta, lancia petrolio e genera melme. Libera uno spirito.'] }],
  ['raptor', { en: ['Raptor · underground', 'Runs fast along the tunnels. Jump on it or hit it with a seed.'], it: ['Raptor · sottosuolo', 'Corre veloce nei tunnel. Saltaci sopra o colpiscilo con un seme.'] }],
  ['bone', { en: ['Skeleton raptor · underground', 'A raptor made of bones: it takes two hits.'], it: ['Raptor scheletro · sottosuolo', 'Un raptor fatto di ossa: servono due colpi.'] }],
  ['wormlet', { en: ['Burrowing worm · underground', 'Pops out of the ground every few seconds. Hit it only while it is out.'], it: ['Vermetto · sottosuolo', 'Spunta dal terreno ogni pochi secondi. Puoi colpirlo solo quando è fuori.'] }],
  ['rock', { en: ['Rock golem · underground', 'Slow but tough: three hits to break it.'], it: ['Golem di roccia · sottosuolo', 'Lento ma duro: servono tre colpi per romperlo.'] }],
  ['jellies', { en: ['Jellyfish · underground', 'Pink, green and blue jellyfish float in the water basins. Do not touch them: their sting gives you an electric shock that paralyses you for a second. Hit them with seeds.'], it: ['Meduse · sottosuolo', 'Meduse rosa, verdi e blu galleggiano nelle vasche d\'acqua. Non toccarle: la loro puntura ti dà una scossa che ti paralizza per un secondo. Colpiscile con i semi.'] }],
  ['golem', { en: ['Stone Golem · boss', 'Raises its arms and slams the ground: jump over the shockwaves! Throws boulders.'], it: ['Golem di Pietra · boss', 'Alza le braccia e colpisce il terreno: salta le onde d\'urto! Lancia massi.'] }],
  ['wormboss', { en: ['Giant Worm · boss', 'Moves under the ground following you, then bursts out. Hit its head while it is in the air.'], it: ['Verme Gigante · boss', 'Si muove sotto terra seguendoti e poi esce di scatto. Colpisci la testa mentre è in aria.'] }],
  ['jellyq', { en: ['Jellyfish Queen · boss', 'Floods its arena. Changes colour and shoots rings of stings. Its stings and its touch paralyse you for a second.'], it: ['Regina Medusa · boss', 'Allaga la sua arena. Cambia colore e spara anelli di pungiglioni. I pungiglioni e il suo tocco ti paralizzano per un secondo.'] }],
  ['trex', { en: ['Tyrant Rex · boss', 'Bites up close, roars and charges across the arena. After crashing it is stunned.'], it: ['Tirannosauro · boss', 'Morde da vicino, ruggisce e carica attraverso l\'arena. Dopo lo schianto resta stordito.'] }],
  ['bonerex', { en: ['Skeleton Rex · boss', 'Like the Tyrant Rex, but tougher, and it throws bones.'], it: ['T-Rex Scheletro · boss', 'Come il Tirannosauro, ma più resistente, e lancia ossa.'] }],
  ['spiderc', { en: ['Cave spider · underground', 'Drops from the ceiling on its thread when you pass by. Its bite poisons you: you slowly lose 30% of your hearts. Jump on it or hit it with a seed.'], it: ['Ragno delle grotte · sottosuolo', 'Scende dal soffitto con il suo filo quando passi. Il morso ti avvelena: perdi lentamente il 30% dei cuori. Saltagli sopra o colpiscilo con un seme.'] }],
  ['spiderq', { en: ['Spider Queen · boss', 'Crawls on the ceiling, spits venom and drops onto you. Its venom and its touch poison you. Hit it when it lands!'], it: ['Regina Ragno · boss', 'Cammina sul soffitto, sputa veleno e ti piomba addosso. Il suo veleno e il suo tocco ti avvelenano. Colpiscila quando atterra!'] }],
  ['stalac', { en: ['Stalactites and stalagmites · underground', 'Stalactites shake and fall when you walk under them; stalagmites hurt if you step on them.'], it: ['Stalattiti e stalagmiti · sottosuolo', 'Le stalattiti tremano e cadono quando ci passi sotto; le stalagmiti fanno male se ci sali sopra.'] }],
  ['vent', { en: ['Steam vent · hot springs', 'Every few seconds it blasts steam: it hurts if you are on it and fogs the screen for a moment.'], it: ['Getto di vapore · sorgenti termali', 'Ogni tanto spara vapore: fa male se ci sei sopra e appanna lo schermo per un attimo.'] }],
  ['oil', { en: ['Oil pool · underground', 'Falling in costs a whole life.'], it: ['Pozza di petrolio · sottosuolo', 'Se ci cadi dentro perdi una vita intera.'] }],
  ['pipe', { en: ['Drill pipe · underground', 'Harmless. Hit it to damage the drill on the surface: if you destroy the drill from below, the soil around it heals and flowers grow.'], it: ['Tubo della trivella · sottosuolo', 'Innocuo. Colpiscilo per danneggiare la trivella in superficie: se la distruggi da sotto, il suolo intorno guarisce e nascono fiori.'] }],
];
const THUMB = {};
function makeThumbs() {
  const size = 160;
  for (const ty of ['drill', 'doz', 'drone', 'pump', 'exc', 'spider']) {
    try {
      const R = ETYPES[ty].make(); R.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
      if (ty === 'drill') R.mast.rotation.z = 0;
      R.root.position.set(-30000, 0, 0); scene.add(R.root); R.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(R.root), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), d = Math.max(sz.x, sz.y, sz.z) * 2.1;
      const cam = new THREE.PerspectiveCamera(32, 1, 1, 20000); cam.up.set(0, 0, 1); cam.position.set(c.x + d * 0.6, c.y - d * 0.75, c.z + d * 0.55); cam.lookAt(c);
      sun.target.position.copy(c); sun.position.set(c.x - 600, c.y - 300, c.z + 1400); shadowPlane.visible = false;
      renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.render(scene, cam);
      const [cv, cx2] = mk(size, size); cx2.drawImage(glC, 0, 0, size, size); THUMB[ty] = cv.toDataURL();
      scene.remove(R.root); disposeObj(R.root);
    } catch (e) { }
  }
  shadowPlane.visible = true; resize();
  const two = (draw) => { const [cv, c] = mk(size, size); draw(c); return cv.toDataURL(); };
  const fakeG = G; G = G || { t: 1 };
  THUMB.spiderc = two(c => { c.strokeStyle = 'rgba(80,80,90,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(80, 0); c.lineTo(80, 50); c.stroke(); drawSpider(c, 80, 86, 3.4, 1, false); });
  THUMB.spiderq = two(c => { drawSpider(c, 80, 80, 4.6, 2, false); });
  THUMB.stalac = two(c => { for (const [x, up] of [[55, 1], [110, 0]]) { const g = c.createLinearGradient(x - 22, 0, x + 22, 0); g.addColorStop(0, '#5d5248'); g.addColorStop(0.45, '#c2b6a2'); g.addColorStop(1, '#4a4038'); c.fillStyle = g; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); if (up) { c.moveTo(x - 22, 10); c.quadraticCurveTo(x - 6, 40, x, 90); c.quadraticCurveTo(x + 6, 40, x + 22, 10); } else { c.moveTo(x - 24, 150); c.quadraticCurveTo(x - 6, 120, x, 70); c.quadraticCurveTo(x + 6, 120, x + 24, 150); } c.closePath(); c.fill(); c.stroke(); } });
  THUMB.vent = two(c => { c.fillStyle = '#6b5a4a'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 150); c.quadraticCurveTo(50, 115, 70, 118); c.lineTo(90, 118); c.quadraticCurveTo(110, 115, 130, 150); c.closePath(); c.fill(); c.stroke(); const gg = c.createLinearGradient(0, 10, 0, 118); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(255,255,255,.95)'); c.fillStyle = gg; c.fillRect(60, 10, 40, 108); });
  THUMB.slime = two(c => { c.translate(80, 110); c.scale(2.2, 2.2); drawSlime(c, { x: 0, y: 0, vx: 1, ph: 0 }); });
  THUMB.guard = two(c => { c.translate(80, 140); c.scale(1.3, 1.3); drawUBossBody(c, { kind: 'mini', sc: 0.62, on: true, flash: 0, face: 1 }, 0, 0); });
  THUMB.mother = two(c => { c.translate(80, 150); c.scale(0.95, 0.95); drawUBossBody(c, { kind: 'mother', sc: 1, on: true, flash: 0, face: 1 }, 0, 0); });
  THUMB.raptor = two(c => { c.translate(78, 140); drawDino(c, 0, 0, 1, 0.3, false, 2.3, false, 0.4); });
  THUMB.bone = two(c => { c.translate(78, 140); drawDino(c, 0, 0, 1, 0.3, true, 2.3, false, 0.4); });
  THUMB.wormlet = two(c => { const pts = []; for (let i = 0; i < 6; i++) pts.push({ x: 80 + i * 2, y: 130 - (48 - i * 8) * 2 }); drawWormBody(c, pts, 20); c.fillStyle = 'rgba(110,70,40,.9)'; c.beginPath(); c.ellipse(80, 132, 34, 8, 0, 0, TAU); c.fill(); });
  THUMB.rock = two(c => drawGolem(c, 80, 150, 1.45, 0, false, false, true));
  THUMB.jellies = two(c => { drawJelly(c, 42, 70, 22, JELLY_COL.pink, 0.5); drawJelly(c, 112, 62, 22, JELLY_COL.green, 1.5); drawJelly(c, 80, 112, 22, JELLY_COL.blue, 2.5); });
  THUMB.golem = two(c => drawGolem(c, 80, 152, 1.05, 0, true, false, false));
  THUMB.wormboss = two(c => { const pts = []; for (let i = 0; i < 12; i++) pts.push({ x: 40 + i * 9, y: 50 + Math.pow(i - 3, 2) * 1.6 }); drawWormBody(c, pts, 24); });
  THUMB.jellyq = two(c => drawJelly(c, 80, 80, 52, JELLY_COL.blue, 1));
  THUMB.trex = two(c => drawDino(c, 78, 128, 1, 0.3, false, 1.45, true, 0.8));
  THUMB.bonerex = two(c => drawDino(c, 78, 128, 1, 0.3, true, 1.45, true, 0.8));
  THUMB.oil = two(c => { const g = c.createLinearGradient(0, 70, 0, 150); g.addColorStop(0, '#2a1d3a'); g.addColorStop(1, '#050308'); c.fillStyle = g; c.beginPath(); c.ellipse(80, 110, 70, 36, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(160,110,230,.8)'; c.lineWidth = 3; c.beginPath(); c.ellipse(80, 100, 52, 14, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(60, 96, 12, 4, -0.2, 0, TAU); c.fill(); });
  THUMB.pipe = two(c => { drawPipe(c, { x: 80, top: 0, bot: 130 }, 0.3); });
  G = fakeG;
}
const ALLIES = [
  ['wolf', { en: ['Spirit of the Forest · white wolf', 'Fights by your side and grows stronger as you level up. When it is hurt it rests for a minute.'], it: ['Spirito della Foresta · lupo bianco', 'Combatte al tuo fianco e diventa più forte quando sali di livello. Se è ferito riposa per un minuto.'] }],
  ['boar', { en: ['Wild boar', 'Charges the machines for 50 seconds.'], it: ['Cinghiale', 'Carica le macchine per 50 secondi.'] }],
  ['owl', { en: ['Owl', 'Hunts drones from the sky for 50 seconds.'], it: ['Gufo', 'Caccia i droni dal cielo per 50 secondi.'] }],
  ['bees', { en: ['Bee swarm', 'Stays with you and stings nearby enemies.'], it: ['Sciame di api', 'Resta con te e punge i nemici vicini.'] }],
  ['mole', { en: ['Granny Mole', 'Gives you tips at the start of your first underground level.'], it: ['Nonna Talpa', 'Ti dà consigli all\'inizio del primo livello sotterraneo.'] }],
  ['antidote', { en: ['Antidote', 'Found underground. If you are poisoned it cures you at once; otherwise you keep it (up to 3) and it cures the next poisoning by itself.'], it: ['Antidoto', 'Si trova sottoterra. Se sei avvelenato ti cura subito, altrimenti lo tieni (fino a 3) e cura da solo il prossimo avvelenamento.'] }],
  ['hot', { en: ['Hot spring', 'Warm turquoise water in the hot-spring caves: swim in it to heal slowly.'], it: ['Sorgente termale', 'Acqua turchese e calda nelle grotte termali: nuotaci dentro per guarire piano piano.'] }],
  ['merchant', { en: ['Mole Merchant', 'Found in some tunnels. Trades acorns for abilities: 10 common, 30 rare, 50 legendary.'], it: ['Talpa Mercante', 'Si trova in alcuni tunnel. Scambia ghiande con abilità: 10 comune, 30 rara, 50 leggendaria.'] }],
];
let glossTab = 'manual';
const MANUAL = {
  en: `<h3>🎯 Goal</h3>
<p>The oil company <b>OLEUM Corp.</b> wants to drill the forest. You are {N}: protect the soil for as long as you can. There is no final level: the game goes on wave after wave until you lose.</p>
<p>The bar at the top left shows the <b>polluted soil</b>. The cleaner the soil, the brighter the colours. From 25% the colours start to fade and at <b>75%</b> the world turns black and white; at <b>100%</b> the forest is lost and the game ends. The game also ends when you run out of <b>lives</b> 🍃.</p>
<h3>🎮 Controls</h3>
<ul><li><b>Phone:</b> move with your thumb on the left half of the screen. 🌰 throws seeds (hold it down to keep throwing). ⛏️ takes you underground and 🌳 brings you back up. Underground, ⬆️ jumps (pushing the stick up works too).</li>
<li><b>Keyboard:</b> WASD or arrow keys to move, Space to throw seeds, E to dig or come back up, W or ↑ to jump underground, P or Esc to pause, F to change speed.</li>
<li>Top right: <b>1× / 2× / ½×</b> changes the game speed and <b>⏸️</b> pauses. In the pause menu you can change language, open this guide and switch on <b>🎯 Auto-fire</b>, which throws seeds by itself when a machine is in range.</li></ul>
<h3>🌳 On the surface</h3>
<ul><li><b>Drills</b> pump oil into the ground, <b>bulldozers</b> cut down trees and <b>drones</b> drop oil from the sky. Every few machines you destroy, a <b>boss</b> arrives: it hurts you if it touches you and attacks from afar too: red circles and lines on the ground show where the next hit will land, so keep moving!</li>
<li>You clean the soil just by walking on it. Seeds that miss grow into <b>flowers</b> that slowly clean the ground. Healthy trees clean too, and felled trees grow back on clean soil. The <b>ponds</b> keep the soil around them clean; in the water you walk more slowly.</li>
<li>Machines arrive in <b>waves</b>. At the end of each wave {N} <b>levels up</b>: stronger and faster seeds, hearts refilled and, every two levels, one more heart. The machines also get tougher and faster each wave.</li>
<li>The <b>OLEUM AI</b> studies how you play (where you patrol, how you move, how far your seeds reach, how often you dig) and adapts.</li></ul>
<h3>⛏️ Underground</h3>
<ul><li>Digging opens a <b>platform level</b>, different every time. While you are below, the surface keeps going at a slower pace, but nobody is defending it.</li>
<li>At the end of the level waits the <b>Heart of the Roots</b>, which gives you an ability. Sometimes it is guarded by a <b>boss</b>: beat it to win back <b>3 hearts</b>. The great bosses (Mother Slime, Stone Golem, Giant Worm, Jellyfish Queen, Spider Queen, Tyrant Rex, Skeleton Rex) also free a <b>spirit</b>, while the Slime Guardian leaves an ability.</li>
<li>The underground creatures are not evil: they attack you because they are protecting their home from invaders, and to them anyone who digs is an intruder.</li>
<li>Defeat enemies by <b>jumping on their heads</b> or hitting them with seeds. This works on bosses too.</li>
<li><b>Hot-spring caves</b>: swim in the turquoise springs to heal slowly, but watch out for the steam vents, which hurt and fog the screen for a moment.</li>
<li><b>Cave spiders</b> and the <b>Spider Queen</b> poison you: you slowly lose 30% of your hearts, and if you have too few left the poison can cost you a life. An <b>antidote</b> 🧪 cures you; if you find one when you are not poisoned, you keep it for later (up to 3).</li>
<li>Things you will find: 🪨 <b>stalactites</b> that fall when you walk under them and <b>stalagmites</b> that hurt if you step on them · 🍄 <b>mushrooms</b> that bounce you high · 🔮 <b>crystals</b> that turn gravity upside down · 💧 <b>water</b> to swim in (press jump to swim up), with little fish jumping out and jellyfish whose sting paralyses you · 🛢️ <b>oil pools</b>: falling in costs a whole life · 🪵 <b>cracked planks</b> that give way after a moment · 🌿 <b>moss</b> on walls and on some floating platforms: you can climb it, and under the platforms you hang upside down (jump to let go). From a mossy wall you can go upside down under a mossy ledge and then climb its side.</li>
<li>When a drill is pumping above you, its <b>pipe</b> comes down from the ceiling: hit it to damage the drill. If you destroy the drill from below, the soil around it on the surface heals.</li>
<li>Collect <b>acorns</b> 🌰 (counter at the top right). In some tunnels you meet the <b>Mole Merchant</b>, who trades them for abilities: 10 for a common one, 30 for a rare one, 50 for a legendary one.</li></ul>
<h3>✨ Abilities</h3>
<ul><li>You get abilities from the Heart of the Roots, from the Mole Merchant and from the bosses on the surface, which leave one each. Normal machines never drop any. If you find an ability you already have, it <b>levels up</b>.</li>
<li>Rarities: <span class="rar common">Common</span> <span class="rar rare">Rare</span> <span class="rar epic">Epic</span> <span class="rar legendary">Legendary</span> <span class="rar mythic">Mythic</span>. Every ability also makes your seeds stronger: +3% for common, up to +20% for mythic. Legendary and mythic ones also give you one more heart.</li>
<li>You never have to activate anything: every power works <b>by itself</b>. Some change your seeds, some protect or heal you, some strike on their own, and some are animal friends that fight with you.</li>
<li>The five <b>spirits</b> are mythic and orbit around you: <b>Soil</b> (shield that reduces damage), <b>Air</b> (brings you back once when you would lose), <b>Fire</b> (all abilities stronger), <b>Water</b> (a cleansing wave every 60 seconds) and <b>Forest</b> (a white wolf that fights at your side and rests when hurt). If you gather <b>all five</b>, their effects grow stronger, their recharge times are halved and, if you are not hurt for a few seconds, you slowly regain hearts.</li></ul>
<h3>💡 Tips</h3>
<ul><li>Take out the drills first: they pollute the most.</li>
<li>Dig when the surface is calm, and don't stay down too long.</li>
<li>Keep an eye on the colours: when the forest turns grey, run and clean it!</li></ul>`,
  it: `<h3>🎯 Obiettivo</h3>
<p>La compagnia petrolifera <b>OLEUM Corp.</b> vuole trivellare la foresta. Tu sei {N}: proteggi il suolo il più a lungo possibile. Non c'è un livello finale: si va avanti un'ondata dopo l'altra finché non perdi.</p>
<p>La barra in alto a sinistra indica il <b>suolo inquinato</b>. Più il suolo è pulito, più i colori sono vivaci. Dal 25% i colori iniziano a sbiadire e al <b>75%</b> il mondo diventa in bianco e nero; al <b>100%</b> la foresta è perduta e la partita finisce. La partita finisce anche quando esaurisci le <b>vite</b> 🍃.</p>
<h3>🎮 Comandi</h3>
<ul><li><b>Telefono:</b> muoviti con il pollice sulla metà sinistra dello schermo. 🌰 lancia i semi (tienilo premuto per lanciarne di continuo). ⛏️ ti porta sottoterra e 🌳 ti riporta in superficie. Sottoterra, ⬆️ salta (va bene anche spingere la levetta verso l'alto).</li>
<li><b>Tastiera:</b> WASD o frecce per muoverti, Spazio per lanciare i semi, E per scavare o risalire, W o ↑ per saltare sottoterra, P o Esc per la pausa, F per cambiare velocità.</li>
<li>In alto a destra: <b>1× / 2× / ½×</b> cambia la velocità del gioco e <b>⏸️</b> mette in pausa. Dal menu di pausa puoi cambiare lingua, aprire questa guida e attivare lo <b>🎯 Sparo automatico</b>, che lancia i semi da solo quando una macchina è a tiro.</li></ul>
<h3>🌳 In superficie</h3>
<ul><li>Le <b>trivelle</b> pompano petrolio nel terreno, le <b>ruspe</b> abbattono gli alberi e i <b>droni</b> sganciano petrolio dall'alto. Ogni tot macchine distrutte arriva un <b>boss</b>: ti fa male se ti tocca e attacca anche da lontano: cerchi e linee rosse a terra mostrano dove arriverà il prossimo colpo, quindi muoviti!</li>
<li>Pulisci il suolo semplicemente camminandoci sopra. I semi che vanno a vuoto diventano <b>fiori</b> che puliscono il terreno piano piano. Anche gli alberi sani puliscono, e quelli abbattuti ricrescono sul suolo pulito. I <b>laghetti</b> tengono pulito il suolo intorno; nell'acqua cammini più lentamente.</li>
<li>Le macchine arrivano a <b>ondate</b>. Alla fine di ogni ondata {N} <b>sale di livello</b>: semi più forti e veloci, cuori ricaricati e, ogni due livelli, un cuore in più. Anche le macchine, però, diventano più resistenti e veloci a ogni ondata.</li>
<li>L'<b>IA OLEUM</b> studia come giochi (dove pattugli, come ti muovi, quanto arrivano lontano i tuoi semi, quanto spesso scavi) e si adatta.</li></ul>
<h3>⛏️ Sottoterra</h3>
<ul><li>Scavando entri in un <b>livello a piattaforme</b>, ogni volta diverso. Mentre sei sotto, in superficie il gioco continua più lentamente, ma nessuno la difende.</li>
<li>In fondo al livello c'è il <b>Cuore delle Radici</b>, che ti dona un'abilità. A volte è protetto da un <b>boss</b>: sconfiggilo per recuperare <b>3 cuori</b>. I boss più grandi (Melma Madre, Golem di Pietra, Verme Gigante, Regina Medusa, Regina Ragno, Tirannosauro, T-Rex Scheletro) liberano anche uno <b>spirito</b>, mentre il Guardiano di Melma lascia un'abilità.</li>
<li>Le creature del sottosuolo non sono cattive: ti attaccano perché proteggono la loro casa dagli invasori, e per loro chiunque scavi è un intruso.</li>
<li>Sconfiggi i nemici <b>saltandogli sulla testa</b> o colpendoli con i semi. Funziona anche con i boss.</li>
<li><b>Grotte termali</b>: nuota nelle sorgenti turchesi per guarire piano piano, ma attento ai getti di vapore, che fanno male e appannano lo schermo per un attimo.</li>
<li>I <b>ragni delle grotte</b> e la <b>Regina Ragno</b> ti avvelenano: perdi lentamente il 30% dei cuori e, se ne hai troppo pochi, il veleno può costarti una vita. Un <b>antidoto</b> 🧪 ti cura; se lo trovi quando non sei avvelenato, lo tieni per dopo (fino a 3).</li>
<li>Cosa troverai: 🪨 <b>stalattiti</b> che cadono quando ci passi sotto e <b>stalagmiti</b> che fanno male se ci sali sopra · 🍄 <b>funghi</b> che ti fanno rimbalzare in alto · 🔮 <b>cristalli</b> che capovolgono la gravità · 💧 <b>acqua</b> in cui nuotare (premi salto per risalire), con pesciolini che saltano fuori e meduse che ti paralizzano con la scossa · 🛢️ <b>pozze di petrolio</b>: cadere dentro costa una vita intera · 🪵 <b>assi crepate</b> che cedono dopo un attimo · 🌿 <b>muschio</b> sulle pareti e su alcune piattaforme volanti: ci puoi arrampicare e sotto le piattaforme cammini a testa in giù (salta per staccarti). Da una parete di muschio puoi passare a testa in giù sotto una sporgenza muschiosa e poi risalirne il lato.</li>
<li>Quando sopra di te una trivella sta pompando, il suo <b>tubo</b> scende dal soffitto: colpiscilo per danneggiarla. Se la distruggi da sotto, in superficie il suolo intorno guarisce.</li>
<li>Raccogli le <b>ghiande</b> 🌰 (contatore in alto a destra). In alcuni tunnel incontri la <b>Talpa Mercante</b>, che le scambia con abilità: 10 per una comune, 30 per una rara, 50 per una leggendaria.</li></ul>
<h3>✨ Abilità</h3>
<ul><li>Le abilità si ottengono dal Cuore delle Radici, dalla Talpa Mercante e dai boss in superficie, che ne lasciano una ciascuno. Le macchine normali non ne lasciano mai. Se trovi un'abilità che hai già, <b>sale di livello</b>.</li>
<li>Rarità: <span class="rar common">Comune</span> <span class="rar rare">Raro</span> <span class="rar epic">Epico</span> <span class="rar legendary">Leggendario</span> <span class="rar mythic">Mitico</span>. Ogni abilità rende anche i semi più forti: +3% se è comune, fino a +20% se è mitica. Quelle leggendarie e mitiche ti danno anche un cuore in più.</li>
<li>Non devi mai attivare niente: ogni potere funziona <b>da solo</b>. Alcuni cambiano i semi, altri ti proteggono o ti curano, altri colpiscono per conto loro, altri ancora sono animali amici che combattono con te.</li>
<li>I cinque <b>spiriti</b> sono mitici e ti girano intorno: <b>Suolo</b> (scudo che riduce i danni), <b>Aria</b> (ti salva una volta quando staresti per perdere), <b>Fuoco</b> (tutte le abilità più forti), <b>Acqua</b> (un'onda che pulisce ogni 60 secondi) e <b>Foresta</b> (un lupo bianco che combatte al tuo fianco e si riposa quando è ferito). Se li raccogli <b>tutti e cinque</b>, i loro effetti si potenziano, le ricariche si dimezzano e, se non vieni ferito per qualche secondo, recuperi cuori piano piano.</li></ul>
<h3>💡 Consigli</h3>
<ul><li>Elimina prima le trivelle: sono quelle che inquinano di più.</li>
<li>Scava quando in superficie c'è calma, e non restare sotto troppo a lungo.</li>
<li>Tieni d'occhio i colori: quando la foresta diventa grigia, corri a pulirla!</li></ul>`,
};
function allyThumb(k) {
  if (THUMB['a_' + k]) return THUMB['a_' + k];
  const [cv, c] = mk(160, 160);
  if (k === 'antidote') { c.translate(80, 86); c.scale(4, 4); c.fillStyle = 'rgba(235,250,255,.95)'; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-3, -12); c.lineTo(3, -12); c.lineTo(3, -5); c.quadraticCurveTo(10, 0, 9, 6); c.quadraticCurveTo(0, 11, -9, 6); c.quadraticCurveTo(-10, 0, -3, -5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#4fd65a'; c.beginPath(); c.moveTo(-8, 2); c.quadraticCurveTo(0, 10, 8, 2); c.quadraticCurveTo(0, 4, -8, 2); c.fill(); c.fillStyle = '#a0643a'; c.fillRect(-3.5, -16, 7, 5); }
  else if (k === 'hot') { c.fillStyle = '#7a5a40'; c.fillRect(10, 90, 140, 50); c.fillStyle = 'rgba(80,215,200,.9)'; c.fillRect(30, 96, 100, 40); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(30, 96, 100, 40); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; for (const x of [55, 80, 105]) { c.beginPath(); c.moveTo(x, 88); c.bezierCurveTo(x - 12, 70, x + 12, 55, x, 30); c.stroke(); } }
  else if (k === 'wolf') { drawSpiritIcon(c, 80, 84, 'sp_forest', 3.4); } else if (k === 'boar') c.drawImage(SPR.boar[0], 0, 30, 160, 113); else if (k === 'owl') c.drawImage(SPR.owl[0], 15, 20, 130, 111);
  else if (k === 'bees') c.drawImage(SPR.items.bees, 20, 20, 120, 120); else { c.drawImage(SPR.mole, 20, 20, 120, 120); if (k === 'merchant') { c.fillStyle = '#b07a3e'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(128, 100, 24, 28, 0.2, 0, TAU); c.fill(); c.stroke(); c.drawImage(SPR.seed, 116, 88, 26, 26); } }
  return THUMB['a_' + k] = cv.toDataURL();
}
function powerThumb(ty) {
  if (THUMB['p_' + ty]) return THUMB['p_' + ty];
  if (!ty.startsWith('sp_')) return THUMB['p_' + ty] = SPR.items[ty].toDataURL();
  const [cv, c] = mk(160, 160); drawSpiritIcon(c, 80, 84, ty, ty === 'sp_forest' ? 3.4 : 3.6); return THUMB['p_' + ty] = cv.toDataURL();
}
function openGloss(tab) {
  if (tab) glossTab = tab;
  document.querySelectorAll('#glossTabs .tab').forEach(b => b.classList.toggle('sel', b.dataset.tab === glossTab));
  let html = '';
  $('glossList').classList.toggle('man', glossTab === 'manual');
  if (glossTab === 'manual') html = t('manualHTML');
  else if (glossTab === 'enemies') html = `<p class="glnote">${t('lore')}</p>` + GLOSS.map(([k, d]) => { const [n, desc] = d[LANG] || d.en; return `<div class="gl"><img src="${THUMB[k] || ''}" alt=""><div><b>${n}</b><p>${desc}</p></div></div>`; }).join('');
  else html = ALLIES.filter(([k]) => ['mole', 'merchant', 'antidote', 'hot'].includes(k)).map(([k, d]) => { const [n, desc] = d[LANG] || d.en; return `<div class="gl"><img src="${allyThumb(k)}" alt=""><div><b>${n}</b><p>${desc}</p></div></div>`; }).join('')
    + [...POOLS.common, ...POOLS.rare, ...POOLS.epic, ...POOLS.legendary, ...SPIRITS].map(ty => { const rar = RAR_OF[ty], [n, desc] = t('i_' + ty), d = typeof desc === 'function' ? desc(1) : desc; return `<div class="gl"><img src="${['boar', 'owl', 'bees'].includes(ty) ? allyThumb(ty) : powerThumb(ty)}" alt=""><div><span class="rar ${rar}">${t('rar_' + rar)}</span> <b>${n}</b><p>${d}</p></div></div>`; }).join('');
  $('glossList').innerHTML = html;
  $('gloss').classList.remove('hidden');
}
function pickHero(gd) {
  HERO_G = gd; store.set('radici_hero', gd); SPR.hero = gd === 'f' ? SPR.heroF : SPR.heroM;
  document.querySelectorAll('.hpick').forEach(b => b.classList.toggle('sel', b.dataset.g === gd)); applyLang();
}
function setAuto(on) { AUTOFIRE = on; store.set('radici_auto', on ? '1' : '0'); for (const id of ['autoBtn', 'autoBtn2']) $(id).textContent = t(on ? 'autoOn' : 'autoOff'); }
$('glossBtn').addEventListener('click', () => openGloss()); $('glossBtn2').addEventListener('click', () => openGloss());
document.querySelectorAll('#glossTabs .tab').forEach(b => b.addEventListener('click', () => openGloss(b.dataset.tab)));
$('glossClose').addEventListener('click', () => $('gloss').classList.add('hidden'));
for (const id of ['autoBtn', 'autoBtn2']) $(id).addEventListener('click', () => setAuto(!AUTOFIRE));
for (const id of ['musicBtn', 'musicBtn2']) $(id).addEventListener('click', () => { initAudio(); setMusic(!MUSIC); });
document.querySelectorAll('.hpick').forEach(b => b.addEventListener('click', () => pickHero(b.dataset.g)));

// ============================================================ Talpa Mercante
function openShop() {
  if (!G.plat?.merchant) return;
  G.shop = true; input.atk = false; input.mx = input.my = 0; input.jump = false; input.keys = {};
  renderShop(); $('shop').classList.remove('hidden');
}
function renderShop() {
  const M = G.plat.merchant, ac = G.acorns || 0;
  $('shopAc').textContent = t('acornsLbl', ac);
  $('shopList').innerHTML = M.offers.map((o, i) => {
    const [name, desc] = t('i_' + o.it.type), d = typeof desc === 'function' ? desc(1) : desc;
    const can = !o.sold && ac >= o.price;
    return `<div class="offer ${o.it.rar}"><span class="rar ${o.it.rar}">${t('rar_' + o.it.rar)}</span><img src="${SPR.items[o.it.type].toDataURL()}" alt=""><b>${name}</b><p>${d}</p><button class="cta2 buy" data-i="${i}" ${can ? '' : 'disabled'}>${o.sold ? t('sold') : `${t('buy')} · 🌰 ${o.price}`}</button></div>`;
  }).join('');
  document.querySelectorAll('#shopList .buy').forEach(b => b.addEventListener('click', () => buyOffer(+b.dataset.i)));
}
function buyOffer(i) {
  const M = G.plat?.merchant; if (!M) return; const o = M.offers[i];
  if (o.sold || (G.acorns || 0) < o.price) return;
  G.acorns -= o.price; o.sold = true;
  collect({ ...o.it, x: M.x, y: M.y - 40 });
  renderShop();
}
function closeShop() { G.shop = false; $('shop').classList.add('hidden'); last = performance.now(); }
$('shopClose').addEventListener('click', closeShop);

// ============================================================ avvio
async function boot() {
  applyLang();
  initThree();
  makeTextures();
  oilGeo = new THREE.SphereGeometry(7, 20, 14); oilMat = new THREE.MeshStandardMaterial({ color: 0x050407, metalness: 0.3, roughness: 0.06, envMapIntensity: 1.8 });
  debrisGeo = new THREE.BoxGeometry(5, 3, 4); debrisMat = paint(0x3a3a3c, 0.7, 0.5);
  $('paper').style.backgroundImage = `url(${makePaper()})`;
  const step = () => new Promise(r => setTimeout(r, 0));
  const frames = [{ bob: 0, legL: 0, legR: 0, armL: 0, armR: 0 }, { bob: -2, legL: -3, legR: 2, armL: 3, armR: -3 }, { bob: 0, legL: 0, legR: 0, armL: 0, armR: 0 }, { bob: -2, legL: 2, legR: -3, armL: -3, armR: 3 }, { bob: -1, legL: 1, legR: -1, armL: 0, armR: 0, attack: true }];
  SPR.heroM = frames.map(fr => [0, 1, 2].map(v => heroFrame(fr, 100 + v * 17, false)));
  SPR.heroF = frames.map(fr => [0, 1, 2].map(v => heroFrame(fr, 100 + v * 17, true)));
  SPR.hero = HERO_G === 'f' ? SPR.heroF : SPR.heroM;
  SPR.mole = makeMole(); SPR.seed = makeSeedSprite();
  SPR.boar = [makeBoar(0), makeBoar(1)]; SPR.wolf = [makeWolf(0), makeWolf(1)]; SPR.owl = [makeOwl(0), makeOwl(1)];
  SPR.rocks = [makeRock(1), makeRock(2), makeRock(3)]; SPR.branch = [makeBranch(1), makeBranch(2), makeBranch(3)];
  SPR.cloud = makeCloud(); SPR.thorns = makeThorns();
  for (const ty of ['worm', 'myco', 'seed', 'water', 'root', 'heart', 'life', 'flood', 'slide', 'branch', 'thorn', 'rain', 'boar', 'owl', 'bees', 'pinecone', 'maple', 'ivy', 'acacia', 'nettle', 'sap', 'bark']) SPR.items[ty] = makeItem(ty);
  await step();
  for (let i = 0; i < 6; i++) SPR.trees.push([makeTree(1000 + i, i % 3 === 1, 0), makeTree(1000 + i, i % 3 === 1, 1)]);
  for (let i = 0; i < 3; i++) SPR.dead.push(makeDead(2000 + i));
  SPR.stump = makeStump();
  for (let i = 0; i < 10; i++) SPR.flowers.push(makeFlower(300 + i));
  for (let i = 0; i < 6; i++) { SPR.oil.push(makeOil(500 + i, false)); SPR.uoil.push(makeOil(600 + i, true)); }
  await step();
  SPR.ground = makeGround(); await step();
  genTrees();
  SPR.under = makeUnder(baseTrees); await step();
  G = { mode: 'menu', t: 0, P: new Float32Array(NT), trees: baseTrees.map(tr => ({ ...tr, health: 1 })), flowers: [], enemies: [], seeds: [], blobs: [], haz: [], parts: [], items: [], fx: [], walls: [], allies: [], bees: [], drops: [], wolf: null, tun: mk(400, 400), dispP: 0, filterKey: '', stats: {} };
  H = { x: WORLD / 2, y: WORLD / 2 + 40, vx: 0, vy: 0, face: 1, anim: 0, atkT: 0, inv: 0, down: 0, under: false, pw: {}, auto: {}, sm: {}, pas: {}, sp: {}, ab: {}, lv: 1 };
  AI = { train: 0 };
  V.cx = H.x - V.w / 2; V.cy = H.y - V.h / 2;
  makeThumbs(); $('acornImg').src = SPR.seed.toDataURL();
  for (const gd of ['m', 'f']) { const cv = document.querySelector(`.hpick[data-g="${gd}"] canvas`); const cx3 = cv.getContext('2d'); cx3.clearRect(0, 0, cv.width, cv.height); cx3.drawImage((gd === 'f' ? SPR.heroF : SPR.heroM)[0][0], 0, 0, cv.width, cv.height); }
  pickHero(HERO_G); setAuto(AUTOFIRE); setMusic(MUSIC);
  $('loading').textContent = ''; $('play').disabled = false;
  requestAnimationFrame(loop);
}
const SPEEDS = [1, 2, 0.5]; let speedIdx = 0;
function cycleSpeed() { if (G?.mode !== 'play' || G.paused) return; speedIdx = (speedIdx + 1) % 3; const sp = SPEEDS[speedIdx], lbl = sp === 0.5 ? '½' : String(sp); $('bSpeed').textContent = lbl + '×'; toast(t('speedT', lbl)); }
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const sp = SPEEDS[speedIdx];
  if (G.mode === 'play' && !G.paused && !G.shop) { if (sp === 2) { update(dt); if (G.mode === 'play') update(dt); } else update(dt * sp); syncPowerBtns(); }
  else if (G.mode === 'lose') { G.t += dt; G.endT += dt * 0.5; updateParticles(dt); }
  else if (G.mode === 'menu') G.t += dt;
  render(G.paused || G.shop ? 0 : dt * (G.mode === 'play' ? sp : 1));
}
function start() {
  initAudio(); AC?.resume();
  $('menu').classList.add('hidden'); $('end').classList.add('hidden');
  if (isTouch) { try { document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); } catch (_) { } }
  newGame();
}
$('play').disabled = true;
$('play').addEventListener('click', start);
$('again').addEventListener('click', start);
window.__dbg = () => ({ G, H, AI, input });
window.__step = (n, dt = 0.05) => { for (let i = 0; i < n && G.mode === 'play'; i++) update(dt); return { t: G.t, poll: G.poll, wave: G.wave, mode: G.mode, en: G.enemies.length, lives: H.lives, bosses: G.stats.bosses }; };
window.__power = p => p === 'bloom' ? special() : autoPower(p);
window.__spawn = ty => spawnEnemy(ty);
window.__set = (k, v) => { window[k] = v; };
window.__give = ty => collect({ type: ty, rar: RAR_OF[ty], x: H.x, y: H.y });
window.__drop = (luck) => dropItem(H.x + 60, H.y + 20, luck);
boot();
window.__gen = f => genPlat(f);
window.__poison = () => poisonHero();
window.__uai = () => UAI;
window.__openShop = () => openShop();

// solo in orizzontale: in verticale il gioco si mette in pausa
const portraitMQ = matchMedia('(orientation:portrait) and (max-width:700px)');
const onOrient = () => { if (portraitMQ.matches && G?.mode === 'play' && !G.paused) setPause(true); };
try { portraitMQ.addEventListener('change', onOrient); } catch (e) { portraitMQ.addListener?.(onOrient); }
window.__spr = () => SPR;
window.__ac = () => AC; window.__master = () => master;
