export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost:3000').toLowerCase();
export const hasSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.SUPABASE_SECRET_KEY);
export const hasPhonePe = Boolean(process.env.PHONEPE_CLIENT_ID && process.env.PHONEPE_CLIENT_SECRET);
/** Real money moves only when this is set. Anything else uses PhonePe's test system. */
export const phonePeLive = process.env.PHONEPE_ENV === 'production';

/** Demo mode signs everyone in as admin and fakes payment, so it can never run in a real deployment. */
export const isDemo = !hasSupabase && !process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.VERCEL && (process.env.NODE_ENV !== 'production' || process.env.DEMO === '1');

/** Demo mode pretends to pay, unless you add PhonePe test keys to try the real payment page. */
export const fakePay = isDemo && !hasPhonePe;

const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(ROOT_DOMAIN);
export const siteUrl = `${local ? 'http' : 'https'}://${ROOT_DOMAIN}`;
/**
 * A free vercel.app address cannot have names in front of it. There, customer sites open at /i/name instead.
 * Add your own domain and they move to name.yourdomain.com by themselves.
 */
export const PATH_LINKS = ROOT_DOMAIN.endsWith('.vercel.app') || process.env.PATH_LINKS === '1';
/** What comes before and after the customer's part of the link. */
export const LINK: [string, string] = PATH_LINKS ? [`${ROOT_DOMAIN}/i/`, ''] : ['', `.${ROOT_DOMAIN}`];
export const inviteUrl = (sub: string) => `${local ? 'http' : 'https'}://${LINK[0]}${sub}${LINK[1]}`;

/** Names customers may not take, because you may need them yourself. */
export const RESERVED = new Set(['www', 'admin', 'v-admin', 'api', 'app', 'mail', 'smtp', 'ftp', 'blog', 'help', 'support', 'shop', 'store', 'pay', 'payment', 'payments', 'login', 'auth', 'account', 'dashboard', 'static', 'cdn', 'assets', 'status', 'test', 'demo', 'dev', 'staging', 'secure', 'billing', 'invoice', 'official', 'razorpay', 'phonepe', 'bank']);
