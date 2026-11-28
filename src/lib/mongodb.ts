import { MongoClient, Db, Collection, Document } from "mongodb";

const uri =
  process.env.MONGODB_URI ||
  "mongodb+srv://datadrixdev_db_user:dDjTFjkk3lORgPbo@datadrixlms.g76bcly.mongodb.net/datadrix_lms?retryWrites=true&w=majority";

const options = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri, options);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

export async function getMongoDb(): Promise<Db> {
  const c = await clientPromise;
  return c.db("datadrix_lms");
}

export async function getCollection<T extends Document = Document>(name: string): Promise<Collection<T>> {
  const db = await getMongoDb();
  return db.collection<T>(name);
}

export async function mongoInsert(collectionName: string, doc: any) {
  try {
    const db = await getMongoDb();
    const cleanDoc = { ...doc };
    if (cleanDoc.id !== undefined && cleanDoc._id === undefined) {
      cleanDoc._id = cleanDoc.id;
    }
    return await db.collection(collectionName).insertOne(cleanDoc);
  } catch (err: any) {
    console.error(`MongoDB insert error on ${collectionName}:`, err.message);
  }
}

export async function mongoUpdate(collectionName: string, filter: any, update: any) {
  try {
    const db = await getMongoDb();
    return await db.collection(collectionName).updateOne(filter, { $set: update });
  } catch (err: any) {
    console.error(`MongoDB update error on ${collectionName}:`, err.message);
  }
}

export async function mongoDelete(collectionName: string, filter: any) {
  try {
    const db = await getMongoDb();
    return await db.collection(collectionName).deleteOne(filter);
  } catch (err: any) {
    console.error(`MongoDB delete error on ${collectionName}:`, err.message);
  }
}

export async function mongoDeleteMany(collectionName: string, filter: any) {
  try {
    const db = await getMongoDb();
    return await db.collection(collectionName).deleteMany(filter);
  } catch (err: any) {
    console.error(`MongoDB deleteMany error on ${collectionName}:`, err.message);
  }
}

export default clientPromise;
