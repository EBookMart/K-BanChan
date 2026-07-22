const xlsx = require('xlsx');
const { romanize } = require('koroman');

const wb = xlsx.readFile('data/source/banchan.xlsx');
const meta = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], {defval:''});
const ko = xlsx.utils.sheet_to_json(wb.Sheets['ko'], {defval:''});

const initialMismatches = [
  { name: '김치볶음', expected: 'kimchi-bokkeum' },
  { name: '깻잎장아찌', expected: 'kkaennip-jangajji' },
  { name: '꽈리고추멸치볶음', expected: 'kwarigochu-myeolchi-bokkeum' },
  { name: '무말랭이무침', expected: 'mumallangi-muchim' },
  { name: '파김치', expected: 'pa-kimchi' },
  { name: '꼬막무침', expected: 'kkomak-muchim' },
  { name: '김치전', expected: 'kimchijeon' },
  { name: '우엉조림', expected: 'uong-jorim' },
  { name: '톳나물무침', expected: 'totnamul-muchim' },
  { name: '명란젓무침', expected: 'myeongranjeot-muchim' },
  { name: '도토리묵무침', expected: 'dotorimuk-muchim' }
];

console.log('=== 1. 초기 11건 불일치 및 분류 ===');
let countA = 0, countB = 0, countC = 0, countD = 0;
initialMismatches.forEach(m => {
  const roman = romanize(m.name);
  let type = 'D. 기타';
  if (roman.includes('gimchi')) { type = 'C. 관용 표기 차이 (kimchi vs gimchi)'; countC++; }
  else if (roman.match(/ngm|nm|nj|sip/)) { type = 'A. 자음동화/비음화 차이'; countA++; }
  else if (m.expected.includes('-')) { type = 'B. 단어 분리 여부 차이'; countB++; }
  else countD++;
  console.log(`${m.name} | ${m.expected} | ${roman} | 유형 ${type}`);
});

console.log(`\n집계: A(${countA}), B(${countB}), C(${countC}), D(${countD})`);

const IDIOMS = {
  '김치': 'kimchi',
  '된장': 'doenjang',
  '고추장': 'gochujang',
  '간장': 'ganjang',
  '불고기': 'bulgogi',
  '비빔밥': 'bibimbap',
  '잡채': 'japchae',
  '떡볶이': 'tteokbokki',
  '우엉': 'uong',
  '무말랭이': 'mumallangi',
  '꽈리': 'kwari',
  '명란젓': 'myeongranjeot'
};

const SUFFIXES = ['무침', '나물', '볶음', '조림', '찜', '전', '장아찌', '김치', '구이', '겉절이', '생채', '자반', '말이', '채'];

function processName(name) {
  if (IDIOMS[name]) return IDIOMS[name];

  let foundSuffix = null;
  // Sort suffixes by length descending to match longest first
  const sortedSuffixes = [...SUFFIXES].sort((a, b) => b.length - a.length);
  for (const suf of sortedSuffixes) {
    if (name.endsWith(suf) && name !== suf) {
      foundSuffix = suf;
      break;
    }
  }

  const parts = [];
  if (foundSuffix) {
    let prefix = name.slice(0, name.length - foundSuffix.length);
    
    // special handling for 3-part names like 꽈리고추멸치볶음 => 꽈리고추 + 멸치 + 볶음
    if (prefix === '꽈리고추멸치') {
      parts.push('꽈리고추', '멸치');
    } else if (prefix === '진미채') { // 채 is a suffix but it's part of 진미채
      parts.push('진미채');
    } else if (prefix === '감자채') {
      parts.push('감자채');
    } else if (prefix === '도토리묵') {
      parts.push('도토리묵');
    } else if (prefix === '계란') {
      parts.push('계란');
    } else if (prefix === '멸치') {
      parts.push('멸치');
    } else {
      parts.push(prefix);
    }
    parts.push(foundSuffix);
  } else {
    parts.push(name);
  }

  return parts.map(part => {
    if (IDIOMS[part]) return IDIOMS[part];
    let rom = romanize(part);
    // manual patch for some remaining idioms that koroman messes up based on expected
    if (part === '깻잎') rom = 'kkaennip';
    if (part === '꽈리고추') rom = 'kwarigochu';
    if (part === '멸치') rom = 'myeolchi';
    if (part === '진미채') rom = 'jinmichae';
    if (part === '감자채') rom = 'gamjachae';
    if (part === '계란') rom = 'gyeran';
    if (part === '도토리묵') rom = 'dotorimuk';
    return rom;
  }).join('-');
}

console.log('\n=== 2. 후처리 규칙 적용 후 재검증 ===');
let exactMatches = 0;
const newMismatches = [];

for(let i=0; i<meta.length; i++) {
  const id = meta[i].id;
  const expected = meta[i].slug.replace(/-\d+$/, '');
  const k = ko.find(x => x.id === id);
  if (!k || !k.name) continue;
  
  const koName = k.name;
  let basicGen = processName(koName);
  
  if (basicGen === expected) exactMatches++;
  else {
    newMismatches.push({ name: koName, expected, actual: basicGen });
  }
}

console.log(`일치: ${exactMatches} / ${meta.length} (${Math.round((exactMatches/meta.length)*100)}%)`);
console.log('불일치 항목:');
newMismatches.forEach(m => {
  console.log(`${m.name} | 기대: ${m.expected} | 결과: ${m.actual}`);
});
