import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendTelegramMessage } from '@/src/notifications/notification.service';

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret) {
    const headerSecret = request.headers.get('x-telegram-bot-api-secret-token');
    if (headerSecret !== secret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const update = await request.json().catch(() => null);
  const text: string = update?.message?.text || '';
  const chatId = update?.message?.chat?.id ? String(update.message.chat.id) : null;

  if (!chatId || !text.startsWith('/start')) {
    return NextResponse.json({ ok: true });
  }

  const token = text.replace('/start', '').trim();
  if (!token) {
    await sendTelegramMessage(
      chatId,
      'Welcome to PricePulse! Open Settings in your PricePulse dashboard and click "Connect Telegram" to link your account.'
    );
    return NextResponse.json({ ok: true });
  }

  const user = await prisma.user.findUnique({
    where: { telegramLinkToken: token },
    select: { id: true, email: true },
  });

  if (!user) {
    await sendTelegramMessage(chatId, 'Invalid or expired linking token. Please refresh your Settings page.');
    return NextResponse.json({ ok: true });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { telegramChatId: chatId },
  });

  await sendTelegramMessage(
    chatId,
    `Connected! Your PricePulse price drop alerts for ${user.email} will now arrive here instantly.`
  );

  return NextResponse.json({ ok: true });
}
