import { NextRequest, NextResponse } from "next/server";

export function proxy(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  if (!pathname.startsWith("/reports")) {
    // redirect to /reports
    const url = req.nextUrl.clone();
    url.pathname = "/reports";
    return Response.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/reports/:path*",
    "/category/:path*",
    "/transaction/:path*",
    "/report/:path*",
  ],
};
