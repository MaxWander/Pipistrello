// Point query for range slices. Independent angular formulation of the same
// sphere/finite-cone intersection as the bitset evaluator. Returns a count.
function coverageAt(azDeg,elDeg,dMeter,layout,options={}) {
  const deg=Math.PI/180, half=(options.aperture ?? 15)*deg/2;
  const maxRange=(options.range ?? 400)/100;
  const radial=dMeter*Math.cos(elDeg*deg), z=dMeter*Math.sin(elDeg*deg);
  let hits=0;
  for(let i=0; i<layout.angles.length; i++) {
    const theta=(azDeg-layout.angles[i])*deg, pitch=(layout.pitches?.[i] ?? 0)*deg;
    const f=radial*Math.cos(theta)-.14, side=radial*Math.sin(theta);
    const d2=f*f + side*side + z*z;
    const axial=f*Math.cos(pitch)+z*Math.sin(pitch);
    const lateral=Math.sqrt(Math.max(0,d2-axial*axial));
    const angle=Math.max(0, Math.atan2(lateral,axial)-half);
    const projection=Math.sqrt(d2)*Math.cos(angle);
    const t=Math.max(.03,Math.min(maxRange,projection));
    if(d2-2*t*projection+t*t <= .01+1e-12)hits++;
  }
  return hits;
}

// Isolated on purpose. The UI can send this function's source to an offline worker.
function optimizeLayout(options = {}, onProgress = () => {}) {
  const {aperture = 15, range = 400, profile = 'balanced', seed = 79, lockCenter = false} = options;
  const elevationMin=options.elevationMin??-22;
  if(![-22,-16,-10].includes(elevationMin))throw new RangeError('Ungültiger Höhenbereich');
  const count = options.angles?.length ?? options.count ?? 5;
  if (!Number.isInteger(count) || count < 3 || count > 9)
    throw new RangeError('Bitte 3 bis 9 Sensoren wählen.');
  if (typeof lockCenter !== 'boolean')
    throw new TypeError('lockCenter erwartet true oder false.');
  if (lockCenter && count % 2 === 0)
    throw new RangeError('Ein fester Mittelsensor erfordert 3, 5, 7 oder 9 Sensoren.');
  const angles = options.angles ?? Array.from({length: count}, (_, i) => -70 + 140 * i / (count - 1));
  const pitches = options.pitches ?? Array.from({length: count}, () => 0);
  if (!Array.isArray(angles) || !Array.isArray(pitches) || pitches.length !== count)
    throw new RangeError('Bitte für 3 bis 9 Sensoren je einen Azimut und eine Neigung festlegen.');
  if (!angles.every((a, i) => Number.isFinite(a) && Math.abs(a) <= 90 && (!i || angles[i-1] < a)) ||
      !pitches.every(p => Number.isFinite(p) && Math.abs(p) <= 25))
    throw new RangeError('Azimut aufsteigend von −90° bis 90°, Neigung von −25° bis 25° wählen.');
  if (!Number.isFinite(range) || range < 50 || range > 400 ||
      !Number.isFinite(aperture) || aperture < 4 || aperture > 50)
    throw new RangeError('Reichweite von 50 bis 400 cm und Öffnungswinkel von 4° bis 50° wählen.');
  if (!['balanced', 'front', 'robust'].includes(profile) || !Number.isInteger(seed))
    throw new RangeError('Unbekanntes Profil oder ungültiger Startwert.');
  const deg = Math.PI / 180, maxRange = range / 100;
  const radius = .10, offset = .14, minRange = .03;
  const cosHalf = Math.cos(aperture * deg / 2), sinHalf = Math.sin(aperture * deg / 2);
  const middle = Math.floor(count / 2), odd = count % 2, minGap = 15;
  const generations = 48, size = 56, elite = 8;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  // Independent pseudorandom streams for fitting, search and held-out targets.
  function generator(start) {
    let s = start >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let a = Math.imul(s ^ (s >>> 15), s | 1);
      a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
      return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = generator(seed ^ 0x4ea2c8a9);
  function popcount(x) {
    x -= (x >>> 1) & 0x55555555;
    x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
    return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
  }

  // Each sphere is an individual trial. A ray may hit its near side even when
  // the centre is outside the opening cone, so a centre-only test is inadequate.
  function dataset(nH, nV, initialState) {
    const sample = generator(initialState), nR = 6, n = nH * nV * nR;
    const x = new Float64Array(n), y = new Float64Array(n), z = new Float64Array(n);
    const words = Math.ceil(n / 32), front = new Uint32Array(words);
    let i = 0, frontCount = 0;
    for (let h=0; h<nH; h++) for (let v=0; v<nV; v++) for (let r=0; r<nR; r++) {
      const az = -75 + 150 * (h + sample()) / nH;
      const el = (elevationMin + 32 * (v + sample()) / nV) * deg;
      const d = .40 + (maxRange - .40) * (r + sample()) / nR;
      x[i] = d * Math.cos(el) * Math.sin(az * deg);
      y[i] = d * Math.cos(el) * Math.cos(az * deg);
      z[i] = d * Math.sin(el);  // Relative to the horizontal sensor plane
      if (Math.abs(az) <= 25) {front[i >>> 5] |= 1 << (i & 31); frontCount++;}
      i++;
    }

    // One bit per sphere. The population reuses many individual sensor poses.
    const cache = new Map();
    function hits(angle, pitch) {
      const key = angle + '/' + pitch;
      if (cache.has(key)) return cache.get(key);
      const sx = Math.sin(angle * deg), sy = Math.cos(angle * deg);
      const cp = Math.cos(pitch * deg), sp = Math.sin(pitch * deg);
      const mask = new Uint32Array(words);
      for (let j=0; j<n; j++) {
        const dx = x[j]-offset*sx, dy = y[j]-offset*sy, dz = z[j];
        const axial = (dx*sx + dy*sy)*cp + dz*sp;
        if (axial <= 0) continue;  // d >= .26 m, radius .10 m, half-angle <= 25°
        const d2 = dx*dx + dy*dy + dz*dz;
        const lateral = Math.sqrt(Math.max(0, d2-axial*axial));
        if (lateral*cosHalf - axial*sinHalf > radius) continue;
        // Project onto the closest direction inside the cone, then clip to range.
        const proj = lateral*cosHalf <= axial*sinHalf
          ? Math.sqrt(d2) : axial*cosHalf + lateral*sinHalf;
        const t = clamp(proj, minRange, maxRange);
        if (d2 - 2*proj*t + t*t <= radius*radius + 1e-12)
          mask[j >>> 5] |= 1 << (j & 31);
      }
      cache.set(key, mask);
      return mask;
    }
    function score(layout) {
      const masks = layout.angles.map((a, k) => hits(a, layout.pitches[k]));
      let covered = 0, forward = 0;
      const losses = new Uint32Array(count);
      for (let w=0; w<words; w++) {
        let union = 0, overlap = 0;
        for (let s=0; s<count; s++) {
          overlap |= union & masks[s][w];
          union |= masks[s][w];
        }
        covered += popcount(union);
        forward += popcount(union & front[w]);
        const one = union & ~overlap;
        for (let s=0; s<count; s++) losses[s] += popcount(one & masks[s][w]);
      }
      const maxLoss = Math.max(...losses);
      const coverage = 100 * covered / n;
      const worst = 100 * (covered - maxLoss) / n;
      const objective = profile === 'front'
        ? 100 * (covered + 3*forward) / (n + 3*frontCount)
        : profile === 'robust' ? (coverage + 4*worst) / 5 : coverage;
      return { objective, coverage, front:100 * forward / frontCount, worst,
        lost:losses.indexOf(maxLoss)+1, covered, frontCount, frontCovered:forward,
        byFailure:Array.from(losses, lost => 100*(covered-lost)/n) };
    }
    return {n, score};
  }

  // Respect sensor ordering and the finite room left on the arc. Work outwards
  // from the middle so a mutation cannot reorder or collapse neighbouring IDs.
  function repair(layout) {
    const a=layout.angles, p=layout.pitches;
    for (let i=0; i<count; i++) {
      a[i]=Math.round(a[i]);
      p[i]=clamp(Math.round(p[i]), -25, 25);
    }
    if (lockCenter) {
      a[middle] = 0;
      p[middle] = 0;
    } else if (odd) a[middle] = clamp(a[middle], -10, 10);
    else {
      const lo = -90 + (middle-1)*minGap, hi = -lo;
      a[middle-1] = clamp(a[middle-1], lo, hi-minGap);
      a[middle] = clamp(a[middle], a[middle-1]+minGap, hi);
    }
    for (let j=middle-2+odd; j>=0; j--)
      a[j]=clamp(a[j], -90+j*minGap, a[j+1]-minGap);
    for (let j=middle+1; j<count; j++)
      a[j]=clamp(a[j], a[j-1]+minGap, 90-(count-1-j)*minGap);
    return layout;
  }
  function generate() {
    const span = (count-1)*minGap;
    const arc = span + (180-span)*rng();
    const centre = (180-arc)*(rng()-.5);
    return repair({
      angles:Array.from({length:count}, (_,j) => centre + arc*(j/(count-1)-.5) + rng()*18-9),
      pitches:Array.from({length:count}, () => rng()*35-22)
    });
  }
  function breed(parents, generation) {
    const a = parents[Math.floor(rng()*elite)], b = parents[Math.floor(rng()*elite)];
    const child = {angles:[], pitches:[]};
    const step = 1 + 18*(1-generation/generations)**2;
    const mutate = () => Math.round((rng()-rng()) * (rng()<.10 ? 25 : step));
    const force = Math.floor(rng()*count);
    for (let j=0; j<count; j++) {
      const donor = rng()<.7 ? a : b;
      child.angles.push(donor.angles[j]+(j===force || rng()<.21 ? mutate() : 0));
      child.pitches.push(donor.pitches[j]+(j===force || rng()<.21 ? mutate() : 0));
    }
    return repair(child);
  }
  onProgress(0);
  const training = dataset(60,12,seed ^ 0x112f323b);
  const base = {angles:[...angles], pitches:[...pitches]};
  let evaluations=0;
  function evaluate(candidate) {
    candidate.train=training.score(candidate).objective;
    evaluations++;
    return candidate;
  }
  evaluate(base);
  const history=[];
  let population=[evaluate(repair({angles:[...angles],pitches:[...pitches]}))];
  // Keep the exact, possibly fractional start whenever it satisfies the rules.
  // The unmodified baseline remains a report-only reference if it would
  // bypass the centre constraint by winning as an elite individual.
  const centreAllowed = lockCenter ? angles[middle] === 0 && pitches[middle] === 0
    : !odd || Math.abs(angles[middle]) <= 10;
  if (centreAllowed && angles.every((a,i)=>!i || a-angles[i-1]>=minGap))
    population.unshift(base);
  while (population.length<size) population.push(evaluate(generate()));
  const rank = (a,b) => b.train - a.train;
  population.sort(rank);
  history.push(population[0].train);
  for (let g=1; g<=generations; g++) {
    const next = population.slice(0,elite);
    // Three newcomers per generation retain alternatives outside the elite basin.
    while (next.length<size) next.push(evaluate(next.length>=size-3 ? generate() : breed(population,g)));
    population = next.sort(rank);
    history.push(population[0].train);
    onProgress(Math.floor(98*g/generations));
  }
  // The held-out sample is evaluated exactly once per layout and never ranked.
  const test = dataset(100,20,seed ^ 0xa283119c);
  function report(layout) {
    const {objective,...stats}=test.score(layout);
    return {angles:[...layout.angles], pitches:[...layout.pitches], train:layout.train,
      test:objective,...stats};
  }
  const result={profile,seed,count,aperture,range,elevationMin,lockCenter,trainCount:training.n,testCount:test.n,
    generations,evaluations,history,baseline:report(base),best:report(population[0])};
  onProgress(100);
  return result;
}
