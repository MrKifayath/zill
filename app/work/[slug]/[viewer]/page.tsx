import { notFound } from 'next/navigation';
import projects from '../../../../projects.json';
import { galleries, getViewer, viewers } from '../../galleries';
import Dock from '../../../zill/Dock';
import Studies from './Studies';

export const generateStaticParams = () =>
  galleries.flatMap(({ slug }) =>
    viewers.filter((v) => v !== 'proof').map((viewer) => ({ slug, viewer })),
  );
export const dynamicParams = false;

export default async function ProjectStudy({
  params,
}: {
  params: Promise<{ slug: string; viewer: string }>;
}) {
  const { slug, viewer } = await params;
  const id = galleries.findIndex((item) => item.slug === slug);
  const project = projects.find((item) => item.slug === slug);
  const view = getViewer(viewer);
  if (!project || id < 0 || !view || view === 'proof') notFound();
  const { name, status, category, detail } = project;
  return (
    <>
      <Studies
        key={slug + view}
        view={view}
        project={{ name, status, category, detail, slug }}
        frames={galleries[id].frames}
        next={galleries[(id + 1) % galleries.length].slug}
      />
      <Dock />
    </>
  );
}
