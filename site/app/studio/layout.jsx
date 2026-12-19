import './studio.css';
export const metadata = { title: { default: 'Studio', template: '%s | Studio' }, robots: { index: false, follow: false } };
export default function L({ children }) { return <div className="studio">{children}</div>; }
