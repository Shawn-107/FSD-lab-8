import { createApp } from './app.js';
import { openDatabase } from './database/sqlite.js';

const store = openDatabase(process.env.LAB8_DB_PATH);
const port = Number(process.env.LAB8_API_PORT || 3008);
const server = createApp(store, process.env.LAB8_CLIENT_ORIGIN).listen(port, '127.0.0.1', () => {
  console.log(`VulnWatch Lab 8 API http://127.0.0.1:${port}/api/items`);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => store.close()));
}
