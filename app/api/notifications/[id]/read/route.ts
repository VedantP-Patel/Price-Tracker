import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: Params) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const existing = await prisma.notification.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const notification = await prisma.notification.update({
    where: { id: existing.id },
    data: { read: true },
  });

  return NextResponse.json(notification);
}
