const frameUrl = (folder, index) => `./images/journey/${folder}/frame_${String(index).padStart(3, "0")}.webp`;
export { frameUrl };

export function createSequence(canvas) {
  const context = canvas.getContext("2d");
  const cache = new Map(), loading = new Set(), failed = new Set();
  let target = 1, direction = 1, raf = 0, dead = false, drawn = "";
  const folder = innerWidth <= 760 ? "small" : "wide";
  function paint() {
    raf = 0;
    if (!context || !cache.size) return;
    const index = [...cache.keys()].reduce((a,b) => Math.abs(b-target)<Math.abs(a-target) ? b : a);
    const image = cache.get(index);
    const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5));
    const height = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 1.5));
    const key = [width,height,index].join("/");
    if (drawn === key || !width || !height) return;
    drawn = key;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const scale = Math.max(width/image.width,height/image.height);
    context.drawImage(image,(width-image.width*scale)/2,(height-image.height*scale)/2,image.width*scale,image.height*scale);
    canvas.dataset.frame = index;
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(paint); }
  function preload() {
    for (const offset of [0,1,-1,2,3,-2,4,5]) {
      if (loading.size >= 3 || dead) return;
      const index = target + offset * direction;
      if (index < 1 || index > 240 || loading.has(index) || cache.has(index) || failed.has(index)) continue;
      loading.add(index);
      const img = new Image();
      img.src = frameUrl(folder,index);
      img.decode().then(() => {
        if (dead) return;
        cache.set(index,img);
        if (cache.size > 18) cache.delete([...cache.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target))[0]);
        schedule();
      }).catch(()=>failed.add(index)).finally(()=>{loading.delete(index); preload();});
    }
  }
  const resize = new ResizeObserver(schedule);
  resize.observe(canvas);
  preload();
  return { seek(index) {
    if (index === target) return;
    direction = Math.sign(index-target); target = index; schedule(); preload();
  }, destroy() { dead=true; resize.disconnect(); cancelAnimationFrame(raf); cache.clear(); } };
}
