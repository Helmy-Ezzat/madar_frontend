/** Fixed job-count bands so the legend means the same thing after filtering. */
export const densityBands = [
    { minimum: 1, label: '1–24', color: '#93dcff', radius: 21, opacity: .37 },
    { minimum: 25, label: '25–99', color: '#60bbff', radius: 31, opacity: .5 },
    { minimum: 100, label: '100–399', color: '#3d89ff', radius: 42, opacity: .65 },
    { minimum: 400, label: '400+', color: '#1d55ff', radius: 55, opacity: .82 },
] as const;

export function cityDensityBand(count: number) {
    return densityBands.findLast(band => count >= band.minimum) ?? densityBands[0];
}
