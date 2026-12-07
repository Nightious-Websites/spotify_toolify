// Which paths get a session and viewer loaded by the middleware (two D1 reads each). The city typeahead is public by design and fires
// on every pause in typing, so it is the one finder path that never loads one (IN-07).
const SESSION_PREFIXES = ['/finder', '/admin', '/api/finder', '/api/admin'];
const PUBLIC_PATHS = ['/api/finder/cities'];

export const needsSession = (pathname: string): boolean =>
  !PUBLIC_PATHS.includes(pathname) && SESSION_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
