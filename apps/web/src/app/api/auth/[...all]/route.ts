import { NextResponse } from 'next/server';
import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '@/server/auth/auth';

export const runtime = 'nodejs';

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(req: Request): Promise<Response> {
  // Bloqueia o sign-up público direto do Better Auth; cadastro deve passar por /api/register.
  const pathname = new URL(req.url).pathname;
  if (pathname.endsWith('/sign-up/email')) {
    return NextResponse.json(
      { message: 'Use /api/register para criar uma nova oficina.' },
      { status: 403 },
    );
  }
  return handlers.POST(req);
}
