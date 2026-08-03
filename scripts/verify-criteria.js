const fs = require('fs');

const types = JSON.parse(fs.readFileSync('data/generated/food_types.json', 'utf8'));
const ref = fs.readFileSync('docs/reference/classification-proposal.md', 'utf8');

const normalize = (str) => str.replace(/\s+/g, '').trim();

let allMatch = true;
console.log('코드 | 일치여부 | 차이점');

types.forEach(t => {
  const criteria = (t.translations.ko?.criteria || '').trim();
  
  const searchName = t.type_name.trim();
  const regex = new RegExp('^' + searchName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\|\\s*(.+?)\\s*\\|', 'm');
  const match = ref.match(regex);
  
  if (match) {
    const refCriteria = match[1].trim();
    if (normalize(criteria) === normalize(refCriteria)) {
      console.log(t.id + ' | Y | -');
    } else {
      console.log(t.id + ' | N | Sheet: [' + criteria + '] vs Ref: [' + refCriteria + ']');
      allMatch = false;
    }
  } else {
    console.log(t.id + ' | ? | Could not find ' + searchName + ' in ref');
  }
});
if (allMatch) console.log('ALL MATCHED!');
