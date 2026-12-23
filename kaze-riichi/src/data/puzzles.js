/**
 * KAZE // RIICHI CLUB — Curated WWYD Trainer Puzzles, Table Themes & Yaku Reference
 */

export const WWYD_PUZZLES = [
  {
    id: 'nyc-daily-104',
    title: 'Daily #104 // Soho Five-Block Efficiency',
    difficulty: 'Intermediate • Ukeire Mastery',
    context: 'East 2 • Turn 6 • You are West (25,000 pts) • Dora Indicator: 3p (Dora is 4p)',
    handStr: '23467m34067p3368s',
    doraInd34: 11, // 3p -> Dora is 4p
    bestDiscardCode: '8s',
    secondBestCode: '6s',
    explanation:
      'Your hand already has 5 strong blocks: 234m (complete), 67m (ryanmen), 345p + 67p (double ryanmen complex holding both 4p Dora and Red 5p!), and 33s (pair). The 68s kanchan (closed 7s wait) is your 6th redundant block. Discarding 8s (or 6s) keeps maximum 1-shanten efficiency (20 tile acceptance outs) while retaining safe/flexible middle tiles.'
  },
  {
    id: 'nyc-daily-105',
    title: 'Daily #105 // Bushwick Push-or-Fold vs. Dealer Riichi',
    difficulty: 'Advanced • Defense & EV',
    context: 'South 1 • Turn 9 • Dealer (East) just declared RIICHI! • Dora Indicator: 7m (Dora is 8m)',
    handStr: '2378m23468p345s11z',
    doraInd34: 6, // 7m -> Dora is 8m
    bestDiscardCode: '1z',
    secondBestCode: '6p',
    explanation:
      'You are 1-shanten, but your 68p shape is a clumsy kanchan (closed 7p wait) and pushing raw 6p or 8m against a Dealer Riichi is negative EV. However, East Wind (1z) was just discarded by the Dealer 2 turns ago (Genbutsu = 100% safe), or breaking the pair of 1z allows you to fold safely while watching if you brick into Tenpai.'
  },
  {
    id: 'nyc-daily-106',
    title: 'Daily #106 // Chinatown Sanshoku vs. Speed',
    difficulty: 'Club Pro • Value vs. Speed',
    context: 'South 3 • Turn 5 • You are 4th place (16,200 pts) needing a Haneman comeback • Dora Indicator: 2s',
    handStr: '234m235p23478s777z',
    doraInd34: 19, // 2s -> Dora is 3s
    bestDiscardCode: '5p',
    secondBestCode: '7s',
    explanation:
      'In 4th place in South 3, a cheap 2,000-point hand will not save you. Discarding 5p locks in the 234 Sanshoku Doujun (Three Colored Straights = 2 han closed) alongside Chun (1 han), Dora 3s (1 han), and Riichi (1+ han) for a clean Mangan/Haneman comeback!'
  }
];

export const TABLE_THEMES = [
  {
    id: 'jade-classic',
    name: 'Mercer St. Jade & Bone Ivory',
    tier: 'Free Starter',
    badge: 'EQUIPPED',
    unlocked: true,
    matBg: 'radial-gradient(circle at 50% 45%, #134e3a 0%, #092c20 68%, #041710 100%)',
    matBorder: '#266d53',
    tileFace: 'linear-gradient(180deg, #fffdf9 0%, #f4efe4 100%)',
    tileBack: '#d97706',
    accent: '#10b981',
    desc: 'Classic tournament-grade emerald baize with warm bone-ivory tiles and amber bamboo backs.'
  },
  {
    id: 'les-midnight',
    name: 'LES Midnight Velvet & Gold',
    tier: 'KAZE Pro Club',
    badge: 'PRO PASS',
    unlocked: true,
    matBg: 'radial-gradient(circle at 50% 45%, #1e1b4b 0%, #0f172a 70%, #060913 100%)',
    matBorder: '#6366f1',
    tileFace: 'linear-gradient(180deg, #ffffff 0%, #eef2ff 100%)',
    tileBack: '#4f46e5',
    accent: '#818cf8',
    desc: 'Inspired by late-night Lower East Side basement parlors. Deep indigo velvet with brushed gold accents.'
  },
  {
    id: 'bushwick-crimson',
    name: 'Bushwick After-Hours Crimson',
    tier: 'Boutique Pack ($4.99)',
    badge: 'NYC DROP',
    unlocked: true,
    matBg: 'radial-gradient(circle at 50% 45%, #4c1d24 0%, #2a0d12 72%, #140507 100%)',
    matBorder: '#e11d48',
    tileFace: 'linear-gradient(180deg, #fffbfb 0%, #fce7f3 100%)',
    tileBack: '#be123c',
    accent: '#fb7185',
    desc: 'Velvet burgundy felt with rose-ivory tiles and crimson lacquer backs.'
  },
  {
    id: 'kyoto-hinoki',
    name: 'Kyoto Hinoki Cypress & Matcha',
    tier: 'Boutique Pack ($4.99)',
    badge: 'ARTISAN',
    unlocked: true,
    matBg: 'radial-gradient(circle at 50% 45%, #364128 0%, #1e2616 70%, #0f140a 100%)',
    matBorder: '#84cc16',
    tileFace: 'linear-gradient(180deg, #fefce8 0%, #f5f0d6 100%)',
    tileBack: '#65a30d',
    accent: '#a3e635',
    desc: 'Organic matcha woven linen surface paired with warm cypress-toned tiles.'
  }
];

export const YAKU_GUIDE = [
  { name: 'Riichi (立直)', han: '1 Han (Closed Only)', rule: 'Declare Tenpai with a closed hand and bet a 1,000-pt stick. Unlocks Ippatsu & Ura-Dora!' },
  { name: 'Tanyao / All Simples (断么九)', han: '1 Han (Open or Closed)', rule: 'Hand contains only numbered tiles 2 through 8 (no 1s, 9s, Winds, or Dragons).' },
  { name: 'Yakuhai / Honor Triplet (役牌)', han: '1 Han per Triplet (Open or Closed)', rule: 'Triplet (or Kan) of White/Green/Red Dragon, Round Wind (East), or your Seat Wind.' },
  { name: 'Pinfu (平和)', han: '1 Han (Closed Only)', rule: '4 sequences + non-value pair + two-sided (ryanmen) wait.' },
  { name: 'Chiitoitsu / 7 Pairs (七対子)', han: '2 Han / 25 Fu (Closed Only)', rule: 'Any 7 distinct pairs in a closed hand.' },
  { name: 'Toitoi / All Triplets (対々和)', han: '2 Han (Open or Closed)', rule: '4 triplets/kans and 1 pair.' },
  { name: 'Sanshoku Doujun (三色同順)', han: '2 Han Closed / 1 Han Open', rule: 'The same sequence (e.g., 2-3-4) in all three suits (Man, Pin, Sou).' },
  { name: 'Honitsu / Half Flush (混一色)', han: '3 Han Closed / 2 Han Open', rule: 'Tiles from only one numbered suit plus Winds/Dragons.' },
  { name: 'Chinitsu / Full Flush (清一色)', han: '6 Han Closed / 5 Han Open', rule: 'All 14 tiles belong to a single numbered suit (no honors).' }
];
