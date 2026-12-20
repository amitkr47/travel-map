import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key)
export const sb = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder')

// Simplified India outline as [longitude, latitude]
export const INDIA = [
  [74.3,37.0],[75.5,36.9],[77.8,35.5],[78.9,34.3],[78.0,32.5],[79.0,31.0],[80.2,30.5],[81.0,30.2],
  [80.1,28.8],[82.0,27.9],[84.0,27.3],[86.0,26.6],[88.1,26.5],[88.0,27.3],[88.9,28.0],[92.0,27.8],
  [94.5,29.3],[97.0,28.2],[95.5,26.0],[94.6,24.0],[93.4,22.9],[92.4,24.0],[91.5,25.2],[90.2,25.2],
  [89.8,26.0],[89.0,25.3],[88.3,24.5],[88.9,22.8],[89.0,21.7],[87.0,21.5],[86.5,20.0],[85.0,19.3],
  [82.5,17.0],[80.3,15.5],[80.2,13.2],[79.8,11.3],[79.3,10.3],[78.2,8.9],[77.5,8.1],[76.5,9.0],
  [75.5,11.5],[74.8,13.0],[73.8,15.5],[72.8,19.0],[72.8,21.0],[72.0,21.2],[70.2,20.8],[69.0,22.3],
  [70.5,22.9],[68.2,23.7],[70.0,24.2],[71.0,24.4],[70.0,25.5],[70.5,27.0],[72.0,28.8],[74.0,30.0],
  [74.5,31.5],[73.9,32.8],[74.3,34.0],[73.5,35.0]
]

// longitude/latitude -> position in a 560 x 580 drawing
export const project = (lon, lat) => [(lon - 68) * 18.6, (37.5 - lat) * 18.6]

export function ytId(url) {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}

// Shrinks photos to max 1600px JPEG (~300 KB) before upload so free storage lasts
export async function compress(file) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.8))
}
