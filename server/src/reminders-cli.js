// npm run reminders: e-mail every reminder due at APP_NOW (07-reminders.md, R9), one line per e-mail, then a total.
import { runReminders } from './services/reminders.js';
import { pool } from './db/pool.js';

try {
  const { sent, failed } = await runReminders({ log: (line) => console.log(line) });
  console.log(`Đã gửi ${sent}, lỗi ${failed}`);
} finally {
  await pool.end();
}
