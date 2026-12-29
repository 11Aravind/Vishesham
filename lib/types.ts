export type Category = 'hindu' | 'christian' | 'muslim' | 'unique' | 'party';
export const CATEGORIES: Record<Category, string> = { hindu: 'Hindu', christian: 'Christian', muslim: 'Muslim', unique: 'Unique', party: 'Party' };

export type Template = {
  id: string; slug: string; name: string; category: Category; tagline: string; description: string;
  price_paise: number; mrp_paise: number | null; validity_days: number; ceremony_label: string;
  has_henna: boolean; has_verse: boolean; engine: string | null; html: string | null; cover_url: string | null;
  active: boolean; sort: number; created_at: string;
};
/** Everything about a template except its page code, which can be large. */
export type Design = Omit<Template, 'html'>;
export type Status = 'draft' | 'live' | 'paused' | 'expired';
/** A song for the invitation. `ref` is a file in the music bucket, or a YouTube video id. Times are seconds; an end of 0 plays to the end. */
export type Music = { kind: 'file' | 'youtube'; ref: string; name: string; start: number; end: number };
export type Details = {
  bride: string; groom: string; date: string; time: string;
  brideParents: string; brideHouse: string; groomParents: string; groomHouse: string;
  venue: string; area: string; mapUrl: string; feast: string; henna: string; showVerse: boolean; music?: Music | null;
};
export type Invitation = {
  id: string; user_id: string; user_email: string; template_id: string; subdomain: string; status: Status; details: Details;
  event_at: string; first_event_at: string | null; published_at: string | null; expires_at: string | null; created_at: string; updated_at: string;
};
export type Payment = {
  id: string; invitation_id: string | null; user_id: string | null; user_email: string; subdomain: string; template_name: string;
  order_id: string | null; payment_id: string | null; checkout_url: string | null; checkout_expires_at: string | null; amount_paise: number; status: 'created' | 'paid' | 'refunded'; created_at: string; paid_at: string | null;
};
export type Rsvp = { id: string; invitation_id: string; guest_key: string; name: string; guests: number; attending: boolean; created_at: string };
export type Settings = { id: number; brand_name: string; support_email: string; support_phone: string; business_name: string; business_address: string; grace_days: number };

export const rupees = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const showDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '';
