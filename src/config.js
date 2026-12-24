// Easy-to-change settings. Edit values here, commit on GitHub, the site updates itself.
export const CONFIG = {
  // Heading shown on your front page (you can also change it on the site with the pencil icon)
  siteTitle: import.meta.env.VITE_SITE_TITLE || 'My travel diary',
  // Your Supabase free plan gives 1 GB of file storage. Raise this number after upgrading.
  storageLimitGB: Number(import.meta.env.VITE_STORAGE_LIMIT_GB || 1),
  // Photo compression applied before upload. Smaller numbers = more photos fit in storage.
  photo: { maxSize: 1600, quality: 0.8 },
  // Slideshow: seconds each photo stays on screen
  slideSeconds: 3,
  // Most collections (Sketches, Animals, Pictures...) you can create
  maxCollections: 12,
}
