'use client';
export default function Oops({ reset }: { reset: () => void }) { return <main className="wrap page"><h1>Something went wrong</h1><p className="soft" style={{ margin: '16px 0 24px' }}>Your saved details are safe.</p><button className="btn" onClick={reset}>Try again</button></main>; }
