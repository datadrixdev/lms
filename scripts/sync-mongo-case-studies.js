const { MongoClient } = require('mongodb');
const Database = require('better-sqlite3');
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is required");
  process.exit(1);
}
const db = new Database('data/datadrix_lms.db');

async function syncMongo() {
  console.log('Connecting to MongoDB...');
  const client = new MongoClient(uri);
  await client.connect();
  const mdb = client.db('datadrix_lms');
  const collection = mdb.collection('case_studies');
  const rows = db.prepare('SELECT id, title, image_url FROM case_studies').all();
  for (const r of rows) {
    const res = await collection.updateOne({ id: r.id }, { $set: { image_url: r.image_url } });
    console.log(`Updated Mongo CS #${r.id} matched: ${res.matchedCount}, modified: ${res.modifiedCount}`);
  }
  await client.close();
  console.log('MongoDB case_studies collection synced with Cloudinary URLs!');
}
syncMongo().catch(err => {
  console.error('MongoDB sync error:', err);
  process.exit(1);
});
