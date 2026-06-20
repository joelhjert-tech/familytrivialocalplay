#!/usr/bin/env node
// One-off script: assigns a curated category/subcategory/theme taxonomy to every
// pack in data/question-packs/. Safe to re-run — it overwrites the same fields
// deterministically based on pack id / existing title.

import { promises as fs } from 'node:fs';
import path from 'node:path';

const PACK_DIR = path.join(process.cwd(), 'data', 'question-packs');

// otq-<key>-NNN -> curated taxonomy
const OTQ_MAP = {
  animals: { category: 'Nature & Animals', subcategory: 'Animals', theme: 'Animals' },
  'brain-teasers': { category: 'General Knowledge', subcategory: 'Brain Teasers', theme: 'Brain Teasers' },
  celebrities: { category: 'Pop Culture', subcategory: 'Celebrities', theme: 'Celebrities' },
  entertainment: { category: 'Movies & TV', subcategory: 'Entertainment', theme: 'Entertainment' },
  'for-kids': { category: 'Kids', subcategory: 'For Kids', theme: 'For Kids' },
  general: { category: 'General Knowledge', subcategory: 'General Knowledge', theme: 'General Knowledge' },
  geography: { category: 'Geography', subcategory: 'Geography', theme: 'Geography' },
  history: { category: 'History', subcategory: 'History', theme: 'History' },
  hobbies: { category: 'Hobbies & Lifestyle', subcategory: 'Hobbies', theme: 'Hobbies' },
  movies: { category: 'Movies & TV', subcategory: 'Movies', theme: 'Movies' },
};

// hand-curated metadata for the 17 original manual packs
const MANUAL_MAP = {
  '1950s-food': { category: 'Hobbies & Lifestyle', subcategory: 'Food & Drink', theme: '1950s Food', decade: '1950s' },
  '1980s-pop-culture': { category: 'Pop Culture', subcategory: 'Pop Culture', theme: '1980s Pop Culture', decade: '1980s' },
  '1990s-throwback': { category: 'Pop Culture', subcategory: 'Pop Culture', theme: '90s Throwback', decade: '1990s' },
  'computer-trivia': { category: 'Science, Tech & Gaming', subcategory: 'Technology', theme: 'Computers' },
  'disney-channel': { category: 'Movies & TV', subcategory: 'TV', theme: 'Disney' },
  'disney-trivia': { category: 'Movies & TV', subcategory: 'Movies', theme: 'Disney' },
  'famous-monuments': { category: 'Geography', subcategory: 'Landmarks', theme: 'Famous Monuments' },
  'food-trivia': { category: 'Hobbies & Lifestyle', subcategory: 'Food & Drink', theme: 'Food & Drink' },
  general: { category: 'General Knowledge', subcategory: 'Party Trivia', theme: 'Mixed / Party' },
  'greece-geography': { category: 'Geography', subcategory: 'Geography', theme: 'Greece' },
  'guess-the-flag': { category: 'Geography', subcategory: 'Flags', theme: 'Flags' },
  'pokemon-tcg': { category: 'Science, Tech & Gaming', subcategory: 'Gaming', theme: 'Pokémon' },
  'sci-fi-movies': { category: 'Movies & TV', subcategory: 'Movies', theme: 'Sci-Fi' },
  'science-and-nature': { category: 'Science, Tech & Gaming', subcategory: 'Science', theme: 'Science & Nature' },
  'swedish-history': { category: 'History', subcategory: 'History', theme: 'Sweden' },
  'world-geography': { category: 'Geography', subcategory: 'Geography', theme: 'World Geography' },
};

async function main() {
  const files = (await fs.readdir(PACK_DIR)).filter((f) => f.endsWith('.json') && f !== 'template.json');
  let tagged = 0;

  for (const file of files) {
    const filePath = path.join(PACK_DIR, file);
    const pack = JSON.parse(await fs.readFile(filePath, 'utf8'));
    const id = pack.id || file.replace(/\.json$/, '');

    let meta;
    const otqMatch = id.match(/^otq-(.+)-\d{3}$/);
    if (otqMatch && OTQ_MAP[otqMatch[1]]) {
      meta = OTQ_MAP[otqMatch[1]];
    } else if (MANUAL_MAP[id]) {
      meta = MANUAL_MAP[id];
    } else {
      console.warn(`  Skipping unmapped pack: ${id}`);
      continue;
    }

    pack.category = meta.category;
    pack.subcategory = meta.subcategory;
    pack.theme = meta.theme;
    if (meta.decade) pack.decade = meta.decade;

    await fs.writeFile(filePath, JSON.stringify(pack, null, 2));
    tagged += 1;
  }

  console.log(`Tagged ${tagged}/${files.length} packs.`);
}

main();
