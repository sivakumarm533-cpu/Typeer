// Touch-typing curriculum. Each lesson has a fixed practice text generated
// deterministically from its key set, so progress is stable across reloads.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Make drill text: groups of 2-5 characters drawn from `keys`. */
function drill(keys, seed, groups = 18, minLen = 2, maxLen = 5) {
  const r = rng(seed);
  const chars = [...keys];
  const out = [];
  for (let i = 0; i < groups; i++) {
    const len = minLen + Math.floor(r() * (maxLen - minLen + 1));
    let g = '';
    for (let j = 0; j < len; j++) g += chars[Math.floor(r() * chars.length)];
    out.push(g);
  }
  return out.join(' ');
}

const LEVELS = [
  { level: 1, name: 'Home Row', tip: 'Rest your fingers on A S D F and J K L ;. Feel the bumps on F and J.' },
  { level: 2, name: 'Top Row', tip: 'Reach up from the home row and return your fingers each time.' },
  { level: 3, name: 'Bottom Row', tip: 'Curl your fingers slightly to reach down, keeping your wrists still.' },
  { level: 4, name: 'Capital Letters', tip: 'Use the Shift key on the opposite hand to the letter you are typing.' },
  { level: 5, name: 'Numbers & Symbols', tip: 'Keep your eyes on the screen and reach for the number row with the same finger.' },
  { level: 6, name: 'Common Words', tip: 'Think in whole words, not single letters.' },
  { level: 7, name: 'Sentences', tip: 'Keep a steady rhythm and use the Space bar with either thumb.' },
  { level: 8, name: 'Paragraphs', tip: 'Stay relaxed. Accuracy first, then speed.' },
];

const DEFS = [
  // Level 1
  { level: 1, title: 'Left Hand: A S D F', desc: 'Place your left fingers on A S D F.', text: drill('asdf', 11) },
  { level: 1, title: 'Right Hand: J K L ;', desc: 'Place your right fingers on J K L ;.', text: drill('jkl;', 12) },
  { level: 1, title: 'Home Row Together', desc: 'Both hands on the home row, including G and H.', text: drill('asdfghjkl;', 13, 20) },
  { level: 1, title: 'Home Row Words', desc: 'Real words from home-row letters.', text: 'all ask dad fall glad flask salad lad sad has had gas gal jag a lass; add; ask dad; half a flask; a glad lad; fall flag' },
  // Level 2
  { level: 2, title: 'Top Row: Left Hand', desc: 'Q W E R T with home-row returns.', text: drill('qwertasdf', 21) },
  { level: 2, title: 'Top Row: Right Hand', desc: 'Y U I O P with home-row returns.', text: drill('yuiopjkl', 22) },
  { level: 2, title: 'Top Row Together', desc: 'All of QWERTYUIOP.', text: drill('qwertyuiop', 23, 20) },
  { level: 2, title: 'Top Row Words', desc: 'Words using the top and home rows.', text: 'type quite write pretty report purple your power tiger people quiet equal output please upper outer yours' },
  // Level 3
  { level: 3, title: 'Bottom Row: Left Hand', desc: 'Z X C V B with home-row returns.', text: drill('zxcvbasdf', 31) },
  { level: 3, title: 'Bottom Row: Right Hand', desc: 'N M , . / with home-row returns.', text: drill('nm,./jkl', 32) },
  { level: 3, title: 'Bottom Row Together', desc: 'All of ZXCVBNM.', text: drill('zxcvbnm', 33, 20) },
  { level: 3, title: 'All Letter Rows', desc: 'Mix of all three rows.', text: 'the quick brown fox jumps over a lazy dog and zebra vex cab mix zoom box jazz buzz fix wax calm vibe numb' },
  // Level 4
  { level: 4, title: 'Capitals: Left Hand', desc: 'Right Shift with left-hand capitals.', text: 'Apple Bread Cat Dog East Fish Great Table Water Quick Rain Star Zebra Xenon Very' },
  { level: 4, title: 'Capitals: Right Hand', desc: 'Left Shift with right-hand capitals.', text: 'Happy Jump King Lemon Mango Nest Over Pink Yellow Umbrella India Hello Open July' },
  { level: 4, title: 'Names and Places', desc: 'Capital letters in real names.', text: 'London Paris Sarah David Tokyo Mary Peter Canada Brazil Monday Friday Africa Emma Oliver' },
  { level: 4, title: 'Capital Mix', desc: 'Capitals mixed with lowercase text.', text: 'Tom and Anna Visit New York In June. Our Friend Kate Likes Rome. The Dog Is Named Max.' },
  // Level 5
  { level: 5, title: 'Numbers 1-5', desc: 'Left-hand number row.', text: drill('12345', 51, 16) },
  { level: 5, title: 'Numbers 6-0', desc: 'Right-hand number row.', text: drill('67890', 52, 16) },
  { level: 5, title: 'All Numbers', desc: 'The complete number row.', text: '2024 1989 3.14 100 365 7 days 24 hours 12 months 5 senses 60 minutes 8 planets 9 lives 404 1234567890' },
  { level: 5, title: 'Symbols', desc: 'Common punctuation and symbols.', text: 'a+b=c; 5*6=30; 10-4=6; (x) [y] {z} 20% $15 #1 @home a&b "yes" \'no\' what? yes! 3<5 8>2' },
  // Level 6
  { level: 6, title: 'Top 50 Words I', desc: 'The most common English words.', text: 'the of and to in is you that it he was for on are as with his they at be this from have or by one had not but what all were when we there can an your which their said if do will each about how up out them then she many some so these would other into has more her two like him see time could no make than first been its who now people my made over did down only way find use may water long little very after words called just where most know' },
  { level: 6, title: 'Top 50 Words II', desc: 'More everyday vocabulary.', text: 'get through back much before go good new write our me man too any day same right look think also around another came come work three word must because does part even place well such here take why things help put years different away again off went old number great tell men say small every found still between name should home big give air line set own under read last never us left end along while might next sound below saw something thought both few those always looked show large often together asked house' },
  { level: 6, title: 'Tricky Words', desc: 'Words that are easy to mistype.', text: 'receive separate definitely necessary occasion embarrass accommodate privilege government environment beautiful calendar library rhythm weird February Wednesday restaurant interesting temperature' },
  // Level 7
  { level: 7, title: 'Simple Sentences', desc: 'Short, clear sentences.', text: 'The cat sat on the mat. I like to read books. We went to the park today. She has a red bike. The sun is very bright. My dog likes to run.' },
  { level: 7, title: 'Pangrams', desc: 'Sentences that use every letter.', text: 'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump. Sphinx of black quartz, judge my vow.' },
  { level: 7, title: 'Everyday Sentences', desc: 'Punctuation and longer sentences.', text: 'Could you please send me the report by Friday? Thanks! I will be there at 9:30, but the meeting starts at 10. It was a long day, yet we finished the work together.' },
  // Level 8
  { level: 8, title: 'Paragraph: Nature', desc: 'Practice with a full paragraph.', text: 'Forests are home to millions of living things. Tall trees reach for the sunlight while ferns and moss cover the ground below. Birds build nests in the branches, and small animals search the leaves for food. A healthy forest cleans the air and protects the soil, so it is important to look after these special places.' },
  { level: 8, title: 'Paragraph: Technology', desc: 'A longer paragraph with varied vocabulary.', text: 'Computers have changed the way we live, work and learn. Today, a student can read a book from another country, speak with a teacher across the ocean, and publish a story for the world to see, all in a single afternoon. Typing quickly and accurately is one of the most useful skills in this digital age, because it saves time and lets your ideas flow freely.' },
  { level: 8, title: 'Final Challenge', desc: 'Prove your skills with a mixed paragraph.', text: 'On March 3rd, 2025, a group of 24 students travelled to Edinburgh, Scotland, for a science fair. "It was amazing," said Priya, who won second place. Her project - a solar-powered water filter - cost just $18 to build. Judges praised its simplicity, accuracy and clever design; many hope to see it used in villages around the world.' },
];

const counters = {};
export const LESSONS = DEFS.map((d) => {
  counters[d.level] = (counters[d.level] || 0) + 1;
  return { ...d, id: `L${d.level}-${counters[d.level]}`, order: counters[d.level] };
});

export const LEVEL_INFO = LEVELS.map((lv) => ({ ...lv, lessons: LESSONS.filter((l) => l.level === lv.level) }));

/** Minimum accuracy (%) required to complete a lesson. */
export const PASS_ACCURACY = 90;
