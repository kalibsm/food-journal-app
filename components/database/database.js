import * as SQLite from 'expo-sqlite';

// Database instance with initialization flag
let db;
let isInitialized = false;

// Initialize the database
const initDatabase = async () => {
  if (isInitialized) return db;

    // Open database connection
  db = await SQLite.openDatabaseAsync('FoodJournal.db');
    
    // Create tables
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT
    );
    CREATE TABLE IF NOT EXISTS journals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      image TEXT,
      description TEXT,
      date TEXT,
      category TEXT,
      FOREIGN KEY(userId) REFERENCES users(id)
    );
  `);

  isInitialized = true;
  return db;
};

const getDb = async () => {
  if (!isInitialized) await initDatabase();
  return db;
};

const dbGetAll = async (query, params = []) => {
  const database = await getDb();
  return database.getAllAsync(query, params);
};

const dbGetFirst = async (query, params = []) => {
  const database = await getDb();
  return database.getFirstAsync(query, params);
};

const dbRun = async (query, params = []) => {
  const database = await getDb();
  return database.runAsync(query, params);
};

export { initDatabase, dbGetAll, dbGetFirst, dbRun };
