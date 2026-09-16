import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export default auth((req) => {
  const hostname = req.headers.get("host") || "";
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "almenu.pro";
  const userAgent = req.headers.get("user-agent") || "";

  // Bot/crawler detection
  const isBot = /bot|crawler|spider|slurp|googlebot|bingbot|yandex|baidu|duckduckbot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|applebot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|ia_archiver|archive\.org/i.test(userAgent);

  // Extract subdomain
  let subdomain = hostname
    .replace(`.${rootDomain}`, "")
    .replace(`:${req.nextUrl.port}`, "")
    .split(":")[0];

  if (subdomain.startsWith("www.")) {
    subdomain = subdomain.replace("www.", "");
  }

  const pathname = req.nextUrl.pathname;

  // Block bots from API routes to prevent unnecessary DB wake-ups
  if (isBot && pathname.startsWith("/api")) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Skip static files and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Dashboard & Admin Routes - Accessible on all domains and subdomains
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin") || pathname.startsWith("/onboarding")) {
    
    // Protect routes
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin") || pathname.startsWith("/onboarding")) {
      const isLoggedIn = !!req.auth;
      const userRole = (req.auth?.user as any)?.role;

      if (!isLoggedIn) {
        return NextResponse.redirect(new URL('/login', req.url));
      }

      if (pathname.startsWith('/admin') && userRole !== 'ADMIN') {
        return NextResponse.redirect(new URL('/login', req.url));
      }
    }
    
    // Serve directly, do not rewrite to /store/[subdomain]
    return NextResponse.next();
  }

  // If it's the root domain or www or localhost → serve main site
  if (
    subdomain === "www" ||
    subdomain === rootDomain ||
    subdomain === "localhost" ||
    hostname === rootDomain ||
    hostname === "almenu.pro" ||
    hostname.startsWith("localhost") ||
    hostname.endsWith(".vercel.app") ||
    hostname.endsWith(".hostingersite.com")
  ) {
    return NextResponse.next();
  }

  // It's a subdomain → rewrite to /store/[subdomain] path
  const url = req.nextUrl.clone();
  if (pathname === "/staff-login") {
    url.pathname = `/tenant-login/${subdomain}`;
  } else {
    url.pathname = `/store/${subdomain}${pathname}`;
  }

  const response = NextResponse.rewrite(url);
  response.headers.set("x-subdomain", subdomain);
  return response;
});

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
