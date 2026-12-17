// Writes each blueprint mockup story to public/mockups as Lottie JSON (light
// and dark), for previewing or editing in other Lottie tools.
//   node scripts/export-mockups.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildStory } from '../lib/mockups/lottie.mjs';
import { cardiogram } from '../lib/mockups/cardiogram.story.mjs';
import { eda } from '../lib/mockups/eda.story.mjs';
import { scrycast } from '../lib/mockups/scrycast.story.mjs';

const out = new URL('../public/mockups/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const story of [cardiogram, eda, scrycast]) {
  for (const theme of ['light', 'dark']) {
    const file = new URL(`${story.id}-${theme}.json`, out);
    writeFileSync(file, JSON.stringify(buildStory(story, theme)));
    console.log(`wrote public/mockups/${story.id}-${theme}.json`);
  }
}
