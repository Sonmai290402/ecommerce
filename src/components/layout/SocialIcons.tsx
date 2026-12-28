export function SocialIcons() {
  return (
    <div className="flex gap-4 [&_svg]:size-5 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-[1.6]">
      <svg viewBox="0 0 24 24" role="img" aria-label="Facebook">
        <path d="M14 22V13h3l.6-4H14V7c0-1 .4-1.6 1.8-1.6H18V2.2L15 2c-3.4 0-5 2-5 5v2H7v4h3v9z" />
      </svg>
      <svg viewBox="0 0 24 24" role="img" aria-label="Instagram">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="18" cy="6" r=".5" />
      </svg>
      <svg
        className="max-laptop:hidden"
        viewBox="0 0 24 24"
        role="img"
        aria-label="TikTok"
      >
        <path d="M20 7a5 5 0 0 1-5-5h-3v14a3 3 0 1 1-3-3v-3a6 6 0 1 0 6 6V8a8 8 0 0 0 5 2Z" />
      </svg>
    </div>
  );
}
