import './load-env.js';
import { createApp } from './app.js';
import { ensureStandardClasses, initDb } from './db.js';
import { seedIfEmpty } from './seed.js';


const PORT = Number(process.env.PORT || 5000);

async function start() {
  const db = await initDb();
  await seedIfEmpty();
  await ensureStandardClasses();

  const app = createApp(db);
  app.listen(PORT, () => {
    console.log(`Oakridge SMS API running on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error('[Server] Could not start MongoDB backend:', error.message);
  process.exit(1);
});
