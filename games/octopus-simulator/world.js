export function floor(x, z) {
  return 0.039 * Math.sin(z * 2.45 + .65 * Math.sin(x * 1.52)) +
    .022 * Math.sin(x * 3.2 + z * -.61) + .012 * Math.sin(z * 5.1 + x * 1.4)
}
