import type { Metadata } from 'next';
import Link from 'next/link';
import { PlainPage } from '../components/PlainPage';
import { CONTACT_EMAIL, RSS_ALTERNATE, SITE_URL } from '../../lib/site';

export const metadata: Metadata = {
  title: 'Terms of use',
  description: "The terms for reading and quoting Chep's Blog: personal opinions, not advice, and free to quote with credit and a link.",
  alternates: { canonical: `${SITE_URL}/terms`, types: RSS_ALTERNATE },
};

export default function TermsPage() {
  return (
    <PlainPage title="Terms of use" updated="December 25, 2026">
      <p>
        This is Conor Chepenik&apos;s personal blog, free for anyone to read. By using it you agree to what is on this
        page.
      </p>

      <h2>Opinions, not advice</h2>
      <p>
        These are my personal thoughts on the day I wrote them. I write about Bitcoin, money, health, politics and more, and
        none of it is financial, legal, tax or medical advice. Do your own research, and talk to a professional before you
        make a decision that matters.
      </p>
      <p>
        Old posts stay as they were written. Some will be out of date, some will be wrong, and I may have changed my mind.
      </p>

      <h2>Quoting and sharing</h2>
      <p>
        The writing is mine unless a post says otherwise or quotes someone else. You are welcome to link to anything here
        and to quote it with credit and a link to the post. Please ask before you republish whole posts.
      </p>

      <h2>Referral links</h2>
      <p>
        Some posts link to products on Amazon or to other services with a referral link. I may earn a commission or another
        benefit if you buy or sign up through one.
      </p>

      <h2>No guarantees</h2>
      <p>
        The site is provided as it is. I do not promise that it will always be online, complete or free of mistakes, and I
        am not responsible for other sites it links to. As far as the law allows, I am not liable for losses that come from
        relying on what you read here.
      </p>

      <h2>Privacy and contact</h2>
      <p>
        The <Link href="/privacy">privacy policy</Link> explains what the site knows about visitors. Questions, corrections
        and permission requests go to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. If these terms change, the
        new version and its date will be on this page.
      </p>
    </PlainPage>
  );
}
