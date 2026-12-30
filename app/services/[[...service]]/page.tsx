import { notFound } from 'next/navigation';
import Dock from '../../zill/Dock';
import { Exposure } from '../../zill/Sections';
import { services } from '../../zill/services';

export const metadata = { title: 'Services — Zill Studios' };
export function generateStaticParams() {
  return [{ service: [] }, ...services.map(({ slug }) => ({ service: [slug] }))];
}

export default async function ServicesPage({ params }: { params: Promise<{ service?: string[] }> }) {
  const { service = [] } = await params;
  const index = services.findIndex((s) => s.slug === service[0]);
  if (service.length > 1 || (service.length && index < 0)) notFound();
  return (
    <>
      <main className="zill zServicesPage">
        <Exposure services={services} initial={index} key={index} />
      </main>
      <Dock />
    </>
  );
}
