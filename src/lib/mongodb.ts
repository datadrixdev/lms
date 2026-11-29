import { MongoClient, Db, Collection, Document } from "mongodb";

const uri =
  process.env.MONGODB_URI ||
  "mongodb+srv://datadrixdev_db_user:dDjTFjkk3lORgPbo@datadrixlms.g76bcly.mongodb.net/datadrix_lms?retryWrites=true&w=majority";

const options = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 8000,
  connectTimeoutMS: 8000,
};

interface MongoCache {
  client: MongoClient | null;
  promise: Promise<MongoClient> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoCache: MongoCache | undefined;
}

const cached: MongoCache = global._mongoCache || { client: null, promise: null };
if (!global._mongoCache) {
  global._mongoCache = cached;
}

async function connectClient(): Promise<MongoClient> {
  if (cached.client) {
    return cached.client;
  }

  if (!cached.promise) {
    const client = new MongoClient(uri, options);
    cached.promise = client
      .connect()
      .then((connected) => {
        cached.client = connected;
        return connected;
      })
      .catch((err) => {
        cached.promise = null;
        cached.client = null;
        throw err;
      });
  }

  try {
    cached.client = await cached.promise;
    return cached.client;
  } catch (err) {
    cached.promise = null;
    cached.client = null;
    throw err;
  }
}

const strictByDefault = () => Boolean(process.env.VERCEL);

export async function getMongoDb(): Promise<Db> {
  const c = await connectClient();
  return c.db("datadrix_lms");
}

export async function getCollection<T extends Document = Document>(name: string): Promise<Collection<T>> {
  const db = await getMongoDb();
  return db.collection<T>(name);
}

export async function mongoInsert(collectionName: string, doc: any, strict = strictByDefault()) {
  try {
    const db = await getMongoDb();
    const cleanDoc = { ...doc };
    if (cleanDoc.id !== undefined && cleanDoc._id === undefined) {
      cleanDoc._id = cleanDoc.id;
    }
    if (cleanDoc._id !== undefined) {
      return await db
        .collection(collectionName)
        .replaceOne({ _id: cleanDoc._id }, cleanDoc, { upsert: true });
    }
    return await db.collection(collectionName).insertOne(cleanDoc);
  } catch (err: any) {
    console.error(`MongoDB insert error on ${collectionName}:`, err.message);
    if (strict) throw err;
  }
}

export async function mongoUpdate(collectionName: string, filter: any, update: any, strict = strictByDefault()) {
  try {
    const db = await getMongoDb();
    return await db.collection(collectionName).updateOne(filter, { $set: update });
  } catch (err: any) {
    console.error(`MongoDB update error on ${collectionName}:`, err.message);
    if (strict) throw err;
  }
}

export async function mongoDelete(collectionName: string, filter: any, strict = strictByDefault()) {
  try {
    const db = await getMongoDb();
    return await db.collection(collectionName).deleteOne(filter);
  } catch (err: any) {
    console.error(`MongoDB delete error on ${collectionName}:`, err.message);
    if (strict) throw err;
  }
}

export async function mongoDeleteMany(collectionName: string, filter: any, strict = strictByDefault()) {
  try {
    const db = await getMongoDb();
    return await db.collection(collectionName).deleteMany(filter);
  } catch (err: any) {
    console.error(`MongoDB deleteMany error on ${collectionName}:`, err.message);
    if (strict) throw err;
  }
}

export default connectClient;
