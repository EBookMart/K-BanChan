const http = require('http');

function fetchAndExtract(path) {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:3000' + path, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        const match = data.match(/<script type=\"application\/ld\+json\">([\s\S]*?)<\/script>/);
        if (match) {
          resolve(JSON.parse(match[1]));
        } else {
          reject(new Error('JSON-LD not found on ' + path));
        }
      });
    }).on('error', reject);
  });
}

(async () => {
  try {
    const ko = await fetchAndExtract('/ko');
    console.log('=== KO JSON-LD ===');
    console.log(JSON.stringify(ko, null, 2));

    const en = await fetchAndExtract('/en');
    console.log('\n=== EN JSON-LD ===');
    console.log(JSON.stringify(en, null, 2));

    const ar = await fetchAndExtract('/ar');
    console.log('\n=== AR JSON-LD ===');
    console.log(JSON.stringify(ar, null, 2));
  } catch(e) {
    console.error(e.message);
  }
})();
