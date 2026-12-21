// Cloudflare Worker: relays your website's requests to Supabase.
// Needed because some Indian internet providers block supabase.co directly.
// Put your own Supabase Project URL on the first line (same value as VITE_SUPABASE_URL used to be).
const SUPABASE = 'https://soighpqwgxczycisnatl.supabase.co'

export default {
  async fetch(request) {
    const url = new URL(request.url)
    const target = new URL(url.pathname + url.search, SUPABASE)
    return fetch(new Request(target, request))
  }
}
