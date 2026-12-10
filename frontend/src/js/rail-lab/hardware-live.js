(() => {
  'use strict';
  if (!['127.0.0.1', 'localhost'].includes(location.hostname) || location.port !== '8765') {
    location.replace('http://127.0.0.1:8765/pages/hardware-live.html' + location.hash);
    return;
  }
  const byId = id => document.getElementById(id);
  const api = '/api/hardware/';
  const localTime = at => new Date(at).toLocaleTimeString([], { hour12: false });
  const dated = at => new Date(at).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const value = (n, suffix = '') => n == null ? '—' : String(n) + suffix;
  const flag = (v, yes, no) => v == null ? '—' : v ? yes : no;
  const alertSource = n => n == null ? '—' : ['Ultrasonic', 'IR', 'Manual test'].filter((_, i) => n & (1 << i)).join(' + ') || 'None';
  const axisValues = vector => ['X', 'Y', 'Z'].map((axis, i) => axis + ' ' + value(vector?.[i])).join('  ·  ');
  const specs = [
    ['Ultrasonic distance', d => d.distance_cm == null && d.sequence != null ? 'No echo' : value(d.distance_cm, ' cm'), () => 'HC-SR04'],
    ['Obstacle IR', d => flag(d.ir_active, 'Obstacle', 'Clear'), d => 'Digital input ' + value(d.ir_raw)],
    ['Motion · acceleration', d => value(d.motion?.accel_g?.[2], ' g Z'), d => axisValues(d.motion?.accel_g) + '  (g)'],
    ['Motion · gyroscope', d => value(d.motion?.gyro_dps?.[2], ' °/s Z'), d => axisValues(d.motion?.gyro_dps) + '  (°/s)'],
    ['MPU chip temperature', d => value(d.motion?.chip_temp_c, ' °C'), d => flag(d.motion?.calibrated, 'Motion calibrated', 'Motion uncalibrated')],
    ['Sound detector', d => !d.sound ? '—' : d.sound.paused ? 'Paused' : !d.sound.ready ? 'Calibrating' : d.sound.noisy ? 'Noisy' : flag(d.sound.detected, 'Detected', 'Quiet'),
      d => 'Events ' + value(d.sound?.events) + ' · Detector ' + value(d.sound?.detector_p2p) + ' · Limit ' + value(d.sound?.threshold) + ' · Baseline ' + value(d.sound?.baseline)],
    ['Microphone amplitude', d => value(d.sound?.p2p, ' P2P'), d => 'ADC min ' + value(d.sound?.min) + ' / max ' + value(d.sound?.max) + ' / last ' + value(d.sound?.last) + ' · Samples ' + value(d.sound?.samples) + ' in ' + value(d.sound?.window_ms, ' ms') + ' · DO ' + value(d.sound?.do_raw) + ' · Edges ' + value(d.sound?.edges)],
    ['Buzzer command', d => flag(d.alert_command, 'On', 'Off'), d => 'Alert source · ' + alertSource(d.alert_source)],
    ['Motor relay · remote', d => flag(d.relay_run_command, 'Raasta clear', 'STOP'), d =>
      typeof d.relay_run_command === 'boolean' ? 'GPIO33 · motor contact command' : 'MAIN V6 ka intezar'],
    ['Buzzer mute switch', d => flag(d.buzzer_muted, 'Muted', 'Enabled'), () => 'Switch input'],
    ['Indicator LED command', d => flag(d.led_command, 'On', 'Off'), () => 'Requested output'],
    ['Main alert button', d => flag(d.manual_button?.pressed, 'Pressed', 'Released'), d => 'Presses since boot · ' + value(d.manual_button?.count)]
  ];
  function el(tag, text) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  }
  const cards = specs.map(([label, reading, detail]) => {
    const card = el('article'), main = el('strong'), note = el('p');
    card.className = 'card';
    card.append(el('h3', label), main, note);
    byId('cards').insertBefore(card, byId('wagon-card'));
    return d => { main.textContent = reading(d); note.textContent = detail(d); };
  });
  async function fetchData(route) {
    const response = await fetch(api + route, { cache: 'no-store', signal: AbortSignal.timeout(3500) });
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }
  let series = [], lastSeriesId = null, videoOn = false;
  function renderChart(now) {
    const svg = byId('chart'), start = now - 60000;
    const samples = series.filter(r => r.at >= start && r.at <= now);
    const numbers = samples.map(r => r.body.distance_cm).filter(Number.isFinite);
    const peak = Math.max(1, ...numbers);
    const fragment = document.createDocumentFragment();
    let previous = null;
    function shape(tag, attrs) {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val));
      fragment.append(node);
    }
    for (const row of samples) {
      const cm = row.body.distance_cm;
      if (!Number.isFinite(cm)) { previous = null; continue; }
      const x = (row.at - start) / 100, y = 94 - 88 * cm / peak;
      if (previous && row.body.sequence === previous.seq + 1 && row.at - previous.at < 2200 && row.at >= previous.at) {
        shape('line', { x1: previous.x, y1: previous.y, x2: x, y2: y, stroke: '#baf278', 'stroke-width': 2 });
      }
      shape('circle', { cx: x, cy: y, r: 2, fill: '#baf278' });
      previous = { x, y, at: row.at, seq: row.body.sequence };
    }
    svg.replaceChildren(fragment);
    byId('chart-label').textContent = numbers.length ? 'Scale 0–' + peak + ' cm' : 'No distance samples in this window';
  }
  function video(active) {
    const image = byId('video');
    if (active && !videoOn) {
      image.src = api + 'video?t=' + Date.now();
    } else if (!active && videoOn) {
      image.removeAttribute('src');
    }
    videoOn = active;
    image.hidden = !active;
    byId('cam-empty').hidden = active;
  }
  byId('video').onerror = () => { video(false); };
  function render(state, connected) {
    const now = connected ? state.now : Date.now(), row = state.last, d = row?.body || {};
    const fresh = connected && row && now - row.at < state.fresh_ms && state.status.MAIN === 'Receiving';
    const age = row ? Math.max(0, Math.floor((now - row.at) / 1000)) : 0;
    const wagon = state.wagon;
    const wagonLive = connected && wagon && now - wagon.at < state.fresh_ms && state.status['Wagon C3'] === 'Receiving';
    const notice = byId('connection');
    notice.classList.toggle('live', Boolean(fresh || wagonLive));
    notice.textContent = !connected ? 'Laptop recorder unreachable. Reconnecting… Open “Start Live Hardware” if the recorder was stopped.'
      : fresh && wagonLive ? 'MAIN aur C3 dono ki live readings mil rahi hain.'
      : fresh ? 'MAIN live hai. C3 ke Wi-Fi packets ka intezar hai.'
      : wagonLive ? 'C3 live hai. MAIN ke Wi-Fi packets ka intezar hai.'
      : 'Waiting for MAIN. Train ke MAIN aur CAM ko power do aur laptop ko KAVACH-CAM-TEST Wi-Fi se jodo. Recorder khud retry kar raha hai.';
    if (connected && Object.keys(state.errors || {}).some(key => /database|disk|readonly/i.test(state.errors[key]))) {
      notice.classList.remove('live');
      notice.textContent = 'History write failed. Check free space and access to the laptop recordings folder.';
    }
    byId('link').textContent = fresh ? 'Live' : row ? 'Last known' : 'Waiting';
    byId('last').textContent = row ? localTime(row.at) : 'Waiting';
    byId('count').textContent = state.samples == null ? '—' : state.samples.toLocaleString();
    byId('packet').textContent = row ? (fresh ? 'Live' : 'Last saved') + ' · #' + d.sequence + ' · ' + age + 's ago' : 'Waiting for first packet';
    byId('range').textContent = value(d.distance_cm);
    byId('wagon-value').textContent = wagon ? flag(wagon.body.pressed, 'Pressed', 'Released') : 'Waiting';
    byId('wagon-note').textContent = wagon ? (wagonLive ? 'Live' : 'Last saved') + ' · ' + localTime(wagon.at) + ' · Presses ' + wagon.body.count :
      'C3 Wi-Fi ka intezar · KAVACH-CAM-TEST';
    const tof = wagon?.body.tof, wheel = wagon?.body.wheel;
    const source = (wagonLive ? 'Live' : 'Aakhri reading') + (state.wagon_host ? ' · ' + state.wagon_host : '');
    const missing = wagon ? 'Sensor firmware ka packet chahiye' : 'C3 Wi-Fi ka intezar';
    byId('wagon-tof').textContent = tof?.status === 'OK' && Number.isFinite(tof.distance_mm)
      ? (tof.distance_mm / 10).toFixed(1) + ' cm' : '—';
    byId('wagon-tof-note').textContent = tof ? source + ' · ' + tof.status : missing;
    byId('wagon-wheel').textContent = wheel ? 'DO ' + value(wheel.do_raw) + ' / AO ' + value(wheel.ao_raw) : '—';
    byId('wagon-wheel-note').textContent = wheel ? source + ' · TCRT5000' : missing;
    cards.forEach(update => update(d));
    const health = state.camera?.body;
    const online = connected && state.camera_seen && now - state.camera_seen < 6000 && state.status['ESP32-CAM'] !== 'Retrying';
    const frames = Boolean(connected && state.frame_at && now - state.frame_at < 3000 && state.status.Video === 'Receiving');
    const error = online && !health?.camera_ready;
    byId('cam-status').textContent = frames ? 'Streaming' : error ? 'Sensor unavailable' : online ? 'Online' : 'Waiting';
    byId('video-badge').textContent = frames ? 'LIVE VIDEO' : error ? value(health.error_code) : 'STANDBY';
    byId('cam-title').textContent = error ? 'Camera could not start' : online ? 'Waiting for video frames' : 'Camera offline';
    byId('cam-note').textContent = error ? health.state + ' · ' + value(health.error_code) : online ? 'The recorder is retrying the camera stream.' :
      state.camera ? 'Last health report · ' + dated(state.camera.at) + ' · ' + health.state : 'Waiting for the first ESP32-CAM health report.';
    const saved = byId('last-image');
    saved.hidden = !state.last_image;
    if (state.last_image) {
      saved.href = api + 'frame/' + state.last_image.id;
      saved.textContent = 'Last saved image · ' + localTime(state.last_image.at) + ' ↗';
    }
    video(frames);
    renderChart(now);
  }
  let state = { status: {} };
  async function tick() {
    try {
      state = await fetchData('state');
      render(state, true);
      if (state.last && state.last.id !== lastSeriesId) {
        try {
          series = (await fetchData('history?kind=sample&limit=80')).reverse();
          lastSeriesId = state.last.id;
          renderChart(state.now);
        } catch { /* The next poll retries this trace independently. */ }
      }
    } catch { render(state, false); }
    setTimeout(tick, 500);
  }
  const kindLabels = { event: 'Connection', sample: 'Sensor packet', wagon: 'C3 packet', frame: 'Camera image', camera: 'Camera health' };
  function summary(row) {
    const d = row.body;
    if (row.kind === 'event') return d.source + ' · ' + d.state + (d.count ? ' · ' + d.count : '');
    if (row.kind === 'frame') return 'JPEG · ' + (d.bytes / 1024).toFixed(1) + ' KB';
    if (row.kind === 'camera') return d.state + ' · ' + value(d.error_code);
    if (row.kind === 'wagon') {
      const button = flag(d.pressed, 'Pressed', 'Released') + ' · Presses ' + d.count;
      return d.wheel ? button + ' · ToF ' + value(d.tof?.distance_mm, ' mm') +
        ' · DO ' + value(d.wheel.do_raw) + ' / AO ' + value(d.wheel.ao_raw) : button;
    }
    return '#' + d.sequence + ' · ' + (d.distance_cm == null ? 'No echo' : value(d.distance_cm, ' cm')) + ' · IR ' + flag(d.ir_active, 'active', 'clear');
  }
  let before = null, lastRows = [], revision = 0, historyBusy = false;
  function showRows(rows) {
    const container = byId('rows');
    container.replaceChildren();
    if (!rows.length) container.append(el('p', 'No saved records in this view.'));
    for (const row of rows) {
      const details = el('details'), head = el('summary');
      head.append(el('time', dated(row.at)), el('b', kindLabels[row.kind]), el('span', summary(row)));
      details.append(head);
      if (row.kind === 'frame') {
        details.addEventListener('toggle', () => {
          if (!details.open || details.childElementCount > 1) return;
          const img = el('img'); img.className = 'saved-img'; img.alt = 'Archived camera frame from ' + dated(row.at);
          img.src = api + 'frame/' + row.id; details.append(img);
        });
      } else {
        const raw = el('pre', JSON.stringify(row.body, null, 2));
        raw.className = 'record-json'; details.append(raw);
      }
      container.append(details);
    }
  }
  async function loadHistory(force = false) {
    if (!force && (historyBusy || before || byId('rows').querySelector('details[open]'))) return;
    const request = ++revision;
    historyBusy = true;
    const query = new URLSearchParams({ kind: byId('filter').value, limit: '26' });
    if (before) query.set('before', before);
    try {
      const rows = await fetchData('history?' + query);
      if (request !== revision) return;
      if (!force && byId('rows').querySelector('details[open]')) return;
      if (force || !lastRows.length || rows[0]?.id !== lastRows[0]?.id) {
        lastRows = rows.slice(0, 25); showRows(lastRows);
      }
      byId('older').disabled = rows.length <= 25;
      byId('page-label').textContent = before ? 'Earlier records' : 'Latest records';
    } catch {
      if (request === revision) byId('page-label').textContent = 'History unavailable · retrying';
    } finally {
      if (request === revision) historyBusy = false;
    }
  }
  byId('older').onclick = () => { if (lastRows.length) { before = lastRows.at(-1).id; loadHistory(true); } };
  byId('newest').onclick = byId('filter').onchange = () => { before = null; loadHistory(true); };
  byId('older').disabled = true;
  cards.forEach(update => update({}));
  tick(); loadHistory(true); setInterval(loadHistory, 2000);
})();
