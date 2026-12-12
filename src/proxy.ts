import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(_request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-cache, max-age=0, must-revalidate");
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|fonts|images|favicon.ico|manifest.webmanifest|robots.txt|sitemap.xml).*)",
  ],
};
