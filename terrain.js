// Orthographic height field. Draw columns from front to back, skipping
// hidden samples. The same projection runs without WebGL or a GPU.
(() => {
  const canvas = document.querySelector('#terrain');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const pin = document.querySelector('.peak'),
    label = document.querySelector('#peakLabel');
  const motion = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const titles = ['PRICE DISCOVERY', 'ORDER BOOK', 'TERM STRUCTURE'];
  const N = 768,
    stride = N + 1,
    field = new Float32Array(stride * stride);
  let seed = 17231;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const table = Float32Array.from({ length: 65536 }, random);
  const mix = (a, b, t) => a + (b - a) * t,
    clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  function noise(x, z) {
    const i = Math.floor(x),
      j = Math.floor(z);
    const s = smooth(x - i),
      t = smooth(z - j);
    const k = (i & 255) + ((j & 255) << 8);
    return mix(
      mix(table[k], table[(k + 1) & 65535], s),
      mix(table[(k + 256) & 65535], table[(k + 257) & 65535], s),
      t,
    );
  }
  let scene = 0,
    yaw = 0,
    target = 0,
    phase = 0,
    running = !reduced.matches,
    dragging = false;
  const peaks = [
    [
      [0, 0, 1.01, 1.36],
      [-0.44, -0.25, 0.66, 1.18],
      [0.52, -0.15, 0.68, 1.3],
      [-0.8, -0.5, 0.34, 1],
      [0.36, 0.44, 0.51, 1.4],
      [-0.44, 0.39, 0.36, 1.2],
    ],
    [
      [0.2, -0.35, 0.94, 1.65],
      [-0.24, -0.17, 0.91, 1.62],
      [0.06, 0.19, 0.66, 1.7],
      [0.49, 0.12, 0.76, 1.6],
      [-0.54, 0.04, 0.4, 1.1],
    ],
    [
      [0.06, -0.06, 0.98, 1.16],
      [-0.47, -0.4, 0.62, 1.26],
      [0.55, 0.42, 0.61, 1.24],
      [0.52, -0.36, 0.41, 1.08],
    ],
  ];
  function generate() {
    const ridges = peaks[scene];
    for (let j = 0; j <= N; j++) {
      const z = (j / N - 0.5) * 4;
      for (let i = 0; i <= N; i++) {
        const x = (i / N - 0.5) * 4;
        let off = noise(2 * x + 10, 2 * z + 8) - 0.5;
        let u = x + 0.23 * off,
          v = z + 0.19 * (noise(2 * z, 2 * x) - 0.5);
        let h = 0;
        for (const [a, b, height, slope] of ridges) {
          let p = u - a,
            q = v - b;
          h = Math.max(h, height - slope * Math.sqrt(p * p + 0.79 * q * q));
        }
        let detail = 0,
          amp = 0.29;
        u = u * 3 + 17 + scene * 7;
        v = v * 3 + 19;
        for (let k = 0; k < 7; k++) {
          const f = 1 - Math.abs(2 * noise(u, v) - 1);
          detail += (f * f - 0.35) * amp;
          amp *= 0.51;
          const t = u;
          u = 1.74 * t - 1.12 * v + 5;
          v = 1.12 * t + 1.74 * v;
        }
        const edge = smooth((1.44 - Math.sqrt(x * x + z * z)) / 0.7);
        if (scene === 2) h = 0.74 * h + 0.115 * (1 + Math.sin(x * 8 - z * 3 + 0.6)) * edge;
        field[i + j * stride] = Math.max(0, h + edge * (0.08 + detail * (scene === 2 ? 0.55 : 1)));
      }
    }
  }
  const palette = new Uint32Array(256);
  const stops = [
    [248, 249, 251],
    [207, 224, 255],
    [123, 169, 255],
    [52, 108, 251],
    [24, 71, 234],
    [12, 47, 176],
    [3, 21, 99],
  ];
  for (let i = 0; i < 256; i++) {
    const f = (i / 256) * (stops.length - 1),
      a = stops[f | 0],
      b = stops[(f | 0) + 1];
    const [r, g, blue] = a.map((v, j) => Math.round(mix(v, b[j], f % 1)));
    palette[i] = 0xff000000 | (blue << 16) | (g << 8) | r;
  }
  let W,
    H,
    image,
    pixels,
    width = 1,
    height = 1,
    visible = true;
  function size() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    const scale = Math.min(devicePixelRatio || 1, 2, 2300 / width);
    W = canvas.width = Math.round(width * scale);
    H = canvas.height = Math.round(height * scale);
    if (!W || !H) return;
    image = ctx.createImageData(W, H);
    pixels = new Uint32Array(image.data.buffer);
    render();
  }
  function render() {
    if (!image) return;
    const ang = yaw + 0.09 * Math.sin(phase),
      cos = Math.cos(ang),
      sin = Math.sin(ang);
    const compact = innerWidth <= 800;
    const cx = compact ? 0.615 : 0.67,
      spread = compact ? 0.49 : 0.47;
    const tilt = 0.221 + 0.014 * Math.sin(phase * 0.83);
    const depth = Math.round(Math.min(620, Math.max(355, width * 0.43)));
    const sx = (N / 4) * cos,
      sz = (N / 4) * sin,
      dx = (2.43 * sz) / depth,
      dz = (-2.43 * sx) / depth;
    pixels.fill(palette[0]);
    let best = H,
      peak = 0;
    const vertical = [0.462, 0.403, 0.44][scene] * (compact ? 0.94 : 1);
    for (let x = 0; x < W; x++) {
      const u = (x / W - cx) / spread;
      const mist = compact ? 1 : smooth((x / W - 0.07) / 0.38);
      let ix = N / 2 + u * sx - 1.22 * sz,
        iz = N / 2 + u * sz + 1.22 * sx;
      let edge = H,
        prev = 0,
        shade = 0,
        oldY = H;
      for (let j = 0; j < depth; j++, ix += dx, iz += dz) {
        if (ix < 1 || ix >= N - 1 || iz < 1 || iz >= N - 1) continue;
        const fx = ix | 0,
          fz = iz | 0,
          id = fx + fz * stride,
          tx = ix - fx,
          tz = iz - fz;
        const a = field[id],
          b = field[id + 1],
          c = field[id + stride],
          d = field[id + stride + 1];
        const h = (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
        const z = 1.22 - (j * 2.43) / depth;
        const proj = (0.737 + z * tilt - h * vertical) * H;
        const y = Math.max(0, Math.round(proj));
        if (y < best) {
          best = y;
          peak = x;
        }
        if (y < edge) {
          const hx = ((b - a + (d - c - b + a) * tz) * N) / 4;
          const hz = ((c - a + (d - b - c + a) * tx) * N) / 4;
          const norm = 1 / Math.sqrt(hx * hx + hz * hz + 1);
          const light = ((0.83 * cos + 0.29 * sin) * hx + (0.83 * sin - 0.29 * cos) * hz + 0.61) * norm;
          const face = clamp(0.61 - 0.63 * light);
          const atmosphere = smooth((1.12 - z) / 0.57) * (0.58 + 0.42 * smooth((z + 1.16) / 1.32));
          const weight = mist * atmosphere * smooth((h + 0.004) * 7);
          shade = (0.075 + 0.86 * face) * weight;
          const line = (j % 3 === 0 ? 0.265 : 0.038) * weight;
          const m = 1 / Math.max(1, oldY - proj);
          for (let row = y; row < edge; row++) {
            const t = clamp((row - proj) * m),
              ink = mix(shade, prev, t);
            const grain = table[(x * 1171 + row * 349) & 65535] - 0.5;
            const contour = line * (1 - clamp((row - proj) * 0.81));
            pixels[row * W + x] =
              palette[(255 * clamp(ink + contour + grain * (0.38 * weight + 0.095 * ink))) | 0];
          }
          edge = y;
        }
        oldY = proj;
        prev = shade;
      }
    }
    ctx.putImageData(image, 0, 0);
    pin.style.display = 'block';
    pin.style.left = (100 * peak) / W + '%';
    pin.style.top = (100 * best) / H + '%';
    label.style.transform = peak / W > (compact ? 0.676 : 0.805) ? 'translateX(-100%) scaleX(1)' : '';
    label.style.borderLeftWidth = label.style.transform ? '0' : '1px';
    label.style.borderRight = label.style.transform ? '1px solid #6589ea' : 'none';
    label.style.paddingRight = label.style.transform ? '9px' : '0';
  }
  let frame = 0,
    previous = 0;
  function queue() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(update);
  }
  function update(now) {
    frame = 0;
    const dt = Math.min(85, now - previous);
    const rotating = Math.abs(target - yaw) > 0.0003;
    if (dt >= (rotating ? 16 : 62)) {
      if (running && !dragging) phase += dt * 0.00032;
      yaw += reduced.matches ? target - yaw : (target - yaw) * 0.36;
      previous = now;
      render();
    }
    if (running || rotating) queue();
  }
  function setMotion(on) {
    running = on;
    motion.setAttribute('aria-label', on ? '暂停 / Pause' : '播放 / Play');
    motion.querySelector('path').setAttribute('d', on ? 'M8 6v12M16 6v12' : 'M7 5v14l12-7z');
    queue();
  }
  function switchScene(step) {
    scene = (scene + step + 3) % 3;
    target = yaw = phase = 0;
    generate();
    render();
    const n = '0' + (scene + 1);
    label.textContent = n + ' / ' + titles[scene];
    document.querySelector('#figure').textContent = n;
  }
  document.querySelector('#prev').onclick = () => switchScene(-1);
  document.querySelector('#nextFig').onclick = () => switchScene(1);
  motion.onclick = () => setMotion(!running);
  let start, from;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    dragging = true;
    start = e.clientX;
    from = target;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (dragging && e.isPrimary) {
      target = from + ((e.clientX - start) / width) * 4;
      queue();
    }
  };
  canvas.onlostpointercapture = () => {
    dragging = false;
  };
  canvas.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return;
    e.preventDefault();
    target = e.key === 'Home' ? 0 : target + (e.key === 'ArrowRight' ? 0.32 : -0.32);
    queue();
  };
  reduced.addEventListener('change', () => setMotion(!reduced.matches));
  document.addEventListener('visibilitychange', queue);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    queue();
  }).observe(canvas);
  generate();
  size();
  setMotion(running);
  new ResizeObserver(() => {
    if (canvas.clientWidth !== Math.round(width) || canvas.clientHeight !== Math.round(height)) size();
  }).observe(canvas);
})();
