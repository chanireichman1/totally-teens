import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Everything except the public homepage and sign-in needs a login.
// Who may see what is checked again on every page (server-side).
const isProtected = createRouteMatcher(['/family(.*)', '/register(.*)', '/bunk(.*)', '/staff(.*)', '/admin(.*)', '/api/(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
}, { signInUrl: '/sign-in', signUpUrl: '/sign-in' });

export const config = {
  matcher: ['/((?!_next|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)', '/(api|trpc)(.*)'],
};
