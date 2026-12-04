import {
  getAllBanchan,
  getBanchanBySlug,
  getFoodGroups,
  getFoodTypes,
  getCountByFoodType
} from './src/lib/banchan-v2';

console.log("getAllBanchan('ko') length:", getAllBanchan('ko', true).length);
console.log("getAllBanchan('en') length:", getAllBanchan('en', true).length);

const gyeran = getBanchanBySlug('gyeran-mari-01', 'ko', true);
console.log("getBanchanBySlug('gyeran-mari-01', 'ko'):", gyeran ? gyeran.name : 'Not Found');

const groups = getFoodGroups('ko');
console.log("getFoodGroups('ko') length:", groups.length);

const typesC = getFoodTypes('ko', 'C');
console.log("getFoodTypes('ko', 'C'):", typesC.map(t => t.id).join(', '));

const types = getFoodTypes('ko');
console.log("getCountByFoodType():");
types.forEach(t => {
  console.log(`  ${t.id}: ${getCountByFoodType(t.id, 'ko', true)}`);
});
