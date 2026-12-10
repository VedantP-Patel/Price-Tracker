import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    include: {
      product: {
        select: {
          id: true,
          title: true,
          domain: true,
          currentPrice: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });

  return NextResponse.json(
    notifications.map((n) => ({
      ...n,
      product: {
        ...n.product,
        currentPrice: Number(n.product.currentPrice),
      },
    }))
  );
}
