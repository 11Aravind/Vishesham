import 'server-only';
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
/** Refuses posts that another website, or a customer's subdomain, sends with the visitor's login. */
export const sameOrigin = (req: Request) => { const o = req.headers.get('origin'); try { return !!o && new URL(o).host === req.headers.get('host'); } catch { return false; } };
export const readJson = async (req: Request) => { try { return await req.json(); } catch { return {}; } };
