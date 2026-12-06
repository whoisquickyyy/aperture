export function getAspectRatioLabel(width: number, height: number): string {
  if (width <= 0 || height <= 0) return "N/A";
  const ratio = width / height;

  if (Math.abs(ratio - 4 / 3) < 0.03) return "4:3";
  if (Math.abs(ratio - 16 / 9) < 0.03) return "16:9";
  if (Math.abs(ratio - 16 / 10) < 0.035) return "16:10";
  if (Math.abs(ratio - 5 / 4) < 0.03) return "5:4";
  if (Math.abs(ratio - 21 / 9) < 0.06) return "21:9";
  if (Math.abs(ratio - 32 / 9) < 0.08) return "32:9";

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(width, height);
  return `${width / d}:${height / d}`;
}
