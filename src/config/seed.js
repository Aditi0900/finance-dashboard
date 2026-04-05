require('dotenv').config();
const bcrypt = require('bcryptjs');
const { getDb, closeDb } = require('./database');

const users = [
  { name: 'Admin User',   email: 'admin@example.com',   password: 'Admin@123',   role: 'admin'   },
  { name: 'Analyst User', email: 'analyst@example.com', password: 'Analyst@123', role: 'analyst' },
  { name: 'Viewer User',  email: 'viewer@example.com',  password: 'Viewer@123',  role: 'viewer'  },
];

(async () => {
  const db = getDb();
  const insert = db.prepare(
    `INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`
  );

  for (const u of users) {
    const hash = bcrypt.hashSync(u.password, 10);
    insert.run(u.name, u.email, hash, u.role);
    console.log(`Seeded: ${u.email} (${u.role})`);
  }

  closeDb();
  console.log('Done.');
})();
