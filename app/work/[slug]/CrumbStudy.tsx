import Image from 'next/image';
import BakeryTour from './BakeryTour';
import s from './crumb.module.css';

const marks = [
  ['symbol', 'Soft Organic', 'The everyday mark for signs, seals and small screens.'],
  ['symbol-line', 'Line Art', 'An open outline for lighter details on paper.'],
  ['symbol-handcrafted', 'Handcrafted', 'A rougher edge for special editions and gifts.'],
];

function Picture({ file, alt }: { file: string; alt: string }) {
  return <Image unoptimized src={'/art/crumb/' + file + '.webp'} alt={alt} width={1200} height={900} />;
}

export default function CrumbStudy() {
  return (
    <div className={s.book}>
      <div className={s.meta}>
        <span>Self-initiated project</span><span>Bologna, Italy · 2026</span>
        <span>Strategy / Identity / Packaging / Web</span>
      </div>
      <section className={s.chapter}>
        <div>
          <p className={s.label}>01 &nbsp; The brief</p>
          <h2>One seal, <em>every box.</em></h2>
        </div>
        <div>
          <p>The sisters wanted a modern bakery on a tight opening budget. They cared as much about the paper bag for a single croissant as the box for a birthday cake. How could we give both the same attention to detail without paying for a different print run for every size?</p>
          <p>We put the detail into the pieces they could reuse. One cherry-red seal could close a bag, hold a cake box together or go on a coffee cup. A website the sisters could update themselves would keep the running costs low, too.</p>
          <p>We reviewed independent bakery packaging, café menus and patisserie websites. A wheat stalk or a rolling pin made the trade clear, but told us very little about the people behind the counter. We wanted a mark that could tell the sisters’ story on a sticker the size of a coin.</p>
        </div>
      </section>
      <div className={s.lockup} id="identity">
        <div className={s.logo}>
          <Image unoptimized src="/art/crumb/stacked-cream.svg" width={766} height={360} alt="Crumb & Co. stacked wordmark with a pastry split in two" />
        </div>
        <Picture file="at-the-oven" alt="A baker checking a tray at the oven in the early light" />
      </div>
      <section className={s.chapter}>
        <div>
          <p className={s.label}>02 &nbsp; The shared piece</p>
          <h2>Who gets the <em>first bite?</em></h2>
        </div>
        <div>
          <p>The Crumb & Co. logo started with a small ritual. When a new pastry comes out of the oven, they cut it in half and taste it together.</p>
          <p>That cut became the space in the middle of the symbol. Two rounded halves lean towards each other, curved lines suggest the layers of dough and three crumbs lift off the top. We kept the split visible in every version.</p>
        </div>
      </section>
      <div className={s.marks}>
        {marks.map(([file, name, use]) => (
          <figure key={file}>
            <div><Image unoptimized src={'/art/crumb/' + file + '-morello.svg'} width={234} height={189} alt={name + ' treatment of the split pastry'} /></div>
            <figcaption><b>{name}</b>{use}</figcaption>
          </figure>
        ))}
      </div>
      <section className={s.chapter} id="palette">
        <div>
          <p className={s.label}>03 &nbsp; Colour and type</p>
          <h2>A little <em>tartness.</em></h2>
        </div>
        <div>
          <p>Two early directions pulled us in different ways. <i>The Butter Club</i> gave us a playful voice for the counter. <i>The Sunday Edit</i> slowed things down with quiet compositions and morning light. We kept the wit in the writing and the stillness in the images.</p>
          <p>Warm paper and golden pastry already filled the photographs. Morello Cherry gave the lettering enough contrast to stand out against both. We carried the same red into the window frame and used Cultured Cream for the menu.</p>
          <p>Cabinet Grotesk keeps prices, ingredients and opening hours easy to scan. Newsreader Italic takes the second half of a headline, where the voice gets a little more playful.</p>
        </div>
      </section>
      <div className={s.palette}>
        {['Morello Cherry', 'Cultured Cream', 'Black Cherry', 'Baked Apricot', 'Olive Leaf'].map((name,i) => {
          const hex = ['#701F32','#F5E8D5','#32171D','#D8A287','#777B55'][i];
          return <div key={name}><i style={{background:hex}} />{name}<span>{hex}</span></div>;
        })}
      </div>
      <div className={s.specimen}>
        <em>Good things<br />take butter.</em>
        <span>Newsreader Italic</span>
      </div>
      <section className={s.chapter} id="packaging">
        <div>
          <p className={s.label}>04 &nbsp; Packaging and art direction</p>
          <h2>What leaves <em>the shop.</em></h2>
        </div>
        <div>
          <p>We drew two repeats from the symbol. The fold lines run across a sheet of wrapping paper. The whole pastry repeats on a finer scale so a small piece still carries the mark when the paper is folded.</p>
          <p>We proposed printing the pattern in one ink and using a branded seal on standard boxes. A larger cake only needs a larger plain box. The artwork, seal and wrapping paper stay the same.</p>
        </div>
      </section>
      <div className={s.wraps}>
        <div role="img" aria-label="Repeating pastry folds in cherry ink on cream" />
        <div role="img" aria-label="Shared Piece symbols repeated in cream on cherry" />
      </div>
      <div className={s.pair}>
        <Picture file="pastry-on-wrapping" alt="Pistachio croissant on printed bakery paper" />
        <Picture file="coffee-and-bakes" alt="Two takeaway cup sizes with burgundy lids and curved graphics" />
      </div>
      <p className={s.note}>Early concepts for takeaway paper and cups, shown before the final logo refinement.</p>
      <div className={s.photos}>
        <Picture file="window-table-1024" alt="A café table seen through the window" />
        <div>
          <Picture file="berry-danish" alt="Detail of laminated pastry, fruit and pistachios on a berry Danish" />
          <p>Our first images of the sisters facing away from the camera felt staged. Giving them a task changed the picture. A hand steadying the pastry while the other cuts it tells us how they work together. We used the same low morning light for the people, the food and the empty table.</p>
        </div>
      </div>
      <section id="website" className={s.chapter}>
        <div>
          <p className={s.label}>05 &nbsp; Digital experience</p>
          <h2>From window <em>to counter.</em></h2>
        </div>
        <div>
          <p>We tried a conventional split homepage with a pastry beside a headline. It showed the product, but it left out the pleasure of looking through a bakery window.</p>
          <p>In the final design, shadows move across the shopfront. Scrolling brings the counter in from the right. You can pause with both views in sight. Once you cross 90%, the menu settles into place. A direct menu link lets regulars skip the entrance.</p>
        </div>
      </section>
      <BakeryTour />
      <section className={s.closing}>
        <Picture file="summer-berries-1536" alt="A berry-topped celebration cake on a stand by the window" />
        <div>
          <p className={s.label}>06 &nbsp; Running the bakery</p>
          <h2>Two kinds <em>of order.</em></h2>
          <p>A croissant needs a price and a clear answer about availability. A cake needs a conversation. The planner gathers a date, servings, flavours and budget into a draft customers can review before sharing on WhatsApp. The sisters confirm the price and date in conversation.</p>
          <p>We built a custom WordPress theme and catalogue plugin so the sisters could manage all 18 menu entries themselves. A price change in one place updates the homepage, menu and product page. They can mark a batch sold out or change a cake lead time without paying for a developer’s time.</p>
        </div>
      </section>
      <p className={s.note}>Crumb &amp; Co. is a fictional studio project. The imagery is AI-generated, the packaging is conceptual and the website captures show the working WordPress demo.</p>
    </div>
  );
}
