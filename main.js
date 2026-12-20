(() => {
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const zh = new Map(all('[data-en]').map((el) => [el, el.innerHTML]));
  let english = false;
  const menu = $('#menu');
  const setOpen = (open) => {
    menu.setAttribute('aria-expanded', String(open));
    $('#nav').classList.toggle('open', open);
  };
  menu.onclick = () => setOpen(menu.getAttribute('aria-expanded') === 'false');
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      menu.focus();
    }
  });
  $('#language').onclick = () => {
    english = !english;
    document.documentElement.lang = english ? 'en' : 'zh-CN';
    for (const [el, original] of zh) {
      if (english) el.textContent = el.dataset.en;
      else el.innerHTML = original;
    }
    drawAll();
  };
  const links = all('#nav a');
  const sections = links.map((a) => $(a.hash));
  function highlight() {
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
    let current = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= innerHeight * 0.32) current = i;
    });
    if (bottom) current = sections.length - 1;
    links.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', highlight, { passive: true });
  addEventListener('resize', highlight);
  highlight();
  const local = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const tick = () => {
    $('#clock').textContent = local.format(new Date());
  };
  tick();
  setInterval(tick, 1000);

  // Coordinates in the diagrams are generated from three small, deterministic
  // models. They contain no market feeds, portfolio holdings or trade records.
  const ink = '#1649ed',
    gray = '#748bb4';
  function diagram(id, value) {
    let s =
      '<svg role="img" aria-label="' +
      (english ? 'Simulated illustration' : '模拟图示') +
      '" viewBox="0 0 400 206">';
    const add = (a) => {
      s += a;
    };
    const line = (x, y, u, v, c = '#cdd8ec', w = 1, d = '') =>
      add(
        '<path d="M' +
          x +
          ' ' +
          y +
          'L' +
          u +
          ' ' +
          v +
          '" stroke="' +
          c +
          '" stroke-width="' +
          w +
          '" stroke-dasharray="' +
          d +
          '"/>',
      );
    const text = (x, y, label, c = gray) =>
      add(
        '<text x="' +
          x +
          '" y="' +
          y +
          '" fill="' +
          c +
          '" font-size="10" font-family="monospace">' +
          label +
          '</text>',
      );
    const path = (points, c, w = 2) =>
      add(
        '<polyline points="' +
          points.map((p) => p.join(',')).join(' ') +
          '" fill="none" stroke="' +
          c +
          '" stroke-width="' +
          w +
          '"/>',
      );
    const dot = (x, y, c) => add('<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="' + c + '"/>');
    for (let i = 0; i <= 4; i++) line(24, 37 + i * 34, 376, 37 + i * 34);
    for (let i = 0; i <= 8; i++) line(24 + i * 44, 37, 24 + i * 44, 173);
    if (id === 0) {
      const lag = value / 5;
      const price = (t) =>
        134 -
        16 * Math.sin(t * 0.12) -
        6 * Math.sin(t * 0.55) -
        3 * Math.cos(2 * t) -
        73 / (1 + Math.exp(-(t - 39) * 1.1));
      for (let j = 1; j >= 0; j--) {
        const points = [];
        for (let t = 0; t <= 88; t++) points.push([24 + t * 4, price(t - j * lag)]);
        const c = j ? gray : ink,
          x = 24 + (39 + j * lag) * 4;
        path(points, c);
        line(x, 37, x, 173, c, 1, '3 4');
        dot(x, price(39), c);
      }
      text(24, 23, 'ETF', ink);
      text(62, 23, 'BONDS');
      text(327, 192, 'TIME →');
    } else if (id === 1) {
      const queue = value * 10;
      for (let i = 0; i < 31; i++) {
        const taken = i * 30 + i * i * 0.4;
        const ahead = Math.max(0, queue - taken);
        const left = Math.max(0, 200 - Math.max(0, taken - queue));
        const x = 26 + i * 11.35;
        add(
          '<rect x="' +
            x +
            '" y="' +
            (172 - ahead * 0.11) +
            '" width="8" height="' +
            ahead * 0.11 +
            '" fill="#a3b7de"/>',
        );
        add(
          '<rect x="' +
            x +
            '" y="' +
            (172 - (ahead + left) * 0.11) +
            '" width="8" height="' +
            left * 0.11 +
            '" fill="' +
            ink +
            '"/>',
        );
      }
      text(24, 23, 'MY ORDER', ink);
      text(98, 23, 'AHEAD');
      text(309, 192, 'TRADES →');
    } else {
      for (let j = 0; j < 10; j++) {
        const pts = [];
        for (let i = 0; i <= 88; i++) {
          const t = i / 88;
          const y =
            130 -
            ((9 + ((value - 40) * j) / 9) * (1 - Math.exp(-3.6 * t))) / (1 - Math.exp(-3.6)) -
            t * 5;
          pts.push([24 + 4 * i, y]);
        }
        path(pts, j === 9 ? ink : '#97b2eb', j === 9 ? 2.5 : 1);
        if (j === 9) {
          dot(24, 130, ink);
          dot(...pts[88], ink);
        }
      }
      text(24, 23, 'YIELD', ink);
      text(24, 192, '2Y');
      text(356, 192, '30Y');
    }
    return s + '</svg>';
  }
  const notes = [
    [
      [
        '成交时差',
        '先给两组模拟价格相同的变化路径，再把债券成交时间向后推。拖动滑块，观察两条虚线之间的距离。它表示同一次价格变化在两个市场出现的时间差。',
        '场外债券可能隔了几分钟才有下一笔成交。研究中我先统一时间刻度，再比较两边的价格变化，避免把成交稀疏误解为信息传递缓慢。',
      ],
      [
        'Trade lag',
        'Both series follow the same simulated price path. Move the slider to delay the bond series. The vertical markers show when the same move appears in each market.',
        'An OTC bond may go minutes without trading. I align the two time series before comparing them because a gap in trades can look like a lag in information.',
      ],
    ],
    [
      [
        '前方排队量',
        '蓝色是我的模拟订单，共 200 份。灰色是同价位排在我前面的量。假设按时间优先成交，且没有撤单。把排队量调大，蓝色部分会在更晚的时候才开始减少。',
        '如果回测把价格触及当作成交，就可能把根本排不到的订单算进结果。我会分开记录挂单、撤单和部分成交。',
      ],
      [
        'Qty ahead',
        'Blue is my simulated order for 200 units. Gray is the quantity ahead of me at the same price. With FIFO priority and no cancellations, a longer queue delays the first fill.',
        'Counting every price touch as a fill can include orders that never traded. I track submissions, cancellations and partial fills separately.',
      ],
    ],
    [
      [
        '长端变化',
        '把两年期收益率固定住，拖动滑块调整三十年期收益率。深蓝色是调整后的曲线，浅蓝色是中间路径。1 个基点（bp）等于 0.01 个百分点。',
        '长端变动会改变长短期利差。研究时我会把这类斜率变化与全曲线一起上移或下移的情形分开检验。',
      ],
      [
        'Long end',
        'Hold the two-year yield fixed and adjust the thirty-year yield. Pale lines trace intermediate steps and the dark curve shows the result. A basis point is 0.01 percentage point.',
        'A move at the long end changes the term spread. I study changes in slope separately from parallel shifts of the entire curve.',
      ],
    ],
  ];
  const initial = [55, 78, 86],
    dialog = $('dialog'),
    slider = $('#slider');
  let active = 0;
  function drawAll() {
    initial.forEach((v, i) => {
      $('#plot' + i).innerHTML = diagram(i, v);
    });
  }
  function draw() {
    const v = +slider.value;
    const delta = v - 40;
    $('output').textContent = [
      (v / 5).toFixed(1) + ' min',
      String(v * 10),
      (delta > 0 ? '+' : '') + delta + ' bp',
    ][active];
    slider.setAttribute('aria-valuetext', $('output').textContent);
    $('#plot').innerHTML = diagram(active, v);
  }
  slider.oninput = draw;
  all('.read').forEach((button, i) => {
    button.onclick = () => {
      active = i;
      const article = button.closest('article');
      $('#detailTitle').textContent = article.querySelector('h3').textContent;
      $('#detailTag').textContent = article.querySelector('.tag').textContent;
      const [axis, p, q] = notes[i][Number(english)];
      $('label').textContent = axis;
      $('#detailText').textContent = p;
      $('#detailText2').textContent = q;
      slider.value = initial[i];
      draw();
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  });
  dialog.addEventListener('click', (e) => {
    const b = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      dialog.close();
  });
  drawAll();
})();
