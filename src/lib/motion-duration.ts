export function getMotionDurationMs(token: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;

  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(token)
    .trim();
  const match = /^(\d+(?:\.\d+)?)(ms|s)$/u.exec(value);
  if (!match) return fallback;

  const duration = Number(match[1]);
  return match[2] === "s" ? duration * 1000 : duration;
}
