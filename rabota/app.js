const express = require('express');
const multer = require('multer');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();

app.use(express.static(path.join(__dirname)));
const db = new sqlite3.Database('./files.db', (err) => {
  if (err) {
    console.error('Ошибка подключения к БД:', err.message);
  } else {
    console.log('Подключено к SQLite');
  }
});


db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS uploaded_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    originalname TEXT NOT NULL,
    filename TEXT NOT NULL,
    path TEXT NOT NULL,
    size INTEGER,
    upload_time DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
   
    cb(null, file.originalname);
  }
});


const upload = multer({ storage: storage });

app.use(express.static(path.join(__dirname)));

app.post('/upload', upload.single('filedata'), (req, res) => {
  if (!req.file) {
    return res.status(400).send('Ошибка: файл не был загружен.');
  }

  const { originalname, filename, path, size } = req.file;

  const stmt = db.prepare(`
    INSERT INTO uploaded_files (originalname, filename, path, size)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run(originalname, filename, path, size, function (err) {
    if (err) {
      console.error(err);
      return res.status(500).send('Ошибка при сохранении в базу данных.');
    }
    res.send(`Файл "${originalname}" успешно загружен и сохранён в БД.`);
  });
  stmt.finalize();
});

app.get('/files', (req, res) => {
  db.all('SELECT * FROM uploaded_files', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});