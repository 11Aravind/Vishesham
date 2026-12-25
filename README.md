# Wedding invitation shop

https://vishesham.vercel.app/

Next.js, Supabase and Razorpay. One app runs the shop, the admin side and every customer's site.

## See it now, without any keys

You need Node 20.9 or newer.

    npm install
    npm run dev

Open http://localhost:3000. With no keys it runs in demo mode: you are signed in as admin and payment is pretend. Customer sites open at `http://name.localhost:3000`. If your browser does not open that address, use Chrome.

## Add your keys

Copy `.env.example` to `.env.local` and fill it in. Never share `SUPABASE_SECRET_KEY` or `RAZORPAY_KEY_SECRET`, and never put `NEXT_PUBLIC_` in front of them. Restart `npm run dev` after every change.

### 1. Supabase

1. Create a project. Open SQL Editor, paste all of `supabase/schema.sql`, and press Run.
2. Copy the project URL, the publishable key and the secret key from Project Settings into `.env.local`. The older `anon` and `service_role` keys also work.
3. In Authentication > URL Configuration, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback**` to the redirect list. Add the same two for your real domain later.
4. Keep "Confirm email" on. Admin access depends on it: with it off, anyone could sign up with your email address.
5. Put your email in `ADMIN_EMAILS`, create an account with it on the site, then open `/admin`.
6. Before launch, connect your own email sender under Authentication > SMTP. Supabase's built-in one is only for testing and sends very few emails.

### 2. Razorpay

1. Start with test keys (`rzp_test_`).
2. When the site is online, create a webhook to `https://YOURDOMAIN/api/razorpay/webhook` with the events `order.paid` and `refund.processed`. Make up a long secret, and put the same one in `RAZORPAY_WEBHOOK_SECRET`.
3. In Razorpay's payment settings, keep automatic capture on.
4. For live keys, Razorpay checks your site for contact, terms, refund and privacy pages. They are here already. Fill in your details in Admin > Settings and read the pages before you apply.

## Test it online for free

1. Import the repository in Vercel on the free Hobby plan. You get an address like `your-project.vercel.app`.
2. Add the Supabase, Razorpay (test keys), `ADMIN_EMAILS` and `CRON_SECRET` variables. Leave `NEXT_PUBLIC_ROOT_DOMAIN` out.
3. In Supabase, add `https://your-project.vercel.app` as Site URL and `https://your-project.vercel.app/auth/callback**` as a redirect.

On this address customer sites open at `your-project.vercel.app/i/name`, because a free address cannot have names in front. If a guest reloads the page and replies again, it counts as a new reply there. Both change by themselves when you add your own domain. The Hobby plan is for personal use only, so move to Pro before you take real customers.

## Put it online with your own domain

1. Push this folder to a private GitHub repository and import it in Vercel.
2. Add every variable from `.env.example`. Set `NEXT_PUBLIC_ROOT_DOMAIN` to your domain, such as `example.com`. For `CRON_SECRET`, use any long random text.
3. In Domains, add both `example.com` and `*.example.com`. The simplest way is to point your domain to Vercel's nameservers. Make `example.com` the main one, not `www`.
4. Deploy, then make one test payment from start to finish.

## How it works

- `proxy.ts` sends `name.example.com` to that customer's invitation.
- `invites/` holds the three designs. `bridge.js` is added to each and handles replies, long names and removed sections.
- Admin > Templates > Add template takes a new HTML file, a name and a price, with no new deployment. You can take the cover straight from the preview. The shop shows 12 designs at a time and adds filters by itself. The rules are at `/admin/guide`.
- A site goes live only after the server has checked the payment with Razorpay. Both the browser and the webhook can finish it, so a closed tab does not lose an order.
- A site closes by itself on its end date. The daily job (`/api/cron`) then deletes its data after the number of days in Settings. Payment records stay.
- The database refuses all direct access from browsers. Only the server reads and writes it.
