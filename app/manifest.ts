import type { MetadataRoute } from 'next'

/** Lets the app be added to the Home Screen, where an iPhone keeps saved cases for good. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kal Aana',
    short_name: 'Kal Aana',
    description: 'बैंक का काम जो आप टालते आ रहे हैं, उसे पूरा कीजिए।',
    lang: 'hi',
    start_url: '/',
    display: 'standalone',
    background_color: '#0d5c42',
    theme_color: '#0d5c42',
    icons: [192, 512].flatMap(size => (['any', 'maskable'] as const).map(purpose => (
      { src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose }
    ))),
  }
}
