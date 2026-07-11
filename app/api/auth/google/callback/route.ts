import { NextResponse } from 'next/server';
import { createSessionToken, setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');

  if (error || !code) {
    return NextResponse.redirect(`${url.origin}/login?error=GoogleAuthFailed`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${url.origin}/api/auth/google/callback`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${url.origin}/login?error=GoogleNotConfigured`);
  }

  try {
    // Exchange authorization code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(`${url.origin}/login?error=GoogleTokenExchangeFailed`);
    }

    // Fetch user info from Google
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    const profileData = await profileRes.json();
    if (!profileData.email) {
      return NextResponse.redirect(`${url.origin}/login?error=GoogleEmailMissing`);
    }

    // Find existing user or create a new user account
    let user = await prisma.user.findUnique({ where: { email: profileData.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: profileData.email,
          name: profileData.name || null,
          avatarUrl: profileData.picture || null
        }
      });
    }

    // Create session token and set cookie (30 days default for OAuth)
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
