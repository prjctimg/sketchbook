/**
 * All site logic lives in this file.
 */


function injectStyles(href) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.skchbk = "styles";
  document.head.appendChild(link);
}

injectStyles("./styles.css");

const CONFIG_URL = "./sitemeta.json";
const GITHUB_API = "https://api.github.com";

const state = {
  config: null,
  sketches: [],
  loading: true,
  error: null,
  route: parseRoute(),
};

const els = {
  main: document.getElementById("main"),
  brand: document.getElementById("brand-link"),
  navMeta: document.getElementById("nav-meta"),
  year: document.getElementById("footer-year"),
  themeToggle: document.querySelector(".theme-toggle"),
};

// Utilities

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function generateThumbnailFromId(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i);
    hash |= 0;
  }
  const hue = Math.abs(hash % 360);
  const hue2 = (hue + 40) % 360;
  return `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60&hue=${hue}&sat=${hue2}`;
}

function packageToCdnUrl(pkg) {
  if (!pkg) return null;
  if (pkg.startsWith("http://") || pkg.startsWith("https://")) return pkg;
  if (pkg.includes("/")) return `https://cdn.jsdelivr.net/npm/${pkg}`;
  return `https://unpkg.com/${pkg}`;
}

function parseP5Json(text) {
  try {
    const parsed = JSON.parse(text);
    const cdnUrls = [];
    const dependencies = [];
    const libs = parsed?.libs;

    if (Array.isArray(libs)) {
      for (const item of libs) {
        if (typeof item !== "string" || !item.trim()) continue;
        const lib = item.trim();
        if (
          lib.endsWith(".js") || lib.startsWith("http://") ||
          lib.startsWith("https://")
        ) {
          cdnUrls.push(
            lib.startsWith("http")
              ? lib
              : `https://cdn.jsdelivr.net/npm/${lib}`,
          );
          const name = lib.split("/")[0] || lib;
          if (!dependencies.includes(name)) dependencies.push(name);
        } else {
          const url = packageToCdnUrl(lib);
          if (url) cdnUrls.push(url);
          if (!dependencies.includes(lib)) dependencies.push(lib);
        }
      }
    } else if (libs && typeof libs === "object") {
      for (const [name, version] of Object.entries(libs)) {
        if (!name) continue;
        if (!dependencies.includes(name)) dependencies.push(name);
        const ver = typeof version === "string" ? version.trim() : "";
        if (ver.startsWith("http://") || ver.startsWith("https://")) {
          cdnUrls.push(ver);
        } else if (ver) {
          cdnUrls.push(`https://cdn.jsdelivr.net/npm/${name}@${ver}`);
        } else {
          const url = packageToCdnUrl(name);
          if (url) cdnUrls.push(url);
        }
      }
    }

    const version = typeof parsed?.version === "string"
      ? parsed.version.trim()
      : undefined;
    return { cdnUrls, dependencies, version };
  } catch {
    return { cdnUrls: [], dependencies: [], version: undefined };
  }
}

function extractNpmDependencies(code) {
  const deps = [];
  const patterns = [
    /^\/\/\s*deps:\s*(.+)$/im,
    /\/\*\s*deps:\s*(.+?)\s*\*\/$/i,
  ];
  for (const pattern of patterns) {
    const match = code.match(pattern);
    if (match) {
      const pkgs = match[1].split(",").map((p) => p.trim()).filter(Boolean);
      deps.push(...pkgs);
    }
  }
  return [...new Set(deps)];
}

function extractLegacyVersion(code) {
  const patterns = [
    /^\/\/\s*@legacy\s*([\d.]+)?\s*$/m,
    /\/\*\s*@legacy\s*([\d.]+)?\s*\*\/$/i,
  ];
  for (const pattern of patterns) {
    const match = code.match(pattern);
    if (match) return match[1] || "1.11.3";
  }
  return undefined;
}

function hasNoLoop(code) {
  if (!code) return false;
  return /\bnoLoop\s*\(/.test(code);
}

function generateTitleFromDescription(description, gistId) {
  if (!description || !description.trim()) {
    return `Sketch ${gistId.slice(0, 8)}`;
  }
  const firstLine = description.split("\n")[0].trim();
  if (firstLine.length > 60) return firstLine.slice(0, 60) + "…";
  return firstLine;
}

function getFirstCommentText(comments) {
  const first = comments?.[0];
  return first?.body || null;
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function setMetaTag(selector, attr, value) {
  if (!value) return;
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

function resolveSiteUrl(config) {
  const configured = config?.site?.url;
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return window.location.origin;
}

function resolveImageUrl(config) {
  const img = config?.site?.image;
  if (!img) return "";
  if (/^https?:\/\//i.test(img)) return img;
  return `${resolveSiteUrl(config)}${img.startsWith("/") ? "" : "/"}${img}`;
}

function updateJsonLd(config, title, description, url) {
  const script = document.getElementById("seo-jsonld");
  if (!script) return;
  const site = config?.site || {};
  const image = resolveImageUrl(config);
  const author = site.author || config?.github?.username || "";
  const data = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description: description || site.description || "",
    url,
  };
  if (image) data.image = image;
  if (author) {
    data.author = {
      "@type": "Person",
      name: author,
      url: `https://github.com/${
        encodeURIComponent(config?.github?.username || author)
      }`,
    };
  }
  script.textContent = JSON.stringify(data, null, 2);
}

function setDocumentMeta(title, description) {
  const config = state.config;
  const baseUrl = resolveSiteUrl(config);
  const canonicalUrl = location.hash
    ? `${baseUrl}/${location.hash}`
    : `${baseUrl}/`;
  const desc = description || config?.site?.description || "";
  const image = resolveImageUrl(config);

  document.title = title;
  for (const [selector, attr, value] of [
    ['meta[name="description"]', "content", desc],
    ['meta[property="og:title"]', "content", title],
    ['meta[property="og:description"]', "content", desc],
    ['meta[property="og:url"]', "content", canonicalUrl],
    ['meta[property="og:image"]', "content", image],
    ['meta[name="twitter:title"]', "content", title],
    ['meta[name="twitter:description"]', "content", desc],
    ['meta[name="twitter:image"]', "content", image],
    ['link[rel="canonical"]', "href", canonicalUrl],
  ]) setMetaTag(selector, attr, value);
  updateJsonLd(config, title, desc, canonicalUrl);
}

function icon(name) {
  const icons = {
    arrowLeft:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    chevronLeft:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    chevronRight:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    external:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    github:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.73.5.98 5.24.98 11.5c0 4.85 3.15 8.96 7.52 10.41.55.1.75-.24.75-.53v-1.87c-3.06.67-3.71-1.3-3.71-1.3-.5-1.27-1.22-1.6-1.22-1.6-1-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.67 2.56 1.19 3.19.91.1-.71.38-1.19.69-1.46-2.44-.28-5.01-1.22-5.01-5.43 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.92 0 0 .92-.29 3.02 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.42 3.02-1.13 3.02-1.13.6 1.52.22 2.64.11 2.92.7.77 1.13 1.75 1.13 2.95 0 4.22-2.57 5.15-5.02 5.42.39.34.74 1.01.74 2.04v3.03c0 .29.2.64.76.53A11.01 11.01 0 0 0 23.02 11.5C23.02 5.24 18.27.5 12 .5z"/></svg>',
    reload:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',
    fullscreen:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    copy:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    play:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    alert:
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  };
  return icons[name] || "";
}

/* ------------------------ Gist fetching ------------------------ */

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const err = new Error(`Request failed: ${res.status} ${res.statusText}`);
    err.status = res.status;
    err.response = res;
    throw err;
  }
  return res;
}

function parseNextLink(linkHeader) {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(",")) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/);
    if (match) return match[1];
  }
  return null;
}

async function fetchGists(username) {
  const all = [];
  let url = `${GITHUB_API}/users/${
    encodeURIComponent(username)
  }/gists?per_page=100`;
  while (url) {
    const res = await fetchJson(url);
    const page = await res.json();
    all.push(...page);
    url = parseNextLink(res.headers.get("link"));
    if (all.length >= 500) break;
  }
  return all;
}

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.text();
}

async function fetchGistComments(gistId) {
  try {
    const res = await fetchJson(
      `${GITHUB_API}/gists/${gistId}/comments?per_page=100`,
    );
    return await res.json();
  } catch {
    return [];
  }
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  };
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}

function normalizeGist(gist, code, p5jsonText, comments, username) {
  const firstComment = getFirstCommentText(
    (comments || []).filter((c) =>
      c?.user?.login?.toLowerCase() === username.toLowerCase()
    ),
  );
  const description = gist.description || firstComment || "No description";
  const additionalInfo = firstComment && gist.description ? firstComment : null;

  let thumbnail = generateThumbnailFromId(gist.id);
  if (gist.files?.["thumbnail.png"]) {
    thumbnail = gist.files["thumbnail.png"].raw_url;
  } else if (gist.files?.["thumbnail.jpg"]) {
    thumbnail = gist.files["thumbnail.jpg"].raw_url;
  } else if (gist.files?.["thumbnail.jpeg"]) {
    thumbnail = gist.files["thumbnail.jpeg"].raw_url;
  }

  const cdnUrls = [];
  const dependencies = ["p5.js"];
  let p5Version;

  if (p5jsonText) {
    const p5 = parseP5Json(p5jsonText);
    p5Version = p5.version;
    for (const dep of p5.dependencies) {
      if (!dependencies.includes(dep)) dependencies.push(dep);
    }
    for (const url of p5.cdnUrls) {
      if (!cdnUrls.includes(url)) cdnUrls.push(url);
    }
  }

  if (code) {
    for (const dep of extractNpmDependencies(code)) {
      if (!dependencies.includes(dep)) {
        dependencies.push(dep);
        const url = packageToCdnUrl(dep);
        if (url && !cdnUrls.includes(url)) cdnUrls.push(url);
      }
    }
  }

  const legacyVersion = code ? extractLegacyVersion(code) : undefined;
  // Prefer explicit @legacy comment; otherwise use p5.json version when present.
  const runtimeVersion = legacyVersion || p5Version;

  return {
    id: gist.id,
    title: generateTitleFromDescription(gist.description, gist.id),
    description: additionalInfo || description,
    date: formatDate(gist.created_at),
    updatedAt: gist.updated_at,
    createdAt: gist.created_at,
    tags: [],
    thumbnail,
    technicalDetails: { rendering: "CANVAS 2D", dependencies },
    gistUrl: gist.html_url,
    code,
    cdnUrls,
    legacyVersion: runtimeVersion,
    p5Version,
  };
}

async function loadSketches(config) {
  const username = config?.github?.username;
  if (!username) throw new Error("Missing github.username in sitemeta.json");

  const includeMarker = config?.github?.gistIncludeMarker?.trim() || "";
  const gists = await fetchGists(username);
  const sketchGists = gists.filter((gist) =>
    gist.files && gist.files["sketch.js"]
  );

  const results = await mapWithConcurrency(sketchGists, 6, async (gist) => {
    const sketchFile = gist.files["sketch.js"];
    let code;
    try {
      code = await fetchText(sketchFile.raw_url);
    } catch (err) {
      console.warn(`[skchbk] Failed to fetch code for gist ${gist.id}`, err);
    }

    if (includeMarker) {
      if (!code || !code.startsWith(includeMarker)) return null;
    }

    const [comments, p5jsonText] = await Promise.all([
      fetchGistComments(gist.id),
      gist.files["p5.json"]
        ? fetchText(gist.files["p5.json"].raw_url).catch(() => undefined)
        : Promise.resolve(undefined),
    ]);

    return normalizeGist(gist, code, p5jsonText, comments, username);
  });

  const sketches = results.filter(Boolean);
  sketches.sort((a, b) =>
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  return sketches;
}

/* ----------------------- p5 runtime/loader ---------------------- */

const scriptCache = new Map(); // url -> Promise<void>
const p5Constructors = new Map(); // version -> P5 constructor
const DEFAULT_P5_VERSION = "1.11.11";
const LATEST_LEGACY_FALLBACK = "1.11.3";

function loadScript(url, attrs = {}) {
  if (scriptCache.has(url)) return scriptCache.get(url);

  const existing = document.querySelector(
    `script[data-src="${CSS.escape(url)}"]`,
  );
  if (existing) {
    if (existing.dataset.loaded === "true") {
      const done = Promise.resolve();
      scriptCache.set(url, done);
      return done;
    }
    const pending = new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => {
        scriptCache.delete(url);
        reject(new Error(`Failed to load ${url}`));
      }, { once: true });
    });
    scriptCache.set(url, pending);
    return pending;
  }

  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    if (/^https?:\/\//i.test(url)) script.crossOrigin = "anonymous";
    script.dataset.src = url;
    for (const [k, v] of Object.entries(attrs)) script.setAttribute(k, v);
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => {
      // Drop the dead tag and cache entry so a later mount can retry.
      script.remove();
      scriptCache.delete(url);
      reject(new Error(`Failed to load ${url}`));
    };
    document.head.appendChild(script);
  });
  scriptCache.set(url, promise);
  return promise;
}

function p5CdnUrl(version) {
  return `https://cdn.jsdelivr.net/npm/p5@${version}/lib/p5.min.js`;
}

let p5LoadQueue = Promise.resolve();

function ensureP5(version) {
  const v = version || DEFAULT_P5_VERSION;
  if (p5Constructors.has(v)) return Promise.resolve(p5Constructors.get(v));

  const task = p5LoadQueue.then(async () => {
    if (p5Constructors.has(v)) return p5Constructors.get(v);

    const url = p5CdnUrl(v);
    try {
      await loadScript(url, { "data-p5-version": v });
    } catch (err) {
      if (!version) throw err;
      console.warn(
        `[skchbk] Failed to load p5@${v}, falling back to ${LATEST_LEGACY_FALLBACK}`,
      );
      if (p5Constructors.has(LATEST_LEGACY_FALLBACK)) {
        const cachedFallback = p5Constructors.get(LATEST_LEGACY_FALLBACK);
        p5Constructors.set(v, cachedFallback);
        return cachedFallback;
      }
      await loadScript(p5CdnUrl(LATEST_LEGACY_FALLBACK), {
        "data-p5-version": LATEST_LEGACY_FALLBACK,
      });
      const fallbackCtor = window.p5;
      if (!fallbackCtor) throw new Error("p5 did not load");
      try {
        fallbackCtor.disableFriendlyErrors = true;
      } catch {}
      p5Constructors.set(LATEST_LEGACY_FALLBACK, fallbackCtor);
      // Cache under the requested version too, so later mounts don't retry
      // the doomed load and each get a stable constructor.
      p5Constructors.set(v, fallbackCtor);
      return fallbackCtor;
    }

    const ctor = window.p5;
    if (!ctor) throw new Error("p5 did not load");
    try {
      ctor.disableFriendlyErrors = true;
    } catch {}
    p5Constructors.set(v, ctor);
    return ctor;
  });

  // Keep the queue alive even if one version fails to load.
  p5LoadQueue = task.catch(() => {});
  return task;
}

async function ensureDeps(cdnUrls) {
  const urls = [...new Set((cdnUrls || []).filter(Boolean))];
  for (const url of urls) {
    try {
      await loadScript(url);
    } catch (err) {
      console.warn(`[skchbk] Failed to load dependency ${url}`, err);
    }
  }
}

const GLOBAL_MODE_RE = /\bfunction\s+(setup|draw|preload)\s*\(/m;
const INSTANCE_MODE_RE =
  /\b(?:const|let|var)\s+sketch\s*=|\bfunction\s+sketch\s*\(|\bwindow\.sketch\s*=/;
const warnedSketches = new Set();

/* Timing helpers shared by the mount/freeze logic. p5 2.x starts instances
   asynchronously (setup and the first draw run after the constructor returns),
   so "the constructor returned" can never be treated as "the sketch is up". */
const FIRST_FRAME_TIMEOUT_MS = 3000;
const LIVE_START_TIMEOUT_MS = 4000;

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nextFrames(count) {
  return new Promise((resolve) => {
    const step = (
      left,
    ) => (left <= 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));
    step(count);
  });
}

function createSafeP5(P5, p, invokeSketch) {
  if (!P5) return undefined;
  return new Proxy(P5, {
    construct(_target, args) {
      if (typeof args[0] === "function") invokeSketch(args[0]);
      return p;
    },
    apply(_target, _thisArg, args) {
      if (typeof args[0] === "function") invokeSketch(args[0]);
      return p;
    },
  });
}

function wrapSketchCode(code, P5) {
  if (!code) return null;

  const isInstanceMode = INSTANCE_MODE_RE.test(code);
  if (
    !isInstanceMode && GLOBAL_MODE_RE.test(code) && !warnedSketches.has(code)
  ) {
    warnedSketches.add(code);
    console.warn(
      "[skchbk] Global-mode p5 sketch detected. Prefer instance mode (const sketch = (p) => { ... }).",
    );
  }

  return function wrapped(p) {
    let invoked = false;
    const invokeSketch = (fn) => {
      if (invoked || typeof fn !== "function") return;
      invoked = true;
      fn(p);
    };
    const safeP5 = createSafeP5(P5, p, invokeSketch);

    try {
      if (isInstanceMode) {
        const fn = new Function(
          "p",
          "p5",
          "__skchbkInvoke",
          `${code}\nif (typeof sketch === "function") __skchbkInvoke(sketch);`,
        );
        fn(p, safeP5, invokeSketch);
        return;
      }

      // Global-mode compatibility: expose p5 API via with(p) and bind
      // lifecycle functions back onto p for instance mode execution.
      const hooks = [
        "preload",
        "setup",
        "draw",
        "mousePressed",
        "mouseReleased",
        "mouseMoved",
        "mouseDragged",
        "mouseClicked",
        "mouseWheel",
        "doubleClicked",
        "keyPressed",
        "keyReleased",
        "keyTyped",
        "touchStarted",
        "touchMoved",
        "touchEnded",
        "windowResized",
        "deviceMoved",
        "deviceTurned",
        "deviceShaken",
      ];
      const binder = hooks.map((name) =>
        `try{ if(typeof ${name} === "function") p.${name} = ${name}; }catch(e){}`
      ).join("\n");

      const fn = new Function("p", "p5", `with (p) {\n${code}\n${binder}\n}`);
      fn(p, safeP5);
    } catch (e) {
      console.error("[skchbk] Error in sketch:", e);
      p.setup = () => {
        p.createCanvas(400, 400);
        p.background(245);
        p.fill(40);
        p.textAlign(p.CENTER, p.CENTER);
        p.textSize(14);
        p.text("Sketch load error", p.width / 2, p.height / 2);
      };
    }
  };
}

function safeRemoveInstance(instance) {
  if (!instance || typeof instance.remove !== "function") return;
  try {
    const result = instance.remove();
    if (result && typeof result.catch === "function") {
      result.catch(() => {});
    }
  } catch {}
}

function wrapLifecycleHook(p, hookName, afterRun) {
  const original = p[hookName];
  if (typeof original !== "function" && !afterRun) return;
  p[hookName] = function (...args) {
    let result;
    try {
      if (typeof original === "function") result = original.apply(this, args);
    } catch (err) {
      console.error(`[skchbk] Error in sketch ${hookName}():`, err);
      try {
        p.noLoop();
      } catch {}
    }
    if (result && typeof result.catch === "function") {
      result.catch((err) => {
        console.error(`[skchbk] Async error in sketch ${hookName}():`, err);
        try {
          p.noLoop();
        } catch {}
      });
    }
    if (afterRun) afterRun();
    return result;
  };
}

function createP5Instance(code, container, options = {}) {
  const P5 = options.p5 || window.p5;
  if (!P5) throw new Error("p5 not available");

  const sketchFn = wrapSketchCode(code, P5);
  if (!sketchFn) return null;

  // Resolves once the sketch has produced its first frame (or, for sketches
  // without draw(), finished setup). Both p5 generations run draw at least
  // once even after noLoop(), which makes this a reliable cross-version
  // "the sketch is alive and painted" signal.
  let firstFrameDone = false;
  let resolveFirstFrame;
  const firstFrame = new Promise((resolve) => {
    resolveFirstFrame = resolve;
  });
  const markFirstFrame = () => {
    if (firstFrameDone) return;
    firstFrameDone = true;
    resolveFirstFrame();
  };

  const interactionEvents = [
    "mousePressed",
    "mouseReleased",
    "mouseMoved",
    "mouseDragged",
    "mouseClicked",
    "mouseWheel",
    "doubleClicked",
    "keyPressed",
    "keyReleased",
    "keyTyped",
    "touchStarted",
    "touchMoved",
    "touchEnded",
  ];

  let instance = null;
  instance = new P5((p) => {
    sketchFn(p);

    wrapLifecycleHook(p, "preload");
    wrapLifecycleHook(
      p,
      "setup",
      typeof p.draw === "function" ? undefined : markFirstFrame,
    );

    if (options.preview) {
      // Gallery previews are static snapshots: no interaction handlers and no
      // window-resize churn. Stop after the first frame to save CPU.
      for (const name of [...interactionEvents, "windowResized"]) {
        if (typeof p[name] === "function") p[name] = undefined;
      }

      wrapLifecycleHook(p, "draw", () => {
        markFirstFrame();
        if (!options.keepRunning) {
          try {
            p.noLoop();
          } catch {}
        }
      });
      return;
    }

    wrapLifecycleHook(p, "draw", markFirstFrame);

    // Live detail preview: keep events scoped to the preview pane.
    const frame = container.closest(".canvas-frame") || container;
    const isHovering = () => frame.matches(":hover");
    const isFocused = () => {
      const active = document.activeElement;
      return frame === active || frame.contains(active);
    };

    for (const name of interactionEvents) {
      if (typeof p[name] !== "function") continue;
      const original = p[name];
      p[name] = function (...args) {
        // Keyboard: only when preview is focused.
        if (name.startsWith("key")) {
          if (!isFocused()) return true;
          return original.apply(this, args);
        }
        // Wheel: only when focused, otherwise let the page scroll.
        if (name === "mouseWheel") {
          if (!isFocused()) return true;
          return original.apply(this, args);
        }
        // Mouse/touch: only when pointer is over the preview pane.
        if (!isHovering()) return true;
        return original.apply(this, args);
      };
    }

    // Keep resize local to the canvas container instead of forcing window size.
    if (typeof p.windowResized === "function") {
      const originalResize = p.windowResized;
      p.windowResized = function (...args) {
        if (!container.isConnected) return;
        return originalResize.apply(this, args);
      };
    }
  }, container);

  return { instance, firstFrame, firstFrameDone: () => firstFrameDone };
}

/* ------------------------ Web Components ----------------------- */

class P5Preview extends HTMLElement {
  constructor() {
    super();
    this._instance = null;
    this._mountToken = 0;
    this._code = "";
    this._cdnUrls = [];
    this._legacyVersion = undefined;
    this._preview = false;
    this._ready = false;
    this._liveRemounted = false;
    this._observer = null;
  }

  static get observedAttributes() {
    return ["active"];
  }

  set config(value) {
    this._code = value?.code || "";
    this._cdnUrls = value?.cdnUrls || [];
    this._legacyVersion = value?.legacyVersion;
    this._preview = !!value?.preview;
    this._pendingConfig = true;
    this._mountedOnce = false;
    this._liveRemounted = false;
    if (this.isConnected) {
      if (!this._preview) this._visible = true;
      this._maybeMount();
    }
  }

  connectedCallback() {
    this.classList.add("preview-frame");
    if (!this.querySelector(".preview-placeholder")) {
      this.innerHTML =
        '<div class="preview-placeholder" aria-hidden="true"></div>';
    }
    this._setupObserver();
    // For non-preview (detail) mounts, don't wait for intersection.
    if (!this._preview && this._pendingConfig) {
      this._visible = true;
      this._maybeMount();
    }
  }

  disconnectedCallback() {
    this._teardown();
    if (this._observer) {
      this._observer.disconnect();
      this._observer = null;
    }
  }

  attributeChangedCallback() {
    this._maybeMount();
  }

  _setupObserver() {
    if (this._observer) return;
    this._observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          this._visible = true;
          this._maybeMount();
          // Once mounted, we can stop observing.
          if (this._mountedOnce && this._preview) {
            this._observer?.disconnect();
            this._observer = null;
          }
        } else {
          this._visible = false;
        }
      }
    }, { rootMargin: "300px 0px" });
    this._observer.observe(this);
  }

  _maybeMount() {
    if (!this._pendingConfig || !this._code) return;
    if (!this._visible && this._preview) return;
    // If already mounted with same config, skip.
    if (this._mountedOnce) return;
    this._mount();
  }

  async _mount() {
    const token = ++this._mountToken;
    this._mountedOnce = true;
    this.innerHTML =
      '<div class="preview-placeholder" aria-hidden="true"></div>';

    if (!this._code) {
      this.innerHTML =
        '<div class="preview-placeholder" aria-hidden="true"></div>';
      return;
    }

    try {
      await ensureDeps(this._cdnUrls);
      const P5 = await ensureP5(this._legacyVersion);
      if (token !== this._mountToken || !this.isConnected) return;

      this.innerHTML = "";
      const mount = document.createElement("div");
      mount.className = "canvas-mount";
      mount.style.width = "100%";
      mount.style.height = "100%";
      mount.style.display = "flex";
      mount.style.alignItems = "center";
      mount.style.justifyContent = "center";
      this.appendChild(mount);

      const handle = createP5Instance(this._code, mount, {
        preview: this._preview,
        keepRunning: !this._preview,
        p5: P5,
      });
      this._instance = handle ? handle.instance : null;

      // Match the preview/container aspect ratio to the actual canvas size.
      this._applyCanvasSizeWhenReady(mount, token);

      if (!handle) return;

      if (this._preview) {
        this._freezeWhenReady(handle, mount, token);
      } else {
        this._superviseLiveMount(handle, mount, token);
      }
    } catch (err) {
      console.error("[skchbk] Preview mount failed", err);
      if (token !== this._mountToken) return;
      this.innerHTML =
        '<div class="status-box error" style="margin:16px;">Failed to load sketch preview.</div>';
    }
  }

  _applyCanvasSizeWhenReady(mount, token) {
    let attempts = 0;
    const maxAttempts = 250;

    const tryApply = () => {
      if (token !== this._mountToken || !this.isConnected) return;
      const canvas = mount.querySelector("canvas");
      if (!canvas) {
        if (attempts++ < maxAttempts) requestAnimationFrame(tryApply);
        return;
      }

      // Prefer p5's logical size when available; fall back to element size.
      const density = (typeof this._instance?.pixelDensity === "function")
        ? (this._instance.pixelDensity() || 1)
        : (window.devicePixelRatio || 1);
      const w = (this._instance?.width) || (canvas.width / density) ||
        canvas.clientWidth || canvas.width;
      const h = (this._instance?.height) || (canvas.height / density) ||
        canvas.clientHeight || canvas.height;
      if (!w || !h) {
        if (attempts++ < maxAttempts) requestAnimationFrame(tryApply);
        return;
      }

      const media = this.closest(".card-media") ||
        this.closest(".canvas-frame");
      if (media) {
        const ratio = w / h;
        // Clamp extreme ratios so previews remain usable.
        const clamped = Math.min(1.8, Math.max(0.75, ratio));
        media.style.aspectRatio = `${clamped}`;
      }

      // Aspect ratio is the main fix for excess whitespace inside cards.
    };

    requestAnimationFrame(tryApply);
  }

  async _freezeWhenReady(handle, mount, token) {
    // Wait for the sketch's first real frame (bounded), then let it composite
    // before detaching. p5 2.x starts asynchronously and always creates a
    // blank default canvas before setup paints, so freezing on "a canvas
    // exists" captures an empty frame.
    await Promise.race([handle.firstFrame, waitMs(FIRST_FRAME_TIMEOUT_MS)]);
    if (token !== this._mountToken || !this.isConnected) return;

    await nextFrames(2);
    if (token !== this._mountToken || !this.isConnected) return;

    this._detachPreviewInstance(mount);
  }

  async _superviseLiveMount(handle, mount, token) {
    // Live (detail) mounts: if the runtime never produces a frame — e.g. an
    // async p5 2.x start dying silently — remount once with a fresh instance
    // instead of leaving an empty frame behind.
    await Promise.race([handle.firstFrame, waitMs(LIVE_START_TIMEOUT_MS)]);
    if (token !== this._mountToken || !this.isConnected) return;
    if (handle.firstFrameDone()) return;

    const canvas = mount.querySelector("canvas");
    // A canvas of the sketch's own size means setup ran; give it time (e.g.
    // a setup that awaits assets). Only treat "no canvas at all" or the
    // untouched default canvas as a dead start.
    if (canvas && (canvas.width !== 100 || canvas.height !== 100)) return;

    if (!this._liveRemounted) {
      this._liveRemounted = true;
      console.warn("[skchbk] Sketch did not start; remounting");
      this.reload();
      return;
    }

    this._instance = null;
    safeRemoveInstance(handle.instance);
    mount.remove();
    this.innerHTML =
      '<div class="status-box error" style="margin:16px;">Sketch failed to start.</div>';
  }

  _detachPreviewInstance(mount) {
    // Read the canvas fresh at detach time: setup may have replaced the
    // default canvas since the freeze began.
    const canvasEl = mount.querySelector("canvas");

    try {
      this._instance?.noLoop?.();
    } catch {}

    // Remove the p5 instance to unregister its global/window listeners and
    // free internal state. p5.remove() also removes the canvas from DOM.
    safeRemoveInstance(this._instance);
    this._instance = null;

    // Keep the rendered frame as a static canvas (no p5 runtime, no listeners).
    if (canvasEl) {
      if (!canvasEl.isConnected) mount.replaceChildren(canvasEl);
      const media = this.closest(".card-media");
      if (media && canvasEl.width && canvasEl.height) {
        const ratio = canvasEl.width / canvasEl.height;
        const clamped = Math.min(1.8, Math.max(0.75, ratio));
        media.style.aspectRatio = `${clamped}`;
      }
      canvasEl.style.display = "block";
      canvasEl.style.width = "100%";
      canvasEl.style.height = "100%";
      canvasEl.style.maxWidth = "100%";
      canvasEl.style.maxHeight = "100%";
      canvasEl.style.objectFit = "cover";
      canvasEl.classList.add("preview-still");
    }
  }

  reload() {
    this._teardownInstance();
    this._mountedOnce = false;
    this._pendingConfig = true;
    this._visible = true;
    this._mount();
  }

  _teardownInstance() {
    this._mountToken++;
    if (this._instance) {
      safeRemoveInstance(this._instance);
      this._instance = null;
    }
  }

  _teardown() {
    this._teardownInstance();
  }
}

customElements.define("p5-preview", P5Preview);

class SketchCard extends HTMLElement {
  set sketch(value) {
    this._sketch = value;
    this.render();
  }

  get sketch() {
    return this._sketch;
  }

  connectedCallback() {
    if (this._sketch) this.render();
  }

  render() {
    const s = this._sketch;
    if (!s) return;

    const noLoop = hasNoLoop(s.code);
    this.innerHTML = `
      <article class="sketch-card" tabindex="0" role="link" aria-label="Open ${
      escapeHtml(s.title)
    }">
        <div class="card-media">
          ${
      noLoop
        ? `<div class="card-badge" title="This sketch uses noLoop()">${
          icon("alert")
        } <span>noLoop</span></div>`
        : ""
    }
          <button class="card-top-action" data-action="copy-link" title="Copy link" aria-label="Copy sketch link">${
      icon("copy")
    }</button>
          <div class="card-overlay"></div>
        </div>
        <div class="card-body">
          <h3 class="card-title" title="${escapeHtml(s.title)}">${
      escapeHtml(s.title)
    }</h3>
          <div class="card-date"><span class="meta-dot"></span><span>${
      escapeHtml(s.date || "")
    }</span></div>
        </div>
      </article>
    `;

    const media = this.querySelector(".card-media");
    const preview = document.createElement("p5-preview");
    preview.config = {
      code: s.code,
      cdnUrls: s.cdnUrls,
      legacyVersion: s.legacyVersion,
      preview: true,
    };
    media.insertBefore(preview, media.querySelector(".card-overlay"));

    const card = this.querySelector(".sketch-card");
    const navigate = () => goToSketch(s.id);

    card.addEventListener("click", (e) => {
      const copyBtn = e.target.closest('[data-action="copy-link"]');
      if (copyBtn) {
        e.preventDefault();
        e.stopPropagation();
        copySketchLink(s.id, copyBtn);
        return;
      }
      navigate();
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        navigate();
      }
    });
  }
}

customElements.define("sketch-card", SketchCard);

async function copySketchLink(id, btn) {
  const url = new URL(location.href);
  url.hash = `#/sketch/${encodeURIComponent(id)}`;
  const text = url.toString();
  try {
    await navigator.clipboard.writeText(text);
    if (btn) {
      const old = btn.innerHTML;
      btn.innerHTML =
        '<span style="font-size:10px;letter-spacing:0.04em;">copied</span>';
      setTimeout(() => {
        btn.innerHTML = old;
      }, 1200);
    }
  } catch {
    // Fallback: prompt-less failure is fine.
    console.warn("[skchbk] Copy failed");
  }
}

/* --------------------------- Rendering ------------------------- */

function setNavMeta(text) {
  if (els.navMeta) els.navMeta.textContent = text;
}

function renderLoading() {
  els.main.innerHTML = `
    <div class="page-loading">
      <div class="loading-line"></div>
      <p class="font-mono-sm muted">Loading sketches from GitHub…</p>
    </div>
  `;
}

function renderError(message) {
  els.main.innerHTML = `
    <div class="section" style="padding-top:48px; padding-bottom:48px;">
      <div class="section-inner">
        <div class="status-box error">
          <p style="margin:0 0 8px; font-size:0.85rem; letter-spacing:0.04em;">Could not load sketches</p>
          <p style="margin:0; font-size:0.8rem; line-height:1.7;">${
    escapeHtml(message)
  }</p>
        </div>
      </div>
    </div>
  `;
}

function renderHome(sketches) {
  const siteTitle = state.config?.site?.title || "skchbk";
  setDocumentMeta(
    siteTitle,
    state.config?.site?.description || "Showcase p5.js 🌸 sketches hosted on GitHub gists 🎏",
  );
  setNavMeta(`${sketches.length} sketch${sketches.length === 1 ? "" : "es"}`);

  if (!sketches.length) {
    els.main.innerHTML = `
      <section class="gallery">
        <div class="gallery-header">
          <h2 class="gallery-title">Gallery</h2>
          <span class="gallery-count font-mono-xs">0 sketches</span>
        </div>
        <div class="gallery-grid">
          <div class="empty-state font-mono-sm">No valid sketch gists found.</div>
        </div>
      </section>
    `;
    return;
  }

  const featured = sketches[0];

  els.main.innerHTML = `
    <section class="hero">
      <div class="hero-bg" id="hero-bg" aria-hidden="true"></div>
      <div class="hero-bg-scrim" aria-hidden="true"></div>
      <div class="hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">Recently</span>
          <h1 class="hero-title">${escapeHtml(featured.title)}</h1>
          <button class="btn-primary" id="hero-open">
            <span>preview</span>
            ${icon("chevronRight")}
          </button>
        </div>
      </div>
    </section>

    <section class="gallery">
      <div class="gallery-header">
        <h2 class="gallery-title">Gallery</h2>
      </div>
      <div class="gallery-grid" id="gallery-grid"></div>
    </section>
  `;

  document.getElementById("hero-open").addEventListener(
    "click",
    () => goToSketch(featured.id),
  );

  const heroBg = document.getElementById("hero-bg");
  if (heroBg && featured.code) {
    const heroPreview = document.createElement("p5-preview");
    heroBg.appendChild(heroPreview);
    heroPreview.config = {
      code: featured.code,
      cdnUrls: featured.cdnUrls,
      legacyVersion: featured.legacyVersion,
      preview: true,
    };
  }

  const grid = document.getElementById("gallery-grid");
  sketches.forEach((sketch, index) => {
    const item = document.createElement("div");
    item.className = "grid-item " +
      (index === 0 ? "col-8" : index === 1 ? "col-4" : "col-4");
    const card = document.createElement("sketch-card");
    card.sketch = sketch;
    item.appendChild(card);
    grid.appendChild(item);
  });
}

function renderNotFound() {
  setDocumentMeta("Not found", "Sketch not found.");
  setNavMeta("not found");
  els.main.innerHTML = `
    <div class="section" style="padding-top:48px; padding-bottom:48px;">
      <div class="section-inner">
        <div class="status-box">
          <p style="margin:0 0 12px;">Sketch not found.</p>
          <a class="text-btn" href="#/">${
    icon("arrowLeft")
  } <span>Back to gallery</span></a>
        </div>
      </div>
    </div>
  `;
}

function renderDetail(sketch, index, sketches) {
  const siteTitle = state.config?.site?.title || "skchbk";
  setDocumentMeta(`${sketch.title} | ${siteTitle}`, sketch.description || "");
  setNavMeta(`sketch ${index + 1} / ${sketches.length}`);

  const prev = sketches[index - 1] || null;
  const next = sketches[index + 1] || null;
  const gistLink = sketch.gistUrl
    ? `<a class="detail-link" href="${
      escapeHtml(sketch.gistUrl)
    }" target="_blank" rel="noopener">${
      icon("github")
    } <span>View gist</span></a>`
    : "";

  els.main.innerHTML = `
    <section class="detail">
      <div class="detail-inner">
        <div class="detail-nav">
          <a class="text-btn" href="#/">${
    icon("arrowLeft")
  } <span>Gallery</span></a>
          <div class="detail-nav-row">
            <button class="text-btn" id="prev-sketch" ${
    prev ? "" : "disabled"
  }>${icon("chevronLeft")} <span>Prev</span></button>
            <button class="text-btn" id="next-sketch" ${
    next ? "" : "disabled"
  }><span>Next</span> ${icon("chevronRight")}</button>
          </div>
        </div>

        <div class="detail-main">
          <div class="detail-header">
            <h1 class="detail-title">${escapeHtml(sketch.title)}</h1>
            <div>
              <div class="detail-date">${escapeHtml(sketch.date || "")}</div>
            </div>
          </div>

          <div class="canvas-panel">
            <div class="canvas-frame" id="canvas-frame" tabindex="0" aria-label="Sketch preview">
              <div id="detail-preview-host" style="width:100%;height:100%;"></div>
              <div class="canvas-actions">
                <button class="icon-btn" id="reload-sketch" title="Reload sketch" aria-label="Reload sketch">${
    icon("reload")
  }</button>
                <button class="icon-btn" id="fullscreen-sketch" title="Fullscreen" aria-label="Fullscreen">${
    icon("fullscreen")
  }</button>
              </div>
            </div>
          </div>

          <aside class="detail-side">
            <div class="detail-block">
              <div class="detail-label">Description</div>
              <div class="detail-description md-content">${
    renderMarkdown(sketch.description || "")
  }</div>
            </div>

            <div class="detail-block">
              <div class="detail-links">
                ${gistLink}
                <button class="detail-link" id="copy-detail-link" type="button">${
    icon("copy")
  } <span>Copy link</span></button>
              </div>
            </div>
          </aside>


        </div>
      </div>
    </section>
  `;

  const host = document.getElementById("detail-preview-host");
  const mountPreview = () => {
    if (!host.isConnected) return;
    host.innerHTML = "";
    const preview = document.createElement("p5-preview");
    host.appendChild(preview);
    // Detail view: run continuously (not preview/noLoop mode).
    preview.config = {
      code: sketch.code,
      cdnUrls: sketch.cdnUrls,
      legacyVersion: sketch.legacyVersion,
      preview: false,
    };
  };

  // Defer the live p5 mount so the route transition can paint the detail shell
  // first. Mounting/running a sketch is expensive and should not block navigation.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      mountPreview();
    });
  });

  const frame = document.getElementById("canvas-frame");
  frame.addEventListener(
    "pointerdown",
    () => frame.focus({ preventScroll: true }),
  );
  frame.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      frame.blur();
    }
  });

  // Let the page scroll normally unless the preview is explicitly focused.
  frame.addEventListener("wheel", (e) => {
    const focused = document.activeElement === frame ||
      frame.contains(document.activeElement);
    if (!focused) {
      e.stopImmediatePropagation();
      // Do not preventDefault: allow page scroll.
    }
  }, { capture: true });

  frame.addEventListener("touchmove", (e) => {
    const focused = document.activeElement === frame ||
      frame.contains(document.activeElement);
    if (!focused) {
      e.stopImmediatePropagation();
    }
  }, { capture: true, passive: false });

  const blurIfOutside = (e) => {
    if (!frame.isConnected) return;
    if (frame.contains(e.target)) return;
    if (
      document.activeElement === frame || frame.contains(document.activeElement)
    ) {
      frame.blur();
    }
  };
  document.addEventListener("pointerdown", blurIfOutside, true);

  routeCleanup = () => {
    document.removeEventListener("pointerdown", blurIfOutside, true);
  };

  document.getElementById("reload-sketch").addEventListener("click", () => {
    mountPreview();
    frame.focus({ preventScroll: true });
  });

  document.getElementById("fullscreen-sketch").addEventListener(
    "click",
    async () => {
      const frame = document.getElementById("canvas-frame");
      try {
        if (!document.fullscreenElement) {
          await frame.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (err) {
        console.warn("Fullscreen failed", err);
      }
    },
  );

  document.getElementById("copy-detail-link").addEventListener(
    "click",
    async (e) => {
      const btn = e.currentTarget;
      const url = new URL(location.href);
      url.hash = `#/sketch/${encodeURIComponent(sketch.id)}`;
      try {
        await navigator.clipboard.writeText(url.toString());
        const label = btn.querySelector("span");
        const old = label.textContent;
        label.textContent = "Copied";
        setTimeout(() => {
          label.textContent = old;
        }, 1200);
      } catch {}
    },
  );

  if (prev) {
    document.getElementById("prev-sketch").addEventListener("click", () =>
      goToSketch(prev.id));
  }
  if (next) {
    document.getElementById("next-sketch").addEventListener("click", () =>
      goToSketch(next.id));
  }
}

function sanitizeUrl(url) {
  const raw = String(url || "").trim();
  if (/^(https?:|mailto:)/i.test(raw)) return raw;
  return "#";
}

function renderInlineMarkdown(text) {
  let s = escapeHtml(text);

  // Inline code
  s = s.replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`);

  // Images ![alt](url)
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
    const src = sanitizeUrl(url.replace(/&amp;/g, "&"));
    return `<img src="${escapeHtml(src)}" alt="${alt}" loading="lazy" />`;
  });

  // Links [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const href = sanitizeUrl(url.replace(/&amp;/g, "&"));
    return `<a href="${
      escapeHtml(href)
    }" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold / italic
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  s = s.replace(/_([^_\n]+)_/g, "<em>$1</em>");

  // Bare URLs (that were not already turned into links)
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, (match, prefix, url) => {
    if (prefix.endsWith('="') || prefix.endsWith("='")) return match;
    return `${prefix}<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
  });

  return s;
}

function renderMarkdown(text) {
  const source = String(text || "").replace(/\r\n?/g, "\n").trim();
  if (!source) return '<p class="md-empty">No description</p>';

  // Extract fenced code blocks first.
  const codeBlocks = [];
  const placeholderPrefix = "@@CODEBLOCK_";
  let tmp = source.replace(/```([\w-]*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.push({ lang: lang || "", code: code || "" }) - 1;
    return `${placeholderPrefix}${idx}@@`;
  });

  const lines = tmp.split("\n");
  const out = [];
  let i = 0;

  const flushParagraph = (buf) => {
    if (!buf.length) return;
    out.push(`<p>${buf.map(renderInlineMarkdown).join("<br />")}</p>`);
    buf.length = 0;
  };

  let para = [];

  while (i < lines.length) {
    const line = lines[i];

    const codeMatch = line.match(new RegExp(`^${placeholderPrefix}(\\d+)@@$`));
    if (codeMatch) {
      flushParagraph(para);
      const block = codeBlocks[Number(codeMatch[1])];
      const langClass = block.lang
        ? ` class="language-${escapeHtml(block.lang)}"`
        : "";
      out.push(
        `<pre class="md-code"><code${langClass}>${
          escapeHtml(block.code.replace(/\n$/, ""))
        }</code></pre>`,
      );
      i += 1;
      continue;
    }

    if (!line.trim()) {
      flushParagraph(para);
      i += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushParagraph(para);
      const level = heading[1].length;
      out.push(
        `<h${level}>${renderInlineMarkdown(heading[2].trim())}</h${level}>`,
      );
      i += 1;
      continue;
    }

    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      flushParagraph(para);
      const quoteLines = [];
      while (i < lines.length) {
        const q = lines[i].match(/^>\s?(.*)$/);
        if (!q) break;
        quoteLines.push(q[1]);
        i += 1;
      }
      out.push(
        `<blockquote>${renderMarkdown(quoteLines.join("\n"))}</blockquote>`,
      );
      continue;
    }

    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    if (ul) {
      flushParagraph(para);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*[-*+]\s+(.*)$/);
        if (!m) break;
        items.push(`<li>${renderInlineMarkdown(m[1])}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ol) {
      flushParagraph(para);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*\d+\.\s+(.*)$/);
        if (!m) break;
        items.push(`<li>${renderInlineMarkdown(m[1])}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    para.push(line);
    i += 1;
  }

  flushParagraph(para);
  return out.join("\n");
}

/* --------------------------- Routing --------------------------- */

function parseRoute() {
  const hash = location.hash.replace(/^#/, "") || "/";
  const sketchMatch = hash.match(/^\/sketch\/([^/?#]+)/);
  if (sketchMatch) {
    return { name: "sketch", id: decodeURIComponent(sketchMatch[1]) };
  }
  return { name: "home" };
}

function goHome() {
  location.hash = "#/";
}

function goToSketch(id) {
  location.hash = `#/sketch/${encodeURIComponent(id)}`;
}

let routeCleanup = null;

function renderRoute() {
  if (typeof routeCleanup === "function") {
    try {
      routeCleanup();
    } catch {}
    routeCleanup = null;
  }
  state.route = parseRoute();

  if (state.loading) {
    renderLoading();
    return;
  }
  if (state.error) {
    renderError(state.error);
    return;
  }

  if (state.route.name === "sketch") {
    const index = state.sketches.findIndex((s) => s.id === state.route.id);
    if (index === -1) {
      renderNotFound();
      return;
    }
    renderDetail(state.sketches[index], index, state.sketches);
    window.scrollTo({ top: 0, behavior: "auto" });
    return;
  }

  renderHome(state.sketches);
  window.scrollTo({ top: 0, behavior: "auto" });
}

let pendingRouteRender = 0;
window.addEventListener("hashchange", () => {
  // Yield to the next task so the click interaction can paint before the route swap.
  // The route swap can be expensive (tearing down previews / mounting detail view).
  if (pendingRouteRender) clearTimeout(pendingRouteRender);
  pendingRouteRender = setTimeout(() => {
    pendingRouteRender = 0;
    renderRoute();
  }, 0);
});

/* ---------------------------- Theme ---------------------------- */

function getSavedTheme() {
  return localStorage.getItem("theme") || "system";
}

function isDarkTheme(theme) {
  const prefersDark = window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  return theme === "dark" || (theme === "system" && prefersDark);
}

function applyTheme(theme, { defer = false } = {}) {
  const root = document.documentElement;
  const dark = isDarkTheme(theme);

  const applyRootTheme = () => {
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
  };

  // Update the toggle UI immediately so the pressed button gives instant feedback.
  const toggle = els.themeToggle;
  if (toggle) {
    toggle.dataset.active = theme;
    toggle.querySelectorAll(".theme-btn").forEach((btn) => {
      const isActive = btn.dataset.theme === theme;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  // Toggling `.dark` on <html> forces a full-page style recalc/repaint.
  // Defer it for user-driven clicks so the input handler returns quickly (INP),
  // while keeping the toggle indicator responsive in the current frame.
  if (defer) {
    requestAnimationFrame(applyRootTheme);
  } else {
    applyRootTheme();
  }
}

function setupTheme() {
  let theme = getSavedTheme();
  applyTheme(theme);

  els.themeToggle?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-theme]");
    if (!btn) return;
    const nextTheme = btn.dataset.theme;
    if (!nextTheme || nextTheme === theme) return; // no-op if already selected
    theme = nextTheme;
    localStorage.setItem("theme", theme);
    applyTheme(theme, { defer: true });
  });

  // Follow OS theme changes only when the user selected "system".
  const media = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  if (media) {
    const handler = () => {
      if (getSavedTheme() === "system") applyTheme("system", { defer: true });
    };
    if (media.addEventListener) media.addEventListener("change", handler);
    else if (media.addListener) media.addListener(handler);
  }
}

/* ----------------------------- Boot ---------------------------- */

async function loadConfig() {
  const res = await fetch(CONFIG_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load sitemeta.json (${res.status})`);
  return res.json();
}

function applyConfig(config) {
  state.config = config;
  const site = config?.site || {};
  const title = site.title || "skchbk";
  if (els.brand) els.brand.textContent = title;
  for (const [selector, value] of [
    ['meta[name="keywords"]', site.keywords],
    ['meta[name="author"]', site.author],
    ['meta[name="robots"]', site.robots],
    ['meta[name="theme-color"]', site.themeColor],
    ['meta[property="og:site_name"]', title],
    ['meta[property="og:locale"]', site.locale],
    ['meta[property="og:image:alt"]', site.imageAlt],
    ['meta[name="twitter:site"]', site.twitterHandle],
    ['meta[name="twitter:creator"]', site.twitterHandle],
  ]) setMetaTag(selector, "content", value);
  setDocumentMeta(title, site.description);
  if (els.year) els.year.textContent = String(new Date().getFullYear());
}

async function boot() {
  setupTheme();
  renderLoading();

  try {
    const config = await loadConfig();
    applyConfig(config);
  } catch (err) {
    console.error(err);
    state.loading = false;
    state.error = err.message || String(err);
    renderRoute();
    return;
  }

  try {
    state.sketches = await loadSketches(state.config);
    state.loading = false;
    state.error = null;
  } catch (err) {
    console.error("[skchbk] Failed to load sketches", err);
    state.loading = false;
    state.error = err.message || String(err);
  }

  renderRoute();
}

boot();
