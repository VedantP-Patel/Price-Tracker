import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSessionToken, setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const OAUTH_STATE_COOKIE = 'pp_google_oauth_state';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
  cookieStore.delete(OAUTH_STATE_COOKIE);

  if (error || !code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${url.origin}/login?error=GoogleAuthFailed`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${url.origin}/api/auth/google/callback`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${url.origin}/login?error=GoogleNotConfigured`);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(`${url.origin}/login?error=GoogleTokenExchangeFailed`);
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profileData = await profileRes.json();
    if (!profileData.email) {
      return NextResponse.redirect(`${url.origin}/login?error=GoogleEmailMissing`);
    }

    let user = await prisma.user.findUnique({ where: { email: profileData.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: profileData.email,
          name: profileData.name || null,
          avatarUrl: profileData.picture || null,
        },
      });
    }

    const sessionToken = await createSessionToken(
      { sub: user.id, email: user.email, name: user.name || undefined },
      true
    );
    await setSessionCookie(sessionToken, true);

    return NextResponse.redirect(`${url.origin}/dashboard`);
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return NextResponse.redirect(`${url.origin}/login?error=GoogleAuthException`);
  }
}
