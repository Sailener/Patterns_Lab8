const express = require('express');
const { Client } = require('pg');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// Налаштування БД
const client = new Client({
  user: 'postgres',
  host: 'localhost',
  database: 'cybersec_db',
  password: '1111', // <--- ВПИШИ СВІЙ ПАРОЛЬ!
  port: 5432,
});

client.connect()
  .then(() => console.log('[DB] Успішне підключення до PostgreSQL'))
  .catch(err => console.error('[DB_ERROR]', err.stack));

// Створення таблиці з новою колонкою warnings
client.query(`CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE,
  email TEXT,
  role TEXT,
  warnings INTEGER DEFAULT 0
)`).then(() => console.log('[DB] Таблиця users готова до роботи'));

class Logger {
  static log(action, details) {
    const time = new Date().toLocaleTimeString('uk-UA');
    console.log(`[${time}] [SECURITY_LOG] [${action}] -> ${details}`);
  }
}

class PostgresDB {
  async insert(user) {
    await client.query('INSERT INTO users (name, email, role, warnings) VALUES ($1, $2, $3, 0)', 
      [user.name, user.email, user.role]);
  }
  async getAll() {
    const res = await client.query('SELECT * FROM users ORDER BY id DESC');
    return res.rows;
  }
  async find(name) {
    const res = await client.query('SELECT * FROM users WHERE name = $1', [name]);
    return res.rows;
  }
  async addWarning(name) {
    await client.query('UPDATE users SET warnings = warnings + 1 WHERE name = $1', [name]);
  }
  async delete(name) {
    const res = await client.query('DELETE FROM users WHERE name = $1', [name]);
    return res.rowCount;
  }
}

const db = new PostgresDB();

// API Ендпоінти
app.get('/api/users', async (req, res) => res.json(await db.getAll()));
app.get('/api/users/:name', async (req, res) => res.json(await db.find(req.params.name)));

app.post('/api/users', async (req, res) => {
  try {
    await db.insert(req.body);
    Logger.log('GRANT_ACCESS', `Профіль ${req.body.name} збережено.`);
    res.json({ status: "success", message: `Профіль ${req.body.name} активовано.` });
  } catch (error) {
    res.status(500).json({ status: "error", message: "Помилка (можливо, ім'я вже є)." });
  }
});

app.post('/api/users/warn', async (req, res) => {
  await db.addWarning(req.body.name);
  Logger.log('WARN_ISSUED', `Попередження для ${req.body.name}`);
  res.json({ message: "Попередження виписано." });
});

app.delete('/api/users/:name', async (req, res) => {
  await db.delete(req.params.name);
  Logger.log('REVOKE_ACCESS', `Профіль ${req.params.name} видалено.`);
  res.json({ message: "Доступ анульовано." });
});

app.listen(5000, () => console.log('\n[SYSTEM] Сервер безпеки запущено на порту 5000'));