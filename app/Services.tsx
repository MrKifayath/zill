import Link from 'next/link';
import projects from '../projects.json';

import { services } from './zill/services';
export { services };

export const serviceNames = services.map(service => service.title);

export default function Services() {
  return services.map(({ title, description, items, action, example }, index) => {
    const project = projects.find(p => p.slug === example);
    return (
      <details key={title} name="services">
        <summary><span aria-hidden="true">0{index + 1}</span>{title}</summary>
        <div className="service-body">
          <p>{description}</p>
          <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
          <Link className="line" href={{ pathname: '/enquire', query: { need: title } }}>
            {action} →
          </Link>
          {project && <Link className="line" href={'/work/' + project.slug}>See {project.name} →</Link>}
        </div>
      </details>
    );
  });
}
