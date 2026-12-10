// Adds the columns the admin panel needs, if they are missing.
// Only ever ADDS columns -- nothing is changed or deleted. Safe to run many times.
// It runs when the server starts (server.js) and during "npm run setup".

const newColumns = [
  ["users", "phone", "VARCHAR(20)"],
  ["users", "status", "VARCHAR(20) NOT NULL DEFAULT 'active'"], // active / inactive (inactive = can't log in)
  ["products", "featured", "TINYINT(1) NOT NULL DEFAULT 0"],
];

async function migrate(db) {
  for (const [table, column, definition] of newColumns) {
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS count FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, column]
    );
    if (row.count === 0) {
      await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      console.log(`Added column ${table}.${column}`);
    }
  }
}

module.exports = { migrate };
