import { NextResponse } from 'next/server';
import { authenticateRequest, generateApiKeyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { apiKeyCreateSchema } from '@/lib/validators';

export async function GET(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const keys = await prisma.apiKey.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      keyPrefix: true,
      lastUsedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json(keys);
}

export async function POST(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = apiKeyCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid API key name' },
      { status: 400 }
    );
  }

  const { rawKey, prefix, hash } = generateApiKeyToken();
  const created = await prisma.apiKey.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      keyPrefix: prefix,
      keyHash: hash,
    },
    select: {
      id: true,
      name: true,
      keyPrefix: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ ...created, rawKey }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing key id' }, { status: 400 });

  const existing = await prisma.apiKey.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.apiKey.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}
