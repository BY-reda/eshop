import { query } from "./src/db.js";

async function checkUsers() {
  try {
    const res = await query(`
      SELECT u.id, u.email, u.full_name as "fullName", array_agg(r.role) as roles
      FROM app_users u
      LEFT JOIN user_roles r ON u.id = r.user_id
      GROUP BY u.id, u.email, u.full_name
    `);
    console.log(JSON.stringify(res.rows, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkUsers();
