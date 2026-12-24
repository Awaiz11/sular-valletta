/* The six rooms, what they cost and what the page says about them. Order: from the roof down. */
export const rooms = {
  white: { id: 6, name: 'White Room', mt: 'il-Kamra l-Bajda', hue: '#f4f0e6', rate: [195, 240, 285], bed: 'King, 180 cm', wash: 'Shower', steps: 70, size: 23, look: 'A glass door straight onto the terrace', good: 'Early risers, and people who like to be left alone at the top of things' },
  yellow: { id: 4, name: 'Yellow Room', mt: 'il-Kamra s-Safra', hue: '#dd9d1f', rate: [145, 175, 205], bed: 'Two singles, 90 cm each', wash: 'Shower', steps: 49, size: 23, look: 'One window on the street, one on the courtyard', good: 'Friends, sisters, a parent and a grown child' },
  blue: { id: 3, name: 'Blue Room', mt: 'il-Kamra l-Blu', hue: '#2f72b5', rate: [150, 185, 215], bed: 'Double, 160 cm', wash: 'Shower', steps: 49, size: 23, look: 'One window on the street, one on the courtyard', good: 'Anyone with something to write, or to finish reading' },
  red: { id: 1, name: 'Red Room', mt: 'il-Kamra l-Ħamra', hue: '#b3261f', rate: [175, 215, 250], bed: 'Four-poster king, 180 cm', wash: 'Bath and shower', steps: 24, size: 24, look: 'A painted balcony over the street', good: 'Anniversaries, and long arguments about which film to watch' },
  green: { id: 2, name: 'Green Room', mt: 'il-Kamra l-Ħadra', hue: '#2f7a56', rate: [165, 205, 240], bed: 'King, 180 cm', wash: 'Bath in the room, shower next to it', steps: 24, size: 24, look: 'A painted balcony over the street', good: 'People who read in the bath' },
  pink: { id: 5, name: 'Pink Room', mt: 'il-Kamra r-Roża', hue: '#e08f8a', rate: [135, 165, 195], bed: 'King, 180 cm', wash: 'Walk-in shower', steps: 0, size: 24, look: 'Double doors onto the courtyard', good: 'Tired knees, heavy suitcases and late risers' }
};
export const order = Object.keys(rooms);
/* which of the three prices a month has: 0 November to March, 1 April, May and October, 2 June to September */
export const season = m => m >= 5 && m <= 8 ? 2 : m === 3 || m === 4 || m === 9 ? 1 : 0;
export const extras = {
  car: { name: 'A car from the airport', note: 'Up to four people and their bags', price: 30 },
  boat: { name: 'Across the harbour in a dgħajsa', note: 'The old water taxi, rowed at sunset, for up to four', price: 45 },
  supper: { name: 'Supper in the cellar', note: 'Rabbit stew or stuffed marrows, on the night you arrive', price: 38, each: true },
  cot: { name: 'A cot for a baby', note: 'With its own small blanket', price: 0 }
};
export const paints = { Green: '#1f4a3a', Red: '#7d1f2c', Blue: '#1d4c84', Brown: '#7a4c1a', Teal: '#1c5a63' };

/* a key on its hook, with a tag in the colour of the room; without a key when somebody else has it */
export const key = (hue, gone) => `<svg viewBox="0 0 64 140" class="key" aria-hidden="true"><path class="hook" d="M32 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 8v7.5a5 5 0 0 0 9.6 1.8"/>${gone ? '' : `<g class="hang"><g transform="rotate(-9 32 22)"><path class="brass" fill-rule="evenodd" d="M32 18a11.5 11.5 0 0 1 3 22.6V44h2.5v4H35v41h7.5v5H39v3.5h3.500v5H35V108h-6V48h-2.500v-4H29v-3.400A11.500 11.500 0 0 1 32 18Zm0 5a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13Z"/></g><g transform="rotate(7 32 22)"><path class="cord" d="M32 24v32"/><path d="M17 72a15 15 0 0 1 30 0v53a2.500 2.500 0 0 1-2.500 2.500h-25A2.500 2.500 0 0 1 17 125Zm15-10.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" fill="${hue}" fill-rule="evenodd" class="tag"/><path class="line" d="M20.500 76a11.500 11.500 0 0 1 23 0v48h-23Z"/></g></g>`}</svg>`;
