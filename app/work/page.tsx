import Image from 'next/image';
import Link from 'next/link';
import projects from '../../projects.json';
import Dock from '../zill/Dock';
import Reveal from '../Reveal';

export default function AllProjects() {
  return (
    <>
      <Dock />
      <main className="index daylight">
        <h1>
          <Reveal>All projects</Reveal>
        </h1>
        {projects.map((project, i) => (
          <Link href={'/work/' + project.slug} key={project.slug}>
            <span>0{i + 1}</span>
            <Image unoptimized src={'/art/' + project.art} width={180} height={110} alt="" />
            <h2>{project.name}</h2>
            <p>
              {project.category} &nbsp;/&nbsp; {project.status}
            </p>
            <span>↗</span>
          </Link>
        ))}
        <a className="line" href="/#work">
          ← Selected work
        </a>
      </main>
    </>
  );
}
