import { fileURLToPath } from 'node:url';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyRequest } from 'fastify';
import type pg from 'pg';
import { config } from './config.ts';
import { AppError } from './errors.ts';
import { guestRoutes } from './routes-guest.ts';
import { staffRoutes } from './routes-staff.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://telegram.org",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "base-uri 'none'", "form-action 'self'", "object-src 'none'"
].join('; ');

export async function buildApp(pool: pg.Pool) {
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL || 'info' },
    disableRequestLogging: true, // в адресах и телах бывают телефоны гостей
    trustProxy: config.trustProxy,
    bodyLimit: 32 * 1024
  });

  app.setErrorHandler((err: any, req, reply) => {
    if (err instanceof AppError) return reply.code(err.status).send({ error: err.code, ...err.extra });
    const status = err.statusCode ?? 500;
    if (status >= 500) { req.log.error({ err, route: req.routeOptions.url }, 'request failed'); return reply.code(500).send({ error: 'server' }); }
    return reply.code(status).send({ error: status === 429 ? 'too_fast' : err.validation ? 'bad_request' : err.code ?? 'bad_request' });
  });

  await app.register(cookie);
  // Гости в кофейне сидят за одним Wi-Fi, поэтому считаем запросы по сессии, а не только по адресу
  await app.register(rateLimit, { max: 240, timeWindow: '1 minute', keyGenerator: (r: FastifyRequest) => r.headers.authorization ?? r.cookies.qara_device ?? r.ip });

  app.addHook('onSend', async (req, reply) => {
    reply.header('x-content-type-options', 'nosniff').header('referrer-policy', 'no-referrer');
    if (String(reply.getHeader('content-type') ?? '').startsWith('text/html')) {
      // Приложение открывается внутри Telegram (в веб-версии это iframe), панель встраивать нельзя никому
      const frames = req.url.startsWith('/staff') ? "'none'" : "'self' https://web.telegram.org https://*.telegram.org";
      reply.header('content-security-policy', `${CSP}; frame-ancestors ${frames}`);
    }
    if (/^\/(api|staff-api)\//.test(req.url)) reply.header('cache-control', 'no-store');
  });

  app.get('/health', { config: { rateLimit: false } }, async () => { await pool.query('select 1'); return { ok: true }; });

  // Адреса /app и /staff без косой черты на конце: относительные пути assets/… из общих экранов ведут в корень
  await app.register(fastifyStatic, { root: ROOT, serve: false });
  app.get('/', (_, reply) => reply.redirect('/app'));
  app.get('/app', (_, reply) => reply.header('cache-control', 'no-cache').sendFile('index.html', ROOT + 'miniapp', { cacheControl: false }));
  app.get('/staff', (_, reply) => reply.header('cache-control', 'no-cache').sendFile('index.html', ROOT + 'barista', { cacheControl: false }));
  for (const dir of ['assets', 'css', 'js', 'miniapp', 'barista']) {
    await app.register(fastifyStatic, {
      root: ROOT + dir, prefix: `/${dir}/`, decorateReply: false, index: false, cacheControl: false,
      setHeaders: (res) => { res.header('cache-control', dir === 'assets' ? 'public, max-age=31536000, immutable' : 'no-cache'); }
    });
  }

  await app.register(guestRoutes(pool), { prefix: '/api' });
  await app.register(staffRoutes(pool), { prefix: '/staff-api' });
  return app;
}
