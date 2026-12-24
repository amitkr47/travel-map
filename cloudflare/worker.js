// Cloudflare Worker: relays your website's requests to Supabase (needed because some Indian internet providers
// block supabase.co). v3: it can ONLY reach your own Supabase project, and only its 3 public services.

// 1) Your Supabase Project URL (no slash at the end)
const SUPABASE = 'https://soighpqwgxczycisnatl.supabase.co'

// 2) OPTIONAL but recommended: only answer requests that come from YOUR website addresses.
//    Example: ['https://travel-map-chi-opal.vercel.app']   (leave [] to allow any website)
const ALLOWED_ORIGINS = []

const SERVICES = ['/rest/v1/', '/auth/v1/', '/storage/v1/']

export default {
  async fetch(request) {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin')
    if (ALLOWED_ORIGINS.length && origin && !ALLOWED_ORIGINS.includes(origin)) return new Response('Forbidden', { status: 403 })

    // Refuse anything that is not a normal Supabase path. "//other-site.com/..." tricks are refused too.
    if (!SERVICES.some(s => url.pathname.startsWith(s)) || url.pathname.includes('//')) {
      return new Response('Not found', { status: 404 })
    }
    // Build the address by plain text joining (never by URL resolving) and double-check where it points.
    const target = SUPABASE + url.pathname + url.search
    if (new URL(target).origin !== new URL(SUPABASE).origin) return new Response('Forbidden', { status: 403 })

    return fetch(new Request(target, request))
  },
}
