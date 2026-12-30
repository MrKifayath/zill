import Dock from '../zill/Dock';
import Draft from './Draft';

export default async function Enquire({ searchParams }: { searchParams: Promise<{ need?: string | string[]; from?: string }> }) {
  const { need: value, from } = await searchParams;
  const need = typeof value === 'string' ? value.trim().slice(0, 160) : '';
  return (
    <>
      <Dock />
      <main className="enquiry">
        <Draft need={need} fromServices={from === 'services' || !!need} />
        <noscript>
          The local draft editor needs JavaScript. No enquiry is sent from this preview.
        </noscript>
      </main>
    </>
  );
}
