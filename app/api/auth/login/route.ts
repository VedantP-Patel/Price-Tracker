import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { createSessionToken, setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loginSchema } from '@/lib/validators';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      const errorMsg = parsed.error.issues[0]?.message || 'Invalid email or password format';
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const rememberMe = parsed.data.rememberMe ?? true;
    const token = await createSessionToken(
      { sub: user.id, email: user.email, name: user.name || undefined },
      rememberMe
    );
    await setSessionCookie(token, rememberMe);

    return NextResponse.json({ id: user.id, email: user.email, name: user.name });
  } catch (error: any) {
    console.error('Login API error:', error);
    let msg = 'Failed to sign in. Please try again.';
    if (error?.message) {
      msg = `Database Error: ${error.message}`;
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
