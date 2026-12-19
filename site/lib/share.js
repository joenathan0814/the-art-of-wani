/** Link-preview details for X, WhatsApp, iMessage, LinkedIn and the rest. `card` is the picture's address. */
export function share({ title, description, path, card = '/share.jpg', alt = 'The Wani-Verse: a comic book cover of a kneeling woman, masks and crimson curtains' }) {
  const images = [{ url: card, width: 1200, height: 630, alt, type: 'image/jpeg' }];
  return { title, description, alternates: { canonical: path }, openGraph: { siteName: 'The Wani-Verse', type: 'website', locale: 'en_GB', url: path, title, description, images }, twitter: { card: 'summary_large_image', creator: '@casslives', title, description, images } };
}
export const cardFor = (m) => (m ? `/card/${m.base}.jpg` : undefined);
