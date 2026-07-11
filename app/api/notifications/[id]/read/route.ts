import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Params = {
  params: { id: string };
};

export async function PATCH(_: Request, { params }: Params) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const existing = await prisma.notification.findFirst({
    where: { id: params.id, userId: user.id }
  });

  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const notification = await prisma.notification.update({
    where: { id: existing.id },
    data: { read: true }
  });

  return NextResponse.json(notification);
}
