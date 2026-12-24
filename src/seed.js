import { openDatabase, hashPassword } from "./db.js";
import { BRAND_NAME, CURRENCY, LOCALE } from "./config.js";

const db = openDatabase();

// System configuration only — never insert sample commerce data.
const upsertConfig = db.prepare(
  "INSERT INTO system_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
);
upsertConfig.run("brand_name", BRAND_NAME);
upsertConfig.run("currency", CURRENCY);
upsertConfig.run("locale", LOCALE);

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

if (adminEmail && adminPassword) {
  const existing = db.prepare("SELECT id FROM admins WHERE email = ?").get(adminEmail);
  if (!existing) {
    db.prepare("INSERT INTO admins (email, password_hash) VALUES (?, ?)").run(
      adminEmail,
      hashPassword(adminPassword)
    );
    console.log(`Initial admin configured for ${adminEmail}`);
  } else {
    console.log(`Admin ${adminEmail} already exists.`);
  }
} else {
  console.log("System configuration initialized. No sample commerce data inserted.");
}
