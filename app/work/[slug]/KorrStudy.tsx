import KorrViewer from './KorrViewer';
import Image from 'next/image';
import styles from './study.module.css';

export default function KorrStudy() {
  return (
    <>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>01 &nbsp; / &nbsp; The first prototype</p>
          <h2>It started with<br />a file picker.</h2>
        </div>
        <div>
          <p>We used CorridorKey 2.0 from the command line to remove video backgrounds. We could let the AI decide what to keep or give it a hint, a mask that marks the foreground.</p>
          <p>Our first Windows app did one thing. It let us pick a video in File Explorer and run the command. The first time we needed a few seconds from a long take, we had to trim a separate copy or process the whole file.</p>
        </div>
      </div>
      <div className={styles.grid}>
        <figure>
          <Image src="/art/korr-modes.webp" width={1918} height={1028} alt="KORR offers No Hint, First-Frame Hint and Full Hint" unoptimized />
          <figcaption><span>01 &nbsp; / &nbsp; Choose a mode</span><span>Setup</span></figcaption>
        </figure>
        <figure>
          <Image src="/art/korr-trim.webp" width={1919} height={1026} alt="Yellow handles mark a cut in the source video" unoptimized />
          <figcaption><span>02 &nbsp; / &nbsp; Trim the shot</span><span>Timeline</span></figcaption>
        </figure>
      </div>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>02 &nbsp; / &nbsp; Timeline and export</p>
          <h2>Render just<br />the shot.</h2>
        </div>
        <div>
          <p>We added a timeline with yellow trim handles and I and O shortcuts. Drag to skim the footage, then release to load the exact frame. KORR processes only the marked range and leaves the original video untouched.</p>
          <p>Next we brought the command-line controls into the editor. Choose an output folder, adjust GPU memory use and tune despill to clean up green fringes around hair and clothing. One render can produce a ProRes 4444 cutout with transparency alongside smaller MP4 previews.</p>
        </div>
      </div>
      <div className={styles.grid}>
        <figure>
          <Image src="/art/korr-export.webp" width={1919} height={1035} alt="Export formats alongside the checkerboard preview" unoptimized />
          <figcaption><span>03 &nbsp; / &nbsp; Pick outputs</span><span>Export</span></figcaption>
        </figure>
        <figure>
          <Image src="/art/korr-gpu.webp" width={1919} height={1029} alt="Manual GPU memory controls and the reference matte" unoptimized />
          <figcaption><span>04 &nbsp; / &nbsp; Adjust memory</span><span>GPU</span></figcaption>
        </figure>
      </div>
      <div className={styles.story}>
        <div>
          <p className={styles.label}>03 &nbsp; / &nbsp; Subject selection</p>
          <h2>A few clicks.<br />No tracing.</h2>
        </div>
        <div>
          <p>We built SAM 2.1 into KORR so editors can select a subject with a few clicks. Click what you want to keep, right-click the background and use Add to include another subject. A rough selection is enough.</p>
          <p>In Full Hint mode, pick a clear frame anywhere in the shot. SAM tracks your selection forwards and backwards. At render time, CorridorKey 2.0 uses that rough mask as a guide and refines the edges, saving you from tracing the subject frame by frame.</p>
          <p>Drag the divider to see how a few points on the figure and chain guide the selection. Switch to Matte to see the mask KORR passes to CorridorKey.</p>
        </div>
      </div>
      <KorrViewer />
      <div className={styles.story}>
        <div>
          <p className={styles.label}>04 &nbsp; / &nbsp; Windows release</p>
          <h2>From file picker<br />to desktop editor.</h2>
        </div>
        <div>
          <p>We shipped KORR 1.0 for Windows with the full workflow in one window. Editors can compare the original, selection, matte and checkerboard views before rendering, then save the foreground and alpha channel separately.</p>
          <p>The installer and source code are public on GitHub. KORR connects to a separate installation of CorridorKey 2.0 and processes footage locally.</p>
          <p><a className="line" href="https://github.com/MrKifayath/KORR" target="_blank" rel="noopener noreferrer">View source on GitHub ↗</a></p>
        </div>
      </div>
      <p className={styles.credits}>
        We designed and built KORR, an independent Windows interface for{' '}
        <a href="https://github.com/nikopueringer/CorridorKey2.0">CorridorKey 2.0</a>.
        Zachary Harris designed and trained the model in collaboration with Niko Pueringer and Corridor Digital.
      </p>
    </>
  );
}
