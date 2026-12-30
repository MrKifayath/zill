import Image from 'next/image';

export default function KorrScreen() {
  return (
    <span className="korr-screen" aria-hidden="true">
      <Image src="/art/korr-selection.webp" alt="" width={1919} height={1030} unoptimized />
    </span>
  );
}
