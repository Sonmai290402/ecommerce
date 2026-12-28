export function parseHex(raw: string) {
  const value = raw.trim().replace(/^#/, "").toUpperCase();
  if (!/^(?:[0-9A-F]{3}|[0-9A-F]{6})$/.test(value)) return null;
  return (
    "#" +
    (value.length === 3
      ? value
          .split("")
          .map((c) => c + c)
          .join("")
      : value)
  );
}
