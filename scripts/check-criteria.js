const fs = require('fs');
const xlsx = require('xlsx');

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const wb = xlsx.readFile('data/source/banchan.xlsx');
const typeSheet = xlsx.utils.sheet_to_json(wb.Sheets['_food_types']);
const refFile = fs.readFileSync('docs/reference/classification-proposal.md', 'utf8');

const results = [];
let diffFound = false;

typeSheet.forEach(row => {
  const criteria = row.criteria_ko || '';
  const searchRegex = new RegExp(escapeRegExp(row.type_name) + '\\s*\\|\\s*([^|]+)\\|');
  const match = refFile.match(searchRegex);
  const refCriteria = match ? match[1].trim() : 'NOT_FOUND';
  
  if (criteria !== refCriteria && refCriteria !== 'NOT_FOUND') {
    results.push({ code: row.id, name: row.type_name, sheet: criteria, ref: refCriteria });
    diffFound = true;
    row.criteria_ko = refCriteria;
  }
});

if (diffFound) {
  wb.Sheets['_food_types'] = xlsx.utils.json_to_sheet(typeSheet);
  xlsx.writeFile(wb, 'data/source/banchan.xlsx');
  
  const wb2 = xlsx.readFile('data-source/banchan-50.xlsx');
  const typeSheet2 = xlsx.utils.sheet_to_json(wb2.Sheets['_food_types']);
  typeSheet2.forEach(row => {
    const searchRegex = new RegExp(escapeRegExp(row.type_name) + '\\s*\\|\\s*([^|]+)\\|');
    const match = refFile.match(searchRegex);
    if (match) row.criteria_ko = match[1].trim();
  });
  wb2.Sheets['_food_types'] = xlsx.utils.json_to_sheet(typeSheet2);
  xlsx.writeFile(wb2, 'data-source/banchan-50.xlsx');
  console.log('Fixed diffs in excel files');
}

console.log('--- CRITERIA DIFF ---');
if (results.length === 0) {
  console.log('All matched!');
} else {
  results.forEach(r => console.log(r.code + ' | ' + r.sheet + ' | ' + r.ref));
}
