import pg from "pg";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";

dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function resetAdmin() {
  try {
    const password = "admin";
    const passwordHash = await bcrypt.hash(password, 12);
    
    const result = await pool.query(
      "UPDATE app_users SET password_hash = $1 WHERE email = 'admin@bencler.com' RETURNING id",
      [passwordHash]
    );

    if (result.rowCount > 0) {
      console.log("Admin password successfully reset to 'admin'.");
    } else {
      console.log("Admin user 'admin@bencler.com' not found. Creating user instead...");
      const insertResult = await pool.query(
        "INSERT INTO app_users (email, password_hash, full_name) VALUES ('admin@bencler.com', $1, 'Store Admin') RETURNING id",
        [passwordHash]
      );
      const newId = insertResult.rows[0].id;
      await pool.query(
        "INSERT INTO user_roles (user_id, role) VALUES ($1, 'admin') ON CONFLICT DO NOTHING",
        [newId]
      );
      console.log("Admin user created with password 'admin'.");
    }
  } catch (err) {
    console.error("Error resetting admin password:", err.message);
  } finally {
    await pool.end();
  }
}

resetAdmin();
