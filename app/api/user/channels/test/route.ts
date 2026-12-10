import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dispatchChannelAlert } from '@/src/notifications/notification.service';

export async function POST(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const channelId = body?.channelId as string | undefined;
  if (!channelId) {
    return NextResponse.json({ error: 'channelId is required' }, { status: 400 });
  }

  const channel = await prisma.notificationChannel.findFirst({
    where: { id: channelId, userId: user.id },
  });
  if (!channel) {
    return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const ok = await dispatchChannelAlert(channel, {
    title: 'PricePulse Test Alert',
    message: `Your ${channel.type} channel "${channel.label}" is connected and ready for real-time price drop alerts.`,
    url: `${appUrl.replace(/\/$/, '')}/dashboard`,
  });

  if (!ok) {
    return NextResponse.json(
      { error: 'Webhook endpoint rejected the test delivery. Check your URL/topic.' },
      { status: 502 }
    );
  }

  await prisma.notificationChannel.update({
    where: { id: channel.id },
    data: { lastTestedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
