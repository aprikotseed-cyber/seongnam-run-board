(() => {
  const cfg = Object.assign(
    { video: "", dataUrl: "", refreshMinutes: 5, schoolPageSeconds: 10 },
    window.BOARD_CONFIG || {},
  );
  const $ = (id) => document.getElementById(id);

  // ── 화면 맞춤: 1920×1080 무대를 창 크기에 맞춰 통째로 키우거나 줄인다 ──
  const stage = $("stage");
  function fit() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener("resize", fit);
  fit();

  // ── 시계 ──
  const WEEK = "일월화수목금토";
  function tick() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    $("clock-time").textContent = `${hh}:${mm}`;
    $("clock-date").textContent = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`;
  }
  tick();
  setInterval(tick, 10 * 1000);

  // ── 홍보 영상 ──
  function youTubeId(url) {
    const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    return m ? m[1] : null;
  }
  function vimeoId(url) {
    const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? m[1] : null;
  }
  function setVideo(src) {
    if (!src) return;
    const box = $("video-box");
    const yt = youTubeId(src);
    const vm = vimeoId(src);
    if (yt) {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&controls=0&rel=0&playsinline=1&modestbranding=1`;
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.title = "RAS런월드 홍보 영상";
      box.replaceChildren(f);
    } else if (vm) {
      const f = document.createElement("iframe");
      f.src = `https://player.vimeo.com/video/${vm}?autoplay=1&muted=1&loop=1&background=1`;
      f.allow = "autoplay; fullscreen";
      f.title = "RAS런월드 홍보 영상";
      box.replaceChildren(f);
    } else {
      const v = document.createElement("video");
      v.src = src;
      v.autoplay = true;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute("muted", "");
      // 재생이 끊기면 처음부터 다시
      v.addEventListener("ended", () => { v.currentTime = 0; v.play(); });
      v.addEventListener("stalled", () => setTimeout(() => v.play().catch(() => {}), 3000));
      box.replaceChildren(v);
      v.play().catch(() => {});
    }
  }
  setVideo(new URLSearchParams(location.search).get("video") || cfg.video);

  // ── 실크로드 지도 (라스런월드 대시보드와 같은 도시 문턱, km) ──
  const MAP_W = 1536;
  const MAP_H = 1024;
  const CITIES = [
    { id: "gyeongju", name: "경주", km: 0, at: [0.86, 0.489], route: [] },
    { id: "changan", name: "장안", km: 5000, at: [0.7567, 0.4771], route: [[0.8633, 0.5015], [0.8176, 0.4689]] },
    { id: "dunhuang", name: "둔황", km: 8838, at: [0.6871, 0.3997], route: [[0.7176, 0.4445]] },
    { id: "samarkand", name: "사마르칸트", km: 15189, at: [0.4935, 0.42], route: [[0.6566, 0.3426], [0.6088, 0.3039], [0.5435, 0.3141]] },
    { id: "ctesiphon", name: "크테시폰", km: 20946, at: [0.3695, 0.4934], route: [[0.4521, 0.4445], [0.4021, 0.4648]] },
    { id: "constantinople", name: "콘스탄티노플", km: 25351, at: [0.2759, 0.3874], route: [[0.3303, 0.4526], [0.3042, 0.418]] },
    { id: "rome", name: "로마", km: 29081, at: [0.1867, 0.3793], route: [[0.2433, 0.4017], [0.2128, 0.4017]] },
  ];
  const TRIP_KM = CITIES[CITIES.length - 1].km;
  // 지도에서 보여 줄 부분(그림 전체에 대한 비율)
  const CROP = { x0: 0.13, x1: 0.9, y0: 0.2, y1: 0.61 };

  const px = ([x, y]) => [x * MAP_W, y * MAP_H];
  const legs = CITIES.slice(1).map((c, i) => [CITIES[i].at, ...c.route, c.at].map(px));
  const segLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  function pointAlong(pts, frac) {
    const lens = pts.slice(1).map((p, i) => segLen(pts[i], p));
    let left = lens.reduce((s, l) => s + l, 0) * frac;
    const out = [pts[0]];
    for (let i = 0; i < lens.length; i++) {
      if (left <= lens[i]) {
        const t = lens[i] ? left / lens[i] : 0;
        const p = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
        out.push(p);
        return { point: p, path: out };
      }
      left -= lens[i];
      out.push(pts[i + 1]);
    }
    return { point: pts[pts.length - 1], path: out };
  }

  const inner = document.createElement("div");
  inner.className = "map-inner";
  inner.innerHTML = `<img class="bg" src="assets/route-map.webp" alt="" />`;
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = $("route");
  svg.setAttribute("viewBox", `0 0 ${MAP_W} ${MAP_H}`);
  const all = document.createElementNS(svgNS, "path");
  const done = document.createElementNS(svgNS, "path");
  const d = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  all.setAttribute("d", legs.map((l) => d(l)).join(" "));
  Object.entries({ fill: "none", stroke: "#fffaf0", "stroke-width": 7, "stroke-dasharray": "4 14", "stroke-linecap": "round", opacity: 0.9 })
    .forEach(([k, v]) => all.setAttribute(k, v));
  Object.entries({ fill: "none", stroke: "#ffc531", "stroke-width": 11, "stroke-linecap": "round", "stroke-linejoin": "round" })
    .forEach(([k, v]) => done.setAttribute(k, v));
  done.style.filter = "drop-shadow(0 0 6px rgba(255,200,60,.9))";
  svg.append(all, done);
  const citiesBox = $("cities");
  const fox = $("fox");
  inner.append(svg, citiesBox, fox);
  $("map").replaceChildren(inner);
  const cityEls = CITIES.map((c) => {
    const el = document.createElement("div");
    el.className = "city locked";
    el.style.left = `${c.at[0] * 100}%`;
    el.style.top = `${c.at[1] * 100}%`;
    el.innerHTML = `<img src="assets/city-${c.id}.webp" alt="" /><span class="name">${c.name}</span>`;
    citiesBox.append(el);
    return el;
  });

  function layoutMap() {
    const box = $("map").getBoundingClientRect();
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080) || 1;
    const bw = box.width / s;
    const bh = box.height / s;
    // 보여 줄 부분이 상자를 꽉 채우도록(가로·세로 중 큰 쪽 기준)
    const w = Math.max(bw / (CROP.x1 - CROP.x0), (bh / (CROP.y1 - CROP.y0)) * (MAP_W / MAP_H));
    const h = (w * MAP_H) / MAP_W;
    const cx = ((CROP.x0 + CROP.x1) / 2) * w;
    const cy = ((CROP.y0 + CROP.y1) / 2) * h;
    Object.assign(inner.style, { width: `${w}px`, height: `${h}px`, left: `${bw / 2 - cx}px`, top: `${bh / 2 - cy + 18}px` });
    Object.assign(svg.style, { left: 0, top: 0, width: `${w}px`, height: `${h}px` });
  }
  window.addEventListener("resize", layoutMap);

  function placeOnMap(km) {
    const trip = Math.floor(Math.max(0, km) / TRIP_KM) + 1;
    const r = Math.max(0, km) - (trip - 1) * TRIP_KM;
    let leg = 0;
    while (leg < legs.length - 1 && r >= CITIES[leg + 1].km) leg++;
    const frac = Math.min(1, (r - CITIES[leg].km) / (CITIES[leg + 1].km - CITIES[leg].km));
    const { point, path } = pointAlong(legs[leg], frac);
    const donePts = [...legs.slice(0, leg).flatMap((l, i) => (i ? l.slice(1) : l)), ...(leg ? path.slice(1) : path)];
    done.setAttribute("d", d(donePts));
    fox.style.left = `${(point[0] / MAP_W) * 100}%`;
    fox.style.top = `${(point[1] / MAP_H) * 100}%`;
    cityEls.forEach((el, i) => {
      const reached = trip > 1 || r >= CITIES[i].km;
      el.classList.toggle("locked", !reached);
      el.classList.toggle("reached", reached);
    });
    $("trip").textContent = trip > 1 ? `실크로드 ${trip}번째 여행` : "실크로드 1번째 여행";
    const next = CITIES[leg + 1];
    $("next").innerHTML = `다음 도시 <b>${next.name}</b>까지 <b>${fmtKm((next.km - r) * 1000)}km</b>`;
  }

  // ── 숫자 ──
  function fmtKm(meters) {
    const k = meters / 1000;
    return k >= 100 ? Math.round(k).toLocaleString("ko-KR") : (Math.round(k * 10) / 10).toLocaleString("ko-KR", { maximumFractionDigits: 1 });
  }
  const shown = {};
  function countTo(id, target, format) {
    const el = $(id);
    const from = shown[id] ?? 0;
    shown[id] = target;
    const t0 = performance.now();
    const dur = from === target ? 0 : 2200;
    function step(t) {
      const p = dur ? Math.min(1, (t - t0) / dur) : 1;
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = format(from + (target - from) * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  const fmtInt = (n) => Math.round(n).toLocaleString("ko-KR");

  // ── 학교 목록: 가나다순, 한 쪽에 6곳, 시간마다 넘김 ──
  const PER_PAGE = 6;
  let schoolList = [];
  let page = 0;
  function drawSchools() {
    const pages = Math.max(1, Math.ceil(schoolList.length / PER_PAGE));
    page %= pages;
    const grid = $("school-grid");
    const items = schoolList.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
    grid.replaceChildren(
      ...items.map((s) => {
        const row = document.createElement("div");
        row.className = "school";
        const up = s.today > 0 ? `오늘 +${fmtKm(s.today)}km` : "";
        row.innerHTML = `<span class="n"></span><span class="up">${up}</span><span class="km">${fmtKm(s.meters)}<small>km</small></span>`;
        row.querySelector(".n").textContent = s.name;
        return row;
      }),
    );
    $("pages").replaceChildren(
      ...Array.from({ length: pages > 1 ? pages : 0 }, (_, i) => {
        const dot = document.createElement("i");
        if (i === page) dot.className = "on";
        return dot;
      }),
    );
  }
  setInterval(() => {
    if (schoolList.length <= PER_PAGE) return;
    const grid = $("school-grid");
    grid.classList.add("fade");
    setTimeout(() => {
      page++;
      drawSchools();
      grid.classList.remove("fade");
    }, 500);
  }, Math.max(3, cfg.schoolPageSeconds) * 1000);

  // ── 데이터 받기 ──
  function render(data, isSample) {
    const r = data.region || {};
    const meters = Number(r.meters) || 0;
    countTo("total-km", meters / 1000, (v) => fmtInt(v));
    countTo("today-km", (Number(r.today) || 0) / 1000, (v) => fmtKm(v * 1000));
    countTo("schools", Number(r.schools) || (data.schools || []).length, fmtInt);
    if (r.runners == null) $("runners").textContent = "-";
    else countTo("runners", Number(r.runners), fmtInt);
    const earth = meters / 1000 / 40075;
    $("earth").textContent = earth >= 1 ? `지구를 ${earth.toFixed(1)}바퀴 달린 거리예요` : `지구 한 바퀴의 ${Math.round(earth * 100)}%를 달렸어요`;
    placeOnMap(meters / 1000);
    schoolList = (data.schools || [])
      .filter((s) => s && s.name)
      .map((s) => ({ name: String(s.name), meters: Number(s.meters) || 0, today: Number(s.today) || 0 }))
      .sort((a, b) => a.name.localeCompare(b.name, "ko"));
    drawSchools();
    const at = data.updatedAt ? new Date(data.updatedAt) : null;
    $("updated").textContent = at
      ? `마지막 업데이트 ${at.getMonth() + 1}월 ${at.getDate()}일 ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`
      : "마지막 업데이트 -";
    $("updated").classList.remove("offline");
    $("sample").hidden = !isSample;
  }

  let last = null;
  async function load() {
    if (!cfg.dataUrl) {
      render(window.SAMPLE_DATA, true);
      return;
    }
    try {
      const res = await fetch(cfg.dataUrl, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      last = await res.json();
      render(last, false);
    } catch (e) {
      // 받아오지 못하면 지난 숫자를 그대로 두고 표시만 한다
      if (!last) render({ region: {}, schools: [] }, false);
      $("updated").textContent += " · 연결 다시 시도 중";
      $("updated").classList.add("offline");
    }
  }

  requestAnimationFrame(() => {
    layoutMap();
    load();
  });
  setInterval(load, Math.max(1, cfg.refreshMinutes) * 60 * 1000);
  // 하루 한 번 새로 불러와 오래 켜 둔 화면을 깨끗하게 유지
  setTimeout(() => location.reload(), 24 * 60 * 60 * 1000);
})();
