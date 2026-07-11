import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { userSettingsSchema } from '@/lib/validators';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  return NextResponse.json({
    emailNotify: user.emailNotify,
    pushNotify: user.pushNotify
  });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = userSettingsSchema.safeParse(body);

  if (!parsed.success) {
    const errorMsg = parsed.error.issues[0]?.message || 'Invalid settings format';
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      emailNotify: parsed.data.emailNotify,
      pushNotify: parsed.data.pushNotify
    }
  });

  return NextResponse.json({
    emailNotify: updated.emailNotify,
    pushNotify: updated.pushNotify
  });
}
