import { requireAdmin } from '@/lib/auth';
const CODE = `const W = Object.assign({
  one: 'അനു', two: 'രാഹുൽ',                 // names
  when: '2027-04-25T10:30:00+05:30',         // for the countdown
  month: '2027 ഏപ്രിൽ', day: '25',
  week: 'ഞായറാഴ്ച', time: 'താലികെട്ട് രാവിലെ 10:30',
  families: [['title', 'parents', 'house'], ['title', 'parents', 'house']],
  venue: '', area: '', map: 'https://...',
  feast: '', henna: ''
}, window.INVITE || {});`, IDS = `<text id="n1"></text>  <text id="n2"></text>    names, shrink to fit if too long
<section data-part="feast">                    removed when food text is empty
<section data-part="henna">                    removed when mylanchi text is empty
<p data-part="verse">                          removed when the verse is off
<p data-demo>                                  shown only in the preview
<div data-rsvp>                                wraps the two reply buttons
<button id="yes">  <button id="no">            replies
<span id="n">2</span>                          number of people
<p id="reply" role="status"></p>               message after replying
<a id="vL">                                    map link: gets a pin and a calendar button
<div data-sound>                               has its own sound: the song stops when tapped`;
export default async function Guide() {
  await requireAdmin();
  return <div className="prose"><h1>Making a template file</h1><p>A template is one HTML file with its own CSS and script inside. The three built-in ones in the <code>invites</code> folder are good starting points. Copy one, change the scenes, and upload it here. You do not need to deploy the site again.</p>
    <h2>Read the customer&apos;s details</h2><p>The site puts them in <code>window.INVITE</code> before your script runs. Your own values are the sample shown in the shop.</p><pre>{CODE}</pre>
    <h2>Names the site looks for</h2><p>All are optional. Leave out what your design does not use.</p><pre>{IDS}</pre>
    <h2>Rules that keep it safe and fast</h2><ul style={{ paddingLeft: 20 }}><li>Write customer text with <code>textContent</code>, never <code>innerHTML</code>.</li><li>Upload only files you made or trust. A template&apos;s script runs on your customers&apos; sites.</li><li>Keep the file under 2 MB. For video frames, upload them to Supabase Storage and load them from there.</li><li>Test on a low-cost Android phone before you put it on sale.</li></ul></div>;
}
