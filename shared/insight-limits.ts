/** Who counts as paid far from others. From docs/requirements.md, to confirm with ACME. */
export const insightLimits = {
  percent: 40, // above or below the median
  smallestGroup: 5, // in a smaller group, one person moves the median too much
}
