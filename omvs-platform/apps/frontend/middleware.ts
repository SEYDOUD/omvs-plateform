import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PROTECTED_ADMIN = ['/admin'];
const PROTECTED_AUTH  = ['/dashboard'];
const PUBLIC_ONLY     = ['/login'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token    = request.cookies.get('token')?.value;
  const userStr  = request.cookies.get('user')?.value;

  let userRole: string | null = null;
  if (userStr) {
    try { userRole = JSON.parse(userStr).role; } catch {}
  }

  const isAuthenticated = !!token && !!userRole;

  // Rediriger les utilisateurs déjà connectés depuis /login
  if (PUBLIC_ONLY.some((p) => pathname.startsWith(p)) && isAuthenticated) {
    const dest = userRole === 'ADMIN' ? '/admin/dashboard' : '/dashboard';
    return NextResponse.redirect(new URL(dest, request.url));
  }

  // Protéger /admin/* — ADMIN seulement
  if (PROTECTED_ADMIN.some((p) => pathname.startsWith(p))) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (userRole !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  // Protéger /dashboard/* — tout utilisateur connecté
  if (PROTECTED_AUTH.some((p) => pathname.startsWith(p))) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/dashboard/:path*', '/login'],
};
