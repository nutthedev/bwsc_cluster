import Fastify from 'fastify';

import { db } from './storage/database.js';
import { getAccount } from './blockchain/account.js';

const fastify = Fastify({ logger: true });

fastify.get('/account/:address', async (req, reply) => {
  const { address } = req.params;
  return await getAccount(address);
});

fastify.get('/*', async (req, reply) => {
  const path = req.params['*'];
  return await db.get(path);
});

fastify.put('/*', async (req, reply) => {
  const path = req.params['*'];
  await db.set(path, req.body);
  return { status: 'ok' };
});

fastify.patch('/*', async (req, reply) => {
  const path = req.params['*'];
  await db.update(path, req.body);
  return { status: 'ok' };
});

fastify.delete('/*', async (req, reply) => {
  const path = req.params['*'];
  await db.remove(path);
  return { status: 'deleted' };
});

fastify.post('/*', async (req, reply) => {
  const path = req.params['*'];
  const key = await db.push(path, req.body);
  return { path, key };
});

const start = async () => {
  await fastify.listen({ port: 3000, host: '127.0.0.1' });
  console.log('API running on http://localhost:3000');
};

start();