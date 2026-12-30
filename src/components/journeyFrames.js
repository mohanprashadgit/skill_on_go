const frameUrl = (folder, index) => `./images/journey/${folder}/frame_${String(index).padStart(3, "0")}.webp`;
const compactJourney = "(max-width: 760px), (max-width: 1000px) and (orientation: portrait), (max-width: 1000px) and (max-height: 540px)";
export { compactJourney, frameUrl };

const TOTAL_FRAMES = 240;

// Build a coarse-to-fine keyframe order so fast scrubbing always has a nearby frame ready
const KEYFRAME_ORDER = (() => {
  const seen = new Set();
  const order = [];
  for (const step of [24, 12, 6, 3, 1]) {
    for (let i = 1; i <= TOTAL_FRAMES; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  return order;
})();

export function createSequence(canvas, mobile) {
  const context = canvas.getContext("2d", { desynchronized: true });
  const cache = new Map();
  const loading = new Set();
  const failed = new Set();
  const folder = mobile ? "small" : "wide";
  const maxDpr = mobile ? 1.25 : 1.5;
  const maxConcurrent = mobile ? 6 : 8;
  let target = 1;
  let direction = 1;
  let raf = 0;
  let dead = false;
  let drawn = "";
  let keyframeCursor = 0;

  function findNearestCached(goal) {
    const exact = cache.get(goal);
    if (exact) return { index: goal, image: exact };
    let bestIndex = -1;
    let bestDist = Infinity;
    for (const k of cache.keys()) {
      const dist = Math.abs(k - goal);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = k;
      }
    }
    return bestIndex === -1 ? null : { index: bestIndex, image: cache.get(bestIndex) };
  }

  function paint() {
    raf = 0;
    if (!context || !cache.size) return;
    const hit = findNearestCached(target);
    if (!hit) return;
    const { index, image } = hit;
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    const width = Math.round(canvas.clientWidth * dpr);
    const height = Math.round(canvas.clientHeight * dpr);
    const key = `${width}/${height}/${index}`;
    if (drawn === key || !width || !height) return;
    drawn = key;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    if (!iw || !ih) return;
    const scale = mobile ? Math.min(width / iw, height / ih) : Math.max(width / iw, height / ih);
    context.clearRect(0, 0, width, height);
    context.drawImage(image, (width - iw * scale) / 2, (height - ih * scale) / 2, iw * scale, ih * scale);
    canvas.dataset.frame = index;
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(paint);
  }

  function nextFrameToLoad() {
    const dir = direction || 1;
    // 1. Prioritize immediate neighborhood around current scroll target
    for (const offset of [0, 1, -1, 2, -2, 3, 4, -3, 5, 6, 8, -4]) {
      const idx = target + offset * dir;
      if (idx >= 1 && idx <= TOTAL_FRAMES && !cache.has(idx) && !loading.has(idx) && !failed.has(idx)) {
        return idx;
      }
    }
    // 2. Otherwise background-fill coarse-to-fine keyframes across the entire timeline
    while (keyframeCursor < KEYFRAME_ORDER.length) {
      const idx = KEYFRAME_ORDER[keyframeCursor++];
      if (!cache.has(idx) && !loading.has(idx) && !failed.has(idx)) {
        return idx;
      }
    }
    return 0;
  }

  function loadFrame(index) {
    loading.add(index);
    const img = new Image();
    img.decoding = "async";
    img.src = frameUrl(folder, index);
    const done = () => {
      if (dead) return;
      cache.set(index, img);
      if (Math.abs(index - target) <= 3 || !drawn) schedule();
    };
    const finish = () => {
      loading.delete(index);
      if (!dead) preload();
    };
    if (typeof img.decode === "function") {
      img.decode().then(done).catch(() => {
        if (img.complete && img.naturalWidth > 0) done();
        else failed.add(index);
      }).finally(finish);
    } else {
      img.onload = () => { done(); finish(); };
      img.onerror = () => { failed.add(index); finish(); };
    }
  }

  function preload() {
    if (dead) return;
    while (loading.size < maxConcurrent) {
      const idx = nextFrameToLoad();
      if (!idx) break;
      loadFrame(idx);
    }
  }

  const resize = new ResizeObserver(schedule);
  resize.observe(canvas);
  preload();

  return {
    seek(index) {
      const clamped = Math.max(1, Math.min(TOTAL_FRAMES, index));
      if (clamped === target) return;
      direction = Math.sign(clamped - target) || direction;
      target = clamped;
      schedule();
      preload();
    },
    destroy() {
      dead = true;
      resize.disconnect();
      cancelAnimationFrame(raf);
      delete canvas.dataset.frame;
      cache.clear();
      loading.clear();
    },
  };
}
