const Database = require('better-sqlite3');
const path = require('path');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dellsmpan',
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

const dbPath = path.join(__dirname, '..', 'data', 'datadrix_lms.db');
const db = new Database(dbPath);

async function run() {
  const rows = db.prepare('SELECT id, title, image_url FROM case_studies').all();
  console.log(`Found ${rows.length} case studies in DB.`);

  for (const cs of rows) {
    if (cs.image_url && cs.image_url.startsWith('data:image/')) {
      console.log(`Uploading base64 image for Case Study #${cs.id}: "${cs.title}"...`);
      try {
        const uploadRes = await cloudinary.uploader.upload(cs.image_url, {
          folder: 'datadrix/case-studies',
          public_id: `cs_${cs.id}_banner`,
          overwrite: true,
          resource_type: 'image'
        });
        const cdnUrl = uploadRes.secure_url;
        console.log(`  -> Uploaded! CDN URL: ${cdnUrl}`);

        db.prepare('UPDATE case_studies SET image_url = ? WHERE id = ?').run(cdnUrl, cs.id);
        console.log(`  -> Updated DB record #${cs.id}`);
      } catch (err) {
        console.error(`  ERROR uploading #${cs.id}:`, err.message || err);
      }
    } else if (cs.image_url && (cs.image_url.includes('/static/images/') || cs.image_url.includes('/images/'))) {
      const defaultBanner = 'https://res.cloudinary.com/dellsmpan/image/upload/v1795974824/datadrix/images/ecommerce-churn-banner.jpg';
      console.log(`Replacing local path for Case Study #${cs.id} with Cloudinary default banner...`);
      db.prepare('UPDATE case_studies SET image_url = ? WHERE id = ?').run(defaultBanner, cs.id);
    } else {
      console.log(`Case Study #${cs.id} already has URL: ${cs.image_url}`);
    }
  }

  // Also check if any duplicate prefixes exist
  const updated = db.prepare('SELECT id, title, image_url FROM case_studies').all();
  console.log('\nFinal DB state:');
  updated.forEach(u => console.log(`#${u.id} "${u.title}": ${u.image_url}`));

  // Vacuum SQLite database to reclaim the 12MB of freed space!
  console.log('\nReclaiming database disk space (VACUUM)...');
  db.exec('VACUUM;');
  console.log('VACUUM complete!');
}

run().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
