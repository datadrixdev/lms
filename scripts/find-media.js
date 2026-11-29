const fs = require('fs');
const path = require('path');

function findMediaStrings(dir) {
  const results = [];
  function scan(d) {
    for (const f of fs.readdirSync(d)) {
      const full = path.join(d, f);
      if (fs.statSync(full).isDirectory()) {
        if (f !== 'node_modules' && f !== '.next' && f !== '.git') scan(full);
      } else if (/\.(tsx|ts|jsx|js|css|json)$/.test(f)) {
        const content = fs.readFileSync(full, 'utf8');
        const regex = /['"`]([^'"`\r\n]*?\.(?:png|jpg|jpeg|webp|mp4|svg))['"`]/gi;
        let m;
        while ((m = regex.exec(content)) !== null) {
          results.push({ file: full, match: m[1] });
        }
      }
    }
  }
  scan(dir);
  return results;
}

const officialMatches = findMediaStrings('c:/Users/Dell/Desktop/datadrix official/src');
const uniqueOff = Array.from(new Set(officialMatches.map(m => m.match))).sort();
console.log('--- Unique official media strings (' + uniqueOff.length + ') ---');
console.log(JSON.stringify(uniqueOff, null, 2));

const lmsMatches = findMediaStrings('c:/Users/Dell/Desktop/lms/src');
const uniqueLms = Array.from(new Set(lmsMatches.map(m => m.match))).sort();
console.log('--- Unique lms media strings (' + uniqueLms.length + ') ---');
console.log(uniqueLms);
