import { headers } from 'next/headers'; import { share } from '@/lib/share';
import './globals.css'; import { SITE } from '@/lib/look';
export const dynamic = 'force-dynamic';
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2B1030' };
const TITLE = 'The Wani-Verse: the art of Cassandra Mark', LINE = 'Comics, characters and kingdoms by Cassandra Mark, mangaka, illustrator and visual development artist in Lekki, Nigeria.';
export async function generateMetadata() {
  let base = process.env.SITE_URL; if (!base) { const h = await headers(), host = h.get('x-forwarded-host') || h.get('host') || 'localhost:4310'; base = `${h.get('x-forwarded-proto')?.split(',')[0] || (/^(localhost|127\.|192\.168\.)/.test(host) ? 'http' : 'https')}://${host}`; }
  return { ...share({ description: LINE, path: '/' }), metadataBase: URL.canParse(base) ? new URL(base) : new URL(SITE), title: { default: TITLE, template: '%s | The Wani-Verse' }, openGraph: { ...share({ title: TITLE, description: LINE, path: '/' }).openGraph }, twitter: { ...share({ title: TITLE, description: LINE, path: '/' }).twitter }, icons: { icon: '/seal.png', apple: '/seal.png' } };
}
export default function Layout({ children }) { return <html lang="en" suppressHydrationWarning><body>{children}</body></html>; }
