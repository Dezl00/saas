import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Bot/crawler user-agent patterns
const BOT_PATTERNS = /bot|crawler|spider|slurp|googlebot|bingbot|yandex|baidu|duckduckbot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|applebot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|ia_archiver|archive\.org/i;

// Static file extensions that should never hit the server
const STATIC_EXTENSIONS = /\.(ico|png|jpg|jpeg|gif|svg|webp|avif|css|js|woff|woff2|ttf|eot|map|txt|xml|json|webmanifest)$/i;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get("user-agent") || "";

  // Skip static files (they should be served by CDN/edge anyway)
  if (STATIC_EXTENSIONS.test(pathname)) {
    return NextResponse.next();
  }

  // For known bots/crawlers hitting API routes — block them
  if (BOT_PATTERNS.test(userAgent) && pathname.startsWith("/api/")) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // For bots hitting store pages — let them through but add cache headers
  // so the response gets cached and doesn't repeatedly wake the DB
  if (BOT_PATTERNS.test(userAgent)) {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "all");
    response.headers.set("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     * - public folder files
     */
    "/((?!_next/static|_next/image|favicon\\.ico|public/).*)",
  ],
};
