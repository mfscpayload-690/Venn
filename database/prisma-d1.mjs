import { env } from 'cloudflare:workers';
import { PrismaClient } from '@prisma/client/wasm';
import { PrismaD1 } from '@prisma/adapter-d1';

export const prisma = new PrismaClient({ adapter: new PrismaD1(env.DB) });
export default prisma;
