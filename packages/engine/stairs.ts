// Plan in local metres. Rendering and footsteps use the very same intervals.
export function staircase(
  start: number,
  end: number,
  bottom: number,
  top: number,
  flights: number,
  count: number,
  landing: number,
) {
  const rise = (top - bottom) / (flights * count);
  const run = (end - start - (flights - 1) * landing) / (flights * count);
  if (
    !Number.isInteger(flights) ||
    !Number.isInteger(count) ||
    flights < 1 ||
    count < 1 ||
    run <= 0 ||
    rise <= 0 ||
    landing < 0
  )
    throw new RangeError("Invalid stair dimensions");
  const sections = Array.from({ length: flights }, (_, i) => {
    const from = start + i * (count * run + landing),
      to = from + run * count;
    const base = bottom + i * count * rise;
    const steps = Array.from({ length: count }, (_, j) => ({
      front: from + j * run,
      back: from + (j + 1) * run,
      height: base + (j + 1) * rise,
    }));
    return {
      from,
      to,
      base,
      steps,
      level: base + count * rise,
      platform: i === flights - 1 ? 0 : landing,
    };
  });
  function height(v: number) {
    if (v < start) return bottom;
    for (const section of sections) {
      if (v < section.to)
        return section.steps[
          Math.max(0, Math.min(count - 1, Math.floor((v - section.from) / run)))
        ].height;
      if (v < section.to + section.platform) return section.level;
    }
    return top;
  }
  return { start, end, bottom, top, rise, run, sections, height };
}
