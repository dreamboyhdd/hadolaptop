import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  GOOGLE_OAUTH_STATE_COOKIE,
  signCustomerToken,
  USER_COOKIE_NAME,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/tai-khoan/dang-nhap?error=google_not_configured", origin)
    );
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(
      new URL("/tai-khoan/dang-nhap?error=google_state_invalid", origin)
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(
        new URL("/tai-khoan/dang-nhap?error=google_token_failed", origin)
      );
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(
        new URL("/tai-khoan/dang-nhap?error=google_token_failed", origin)
      );
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!userInfoRes.ok) {
      return NextResponse.redirect(
        new URL("/tai-khoan/dang-nhap?error=google_userinfo_failed", origin)
      );
    }

    const profile = (await userInfoRes.json()) as {
      id?: string;
      email?: string;
      verified_email?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.id || !profile.email || profile.verified_email === false) {
      return NextResponse.redirect(
        new URL("/tai-khoan/dang-nhap?error=google_email_unverified", origin)
      );
    }

    const email = profile.email.toLowerCase();
    let user = await prisma.customerUser.findFirst({
      where: { OR: [{ googleId: profile.id }, { email }] },
    });

    if (!user) {
      user = await prisma.customerUser.create({
        data: {
          name: profile.name || email.split("@")[0],
          email,
          googleId: profile.id,
          avatarUrl: profile.picture || null,
        },
      });
    } else {
      user = await prisma.customerUser.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId || profile.id,
          avatarUrl: user.avatarUrl || profile.picture || null,
        },
      });
    }

    const sessionToken = await signCustomerToken({
      sub: user.id,
      email: user.email,
      name: user.name,
    });

    const res = NextResponse.redirect(new URL("/tai-khoan", origin));
    res.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(USER_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return res;
  } catch {
    return NextResponse.redirect(
      new URL("/tai-khoan/dang-nhap?error=google_callback_error", origin)
    );
  }
}
