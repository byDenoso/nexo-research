import {NextResponse, type NextRequest} from 'next/server';
import {localeCookie, negotiateLocale} from './lib/locale-preference';

export function proxy(request: NextRequest) {
  const {pathname} = request.nextUrl;
  if (pathname === '/opengraph-image' || /^\/(pt|en)(?:\/|$)/.test(pathname)) return NextResponse.next();
  const saved = request.cookies.get(localeCookie)?.value;
  const locale = saved === 'en' || saved === 'pt' ? saved : negotiateLocale(request.headers.get('accept-language'));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;
  const response = NextResponse.redirect(url, 307);
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'Accept-Language, Cookie');
  return response;
}

export const config = {matcher: ['/((?!_next|api|.*\\..*).*)']};
