import Link from 'next/link';
export default function NotFound() { return <main className="wrap page"><h1>This page is not here</h1><p className="soft" style={{ margin: '16px 0 24px' }}>The link may be old, or typed wrong.</p><Link className="btn" href="/">Go to the home page</Link></main>; }
