import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { userSettingsSchema } from '@/lib/validators';

export async function GET(request: Request) {
  const session = await authenticateRequest(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      emailNotify: true,
      pushNotify: true,
      whatsappNotify: true,
      smsNotify: true,
      phone: true,
      isWishlistPublic: true,
      ntfyTopic: true,
      telegramChatId: true,
      telegramLinkToken: true,
    },
  });

  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (!user.telegramLinkToken) {
    const token = crypto.randomBytes(12).toString('hex');
    user = await prisma.user.update({
      where: { id: user.id },
      data: { telegramLinkToken: token },
      select: {
        id: true,
        emailNotify: true,
        pushNotify: true,
        whatsappNotify: true,
        smsNotify: true,
        phone: true,
        isWishlistPublic: true,
        ntfyTopic: true,
        telegramChatId: true,
        telegramLinkToken: true,
      },
    });
  }

  return NextResponse.json({
    userId: user.id,
    emailNotify: user.emailNotify,
    pushNotify: user.pushNotify,
    whatsappNotify: user.whatsappNotify,
    smsNotify: user.smsNotify,
    phone: user.phone || '',
    isWishlistPublic: user.isWishlistPublic,
    ntfyTopic: user.ntfyTopic || '',
    telegramConnected: Boolean(user.telegramChatId),
    telegramLinkToken: user.telegramLinkToken,
    telegramBotUsername: process.env.TELEGRAM_BOT_USERNAME || '',
    vapidPublicKey:
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || '',
  });
}

export async function PATCH(request: Request) {
  const session = await authenticateRequest(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = userSettingsSchema.safeParse(body);

  if (!parsed.success) {
    const errorMsg = parsed.error.issues[0]?.message || 'Invalid settings format';
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: session.id },
    data: {
      emailNotify: parsed.data.emailNotify,
      pushNotify: parsed.data.pushNotify,
      ...(parsed.data.whatsappNotify !== undefined
        ? { whatsappNotify: parsed.data.whatsappNotify }
        : {}),
      ...(parsed.data.smsNotify !== undefined ? { smsNotify: parsed.data.smsNotify } : {}),
      ...(parsed.data.isWishlistPublic !== undefined
        ? { isWishlistPublic: parsed.data.isWishlistPublic }
        : {}),
      ...(parsed.data.ntfyTopic !== undefined
        ? { ntfyTopic: parsed.data.ntfyTopic || null }
        : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
    },
    select: {
      emailNotify: true,
      pushNotify: true,
      whatsappNotify: true,
      smsNotify: true,
      phone: true,
      isWishlistPublic: true,
      ntfyTopic: true,
    },
  });

  return NextResponse.json({
    emailNotify: updated.emailNotify,
    pushNotify: updated.pushNotify,
    whatsappNotify: updated.whatsappNotify,
    smsNotify: updated.smsNotify,
    phone: updated.phone || '',
    isWishlistPublic: updated.isWishlistPublic,
    ntfyTopic: updated.ntfyTopic || '',
  });
}
