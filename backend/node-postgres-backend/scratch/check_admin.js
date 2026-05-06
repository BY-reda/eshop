import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function checkAdmin() {
  try {
    const userResult = await pool.query("SELECT id, email FROM app_users WHERE email = 'admin@bencler.com'");
    if (userResult.rowCount > 0) {
      const user = userResult.rows[0];
      console.log(`Admin user found: ${user.email} (ID: ${user.id})`);
      
      const rolesResult = await pool.query("SELECT role FROM user_roles WHERE user_id = $1", [user.id]);
      const roles = rolesResult.rows.map(r => r.role);
      console.log(`Roles: ${roles.join(", ")}`);
    } else {
      console.log("Admin user NOT found.");
    }
  } catch (err) {
    console.error("Error checking database:", err.message);
  } finally {
    await pool.end();
  }
}

checkAdmin();
