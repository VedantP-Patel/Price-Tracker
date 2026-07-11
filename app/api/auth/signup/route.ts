import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { createSessionToken, setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { signupSchema } from '@/lib/validators';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      const errorMsg = parsed.error.issues[0]?.message || 'Invalid registration details provided';
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { email, password, name, phone } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        name: name || null,
        phone: phone || null,
        passwordHash
      }
    });

    const token = await createSessionToken({ sub: user.id, email: user.email, name: user.name || undefined });
    await setSessionCookie(token);

    return NextResponse.json({ id: user.id, email: user.email, name: user.name }, { status: 201 });
  } catch (error: any) {
    console.error('Signup API error:', error);
    // Provide a clear user-facing error message if database connection or query fails
    let msg = 'Failed to create account. Please try again.';
    if (error?.code === 'P2002') {
      msg = 'Email already registered';
      return NextResponse.json({ error: msg }, { status: 409 });
    }
    if (error?.message) {
      msg = `Database Error: ${error.message}`;
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
