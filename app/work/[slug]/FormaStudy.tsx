import Image from 'next/image';
import FinishViewer from './FinishViewer';
import styles from './study.module.css';

export default function FormaStudy() {
  return (
    <>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>Self-initiated demo &nbsp; / &nbsp; Product design</p>
          <h2>What does a<br />keypress feel like?</h2>
        </div>
        <div>
          <p>How far do you have to press a key before it registers? That’s hard to judge from a product photo. For Forma 75, a fictional compact keyboard, we designed a store where shoppers can try the action on screen.</p>
          <p>We traced a press from the keycap through the magnetic switch to the sensor below. That became the structure of the product page. Scroll to separate seven layers, then select one to see how it works.</p>
        </div>
      </div>
      <figure id="film">
        <video className={styles.film} width={1440} height={900} preload="none" controls playsInline muted
          aria-label="Silent demo of the seven-layer assembly, component details and finish selector"
          poster="/art/forma-landing.webp" ><source src="/art/forma-75.webm" type="video/webm"/><source src="/art/forma-75.mp4" type="video/mp4"/></video>
        <figcaption><span>Forma 75 &nbsp; / &nbsp; Product walkthrough</span><span>Silent film</span></figcaption>
      </figure>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>Blender &nbsp; / &nbsp; Interaction design</p>
          <h2>Under the keys.</h2>
        </div>
        <div>
          <p>We rendered 49 frames of the assembly in Blender. A strip of component names lets visitors jump straight to the switches or the sensor board and step through the same sequence without scrolling.</p>
          <p>In the lighting demo, pressing W, A, S or D lights the corresponding key. On a phone, you tap the key itself. A separate slider shows two keys registering at different depths, using illustrative settings.</p>
        </div>
      </div>
      <div className={styles.grid}>
        <figure>
          <Image src="/art/forma-switches.webp" width={1500} height={1120} alt="Purple magnetic switch stems under the keycaps" unoptimized />
          <figcaption><span>01 &nbsp; / &nbsp; Magnetic switches</span><span>Macro view</span></figcaption>
        </figure>
        <figure>
          <Image src="/art/forma-lighting.webp" width={1680} height={1320} alt="Violet light spilling around the W, A, S and D keys on the Obsidian board" unoptimized />
          <figcaption><span>02 &nbsp; / &nbsp; Backlighting</span><span>Obsidian</span></figcaption>
        </figure>
      </div>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>E-commerce &nbsp; / &nbsp; Three.js</p>
          <h2>One angle,<br />three finishes.</h2>
        </div>
        <div>
          <p>We kept the camera still when the finish changes. Look at the bevel around the dial, then switch from Lavender to Obsidian. You can see exactly where the light catches the metal.</p>
          <p>The store loads the 3D model only when someone chooses to rotate it. Their finish carries through to the cart and a printable estimate. The demo takes no orders or payments.</p>
        </div>
      </div>
      <FinishViewer />
    </>
  );
}
