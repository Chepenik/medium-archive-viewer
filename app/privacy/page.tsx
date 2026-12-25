import type { Metadata } from 'next';
import { PlainPage } from '../components/PlainPage';
import { CONTACT_EMAIL, RSS_ALTERNATE, SITE_URL } from '../../lib/site';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: "What Chep's Blog knows about its visitors: no accounts, no ads, no cookies, and anonymous visit counts.",
  alternates: { canonical: `${SITE_URL}/privacy`, types: RSS_ALTERNATE },
};

// Keep this true: when the site starts or stops doing something listed here, change it here too.
export default function PrivacyPage() {
  return (
    <PlainPage title="Privacy policy" updated="December 25, 2026">
      <p>
        This is a personal blog. You can read all of it without an account. It has no ads, no comments, no forms to fill
        in and no mailing list, and it sets no cookies.
      </p>

      <h2>What happens when you visit</h2>
      <ul>
        <li>
          <strong>Hosting.</strong> The site runs on Vercel. Like any web host, Vercel receives your IP address and basic
          details about your browser in order to send you a page and protect the site from abuse.
        </li>
        <li>
          <strong>Visit counts.</strong> The site is set up for Vercel Web Analytics, which counts visits without cookies.
          It records the page, the time, the site you came from, your approximate location, and your type of device and
          browser. Vercel says it does not tie these to a person or an IP address, and that it discards the code used to
          tell visits apart after 24 hours. See{' '}
          <a href="https://vercel.com/docs/analytics/privacy-policy">Vercel&apos;s explanation</a>.
        </li>
        <li>
          <strong>Search.</strong> The words you search for go to this site&apos;s server to find matching posts, and
          appear in the page address so you can share the search. The site does not save them, and they are removed
          before a visit is counted. They can appear in the host&apos;s request logs.
        </li>
        <li>
          <strong>Pictures.</strong> Pictures in posts load from Medium&apos;s image server, so Medium receives your IP
          address when one loads. The site asks your browser not to send or keep cookies for them, and not to tell Medium
          which page you are reading.
        </li>
        <li>
          <strong>Light or dark theme.</strong> If you pick one, your browser remembers it on your device. It is not sent
          anywhere.
        </li>
      </ul>

      <h2>Links to other sites</h2>
      <p>
        Posts link to other sites, including X, YouTube and Amazon. Videos and tweets are shown as links and nothing loads
        from those sites until you click. After that, their own privacy policies apply. Some links are referral links,
        which tell the other site that you came from here.
      </p>

      <h2>If you email me</h2>
      <p>I get your address and whatever you write, and use them to reply.</p>

      <h2>Questions, or a post that mentions you</h2>
      <p>
        Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. If this policy changes, the new version and its date
        will be on this page.
      </p>
      <p>Conor Chepenik</p>
    </PlainPage>
  );
}
