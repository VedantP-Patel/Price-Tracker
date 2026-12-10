import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { channelSchema } from '@/lib/validators';

export async function GET(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const channels = await prisma.notificationChannel.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(channels);
}

export async function POST(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = channelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid notification channel' },
      { status: 400 }
    );
  }

  const created = await prisma.notificationChannel.create({
    data: {
      userId: user.id,
      type: parsed.data.type,
      label: parsed.data.label,
      target: parsed.data.target,
    },
  });

  return NextResponse.json(created, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing channel id' }, { status: 400 });

  const existing = await prisma.notificationChannel.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.notificationChannel.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}
