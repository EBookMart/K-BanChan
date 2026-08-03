import fs from 'fs';
import path from 'path';
import { getRecipeSchema } from '../src/lib/schema/recipe';

const banchansData = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/generated/banchan.json'), 'utf8'));
const banchan = banchansData.find((b: any) => b.slug === 'gyeran-mari-01');

if (banchan) {
  // Mock LocalizedBanchan
  const localizedBanchan = {
    ...banchan,
    ...banchan.translations['ko']
  };

  const schema = getRecipeSchema({ banchan: localizedBanchan, locale: 'ko' });
  console.log(JSON.stringify({ '@context': 'https://schema.org', ...schema }, null, 2));
} else {
  console.log('Banchan not found');
}
