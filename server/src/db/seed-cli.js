// npm run seed
import { seed } from './seed.js';
import { pool } from './pool.js';

try {
  await seed();
  console.log('Seed xong: dữ liệu đầu câu chuyện của Linh đã được nạp.');
} catch (e) {
  console.error('Seed lỗi:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
