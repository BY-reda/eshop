import bcrypt from "bcryptjs";

const hash = "$2a$12$w3O1WJ8eR.v/Q6yG2VzH7O1796lR6oXVyYh3Y2a6G9W5zL2rA9b/2";
const candidates = ["admin", "admin123", "password", "Bencler2024", "Bencler2026", "admin12345"];

async function run() {
  for (const candidate of candidates) {
    const res = await bcrypt.compare(candidate, hash);
    console.log(`Password "${candidate}" matches hash: ${res}`);
    if (res) break;
  }
}

run();
