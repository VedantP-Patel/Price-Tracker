import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { updateTrackedItemSchema } from '@/lib/validators';

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: Params) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const tracked = await prisma.trackedItem.findFirst({
    where: {
      userId: user.id,
      id,
    },
    include: {
      product: {
        include: {
          priceHistory: {
            orderBy: { scrapedAt: 'asc' },
            take: 180,
          },
        },
      },
    },
  });

  if (!tracked) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(tracked);
}

export async function PATCH(request: Request, { params }: Params) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const body = await request.json().catch(() => null);
  const parsed = updateTrackedItemSchema.safeParse(body);

  if (!parsed.success) {
    const errorMsg = parsed.error.issues[0]?.message || 'Invalid product update parameters';
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }

  const tracked = await prisma.trackedItem.findFirst({
    where: { id, userId: user.id },
  });

  if (!tracked) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const updated = await prisma.trackedItem.update({
    where: { id: tracked.id },
    data: parsed.data,
  });

  return NextResponse.json(updated);
}

export async function DELETE(request: Request, { params }: Params) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const tracked = await prisma.trackedItem.findFirst({
    where: { id, userId: user.id },
  });

  if (!tracked) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.trackedItem.delete({ where: { id: tracked.id } });
  return NextResponse.json({ ok: true });
}
