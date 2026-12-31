import { galleries } from '../../galleries';
import { notFound } from 'next/navigation';
import Project from '../page';

export const generateStaticParams = () => galleries.map(({ slug }) => ({ slug }));

export default async function ProofPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!galleries.some((item) => item.slug === slug)) notFound();
  return <Project params={params} />;
}
