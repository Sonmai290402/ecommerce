export const fieldLabel = "grid min-w-0 gap-1.5 text-[14px] font-semibold";
export const fieldControl =
  "block min-h-11 w-full min-w-0 rounded-[7px] border border-[#cfcfcf] bg-white px-3 py-2.5 text-[16px] leading-[1.4] font-normal text-neutral-900 [&[type=color]]:p-1";

const button =
  "inline-flex min-h-11 cursor-pointer items-center justify-center justify-self-start rounded-lg border px-3 py-[9px] text-[14px] font-semibold disabled:cursor-wait disabled:opacity-55 xs:px-4 xs:py-2.5 xs:text-[15px]";

export const primaryButton = `${button} border-primary bg-primary text-white hover:bg-[#881326]`;
export const secondaryButton = `${button} border-[#ccc] bg-white text-[#333] hover:border-primary hover:text-primary`;

export const accountPanel =
  "mx-auto my-[3vh] min-w-0 max-w-[480px] rounded-xl border border-line p-[clamp(16px,2.5vw,28px)] [&>form]:border-t [&>form]:border-line [&>form]:py-4.5 [&>form:last-child]:pb-0 [&>form>button]:w-full [&>p+form]:mt-3.5";
export const accountHeading =
  "mb-4.5 text-[34px] leading-[1.15] font-bold tracking-[-0.04em]";
export const accountLinks =
  "mt-5 flex flex-wrap items-center justify-between gap-3 text-[14px] xs:gap-4.5 [&_a]:font-semibold [&_a]:text-accent";
