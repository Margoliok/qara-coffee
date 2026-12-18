// Первая настройка: база, первый управляющий, код для планшета.
//   npm run cli -- setup
//   npm run cli -- manager "Имя" 1234
//   npm run cli -- device b1
import { hashPin } from './auth.ts';
import { createPool, migrate } from './db.ts';
import { location, locations, seed } from './menu.ts';
import { createDeviceCode } from './staff.ts';

const [cmd, ...args] = process.argv.slice(2);
const pool = createPool();
try {
  await migrate(pool);
  await seed(pool);
  if (cmd === 'setup') {
    console.log('База готова. Кофейни:');
    for (const l of await locations(pool)) console.log(`  ${l.id}  ${l.ru}${l.active ? '  (подключена)' : ''}`);
  } else if (cmd === 'manager' && args[0] && /^\d{4,6}$/.test(args[1] ?? '')) {
    await pool.query(`insert into staff (name, role, pin_hash) values ($1, 'manager', $2)`, [args[0], await hashPin(args[1]!)]);
    console.log(`Управляющий «${args[0]}» добавлен.`);
  } else if (cmd === 'device' && args[0] && await location(pool, args[0])) {
    console.log(`Код для планшета: ${await createDeviceCode(pool, args[0])} (действует 30 минут)`);
  } else {
    console.log('Команды: setup | manager "Имя" PIN(4–6 цифр) | device <код кофейни, например b1>');
    process.exitCode = 1;
  }
} finally {
  await pool.end();
}
