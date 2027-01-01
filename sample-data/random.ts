/**
 * Gives numbers from 0 up to 1 that look random, but always the same ones for the same start number.
 * Math.random can't do that. This is the "minimal standard" generator of Park and Miller.
 */
export function createRandom(start: number) {
  let current = start
  return () => {
    current = (current * 16807) % 2147483647
    return (current - 1) / 2147483646
  }
}
