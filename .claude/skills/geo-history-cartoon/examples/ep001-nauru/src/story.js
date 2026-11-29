// story.js — EP001 THE ISLAND THAT SOLD ITSELF: the single source of truth for timing.
// Voice start times are placed against the real take lengths (voices/dur.json); every picture event reads from here.
export const DUR = 84;
export const LINES = [
  { id: 'N1', who: 'NARRATOR', t: 0.5, text: 'This tiny island became one of the richest countries per person on Earth. Then, its greatest source of wealth nearly disappeared.',
    cards: ['This tiny island became one of the richest countries **per person** on Earth.', 'Then, its greatest source of wealth **nearly disappeared.**'] },
  { id: 'N2', who: 'NARRATOR', t: 8.4, text: 'Nauru is a tiny Pacific nation, covering just about 21 square kilometres.', cards: ['Nauru is a tiny Pacific nation,', 'covering just about **21 square kilometres.**'] },
  { id: 'N3', who: 'NARRATOR', t: 15.4, text: 'Beneath its surface lay an extraordinary natural resource: phosphate, a valuable ingredient in agricultural fertilisers.',
    cards: ['Beneath its surface lay an extraordinary natural resource:', '**phosphate**, a valuable ingredient in agricultural fertilisers.'] },
  { id: 'A1', who: 'ASSISTANT', t: 23.5, text: 'Wait... people actually pay for this?', cards: ['Wait... people actually **pay** for this?'] },
  { id: 'N4', who: 'NARRATOR', t: 26.3, text: 'Quite a lot, actually.', cards: ['Quite a lot, actually.'] },
  { id: 'N5', who: 'NARRATOR', t: 29.3, text: "After independence in 1968, Nauru gained control of its phosphate industry. Export revenues transformed the country's economy.",
    cards: ['After independence in **1968**, Nauru gained control of its phosphate industry.', "Export revenues **transformed** the country's economy."] },
  { id: 'A2', who: 'ASSISTANT', t: 40.7, text: 'Should we save some of this for the future?', cards: ['Should we **save** some of this for the future?'] },
  { id: 'O1', who: 'OFFICIAL', t: 43.2, text: 'Of course. Right after this investment.', cards: ['Of course. Right after **this investment.**'] },
  { id: 'N6', who: 'NARRATOR', t: 46.4, text: 'Some of the wealth was invested for future generations. But poor investment decisions and heavy spending weakened those savings.',
    cards: ['Some of the wealth was invested for future generations.', 'But **poor investment decisions** and heavy spending weakened those savings.'] },
  { id: 'N7', who: 'NARRATOR', t: 54.3, text: 'But phosphate was finite. As the richest deposits were depleted, revenues fell, investments lost value, and much of the island was left severely damaged.',
    cards: ['But phosphate was **finite.**', 'As the richest deposits were depleted, revenues fell,', 'investments lost value, and much of the island was left **severely damaged.**'] },
  { id: 'A3', who: 'ASSISTANT', t: 66.8, text: "So... what's Plan B?", cards: ["So... what's **Plan B?**"] },
  { id: 'N8', who: 'NARRATOR', t: 70.4, text: "Nauru's story reveals the danger of building an economy around a resource that cannot last forever.",
    cards: ["Nauru's story reveals the danger of building an economy", 'around a resource that **cannot last forever.**'] },
  { id: 'N9', who: 'NARRATOR', t: 76.8, text: "Sometimes, a country's greatest treasure can become its greatest challenge.", cards: ["Sometimes, a country's greatest **treasure**", 'can become its greatest **challenge.**'] },
];
export const COL = { NARRATOR: '#ffffff', ASSISTANT: '#ffb59e', OFFICIAL: '#9fe3e0' };
// scene blocks (which set is on screen) and the transitions between them
export const BLOCKS = [
  [0.0, 22.75, 'world'],     // S01 wealth orbit → S02 globe dive → S03 tropics, time-lapse, cross-section
  [22.75, 29.0, 'field'],    // S03b the assistant and the sample (paper stage)
  [29.0, 38.6, 'world'],     // S04 mine, cantilever, ship, route → chart
  [38.6, 52.7, 'office'],    // S05 the money machine
  [52.7, 64.3, 'world'],     // S06 when the island ran out
  [64.3, 70.0, 'office'],    // S06b Plan B
  [70.0, 84.0, 'world'],     // S07 the price of a fortune → back to Earth
];
// transitions: [t0, t1, from, to, kind, opts]
export const TRANS = [
  [22.35, 22.95, 'world', 'field', 'match', { zoom: 1.35 }],     // the phosphate layer of the section → the same layer under her feet
  [28.55, 29.35, 'field', 'world', 'iris', { cx: .5, cy: .5 }],   // into the rock sample → the mine
  [52.2, 52.9, 'office', 'world', 'match', { zoom: 1.08 }],       // the desk model → the real island
  [64.15, 64.4, 'world', 'office', 'cut', {}],                    // hard cut (the punchline set-up)
  [69.45, 70.25, 'office', 'world', 'match', { zoom: 1.25 }],   // the push into the office window dissolves onto the island
];
// the island's history state (0 … 1 of the documented mining history) and the built coast, by time
export const K = {
  wealthIn: [0.2, 1.4], wealthOut: [3.6, 5.2], scar: [3.4, 5.8], title: [5.9, 9.3],
  rewind: [14.5, 15.5], section: [19.4, 20.4], layer: [20.1, 22.3],
  enter: [22.75, 23.4], react: [27.6, 28.5],
  tags: [[29.4, 31.6, 1906, 'Mining begins · German rule, British company'], [31.6, 33.5, 1920, 'British Phosphate Commissioners · UK, Australia, NZ'],
    [33.5, 35.4, 1968, 'Independence'], [35.4, 37.7, 1970, 'Nauru takes over the industry']],
  route: [36.0, 37.6], chart: [37.5, 38.9],
  astEnter: [38.9, 40.1], place: [40.1, 40.6], reach: [43.0, 43.45], open: [43.45, 44.05], pop: [44.05, 44.9], collapse: [49.0, 50.0], push: [49.4, 52.4],
  ledger: [64.55, 65.35], look: [65.95, 66.6],
  orbit: [70.2, 75.8], pull: [75.6, 81.6], end: [80.9, 84.0],
};
