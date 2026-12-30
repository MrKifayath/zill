import Dock from './zill/Dock';
import Opening from './zill/Opening';
import { Exposure, Studio, Contact } from './zill/Sections';
import { services } from './Services';

export default function Home() {
  return (
    <>
      <main className="zill">
        <Opening />
        <Exposure services={services} />
        <Studio />
        <Contact />
      </main>
      <Dock />
    </>
  );
}
