// Keep each line intact so the font's spacing, kerning and text selection survive.
export default function Reveal({ children }: { children: string }) {
  return (
    <span className="reveal">
      <span>{children}</span>
    </span>
  );
}
