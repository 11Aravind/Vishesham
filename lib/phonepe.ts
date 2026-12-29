import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { phonePeLive } from './env';

/* PhonePe Standard Checkout v2. Docs: developer.phonepe.com > Payment Gateway > Website Integration > Standard Checkout */
const SANDBOX = 'https://api-preprod.phonepe.com/apis/pg-sandbox';
const AUTH = phonePeLive ? 'https://api.phonepe.com/apis/identity-manager' : SANDBOX;
const PG = phonePeLive ? 'https://api.phonepe.com/apis/pg' : SANDBOX;

export class PhonePeError extends Error { constructor(message: string, readonly status: number, readonly code = '') { super(message); } }
async function call(url: string, init: RequestInit) {
  const r = await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(15000) }), text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = {}; }
  if (!r.ok) throw new PhonePeError(`PhonePe answered ${r.status}: ${text.slice(0, 300)}`, r.status, data.code);
  return data;
}

let saved: { token: string; until: number } | undefined;
async function token() {
  if (saved && saved.until > Date.now()) return saved.token;
  // PhonePe refuses the charset that fetch adds by itself, so the body goes as text with a plain content type.
  const body = new URLSearchParams({ client_id: process.env.PHONEPE_CLIENT_ID!, client_secret: process.env.PHONEPE_CLIENT_SECRET!, client_version: process.env.PHONEPE_CLIENT_VERSION || '1', grant_type: 'client_credentials' }).toString();
  const t = await call(`${AUTH}/v1/oauth/token`, { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  if (!t.access_token) throw new Error('PhonePe sent no access token');
  saved = { token: t.access_token, until: (Number(t.expires_at) || 0) * 1000 - 240_000 }; // expires_at is in seconds. Renewed 4 minutes early, as PhonePe advises.
  return saved.token;
}
async function api(path: string, body?: object, retry = true): Promise<any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const auth = `O-Bearer ${await token()}`;
  try { return await call(PG + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { authorization: auth, 'content-type': 'application/json' } }); }
  catch (e) {
    if (retry && e instanceof PhonePeError && e.status === 401) { saved = undefined; return api(path, body, false); }
    throw e;
  }
}

/** Test and live orders get different names, because each PhonePe system knows only its own. */
export const ORDER_PREFIX = phonePeLive ? 'vsh_' : 'vshtest_';

/** Opens an order with PhonePe and returns the address of its payment page. */
export async function createPayment(orderId: string, amount: number, redirectUrl: string): Promise<{ url: string; expiresAt: string }> {
  const seconds = 1200;
  const r = await api('/checkout/v2/pay', { merchantOrderId: orderId, amount, expireAfter: seconds, paymentFlow: { type: 'PG_CHECKOUT', merchantUrls: { redirectUrl } } });
  if (!r.redirectUrl) throw new Error('PhonePe sent no payment page');
  return { url: r.redirectUrl, expiresAt: new Date(Number(r.expireAt) || Date.now() + seconds * 1000).toISOString() }; // expireAt is in milliseconds
}

type Attempt = { transactionId?: string; state?: string; paymentMode?: string };
export type OrderStatus = { orderId?: string; state: 'PENDING' | 'COMPLETED' | 'FAILED'; amount: number | string; paymentDetails?: Attempt[] };
/** Returns undefined when PhonePe does not know the order, for example one made with the test keys. */
export async function readOrder(orderId: string): Promise<OrderStatus | undefined> {
  try { return await api(`/checkout/v2/order/${encodeURIComponent(orderId)}/status?details=true`); }
  catch (e) { if (e instanceof PhonePeError && e.code === 'INVALID_MERCHANT_ORDER_ID') return undefined; throw e; }
}

/** PhonePe signs a webhook by sending SHA256(username:password) in the Authorization header. */
export function fromPhonePe(header: string) {
  const u = process.env.PHONEPE_WEBHOOK_USERNAME, p = process.env.PHONEPE_WEBHOOK_PASSWORD;
  if (!u || !p) return false;
  const a = createHash('sha256').update(`${u}:${p}`).digest(), b = Buffer.from(header.trim().replace(/^SHA256\s+/i, ''), 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
