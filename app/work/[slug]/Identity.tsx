import Image from 'next/image';
import s from './identity.module.css';

const direction: Record<
  string,
  {
    label: string;
    title: string;
    idea: string;
    color: string;
    image: string;
    alt: string;
    swatches: string[][];
  }
> = {
  'casa-sole': {
    label: 'Visual identity',
    title: 'An arch in place of a monogram.',
    idea: 'At the entrance, a series of arches frames a single tree. Outside, a stone ring frames an entire house. We used that change of scale to give the practice a recognisable signature across all four residences.',
    color:
      'The limestone starts pale and picks up amber light as the camera moves. A strip of sea blue at the end of the passage draws the eye through the warm stone. By the last house, the water takes over the frame.',
    image: 'casa-sole.webp',
    alt: 'The ring of stone framing the tree and the white villa',
    swatches: [
      ['Limestone', '#E5D6BF'],
      ['Ochre', '#CB8E56'],
      ['Terracotta', '#9F4228'],
      ['Sea glass', '#95B5CA'],
      ['Dusk', '#292735'],
    ],
  },
  'spin-cycle': {
    label: 'Logo & identity',
    title: 'A spin in five stitches.',
    idea: 'Five red folds turn around a small opening. On the back of a jacket, the shape reads as a spinning drum. Follow the loose thread and it becomes a line through the booking experience.',
    color:
      'Denim gives the cream lettering a dark ground. The brightest red belongs to the moving thread. At the booking desk, a broader field of orange brings out the cool steel of the machine.',
    image: 'spin-cycle/embroidery.jpg',
    alt: 'Red rotating symbol and cream Spin Cycle lettering in embroidery',
    swatches: [
      ['Denim', '#151B26'],
      ['Thread', '#C9341D'],
      ['Cotton', '#F0D9B1'],
      ['Steel', '#A8AAAC'],
      ['Orange', '#E96024'],
    ],
  },
  'forma-75': {
    label: 'Product identity',
    title: 'A dial you can almost feel.',
    idea: 'The narrow ridges around the dial give a sense of scale before the full keyboard comes into view. We used that same close-up for each finish so the edge of the metal stays in exactly the same place.',
    color:
      'Lavender brings out the bevel, Porcelain softens the shadow and Obsidian picks up a fine line of reflected light. We kept the legends quiet so it’s easy to compare those changes.',
    image: 'forma-lavender-keys.webp',
    alt: 'A close view of the lavender case and keycaps',
    swatches: [
      ['Lavender', '#DDD0ED'],
      ['Anodised', '#A583B9'],
      ['Porcelain', '#F2F1EE'],
      ['Alloy', '#ACAFBF'],
      ['Obsidian', '#393743'],
    ],
  },
  korr: {
    label: 'Wordmark & interface',
    title: 'Yellow means you can act.',
    idea: 'The angular K at the top of the editor carries a small flash of yellow. The same yellow marks the selected tool, the edges of the trim range and the action that starts a render.',
    color:
      'The picture can change colour on every frame. Charcoal panels give the controls a steady background, and the yellow remains easy to spot even when the preview switches to a black-and-white matte.',
    image: 'korr-selection.webp',
    alt: 'The KORR wordmark, selected tool and selection preview in the Windows editor',
    swatches: [
      ['Canvas', '#0D0F12'],
      ['Panel', '#191C21'],
      ['Control', '#282C34'],
      ['Type', '#F5F5F1'],
      ['Action', '#FFDB00'],
    ],
  },
};

export function Identity({ slug }: { slug: string }) {
  const data = direction[slug];
  if (!data) return null;
  return (
    <section className={s.identity} id="identity" data-name={slug}>
      <div className={s.copy}>
        <small>{data.label}</small>
        <h2>{data.title}</h2>
        <p>{data.idea}</p>
      </div>
      <div className={s.image}>
        <Image src={'/art/' + data.image} alt={data.alt} fill unoptimized />
      </div>
      <div className={s.copy} id="palette">
        <small>Colour palette</small>
        <p>{data.color}</p>
      </div>
      <div className={s.colors}>
        {data.swatches.map(([name, hex]) => (
          <div key={name}>
            <i style={{ backgroundColor: hex }} />
            <span>{name}</span>
            <small>{hex}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
