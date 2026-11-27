module.exports = {
    addRiddle, editRiddle, getRiddle, getRiddleById, sql
};
const sqlite3 = require('sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, '../../../data/data.db');

// Open DB (created if not exists)
const db = new sqlite3.Database(dbPath);

// Create table if not exists
db.exec(`
CREATE TABLE IF NOT EXISTS l4b_riddles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  riddle TEXT,
  answer TEXT,
  tags TEXT,
  published_date TEXT
);
`);

// (Optional) create empty table for FTS5 search (if need later)
// db.exec(`CREATE VIRTUAL TABLE IF NOT EXISTS records_fts USING fts5(title, content, content='records', content_rowid='id');`);

function getRowHTML(row) {
    return `
<div class="border rounded p-2 mb-2" data-id="${row.id}">
    <div class="d-flex justify-content-between">
        <strong>${row.title}</strong>
        <small class="text-muted">${row.published_date || ""}</small>
    </div>
    <div><b>Riddle:</b> ${row.riddle}</div>
    <div><b>Answer:</b> ${row.answer}</div>
    ${row.tags ? `<div class="mt-1"><small class="text-primary">Tags: ${row.tags}</small></div>` : ""}

    <button class="btn btn-sm btn-warning mt-2 edit-btn" data-id="${row.id}">
        Edit
    </button>
</div>
`}

async function addRiddle(req, res) {
    const { title, riddle, answer, tags, published_date } = req.body;
    if (!riddle || !answer) return res.status(400).json({ error: 'riddle and answer are required' });

    const stmt = db.prepare('INSERT INTO l4b_riddles (title, riddle, answer, tags, published_date) VALUES (?, ?, ?, ?, ?)');
    stmt.run(title, riddle, answer, tags, published_date, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        db.get('SELECT * FROM l4b_riddles WHERE id = ?', [this.lastID], function (err, row) {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).send(getRowHTML(row));
        });
    });
}

async function editRiddle(req, res) {
    const { id, title, riddle, answer, tags, published_date } = req.body;
    if (!id) return res.status(400).json({ error: 'id is required' });
    if (!riddle || !answer) return res.status(400).json({ error: 'riddle and answer are required' });

    const stmt = db.prepare(`
        UPDATE l4b_riddles 
        SET title = ?, riddle = ?, answer = ?, tags = ?, published_date = ?
        WHERE id = ?
    `);

    stmt.run(title, riddle, answer, tags, published_date, id, function (err) {
        if (err) return res.status(500).json({ error: err.message });

        db.get('SELECT * FROM l4b_riddles WHERE id = ?', [id], function (err, row) {
            if (err) return res.status(500).json({ error: err.message });
            res.status(200).send(getRowHTML(row));
        });
    });
}

async function getRiddle(req, res) {

    const q = req.query.q ? String(req.query.q).trim() : null;
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    let sql, params;

    if (q) {
        const like = `%${q}%`;
        sql = `
            SELECT * FROM l4b_riddles
            WHERE riddle LIKE ? OR answer LIKE ?
            ORDER BY id DESC
            LIMIT ? OFFSET ?
        `;
        params = [like, like, limit, offset];
    } else {
        sql = `
            SELECT * FROM l4b_riddles
            ORDER BY id DESC
            LIMIT ? OFFSET ?
        `;
        params = [limit, offset];
    }

    db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        // res.json(rows);
        const html = rows.map(row => getRowHTML(row)).join("");
        res.send(html);
    });
}

async function getRiddleById(req, res) {
    const id = req.params.id;

    db.get('SELECT * FROM l4b_riddles WHERE id = ?', [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Not found' });

        res.json(row);
    });
}

async function sql(req, res) {
    const { sql } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL is required' });

    try {
        const lowered = sql.trim().toLowerCase();
        // For SELECT — use db.all
        if (lowered.startsWith("select")) {
            db.all(sql, [], (err, rows) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ rows });
            });
        }
        // For INSERT / UPDATE / DELETE / CREATE — use exec
        else {
            db.exec(sql, (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ success: true });
            });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}
