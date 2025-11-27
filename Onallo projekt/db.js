import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';

const db = new Database('./database.sqlite');

db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password_hash TEXT
  )
`).run();

export const createUser = (email, password_hash) => {
  return db
    .prepare(`INSERT INTO users (email, password_hash) VALUES (?, ?)`)
    .run(email, password_hash);
};

export const getUserByEmail = (email) => {
  return db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
};

export const getAllUsers = () => {
  return db.prepare(`SELECT id, email FROM users`).all();
};

const existingUsersCount = db
  .prepare(`SELECT COUNT(*) as count FROM users`)
  .get();

if (existingUsersCount.count === 0) {
  const hash = bcrypt.hashSync('user123', 10);
  createUser('user@example.com', hash);
}

db.prepare(`
  CREATE TABLE IF NOT EXISTS tasks(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT,
    description TEXT,
    status TEXT,
    deadline DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`).run();

export const createTask = (user_id, title, description, status, deadline) => {
  return db
    .prepare(
      `INSERT INTO tasks (user_id, title, description, status, deadline, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .run(user_id, title, description, status, deadline);
};

export const updateTask = (id, title, description, status, deadline) => {
  return db
    .prepare(
      `UPDATE tasks 
       SET title = ?, description = ?, status = ?, deadline = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .run(title, description, status, deadline, id);
};

export const deleteTask = (id) => {
  return db.prepare(`DELETE FROM tasks WHERE id = ?`).run(id);
};

export const getAllTasks = () => {
  return db.prepare(`
    SELECT 
      t.id,
      t.user_id,
      t.title,
      t.description,
      t.status,
      t.deadline,
      t.created_at,
      t.updated_at
    FROM tasks t
  `).all();
};

export const getTasksByUser = (user_id) => {
  return db.prepare(`
    SELECT 
      t.id,
      t.user_id,
      t.title,
      t.description,
      t.status,
      t.deadline,
      t.created_at,
      t.updated_at
    FROM tasks t
    WHERE t.user_id = ?
  `).all(user_id);
};

const existingTasksCount2 = db
  .prepare(`SELECT COUNT(*) as count FROM tasks`)
  .get();

if (existingTasksCount2.count === 0) {
  const user = db.prepare(`SELECT * FROM users LIMIT 1`).get();
  if (user) {
    const now = Date.now();
    const oneDay = 86400000;

    const sampleTasks = [
      {
        title: 'Első feladat',
        description: 'Ez egy példa feladat',
        status: 'Terv',
        deadline: new Date(now + 3 * oneDay).toISOString()
      },
      {
        title: 'Második feladat',
        description: 'Még egy feladat, folyamatban',
        status: 'Folyamatban',
        deadline: new Date(now + 7 * oneDay).toISOString()
      },
      {
        title: 'Befejezett feladat',
        description: 'Ez már kész',
        status: 'Kész',
        deadline: new Date(now - 2 * oneDay).toISOString()
      }
    ];

    for (const t of sampleTasks) {
      createTask(user.id, t.title, t.description, t.status, t.deadline);
    }
  }
}
