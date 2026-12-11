const alasql = require("alasql");

const SEED = [
  ["ThinkPad E14", "laptops", 1250.0, 12],
  ["MacBook Air M3", "laptops", 1499.0, 5],
  ["Dell XPS 13", "laptops", 1399.0, 8],
  ["HP Pavilion 15", "laptops", 899.0, 20],
  ["Dell U2723QE", "monitores", 549.9, 20],
  ["LG UltraWide 34", "monitores", 799.0, 6],
  ["Samsung Odyssey G5", "monitores", 429.0, 14],
  ["Logitech MX Master 3S", "perifericos", 109.9, 35],
  ["Keychron K8", "perifericos", 89.0, 18],
  ["Sony WH-1000XM5", "audio", 399.0, 9],
  ["JBL Charge 5", "audio", 149.0, 25],
  ["SSD Samsung T7 1TB", "almacenamiento", 119.0, 30],
  ["WD My Passport 2TB", "almacenamiento", 89.9, 22],
  ["Kingston DataTraveler 128GB", "almacenamiento", 19.9, 50]
];

let db = null;

function seed() {
  db = new alasql.Database();
  db.exec("CREATE TABLE productos (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre STRING, categoria STRING, precio NUMBER, stock INT)");
  for (const [nombre, categoria, precio, stock] of SEED) {
    db.exec("INSERT INTO productos (nombre, categoria, precio, stock) VALUES (?, ?, ?, ?)", [nombre, categoria, precio, stock]);
  }
}

function getDb() {
  if (!db) seed();
  return db;
}

function resetDb() {
  seed();
  return getDb();
}

module.exports = { getDb, resetDb };
