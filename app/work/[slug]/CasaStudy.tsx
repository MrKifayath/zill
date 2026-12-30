import Image from 'next/image';
import styles from './study.module.css';

const homes = [
  ['oliva', 'Villa Oliva', 'Mallorca', 'A courtyard pool and olive tree seen through the stone portal'],
  ['pietra', 'Pietra', 'Liguria', 'A cutaway hillside model showing the terraces and pool'],
  ['corte', 'Corte', 'Menorca', 'Two floors suspended between limestone monoliths'],
  ['riva', 'Riva', 'Sardinia', 'A two-storey house reflected in the bay at night'],
];

export default function CasaStudy() {
  return (
    <>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>Self-initiated demo &nbsp; / &nbsp; 3–4 days</p>
          <h2>From the street<br />to the sea.</h2>
        </div>
        <div>
          <p>How much of a house should you see before you step inside? Our visual research focused on how deep doorways and shaded passages frame a view in Mediterranean architecture. A glimpse of water between the arches became the first cue to move forward.</p>
          <p>We modelled the entrance in Blender and saved the sunlight and shadows in a texture so the browser could reuse them. In Three.js, the camera passes under an olive branch and turns towards the sea. A short wall hides the first home until you make that turn.</p>
        </div>
      </div>
      <figure id="film">
        <video className={styles.film} preload="none" controls playsInline muted
          aria-label="A silent walkthrough from the entrance to Riva at night"
          poster="/art/casa-entrance.webp" src="/art/casa-sole.mp4" />
        <figcaption><span>Casa Sole &nbsp; / &nbsp; Walkthrough</span><span>Silent film</span></figcaption>
      </figure>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>Art direction &nbsp; / &nbsp; Spatial design</p>
          <h2>Four ways to<br />see a home.</h2>
        </div>
        <div>
          <p>Each house called for a different viewpoint. At Villa Oliva, the stone ring frames the courtyard at eye level. At Pietra, we pulled back to show how three terraces follow the hillside.</p>
          <p>For Corte, we separated the floors so you can look into the shared patio. At Riva, the sun sets and the reflection of the lit ceilings draws a line across the bay.</p>
        </div>
      </div>
      <div className={styles.grid}>
        {homes.map(([slug, name, location, alt], i) => (
          <figure key={slug}>
            <Image src={'/art/casa-' + slug + '.webp'} alt={alt} width={1100} height={619} unoptimized />
            <figcaption><span>0{i + 1} &nbsp; / &nbsp; {name}</span><span>{location}</span></figcaption>
          </figure>
        ))}
      </div>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>Interaction design &nbsp; / &nbsp; WebGL</p>
          <h2>Finding your<br />way back.</h2>
        </div>
        <div>
          <p>Scroll backwards and the camera retraces its route. Open a residence, then close it, and you return to the same view. The project index offers a shortcut to any home, and reduced motion skips the camera travel.</p>
          <p>For a client build, we’d match the materials and daylight to site photography, then watch first-time visitors navigate on a phone. Can they find a specific house, look around and return to the index without help?</p>
        </div>
      </div>
      <p className={styles.credits}>
        The framed photographs in the entrance gallery are architectural references for the fictional practice.
        Photography on Unsplash by{' '}
        <a href="https://unsplash.com/photos/2n18COPAoN8">Andrea Davis</a>,{' '}
        <a href="https://unsplash.com/photos/QBjR_5-RgdQ">Charlie Gallant</a>,{' '}
        <a href="https://unsplash.com/photos/39pUYrUDrEc">Anastase Maragos</a> and{' '}
        <a href="https://unsplash.com/photos/a2MyfxiN1r0">Brian Zajac</a>.
      </p>
    </>
  );
}
