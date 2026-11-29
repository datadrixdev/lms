const fs = require('fs');
const path = require('path');

const MAP_FILE = path.join(__dirname, 'cloudinary-assets-map.json');
if (!fs.existsSync(MAP_FILE)) {
  console.error('Map file not found:', MAP_FILE);
  process.exit(1);
}

const assetMap = JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));

// Aliases
if (assetMap['/images/ecommerce-churn-banner.jpg']) {
  assetMap['/static/images/ecommerce-churn-banner.jpg'] = assetMap['/images/ecommerce-churn-banner.jpg'];
}

// Add absolute domain variants
for (const key of Object.keys(assetMap)) {
  if (key.startsWith('/images/')) {
    assetMap['https://www.datadrix.com' + key] = assetMap[key];
    assetMap['http://www.datadrix.com' + key] = assetMap[key];
  }
}

// Sort keys by length descending so longer paths match first
const keys = Object.keys(assetMap).sort((a, b) => b.length - a.length);

console.log('Total replacement keys:', keys.length);

function replaceInDir(dir, stats = { filesChecked: 0, replacements: 0, filesModified: [] }) {
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      if (item !== 'node_modules' && item !== '.next' && item !== '.git') {
        replaceInDir(full, stats);
      }
    } else if (/\.(tsx|ts|jsx|js|css|json)$/.test(item)) {
      stats.filesChecked++;
      let content = fs.readFileSync(full, 'utf8');
      let modified = false;

      for (const key of keys) {
        const cdnUrl = assetMap[key];
        if (content.includes(key)) {
          // Check occurrences
          const parts = content.split(key);
          const newParts = [];
          for (let i = 0; i < parts.length - 1; i++) {
            const prevSlice = parts[i].slice(-35);
            // If already preceded by cloudinary url or res.cloudinary.com, don't replace
            if (prevSlice.includes('cloudinary.com')) {
              newParts.push(parts[i] + key);
            } else {
              newParts.push(parts[i] + cdnUrl);
              stats.replacements++;
              modified = true;
            }
          }
          newParts.push(parts[parts.length - 1]);
          content = newParts.join('');
        }
      }

      if (modified) {
        fs.writeFileSync(full, content, 'utf8');
        stats.filesModified.push(full);
      }
    }
  }
  return stats;
}

console.log('--- REPLACING IN DATADRIX OFFICIAL ---');
const offStats = replaceInDir('c:/Users/Dell/Desktop/datadrix official/src');
console.log(`Checked ${offStats.filesChecked} files, made ${offStats.replacements} replacements in ${offStats.filesModified.length} files.`);
offStats.filesModified.forEach(f => console.log('  Modified:', path.relative('c:/Users/Dell/Desktop/datadrix official', f)));

console.log('--- REPLACING IN LMS ---');
const lmsStats = replaceInDir('c:/Users/Dell/Desktop/lms/src');
console.log(`Checked ${lmsStats.filesChecked} files, made ${lmsStats.replacements} replacements in ${lmsStats.filesModified.length} files.`);
lmsStats.filesModified.forEach(f => console.log('  Modified:', path.relative('c:/Users/Dell/Desktop/lms', f)));
