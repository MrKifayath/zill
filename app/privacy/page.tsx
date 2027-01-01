import { pageMetadata } from '../seo';
import styles from './privacy.module.css';

export const metadata = pageMetadata(
  '/privacy',
  'Privacy policy — Zill Studios',
  'How Zill Studios handles website visits, private design previews, project enquiries and privacy requests.',
);

export default function Privacy() {
  return (
    <main className={styles.policy}>
      <div className={styles.mast}>
        <nav aria-label="Studio">
          <a href="/" className="zMark" aria-label="Zill Studios home" />
          <a href="/">Back home ↗</a>
        </nav>
        <h1>Privacy policy.</h1>
      </div>
      <div className={styles.body}>
        <aside>
          Last updated <time dateTime="2027-01-01">1 January 2027</time>
        </aside>
        <article>
          <p>
            Zill Studios runs zill.website and preview.zill.website. This policy explains how we handle
            your information when you visit our site, review a private design or send us a message.
          </p>
          <h2>When you visit</h2>
          <p>
            Vercel hosts our main website and processes technical information such as your IP address, browser,
            requested page and time of access. This helps deliver pages, diagnose errors and block abuse.
            Our contact form also uses your IP address to limit repeated submissions.
          </p>
          <p>Our hosting provider may use security cookies to check suspicious traffic.</p>
          <h2 id="analytics">Optional analytics</h2>
          <p>
            If you allow analytics, Microsoft Clarity uses cookies and collects device and browsing
            information, including clicks, scrolls and page interactions. We use heatmaps and session
            replays to identify usability problems. We mask enquiry forms and drafts and deny advertising
            storage. See the{' '}
            <a href="https://privacy.microsoft.com/privacystatement">Microsoft Privacy Statement</a>.
          </p>
          <p>
            We save your choice in this browser. You can change it below at any time. Declining leaves the
            site fully usable.
          </p>
          <div id="analytics-controls" />
          <h2 id="previews">Private design previews</h2>
          <p>
            If we invite you to preview.zill.website, we check the username and password we issued
            to you. We use your IP address to limit repeated sign-in attempts.{' '}
            <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> hosts the preview and
            may keep technical logs, including IP addresses, requested pages and access times, to
            deliver and protect the service.
          </p>
          <p>
            A secure cookie keeps you signed in for up to four hours. Signing out clears it.
            Your browser also uses temporary tab storage to remember the preview state, appearance
            and any sample stories you save. Close the tab after signing out on a shared device.
            We don’t run Microsoft Clarity or record sessions on the preview site.
          </p>
          <p>
            Access ends automatically when your invitation expires. We remove the hosted preview
            separately after the review period. Expiry doesn’t erase copies already saved to a
            device. Reply to your invitation if you need more time or want us to remove a preview early.
          </p>
          <h2>When you get in touch</h2>
          <p>
            Reviewing a draft keeps the message in your browser. When you choose to send it, we receive
            your name, email address, selected topic and message. We use those details to respond, prepare
            a quote or discuss working together.
          </p>
          <p>Please leave out passwords, payment details and confidential client records.</p>
          <h2>Who handles your information</h2>
          <p>
            We use <a href="https://vercel.com/legal/privacy-notice">Vercel</a> to run the site and{' '}
            <a href="https://resend.com/legal/privacy-policy">Resend</a> to deliver your message to our
            email inbox. These providers, Cloudflare and our email provider may process data outside your country. We
            don’t sell your information or add you to a mailing list when you enquire.
          </p>
          <h2>How long we keep it</h2>
          <p>
            The website doesn’t keep a separate database of enquiries. We keep email correspondence while
            we handle your request and any follow-up. If we work together, some messages may form part of
            our project records. We may need to keep records longer to meet legal obligations or resolve
            disputes.
          </p>
          <h2>Your choices</h2>
          <p>
            You can ask us to share, correct or delete information we hold about you. Use the email
            address you contacted us from so we can find your messages. We may need to confirm your
            identity before making changes.
          </p>
          <p>
            Depending on where you live, you may also have the right to object to or restrict processing,
            request a portable copy of your information or contact your local data protection authority.
          </p>
          <a className={styles.request} href="/enquire?need=Privacy%20request">
            Make a privacy request ↗
          </a>
        </article>
      </div>
    </main>
  );
}
