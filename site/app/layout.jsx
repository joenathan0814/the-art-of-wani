import './globals.css'; import { SITE } from '@/lib/look';
export const dynamic = 'force-dynamic';
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2B1030' };
export const metadata = { metadataBase: new URL(SITE), title: { default: 'The Wani-Verse: the art of Cassandra Mark', template: '%s | The Wani-Verse' }, description: 'Comics, characters and kingdoms by Cassandra Mark, mangaka, illustrator and visual development artist in Lekki, Nigeria.', openGraph: { siteName: 'The Wani-Verse', type: 'website', images: ['/book/crimson-masks.webp'] }, twitter: { card: 'summary_large_image' }, icons: { icon: '/seal.png' } };
export default function Layout({ children }) { return <html lang="en" suppressHydrationWarning><body>{children}</body></html>; }
