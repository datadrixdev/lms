const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dellsmpan',
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

const MAP_FILE = path.join(__dirname, 'cloudinary-assets-map.json');
let assetMap = {};
if (fs.existsSync(MAP_FILE)) {
  try {
    assetMap = JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));
  } catch (e) {
    assetMap = {};
  }
}

// Add our already tested files
assetMap['/images/about/about1.png'] = 'https://res.cloudinary.com/dellsmpan/image/upload/v1795974453/datadrix/images/about/about1.png';
assetMap['/images/why-us-1.mp4'] = 'https://res.cloudinary.com/dellsmpan/video/upload/v1795974477/datadrix/videos/why-us-1.mp4';

function findFiles(dir, list = []) {
  if (!fs.existsSync(dir)) return list;
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      if (item !== 'node_modules' && item !== '.next' && item !== '.git') {
        findFiles(full, list);
      }
    } else {
      const ext = path.extname(item).toLowerCase();
      if (['.mp4', '.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'].includes(ext)) {
        list.push(full);
      }
    }
  }
  return list;
}

function uploadAsset(filePath, relPath) {
  return new Promise((resolve, reject) => {
    const ext = path.extname(filePath).toLowerCase();
    const isVideo = ext === '.mp4';
    const parsed = path.parse(relPath);
    // e.g. relPath = "images/team/ayush.png"
    // folder in cloudinary: "datadrix/" + parsed.dir.replace(/\\/g, '/')
    // public_id: parsed.name
    const folder = ('datadrix/' + parsed.dir).replace(/\\/g, '/');
    const public_id = parsed.name;

    const options = {
      folder,
      public_id,
      overwrite: true,
      resource_type: isVideo ? 'video' : 'image'
    };

    if (isVideo) {
      cloudinary.uploader.upload_large(filePath, options, (err, res) => {
        if (err) return reject(err);
        resolve(res.secure_url);
      });
    } else {
      cloudinary.uploader.upload(filePath, options, (err, res) => {
        if (err) return reject(err);
        resolve(res.secure_url);
      });
    }
  });
}

async function run() {
  const officialPublic = path.join('c:/Users/Dell/Desktop/datadrix official/public');
  const lmsPublic = path.join('c:/Users/Dell/Desktop/lms/public');

  const officialFiles = findFiles(officialPublic);
  const lmsFiles = findFiles(lmsPublic);

  const allAssets = [];

  for (const f of officialFiles) {
    const rel = path.relative(officialPublic, f).replace(/\\/g, '/');
    const key = '/' + rel;
    // exclude debug images
    if (rel.includes('debug_') || rel.includes('test_')) continue;
    allAssets.push({ full: f, rel, key });
  }

  for (const f of lmsFiles) {
    const rel = path.relative(lmsPublic, f).replace(/\\/g, '/');
    const key = '/' + rel;
    if (!allAssets.some(a => a.key === key)) {
      allAssets.push({ full: f, rel, key });
    }
  }

  console.log('Total assets to process: ' + allAssets.length);
  let uploaded = 0;
  let skipped = 0;

  for (const asset of allAssets) {
    if (assetMap[asset.key]) {
      skipped++;
      continue;
    }

    try {
      console.log(`[${uploaded + skipped + 1}/${allAssets.length}] Uploading ${asset.rel}...`);
      const url = await uploadAsset(asset.full, asset.rel);
      assetMap[asset.key] = url;
      uploaded++;
      console.log(`  -> ${url}`);
      // save periodically
      fs.writeFileSync(MAP_FILE, JSON.stringify(assetMap, null, 2));
    } catch (err) {
      console.error(`  ERROR uploading ${asset.rel}:`, err.message || err);
    }
  }

  fs.writeFileSync(MAP_FILE, JSON.stringify(assetMap, null, 2));
  console.log(`Finished! Uploaded: ${uploaded}, Skipped: ${skipped}, Total Mapped: ${Object.keys(assetMap).length}`);
}

run().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
