/** A drawn person. The id gives the colour, so a user always has the same one. No external service gets the name. */
export function FakeAvatar({ id }: { id: string }) {
  // 137 degrees puts the colours of near ids far apart.
  const hue = (Number(id.replace(/\D/g, "")) * 137) % 360;

  return (
    // "!" because the menu makes each svg in it as small as an icon.
    <svg viewBox="0 0 32 32" className="size-full!" aria-hidden>
      <rect width="32" height="32" fill={`oklch(0.82 0.09 ${hue})`} />
      <circle cx="16" cy="12.5" r="5.5" fill={`oklch(0.42 0.12 ${hue})`} />
      <path d="M5 32c0-7 5-11 11-11s11 4 11 11z" fill={`oklch(0.42 0.12 ${hue})`} />
    </svg>
  );
}
