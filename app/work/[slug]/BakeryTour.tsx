'use client';

import { useState } from 'react';
import Image from 'next/image';
import s from './crumb.module.css';

const views = [
  ['window', 'Shopfront', 'The storefront opens with a direct route to the menu.'],
  ['turn', 'Halfway', 'A curved edge separates the shop window from the incoming counter.'],
  ['counter', 'Counter', 'Category filters bring the day’s selection into view.'],
  ['detail', 'Product', 'The croissant expands from the menu to reveal ingredients and allergens.'],
  ['planner', 'Cake enquiry', 'The cake planner prepares a message for review before anything is sent.'],
];

export default function BakeryTour() {
  const [current, setCurrent] = useState(0);
  return (
    <figure className={s.tour}>
      <div role="group" aria-label="Bakery website views">
        {views.map(([file, label], i) => (
          <button type="button" key={file} aria-pressed={i === current} onClick={() => setCurrent(i)}>{label}</button>
        ))}
      </div>
      <div className={s.screens}>
        {views.map(([file, label], i) => (
          <picture key={file}>
            <source media="(max-width:760px)" srcSet={'/art/crumb/' + file + '-phone.webp'} />
            <Image unoptimized src={'/art/crumb/' + file + '.webp'} width={1440} height={900}
              alt={label + ' on the Crumb & Co. website'} aria-hidden={i !== current} />
          </picture>
        ))}
      </div>
      <figcaption aria-live="polite">{views[current][2]}</figcaption>
    </figure>
  );
}
