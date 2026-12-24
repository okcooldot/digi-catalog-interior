/* ==========================================================================
   ok cool. demo — Interactive Tablet Digital Showroom (18 Editorial Screens)
   React 18 + HTM (zero build step, 100% local photographic assets)
   ========================================================================== */

(() => {
  const h = htm.bind(React.createElement);
  const { useState, useEffect, useRef } = React;

  const A = window.CATALOG_ASSETS;
  const P = window.CATALOG_PRODUCTS;
  const MAT = window.CATALOG_MATERIALS;
  const COLS = window.CATALOG_COLLECTIONS;
  const VAR = window.CATALOG_VARIANTS;
  const ROOMS = window.CATALOG_ROOMS;
  const LOOKBOOK = window.CATALOG_LOOKBOOK;
  const CONCEPTS = window.CATALOG_CONCEPTS;
  const IMG_PATHS = window.IMG_PATHS;

  const SCREENS = [
    'Cover', 'Index', 'Collections', 'Furniture', 'Lighting', 'Materials',
    'Product Detail', 'Gallery', 'Variants', 'Specifications', 'Lookbook',
    'Rooms', 'Concepts', 'Compare', 'Shortlist', 'Moodboard', 'Search',
    'Presentation'
  ];

  const DARK_SCREENS = new Set([0, 4, 10, 12]);
  const LIGHT_WM_SCREENS = new Set([5, 7, 8, 9, 13, 14, 15, 16, 17]);

  // Contextual product hotspots for Lookbook editorial photography
  const LOOKBOOK_HOTSPOTS = {
    'COL-06': [
      { label: 'Verona Modular Sofa', x: 56, y: 66, key: 'FUR-10', note: 'Styling recommendation' },
      { label: 'Corda Armchair', x: 82, y: 74, key: 'FUR-08', note: 'Similar silhouette' },
      { label: 'Nuvola Cloud Pendant', x: 58, y: 24, key: 'LIG-07', note: 'Styling recommendation' }
    ],
    'INT-15': [
      { label: 'Verona Modular Sofa', x: 64, y: 66, key: 'FUR-10', note: 'Styling recommendation' },
      { label: 'Tondo Centre Table', x: 54, y: 74, key: 'FUR-14', note: 'Similar silhouette' }
    ],
    'COL-12': [
      { label: 'Vela Wing Pendant', x: 66, y: 24, key: 'LIG-15', note: 'Styling recommendation' },
      { label: 'Colonna Round Table', x: 62, y: 66, key: 'COL-11', note: 'Similar material' }
    ],
    'INT-08': [
      { label: 'Quietude Table Lamp', x: 24, y: 58, key: 'LIG-05', note: 'Styling recommendation' },
      { label: 'Brera Low Sofa', x: 52, y: 66, key: 'FUR-16', note: 'Styling recommendation' }
    ],
    'INT-10': [
      { label: 'Lucca Curved Sofa', x: 56, y: 62, key: 'FUR-12', note: 'Styling recommendation' },
      { label: 'Disco Horizon Pendant', x: 76, y: 40, key: 'LIG-12', note: 'Similar finish' }
    ],
    'COL-14': [
      { label: 'Siena Bolster Sofa', x: 52, y: 64, key: 'FUR-01', note: 'Styling recommendation' },
      { label: 'Onda Low Table', x: 54, y: 74, key: 'FUR-07', note: 'Similar material' }
    ]
  };

  const byKey = k => P.find(p => p.key === k);
  const matByKey = k => MAT.find(m => m.key === k);
  const anyImg = k => (byKey(k) || matByKey(k) || { img: IMG_PATHS[k] || '', n: k });
  const fmt = v => '$' + v.toLocaleString();
  const at = (left, top, width, height, extra = {}) => ({
    position: 'absolute', left, top, width, height, ...extra
  });

  function Tile({ x, style, onClick, sub, className = '' }) {
    return h`
      <button class=${'tile ' + className} style=${style} onClick=${onClick}>
        <div class="tile-img">
          <img src=${x.img} alt=${x.n} style=${{ objectPosition: x.pos || 'center' }} draggable="false" />
        </div>
        <div class="tile-meta">
          <span class="tile-name">${x.n}</span>
          <span class="tile-sub">${sub ?? (x.price ? fmt(x.price) : x.cat)}</span>
        </div>
      </button>
    `;
  }

  /* Full-screen interactive zoom & pan lightbox inside the tablet screen */
  function Lightbox({ lb, onClose, onStep, s, tog, open }) {
    const [zoom, setZoom] = useState(false);
    const [origin, setOrigin] = useState('50% 50%');
    const downX = useRef(0);

    useEffect(() => { setZoom(false); setOrigin('50% 50%'); }, [lb.index]);
    useEffect(() => {
      const onKey = e => {
        if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
        if (e.key === 'ArrowRight' && lb.items.length > 1) onStep(1);
        if (e.key === 'ArrowLeft' && lb.items.length > 1) onStep(-1);
      };
      window.addEventListener('keydown', onKey, true);
      return () => window.removeEventListener('keydown', onKey, true);
    }, [lb.index, lb.items.length]);

    const item = lb.items[lb.index];
    if (!item) return null;
    const prod = item.productKey ? byKey(item.productKey) : null;
    const mat = item.matKey ? matByKey(item.matKey) : null;
    const has = (k, v) => s[k].includes(v);

    return h`
      <div class="lb-backdrop" data-noswipe="1">
        <div class="lb-top">
          <div style=${{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span class="eyebrow">${lb.title || 'Gallery View'}</span>
            <span style=${{ fontSize: 11, opacity: 0.6 }}>
              ${String(lb.index + 1).padStart(2, '0')} / ${String(lb.items.length).padStart(2, '0')}
            </span>
          </div>
          <div style=${{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <span style=${{ fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', opacity: 0.6 }}>
              ${zoom ? 'Move to pan · Click to reset' : 'Click photo to zoom'}
            </span>
            <button class="ln soft" onClick=${onClose}>Close ×</button>
          </div>
        </div>

        <div
          class=${'lb-stage ' + (zoom ? 'zoomed' : '')}
          onPointerDown=${e => { downX.current = e.clientX; }}
          onPointerMove=${e => {
            if (!zoom) return;
            const r = e.currentTarget.getBoundingClientRect();
            setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
          }}
          onPointerUp=${e => {
            const dx = e.clientX - downX.current;
            if (!zoom && Math.abs(dx) > 55 && lb.items.length > 1) {
              onStep(dx < 0 ? 1 : -1);
              return;
            }
            const r = e.currentTarget.getBoundingClientRect();
            setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
            setZoom(z => !z);
          }}
        >
          ${lb.items.length > 1 && h`
            <button class="lb-arrow prev" aria-label="Previous image" onClick=${e => { e.stopPropagation(); onStep(-1); }}>‹</button>
          `}
          <img
            key=${item.img}
            src=${item.img}
            alt=${item.label || ''}
            draggable="false"
            style=${{ transform: zoom ? 'scale(2.3)' : 'scale(1)', transformOrigin: origin }}
          />
          ${lb.items.length > 1 && h`
            <button class="lb-arrow next" aria-label="Next image" onClick=${e => { e.stopPropagation(); onStep(1); }}>›</button>
          `}
        </div>

        <div class="lb-bar">
          <div>
            <div class="serif" style=${{ fontSize: 28, lineHeight: 1 }}>${item.label}</div>
            ${item.sub && h`<div style=${{ fontSize: 12, opacity: 0.68, marginTop: 4 }}>${item.sub}</div>`}
          </div>

          <div class="lb-actions">
            ${prod && h`
              <button class="ln soft" onClick=${() => { onClose(); open(prod, 6); }}>Open details <span class="arr" /></button>
              <button class="ln soft" onClick=${() => { onClose(); open(prod, 8); }}>Finishes</button>
              <button class=${'ln soft ' + (has('fav', prod.id) ? 'active' : '')} onClick=${() => tog('fav', prod.id)}>
                ${has('fav', prod.id) ? 'Shortlisted ✓' : 'Shortlist'}
              </button>
              <button class=${'ln soft ' + (has('mood', prod.key) ? 'active' : '')} onClick=${() => tog('mood', prod.key, 6)}>
                ${has('mood', prod.key) ? 'On board ✓' : 'Moodboard'}
              </button>
            `}
            ${mat && h`
              <button class=${'ln soft ' + (has('mood', mat.key) ? 'active' : '')} onClick=${() => tog('mood', mat.key, 6)}>
                ${has('mood', mat.key) ? 'Pinned to board ✓' : 'Pin to moodboard'}
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  /* Reusable editorial hotspot preview panel */
  function HotspotCard({ hs, note, style, dark, s, tog, open, onClose }) {
    if (!hs) return null;
    const has = (k, v) => s[k].includes(v);
    return h`
      <div class=${'hs-card ' + (dark ? 'dark' : '')} style=${style} data-noswipe="1">
        <button
          style=${{ width: '100%', height: 184, overflow: 'hidden', position: 'relative', background: dark ? '#1d1c19' : '#e6e0d5' }}
          onClick=${() => open(hs)}
        >
          <img src=${hs.img} alt=${hs.n} style=${{ objectPosition: hs.pos || 'center' }} />
          ${onClose && h`
            <span
              role="button"
              aria-label="Close preview"
              onClick=${e => { e.stopPropagation(); onClose(); }}
              style=${{ position: 'absolute', right: 8, top: 8, width: 24, height: 24, background: 'rgba(17,16,14,0.7)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}
            >×</span>
          `}
        </button>
        <div style=${{ padding: '14px 16px' }}>
          ${note && h`<div class="hs-tag">${note}</div>`}
          <div class="serif" style=${{ fontSize: 24, lineHeight: 1.05 }}>${hs.n}</div>
          <div style=${{ fontSize: 11.5, opacity: 0.72, marginTop: 4 }}>${hs.mat} · ${fmt(hs.price)}</div>
          <div class="hs-mini-actions">
            <button class="on" style=${{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick=${() => open(hs)}>Details <span class="arr" style=${{ width: 12 }} /></button>
            <button class=${has('fav', hs.id) ? 'on' : ''} onClick=${() => tog('fav', hs.id)}>
              ${has('fav', hs.id) ? 'Saved ✓' : '+ Save'}
            </button>
            <button class=${has('cmp', hs.id) ? 'on' : ''} onClick=${() => tog('cmp', hs.id, 3)}>
              ${has('cmp', hs.id) ? 'Cmp ✓' : '+ Compare'}
            </button>
            <button class=${has('mood', hs.key) ? 'on' : ''} onClick=${() => tog('mood', hs.key, 6)}>
              ${has('mood', hs.key) ? 'Board ✓' : '+ Board'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function Screen({ i, s, set, go, openLightbox }) {
    const p = P[s.pid] || P[0];
    const has = (k, v) => s[k].includes(v);
    const tog = (k, v, max = 99) =>
      set({ [k]: has(k, v) ? s[k].filter(x => x !== v) : [...s[k], v].slice(-max) });
    const open = (x, to = 6) => set({ pid: x.id, v: 0, i: to });

    const [cat, setCat] = useState('All');
    const [storyIdx, setStoryIdx] = useState(0);
    const [roomIdx, setRoomIdx] = useState(0);
    const [conceptIdx, setConceptIdx] = useState(0);
    const [galIdx, setGalIdx] = useState(0);
    const [zoom, setZoom] = useState(null);
    const [hs, setHs] = useState(null);
    const [lbHs, setLbHs] = useState(null);
    const [flt, setFlt] = useState({ q: '', cat: '', mat: '', color: '', max: '' });
    const [dragIdx, setDragIdx] = useState(null);
    const [dropIdx, setDropIdx] = useState(null);
    const [mbExpanded, setMbExpanded] = useState({});
    const [mbPresent, setMbPresent] = useState(false);
    const downX = useRef(0);

    useEffect(() => { setCat('All'); setZoom(null); setGalIdx(0); setLbHs(null); setMbPresent(false); }, [i, s.pid]);

    const variantList = VAR[p.key] || null;
    const activeHeroImg = variantList && variantList[s.v] ? variantList[s.v].img : p.img;
    const galleryViews = variantList
      ? variantList.map(v => ({ img: v.img, label: v.label }))
      : [{ img: p.img, label: p.mat }];

    const ActionBar = () => h`
      <div style=${{ display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'center' }}>
        <button class=${'ln ' + (has('fav', p.id) ? 'active' : '')} onClick=${() => tog('fav', p.id)}>
          ${has('fav', p.id) ? 'Shortlisted ✓' : 'Save to shortlist'}
        </button>
        <button class=${'ln ' + (has('cmp', p.id) ? 'active' : '')} onClick=${() => tog('cmp', p.id, 3)}>
          ${has('cmp', p.id) ? 'Comparing ✓' : 'Compare'}
        </button>
        <button class=${'ln ' + (has('mood', p.key) ? 'active' : '')} onClick=${() => tog('mood', p.key, 6)}>
          ${has('mood', p.key) ? 'On moodboard ✓' : 'Add to moodboard'}
        </button>
      </div>
    `;

    const CategorySpread = (cats, titleText, subtitle, isDark = false) => {
      const all = P.filter(x => cats.includes(x.cat));
      const list = all.filter(x => cat === 'All' || x.cat === cat);
      const featured = list[0] || all[0];
      const rest = list.slice(1);
      return h`
        <div class=${isDark ? 'pg dark' : 'pg'}>
          <button class="cat-hero reveal" style=${at(0, 54, 500, 780)} onClick=${() => open(featured)}>
            <img src=${featured.img} alt=${featured.n} style=${{ objectPosition: featured.pos || 'center' }} />
            <div style=${{ position: 'absolute', left: 34, right: 34, bottom: 44, zIndex: 2 }}>
              <div class="eyebrow" style=${{ marginBottom: 8 }}>Featured · ${featured.cat}</div>
              <h2 style=${{ fontSize: 48, lineHeight: 0.96 }}>${featured.n}</h2>
              <div style=${{ marginTop: 10, fontSize: 12, opacity: 0.82 }}>${featured.mat} · ${fmt(featured.price)}</div>
            </div>
          </button>

          <div style=${at(544, 88, 616, null)} class="fade-up">
            <div class="eyebrow" style=${{ marginBottom: 10 }}>${isDark ? 'Chapter 05 · Illumination' : 'Chapter 04 · Objects'}</div>
            <h1 style=${{ fontSize: 108, lineHeight: 0.86 }}>${titleText}</h1>
            <p class="muted" style=${{ marginTop: 14, maxWidth: 440, fontSize: 13.5 }}>${subtitle}</p>
          </div>

          <div style=${at(544, 278, 616, null, { display: 'flex', flexWrap: 'wrap', gap: '8px 22px', borderBottom: `1px solid ${isDark ? 'rgba(241,237,229,0.14)' : 'rgba(30,29,27,0.12)'}`, paddingBottom: 10 })}>
            ${['All', ...cats].map(c => h`
              <button
                key=${c}
                onClick=${() => setCat(c)}
                style=${{
                  fontSize: 11,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  opacity: cat === c ? 1 : 0.5,
                  color: cat === c ? '#b08f5c' : 'inherit',
                  borderBottom: cat === c ? '1px solid #b08f5c' : '1px solid transparent',
                  paddingBottom: 3,
                  transition: 'all .25s ease'
                }}
              >${c}</button>
            `)}
          </div>

          <div class="cat-rail" style=${at(544, 342, 650, 440)} data-noswipe="1">
            ${rest.map((x, idx) => h`
              <${Tile}
                key=${x.id}
                x=${x}
                className="fade-up"
                style=${{
                  flex: `0 0 ${idx % 3 === 0 ? 276 : 214}px`,
                  height: idx % 2 === 0 ? 416 : 344,
                  marginTop: idx % 2 === 0 ? 0 : 52,
                  animationDelay: `${Math.min(idx * 0.05, 0.3)}s`
                }}
                onClick=${() => open(x)}
              />
            `)}
          </div>
        </div>
      `;
    };

    switch (i) {
      /* 01 — COVER */
      case 0:
        return h`
          <div class="pg dark">
            <img class="abs kb" src=${A.cover} alt="Architectural living pavilion" style=${{ inset: 0, objectPosition: 'center 52%' }} />
            <div class="cover-scrim" />

            <div class="abs fade-up" style=${at(54, 42, 460, null, { display: 'flex', alignItems: 'center', gap: 12 })}>
              <span style=${{ fontSize: 13, fontWeight: 500, letterSpacing: '0.1em' }}>ok cool. demo</span>
              <span style=${{ width: 28, height: 1, background: 'rgba(176,143,92,0.8)' }} />
              <span class="eyebrow">Edition 2025</span>
            </div>

            <div class="abs fade-up" style=${at(840, 42, 300, null, { textAlign: 'right', fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', opacity: 0.78 })}>
              Interactive Showroom · 01 / 18
            </div>

            <div class="abs fade-up d1" style=${at(48, 392, 1080)}>
              <div class="eyebrow" style=${{ marginBottom: 16 }}>Architectural Furniture · Lighting · Surfaces</div>
              <h1 style=${{ fontSize: 168, lineHeight: 0.81, letterSpacing: '-0.03em' }}>
                THE<br />COLLECTION
              </h1>
            </div>

            <div class="abs fade-up d2" style=${at(54, 720, 480)}>
              <p class="serif" style=${{ fontSize: 28, fontStyle: 'italic', color: 'rgba(241,237,229,0.9)' }}>
                Objects. Spaces. Quiet Atmosphere.
              </p>
            </div>

            <div class="abs fade-up d3" style=${at(892, 712, 248, 52)}>
              <button class="cover-cta" onClick=${() => go(1)}>
                <span>Explore Collection</span>
                <span class="arr" />
              </button>
            </div>
          </div>
        `;

      /* 02 — INDEX */
      case 1:
        return h`
          <div class="pg">
            ${[
              ['Furniture', A.ixFurniture, 3, 'Sofas, chairs & architectural tables', '01', 0, 54, 514, 780, 'center 55%'],
              ['Lighting', A.ixLighting, 4, 'Pendant, suspension, floor & table', '02', 516, 54, 678, 452, 'center 45%'],
              ['Materials', A.ixMaterials, 5, 'Stone, timber, bouclé & saddle hide', '03', 516, 508, 298, 326, 'center'],
              ['Spaces', A.ixSpaces, 11, 'Six rooms with interactive hotspots', '04', 816, 508, 378, 326, 'center 55%']
            ].map(([title, img, to, sub, num, left, top, w, he, pos], idx) => h`
              <button
                key=${title}
                class="ix-tile reveal"
                style=${at(left, top, w, he, { animationDelay: `${idx * 0.06}s` })}
                onClick=${() => go(to)}
              >
                <img src=${img} alt=${title} style=${{ objectPosition: pos }} />
                <div class="ix-copy">
                  <div class="eyebrow" style=${{ marginBottom: 6 }}>Section ${num}</div>
                  <h2 style=${{ fontSize: w < 380 ? 44 : 62 }}>${title}</h2>
                  <p style=${{ marginTop: 8, fontSize: 12, opacity: 0.84 }}>${sub}</p>
                </div>
              </button>
            `)}

            <div class="ix-rail fade-up d2">
              ${[2, 10, 12, 15].map(k => h`
                <button key=${k} onClick=${() => go(k)}><span>${SCREENS[k]}</span><span class="arr" style=${{ width: 14 }} /></button>
              `)}
            </div>
          </div>
        `;

      /* 03 — COLLECTIONS */
      case 2:
        return h`
          <div class="pg dark">
            <div style=${at(0, 54, 1194, 780, { display: 'flex' })}>
              ${COLS.map((c, idx) => {
                const count = P.filter(x => x.col === c.n).length;
                return h`
                  <button
                    key=${c.n}
                    class="col-panel reveal"
                    style=${{ animationDelay: `${idx * 0.07}s` }}
                    onClick=${() => set({ col: c.n, i: 16 })}
                  >
                    <img src=${c.img} alt=${c.n} />
                    <div class="abs" style=${{ left: 30, top: 28, zIndex: 2, fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', opacity: 0.75 }}>
                      0${idx + 1} · ${c.edition}
                    </div>
                    <div class="col-copy">
                      <h2 style=${{ fontSize: 48, lineHeight: 0.94 }}>${c.n}</h2>
                      <p style=${{ marginTop: 12, fontSize: 12.5, opacity: 0.85, maxWidth: 260 }}>${c.desc}</p>
                      <div class="eyebrow" style=${{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 10 }}>${count} curated pieces <span class="arr" /></div>
                    </div>
                  </button>
                `;
              })}
            </div>
          </div>
        `;

      /* 04 — FURNITURE */
      case 3:
        return CategorySpread(
          ['Sofas', 'Lounge chairs', 'Dining chairs', 'Tables'],
          'Furniture',
          'Generous silhouettes in Belgian bouclé, smoked American walnut, and honed Italian stone.',
          false
        );

      /* 05 — LIGHTING */
      case 4:
        return CategorySpread(
          ['Pendant', 'Chandelier', 'Floor', 'Table'],
          'Lighting',
          'Sculptural pendants, linear blades, and monolithic lamps tuned for quiet atmospheric warmth.',
          true
        );

      /* 06 — MATERIALS */
      case 5:
        return h`
          <div class="pg">
            <div style=${at(38, 90, 310)} class="fade-up">
              <div class="eyebrow" style=${{ marginBottom: 12 }}>Chapter 06 · Library</div>
              <h2 style=${{ fontSize: 66 }}>Material<br />Archive</h2>
              <p class="muted" style=${{ marginTop: 16, fontSize: 13 }}>
                Click any texture to inspect it enlarged, or tap the pin button to add it directly to your moodboard.
              </p>
              <div style=${{ marginTop: 28 }}>
                <button class="ln" onClick=${() => go(15)}>View moodboard (${s.mood.length}/6) <span class="arr" /></button>
              </div>
            </div>

            <div style=${at(382, 86, 774, 686, { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridTemplateRows: '1fr 1fr', gap: 22 })}>
              ${MAT.map((m, k) => {
                const pinned = has('mood', m.key);
                return h`
                  <div
                    key=${m.key}
                    class="tile fade-up"
                    style=${{
                      marginTop: k % 2 === 1 ? 26 : 0,
                      gridColumn: k === 6 ? 'span 2' : 'span 1',
                      animationDelay: `${k * 0.04}s`,
                      cursor: 'pointer'
                    }}
                    onClick=${() => openLightbox({
                      title: 'Material Library',
                      items: MAT.map(x => ({ img: x.img, label: x.n, sub: `${x.cat} · ${x.tone} — ${x.sub}`, matKey: x.key })),
                      index: k
                    })}
                  >
                    <div class="tile-img">
                      <img src=${m.img} alt=${m.n} />
                      <span class="mat-zoom-pill" style=${{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>Inspect <span class="arr diag" style=${{ width: 8, height: 8 }} /></span>
                      <button
                        aria-label=${pinned ? 'Remove from moodboard' : 'Pin to moodboard'}
                        onClick=${e => { e.stopPropagation(); tog('mood', m.key, 6); }}
                        style=${{
                          position: 'absolute', right: 10, top: 10,
                          background: pinned ? '#b08f5c' : 'rgba(17,16,14,0.68)',
                          color: '#fff', fontSize: 10, letterSpacing: '0.14em',
                          padding: '4px 8px', textTransform: 'uppercase',
                          transition: 'background .2s ease'
                        }}
                      >
                        ${pinned ? 'Pinned ✓' : '+ Pin'}
                      </button>
                    </div>
                    <div class="tile-meta">
                      <span class="tile-name">${m.n}</span>
                      <span class="tile-sub">${m.cat}</span>
                    </div>
                    <div style=${{ fontSize: 11, color: '#656058', marginTop: 2 }}>${m.sub}</div>
                  </div>
                `;
              })}
            </div>
          </div>
        `;

      /* 07 — PRODUCT DETAIL */
      case 6:
        return h`
          <div class="pg">
            <button
              class="abs reveal img-clickable"
              style=${at(0, 54, 716, 780, { background: '#e6e0d5', overflow: 'hidden' })}
              onClick=${() => openLightbox({
                title: p.col,
                items: galleryViews.map(v => ({ img: v.img, label: p.n, sub: `${v.label} · ${p.dim} cm · ${fmt(p.price)}`, productKey: p.key })),
                index: Math.min(s.v, galleryViews.length - 1)
              })}
              aria-label="Inspect full photograph"
            >
              <img src=${activeHeroImg} alt=${p.n} style=${{ objectPosition: p.pos || 'center', transition: 'transform .8s cubic-bezier(.22,.68,.2,1)' }} />
              <div style=${{ position: 'absolute', left: 28, bottom: 38, background: 'rgba(17,16,14,0.62)', color: '#fff', padding: '6px 12px', fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', backdropFilter: 'blur(6px)' }}>
                Click to zoom & inspect <span class="arr diag" style=${{ width: 8, height: 8, marginLeft: 6 }} />
              </div>
            </button>

            <div class="dark abs" style=${at(716, 54, 478, 780)} />
            <div class="abs dark fade-up d1" style=${at(762, 86, 386)}>
              <div class="eyebrow">${p.col} · ${p.code}</div>
              <h2 style=${{ fontSize: 62, margin: '10px 0 16px', lineHeight: 0.94 }}>${p.n}</h2>
              <p class="muted" style=${{ fontSize: 13.5, lineHeight: 1.58, marginBottom: 22 }}>${p.desc}</p>

              ${variantList && h`
                <div style=${{ marginBottom: 20 }}>
                  <div class="row-label" style=${{ marginBottom: 10 }}>Finish — ${variantList[s.v]?.label || variantList[0].label}</div>
                  <div style=${{ display: 'flex', gap: 12 }}>
                    ${variantList.map((v, idx) => h`
                      <button
                        key=${v.key}
                        class=${'sw ' + (idx === s.v ? 'on' : '')}
                        style=${{ background: v.hex, width: 26, height: 26, borderColor: 'rgba(241,237,229,0.4)', outlineColor: idx === s.v ? '#f1ede5' : 'transparent' }}
                        aria-label=${v.label}
                        onClick=${() => set({ v: idx })}
                      />
                    `)}
                  </div>
                </div>
              `}

              <div class="row"><span class="row-label">Dimensions</span><span>${p.dim} cm</span></div>
              <div class="row"><span class="row-label">Material</span><span>${p.mat}</span></div>
              <div class="row"><span class="row-label">Finish</span><span>${variantList && variantList[s.v] ? variantList[s.v].label : p.color}</span></div>
              <div class="row"><span class="row-label">Indicative price</span><span class="serif" style=${{ fontSize: 22 }}>${fmt(p.price)}</span></div>

              <div style=${{ margin: '24px 0 22px' }}><${ActionBar} /></div>

              <div style=${{ display: 'flex', gap: 22, paddingTop: 16, borderTop: '1px solid rgba(241,237,229,0.14)' }}>
                <button class="ln soft" onClick=${() => go(7)}>Open gallery</button>
                <button class="ln soft" onClick=${() => go(8)}>Finishes</button>
                <button class="ln soft" onClick=${() => go(9)}>Specifications</button>
              </div>
            </div>
          </div>
        `;

      /* 08 — GALLERY */
      case 7: {
        const k = galIdx % galleryViews.length;
        const view = galleryViews[k];
        const peerList = P.filter(x => x.isLight === p.isLight);
        return h`
          <div class="pg white" data-noswipe="1">
            <div
              class="abs"
              style=${at(38, 72, 1118, 616, { overflow: 'hidden', background: '#ece8e0', cursor: zoom ? 'zoom-out' : 'zoom-in', touchAction: 'none' })}
              onPointerDown=${e => (downX.current = e.clientX)}
              onPointerMove=${e => {
                if (!zoom) return;
                const r = e.currentTarget.getBoundingClientRect();
                setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
              }}
              onPointerUp=${e => {
                const dx = e.clientX - downX.current;
                if (!zoom && Math.abs(dx) > 55) {
                  if (galleryViews.length > 1) {
                    setGalIdx((k + (dx < 0 ? 1 : -1) + galleryViews.length) % galleryViews.length);
                    setZoom(null);
                  } else {
                    const nextIdx = (p.id + (dx < 0 ? 1 : P.length - 1)) % P.length;
                    open(P[nextIdx], 7);
                  }
                } else {
                  const r = e.currentTarget.getBoundingClientRect();
                  setZoom(zoom ? null : `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
                }
              }}
            >
              <img
                key=${view.img}
                src=${view.img}
                alt=${p.n}
                draggable="false"
                style=${{
                  objectFit: 'contain',
                  background: '#ece8e0',
                  transform: zoom ? 'scale(2.35)' : 'scale(1)',
                  transformOrigin: zoom || 'center',
                  transition: 'transform 0.4s cubic-bezier(.22,.68,.2,1)'
                }}
              />
              <div style=${{ position: 'absolute', left: 18, top: 18, background: 'rgba(243,239,231,0.9)', padding: '5px 10px', fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
                ${p.n} — ${view.label} · ${zoom ? 'Move to pan · Click to reset' : 'Click to zoom · Swipe to browse'}
              </div>
            </div>

            <div style=${at(38, 704, 1118, 78, { display: 'flex', gap: 10, overflowX: 'auto' })} data-noswipe="1">
              ${peerList.map(x => h`
                <button
                  key=${x.id}
                  style=${{
                    flex: '0 0 84px',
                    height: 68,
                    overflow: 'hidden',
                    borderBottom: x.id === p.id ? '2px solid #b08f5c' : '2px solid transparent',
                    opacity: x.id === p.id ? 1 : 0.65,
                    transition: 'opacity .25s ease'
                  }}
                  onClick=${() => { setZoom(null); setGalIdx(0); open(x, 7); }}
                >
                  <img src=${x.img} alt=${x.n} />
                </button>
              `)}
            </div>
          </div>
        `;
      }

      /* 09 — VARIANTS */
      case 8: {
        const q = VAR[p.key] ? p : byKey('FUR-00');
        const vs = VAR[q.key];
        const v = vs[s.v] || vs[0];
        return h`
          <div class="pg">
            <button
              class="abs reveal img-clickable"
              style=${at(430, 78, 726, 686, { background: '#e6e0d5', overflow: 'hidden' })}
              onClick=${() => openLightbox({
                title: q.n + ' · Finishes',
                items: vs.map(item => ({ img: item.img, label: q.n, sub: `Finish: ${item.label} · ${q.dim} cm`, productKey: q.key })),
                index: Math.min(s.v, vs.length - 1)
              })}
            >
              <img key=${v.img} src=${v.img} alt=${q.n + ' ' + v.label} class="fade-up" />
              <div style=${{ position: 'absolute', left: 26, bottom: 26, background: 'rgba(17,16,14,0.68)', color: '#fff', padding: '7px 14px', fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
                ${v.label} · Click to inspect <span class="arr diag" style=${{ width: 8, height: 8, marginLeft: 6 }} />
              </div>
            </button>

            <div class="abs fade-up" style=${at(38, 86, 344)}>
              <div class="eyebrow" style=${{ marginBottom: 10 }}>Chapter 09 · Finishes</div>
              <h2 style=${{ fontSize: 58 }}>${q.n}</h2>
              <p class="muted" style=${{ marginTop: 12 }}>Photographed finish variations across timber, bouclé, bronze, and stone.</p>

              <div style=${{ display: 'flex', gap: 16, marginTop: 34 }}>
                ${vs.map((item, idx) => h`
                  <button
                    key=${item.key}
                    class=${'sw ' + (idx === s.v || (!vs[s.v] && idx === 0) ? 'on' : '')}
                    style=${{ background: item.hex }}
                    aria-label=${item.label}
                    onClick=${() => set({ pid: q.id, v: idx })}
                  />
                `)}
              </div>
              <h3 style=${{ fontSize: 28, marginTop: 18 }}>${v.label}</h3>

              <div style=${{ marginTop: 48 }}>
                <div class="eyebrow" style=${{ marginBottom: 12 }}>Pieces with finishes</div>
                ${Object.keys(VAR).map(k => {
                  const item = byKey(k);
                  return h`
                    <button
                      key=${k}
                      class="row"
                      style=${{ opacity: item.id === q.id ? 1 : 0.62, padding: '9px 0' }}
                      onClick=${() => set({ pid: item.id, v: 0 })}
                    >
                      <span>${item.n}</span>
                      <span class="row-label">${VAR[k].length} options</span>
                    </button>
                  `;
                })}
              </div>
            </div>
          </div>
        `;
      }

      /* 10 — SPECIFICATIONS */
      case 9:
        return h`
          <div class="pg white">
            <div class="abs fade-up" style=${at(38, 82, 420)}>
              <div class="eyebrow" style=${{ marginBottom: 10 }}>Technical Sheet · ${p.code}</div>
              <h2 style=${{ fontSize: 64 }}>Specification</h2>
              <p class="muted" style=${{ marginTop: 8 }}>${p.n} — ${p.col}</p>
            </div>

            <button
              class="abs reveal img-clickable"
              style=${at(38, 258, 434, 494, { background: '#e6e0d5', overflow: 'hidden' })}
              onClick=${() => openLightbox({
                title: 'Specification · ' + p.code,
                items: [{ img: p.img, label: p.n, sub: `${p.mat} · ${p.dim} cm`, productKey: p.key }],
                index: 0
              })}
            >
              <img src=${p.img} alt=${p.n} style=${{ objectPosition: p.pos || 'center' }} />
            </button>

            <div class="abs fade-up d1" style=${at(532, 92, 624)}>
              ${[
                ['Product code', p.code],
                ['Category', p.cat],
                ['Collection', p.col],
                ['Dimensions (W × D × H)', p.dim + ' cm'],
                ['Primary material', p.mat],
                ['Standard tone', p.color],
                ['Installation', p.isLight ? 'Fixed or plug-in by a licensed electrician' : 'Delivered assembled and levelled on site'],
                ['Electrical', p.isLight ? '220–240 V · Integrated warm LED 2700K · Dimmable' : 'Not applicable'],
                ['Care & maintenance', 'Wipe with dry soft cloth; avoid abrasive solvents'],
                ['Indicative lead time', '8 to 10 weeks made to order']
              ].map(([a, b]) => h`
                <div key=${a} class="row" style=${{ padding: '14px 0' }}>
                  <span class="row-label">${a}</span>
                  <span style=${{ textAlign: 'right', maxWidth: 340 }}>${b}</span>
                </div>
              `)}

              <p class="serif" style=${{ fontSize: 22, fontStyle: 'italic', marginTop: 22, color: '#656058' }}>
                Demonstration data — not for commercial specification or ordering.
              </p>
            </div>
          </div>
        `;

      /* 11 — LOOKBOOK */
      case 10: {
        const story = LOOKBOOK[storyIdx % LOOKBOOK.length];
        const spots = LOOKBOOK_HOTSPOTS[story.key] || [];
        return h`
          <div class="pg dark" data-noswipe="1">
            <img
              key=${story.img}
              class="abs kb"
              src=${story.img}
              alt=${story.title}
              style=${at(0, 54, 1194, 780)}
            />
            <div class="abs" style=${{ inset: '54px 0 0', background: 'linear-gradient(90deg, rgba(14,13,12,0.8) 0%, rgba(14,13,12,0.22) 48%, rgba(14,13,12,0.12) 100%)', pointerEvents: 'none' }} />

            ${spots.map(q => h`
              <button
                key=${q.label}
                class=${'hot ' + (lbHs && lbHs.key === q.key ? 'on' : '')}
                style=${{ left: q.x + '%', top: q.y + '%' }}
                aria-label=${q.label}
                onClick=${() => setLbHs({ ...byKey(q.key), _note: q.note })}
              >+</button>
            `)}

            <div class="abs fade-up" style=${at(52, 316, 480)}>
              <div class="eyebrow" style=${{ marginBottom: 14 }}>Lookbook Story · 0${(storyIdx % LOOKBOOK.length) + 1} / 0${LOOKBOOK.length}</div>
              <h2 style=${{ fontSize: 76, lineHeight: 0.92 }}>${story.title}</h2>
              <p style=${{ marginTop: 16, fontSize: 14, maxWidth: 380, color: 'rgba(241,237,229,0.86)' }}>${story.caption}</p>
              <div style=${{ display: 'flex', gap: 22, marginTop: 32, flexWrap: 'wrap' }}>
                <button class="ln soft" onClick=${() => { setLbHs(null); setStoryIdx((storyIdx + LOOKBOOK.length - 1) % LOOKBOOK.length); }}><span class="arr left" /> Prev</button>
                <button class="ln soft" onClick=${() => { setLbHs(null); setStoryIdx((storyIdx + 1) % LOOKBOOK.length); }}>Next story <span class="arr" /></button>
                <button class="ln soft" onClick=${() => openLightbox({
                  title: 'Lookbook',
                  items: LOOKBOOK.map(l => ({ img: l.img, label: l.title, sub: l.caption })),
                  index: storyIdx % LOOKBOOK.length
                })}>Inspect <span class="arr diag" style=${{ width: 8, height: 8 }} /></button>
              </div>
            </div>

            ${lbHs && h`
              <${HotspotCard}
                hs=${lbHs}
                note=${lbHs._note}
                dark=${true}
                style=${at(864, 96, 286)}
                s=${s}
                tog=${tog}
                open=${open}
                onClose=${() => setLbHs(null)}
              />
            `}

            <div class="abs" style=${at(52, 706, 620, 62, { display: 'flex', gap: 8 })} data-noswipe="1">
              ${LOOKBOOK.map((l, idx) => h`
                <button
                  key=${l.key}
                  style=${{
                    width: 82, height: 54, overflow: 'hidden',
                    border: idx === storyIdx % LOOKBOOK.length ? '1px solid #b08f5c' : '1px solid rgba(255,255,255,0.2)',
                    opacity: idx === storyIdx % LOOKBOOK.length ? 1 : 0.55
                  }}
                  onClick=${() => { setLbHs(null); setStoryIdx(idx); }}
                >
                  <img src=${l.img} alt=${l.title} />
                </button>
              `)}
            </div>
          </div>
        `;
      }

      /* 12 — ROOMS */
      case 11: {
        const room = ROOMS[roomIdx];
        return h`
          <div class="pg">
            <div class="abs fade-up" style=${at(38, 78, 286)}>
              <div class="eyebrow" style=${{ marginBottom: 10 }}>Chapter 12 · Spaces</div>
              <h2 style=${{ fontSize: 56 }}>Rooms</h2>
              <div style=${{ marginTop: 16, display: 'flex', flexDirection: 'column' }}>
                ${ROOMS.map((r, idx) => h`
                  <button
                    key=${r.n}
                    class=${'room-link ' + (idx === roomIdx ? 'active' : '')}
                    onClick=${() => { setRoomIdx(idx); setHs(null); }}
                  >
                    <span><span class="num">${String(idx + 1).padStart(2, '0')}</span>${r.n}</span>
                    <span class="arr" style=${{ width: 12, opacity: idx === roomIdx ? 1 : 0.4 }} />
                  </button>
                `)}
              </div>
            </div>

            <div class="abs reveal" style=${at(348, 72, 808, 696, { background: '#e6e0d5', overflow: 'hidden' })}>
              <img
                key=${room.img}
                src=${room.img}
                alt=${room.n}
                class="img-clickable"
                onClick=${() => openLightbox({
                  title: 'Rooms · ' + room.n,
                  items: ROOMS.map(r => ({ img: r.img, label: r.n, sub: r.desc })),
                  index: roomIdx
                })}
              />
              ${room.hotspots.map(q => h`
                <button
                  key=${q.label}
                  class=${'hot ' + (hs && hs.key === q.key ? 'on' : '')}
                  style=${{ left: q.x + '%', top: q.y + '%' }}
                  aria-label=${q.label}
                  onClick=${e => { e.stopPropagation(); setHs({ ...byKey(q.key), _note: 'Featured in ' + room.n }); }}
                >+</button>
              `)}
              <div style=${{ position: 'absolute', left: 22, bottom: 22, background: 'rgba(17,16,14,0.68)', color: '#fff', padding: '7px 14px', fontSize: 11, maxWidth: 460, backdropFilter: 'blur(6px)', pointerEvents: 'none' }}>
                ${room.desc}
              </div>
            </div>

            ${hs
              ? h`<${HotspotCard}
                    hs=${hs}
                    note=${hs._note}
                    style=${at(38, 398, 286)}
                    s=${s}
                    tog=${tog}
                    open=${open}
                    onClose=${() => setHs(null)}
                  />`
              : h`<div class="abs muted" style=${at(38, 424, 260)}>
                  <p class="serif" style=${{ fontSize: 24, fontStyle: 'italic', lineHeight: 1.25 }}>Tap a pulsing marker inside the room to explore the piece, save it, or add to compare.</p>
                </div>`
            }
          </div>
        `;
      }

      /* 13 — CONCEPTS */
      case 12: {
        const c = CONCEPTS[conceptIdx];
        const cItems = c.items.map(byKey);
        const cMat = matByKey(c.mat);
        const saveAllConcept = () => {
          const merged = [...new Set([...s.fav, ...cItems.map(x => x.id)])];
          set({ fav: merged });
        };
        return h`
          <div class="pg dark">
            <img
              key=${c.img}
              src=${c.img}
              alt=${c.n}
              class="abs reveal img-clickable"
              style=${at(38, 76, 488, 694)}
              onClick=${() => openLightbox({
                title: 'Concept · ' + c.n,
                items: [{ img: c.img, label: c.n, sub: c.desc }, ...cItems.map(x => ({ img: x.img, label: x.n, sub: `${x.mat} · ${fmt(x.price)}`, productKey: x.key })), { img: cMat.img, label: cMat.n, sub: cMat.sub, matKey: cMat.key }],
                index: 0
              })}
            />

            <div class="abs fade-up" style=${at(560, 82, 596)}>
              <div class="eyebrow" style=${{ marginBottom: 8 }}>Chapter 13 · Spatial Studies</div>
              <h2 style=${{ fontSize: 64 }}>${c.n}</h2>
              <p class="muted" style=${{ marginTop: 8, maxWidth: 480 }}>${c.desc}</p>
              <div style=${{ display: 'flex', gap: 22, marginTop: 18 }}>
                ${CONCEPTS.map((x, idx) => h`
                  <button
                    key=${x.n}
                    class=${'ln soft ' + (idx === conceptIdx ? 'active' : '')}
                    style=${{ opacity: idx === conceptIdx ? 1 : 0.55 }}
                    onClick=${() => setConceptIdx(idx)}
                  >${x.n}</button>
                `)}
              </div>
            </div>

            <${Tile} x=${cItems[0]} style=${at(560, 264, 358, 304)} onClick=${() => open(cItems[0])} />
            <${Tile} x=${cItems[1]} style=${at(940, 264, 216, 226)} onClick=${() => open(cItems[1])} />
            <${Tile} x=${cItems[2]} style=${at(940, 514, 216, 226)} onClick=${() => open(cItems[2])} />

            <button
              class="abs img-clickable"
              style=${at(560, 592, 244, 178, { overflow: 'hidden' })}
              onClick=${() => openLightbox({
                title: 'Concept Material',
                items: [{ img: cMat.img, label: cMat.n, sub: `${cMat.cat} · ${cMat.tone} — ${cMat.sub}`, matKey: cMat.key }],
                index: 0
              })}
            >
              <img src=${cMat.img} alt=${cMat.n} />
              <div style=${{ position: 'absolute', left: 10, bottom: 10, background: 'rgba(17,16,14,0.72)', padding: '3px 8px', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                ${cMat.n}
              </div>
            </button>

            <div class="abs" style=${at(824, 718, 340, null, { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 })}>
              <button class="ln soft" onClick=${saveAllConcept}>+ Shortlist concept pieces</button>
              <button class="ln soft" onClick=${() => set({ mood: [c.key, ...c.items, c.mat].slice(0, 6), i: 15 })}>Open as moodboard <span class="arr" /></button>
            </div>
          </div>
        `;
      }

      /* 14 — COMPARE */
      case 13:
        return h`
          <div class="pg">
            <div class="abs fade-up" style=${at(38, 86, 232)}>
              <div class="eyebrow" style=${{ marginBottom: 10 }}>Chapter 14 · Matrix</div>
              <h2 style=${{ fontSize: 56 }}>Side by<br />side</h2>
              <p class="muted" style=${{ marginTop: 14 }}>Add, replace, or remove up to three pieces dynamically.</p>
              <div style=${{ marginTop: 28 }}>
                <button class="ln" onClick=${() => go(16)}>Browse index <span class="arr" /></button>
              </div>
            </div>

            ${[0, 1, 2].map(slotIdx => {
              const id = s.cmp[slotIdx];
              if (id === undefined) {
                return h`
                  <div key=${'empty-' + slotIdx} class="abs" style=${at(296 + slotIdx * 296, 86, 270)}>
                    <div class="cmp-empty">
                      <span class="eyebrow">Slot 0${slotIdx + 1}</span>
                      <select
                        class="select-ln"
                        style=${{ width: 210, textAlign: 'center' }}
                        aria-label="Add piece to compare"
                        value=""
                        onChange=${e => {
                          const nid = +e.target.value;
                          if (!Number.isNaN(nid) && !s.cmp.includes(nid)) {
                            set({ cmp: [...s.cmp, nid].slice(0, 3) });
                          }
                        }}
                      >
                        <option value="">+ Add piece…</option>
                        ${P.filter(x => !s.cmp.includes(x.id)).map(x => h`
                          <option key=${x.id} value=${x.id}>${x.n} (${fmt(x.price)})</option>
                        `)}
                      </select>
                    </div>
                  </div>
                `;
              }
              const x = P[id];
              return h`
                <div key=${id} class="abs fade-up" style=${at(296 + slotIdx * 296, 86, 270, null, { animationDelay: `${slotIdx * 0.05}s` })}>
                  <button class="img-clickable" style=${{ width: '100%', height: 320, background: '#e6e0d5', overflow: 'hidden' }} onClick=${() => open(x)}>
                    <img src=${x.img} alt=${x.n} style=${{ objectPosition: x.pos || 'center' }} />
                  </button>
                  <h3 style=${{ fontSize: 26, margin: '12px 0 8px' }}>${x.n}</h3>
                  ${[
                    ['Material', x.mat],
                    ['Dimensions', x.dim + ' cm'],
                    ['Tone', x.color],
                    ['Collection', x.col],
                    ['Indicative', fmt(x.price)]
                  ].map(([lbl, val]) => h`
                    <div key=${lbl} class="row" style=${{ padding: '8px 0' }}>
                      <span class="row-label">${lbl}</span>
                      <span style=${{ textAlign: 'right', fontSize: 12 }}>${val}</span>
                    </div>
                  `)}
                  <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 10 }}>
                    <select
                      class="select-ln"
                      style=${{ fontSize: 11, flex: 1 }}
                      aria-label="Replace piece"
                      value=${id}
                      onChange=${e => {
                        const nid = +e.target.value;
                        const next = [...s.cmp];
                        next[slotIdx] = nid;
                        set({ cmp: [...new Set(next)] });
                      }}
                    >
                      ${P.map(opt => h`<option key=${opt.id} value=${opt.id}>${opt.n}</option>`)}
                    </select>
                    <button class="ln" style=${{ opacity: 0.72, flexShrink: 0 }} onClick=${() => tog('cmp', id)}>Remove</button>
                  </div>
                </div>
              `;
            })}
          </div>
        `;

      /* 15 — SHORTLIST */
      case 14: {
        const total = s.fav.reduce((acc, id) => acc + P[id].price, 0);
        return h`
          <div class="pg">
            <div class="abs fade-up" style=${at(38, 86, 290)}>
              <div class="eyebrow" style=${{ marginBottom: 10 }}>Chapter 15 · Selection</div>
              <h2 style=${{ fontSize: 58 }}>Client<br />Shortlist</h2>

              <div style=${{ marginTop: 32 }}>
                <div class="row-label" style=${{ marginBottom: 6 }}>Prepared for</div>
                <input
                  class="input-ln"
                  value=${s.client}
                  placeholder="Enter client name"
                  onChange=${e => set({ client: e.target.value })}
                />
              </div>

              <div class="row" style=${{ marginTop: 28 }}>
                <span class="row-label">Pieces</span>
                <span>${s.fav.length}</span>
              </div>
              <div class="row">
                <span class="row-label">Indicative total</span>
                <span class="serif" style=${{ fontSize: 22 }}>${fmt(total)}</span>
              </div>

              <div style=${{ marginTop: 28 }}>
                <button class="ln" onClick=${() => set({ show: 'fav', i: 17, k: 0 })}>Present selection <span class="arr" /></button>
              </div>
            </div>

            <div style=${at(372, 86, 784, 682, { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridAutoRows: 296, gap: '26px 20px', overflowY: 'auto' })} data-noswipe="1">
              ${s.fav.map(id => {
                const x = P[id];
                return h`
                  <div key=${id} style=${{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                    <${Tile} x=${x} style=${{ flex: 1 }} onClick=${() => open(x)} />
                    <button style=${{ textAlign: 'left', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', marginTop: 6, opacity: 0.55 }} onClick=${() => tog('fav', id)}>
                      Remove
                    </button>
                  </div>
                `;
              })}
              ${!s.fav.length && h`
                <div style=${{ gridColumn: 'span 3', paddingTop: 120 }}>
                  <h3 class="serif" style=${{ fontSize: 36 }}>Your shortlist is empty.</h3>
                  <p class="muted" style=${{ marginTop: 8 }}>Save pieces from any product detail page to build a client selection.</p>
                </div>
              `}
            </div>
          </div>
        `;
      }

      /* 16 — MOODBOARD (interactive rearrange, resize, remove & full-screen presentation) */
      case 15: {
        const baseSlots = [
          [342, 74, 386, 442],
          [748, 96, 248, 256],
          [1014, 74, 142, 194],
          [748, 372, 408, 266],
          [492, 536, 236, 236],
          [342, 536, 134, 188]
        ];
        const moveSlot = (from, to) => {
          if (to < 0 || to >= s.mood.length || from === to) return;
          const next = [...s.mood];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          set({ mood: next });
        };

        if (mbPresent) {
          return h`
            <div class="pg dark" data-noswipe="1">
              <div class="abs" style=${at(42, 24, 600, null, { display: 'flex', alignItems: 'center', gap: 14, zIndex: 10 })}>
                <span class="eyebrow">${s.client || 'Studio'} Moodboard Presentation</span>
              </div>
              <button class="ln soft abs" style=${at(1050, 20, null, null, { zIndex: 10 })} onClick=${() => setMbPresent(false)}>Exit view ×</button>

              <div style=${at(42, 68, 1110, 720, { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(2, 1fr)', gap: 20 })}>
                ${s.mood.map((key, k) => {
                  const item = anyImg(key);
                  return h`
                    <div key=${key} style=${{ overflow: 'hidden', position: 'relative', background: '#1a1917' }}>
                      <img src=${item.img} alt=${item.n || key} />
                      <div style=${{ position: 'absolute', left: 12, bottom: 12, background: 'rgba(17,16,14,0.68)', padding: '4px 10px', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                        ${item.n || key}
                      </div>
                    </div>
                  `;
                })}
              </div>
            </div>
          `;
        }

        return h`
          <div class="pg">
            <div class="abs fade-up" style=${at(38, 86, 272)}>
              <div class="eyebrow" style=${{ marginBottom: 10 }}>Chapter 16 · Artboard</div>
              <h2 style=${{ fontSize: 58 }}>${s.client || 'Studio'}<br />Board</h2>
              <p class="muted" style=${{ margin: '14px 0 24px' }}>Drag tiles to rearrange. Hover any image to resize, inspect, or remove.</p>
              <div style=${{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
                <button class="ln" onClick=${() => go(5)}>Add materials <span class="arr" /></button>
                <button class="ln" onClick=${() => go(16)}>Add products <span class="arr" /></button>
                ${s.mood.length > 0 && h`<button class="ln" onClick=${() => setMbPresent(true)}>Present board <span class="arr diag" style=${{ width: 8, height: 8 }} /></button>`}
              </div>
              <div class="row" style=${{ marginTop: 28 }}>
                <span class="row-label">Slots filled</span>
                <span>${s.mood.length} / 6</span>
              </div>
            </div>

            ${baseSlots.map((rect, k) => {
              const key = s.mood[k];
              if (!key) {
                return h`
                  <div
                    key=${'empty-' + k}
                    style=${at(...rect, { border: '1px dashed rgba(30,29,27,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(30,29,27,0.32)', fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase' })}
                  >Slot 0${k + 1}</div>
                `;
              }
              const item = anyImg(key);
              const isBig = !!mbExpanded[key];
              const adjRect = isBig ? [rect[0] - 10, rect[1] - 10, rect[2] + 24, rect[3] + 24] : rect;
              return h`
                <div
                  key=${key}
                  draggable="true"
                  class=${'abs mb-slot fade-up ' + (dragIdx === k ? 'dragging ' : '') + (dropIdx === k && dragIdx !== k ? 'drop-target' : '')}
                  style=${at(...adjRect, { zIndex: isBig ? 8 : 2, animationDelay: `${k * 0.04}s` })}
                  onDragStart=${() => setDragIdx(k)}
                  onDragOver=${e => { e.preventDefault(); setDropIdx(k); }}
                  onDragLeave=${() => setDropIdx(null)}
                  onDrop=${e => { e.preventDefault(); if (dragIdx !== null) moveSlot(dragIdx, k); setDragIdx(null); setDropIdx(null); }}
                  onDragEnd=${() => { setDragIdx(null); setDropIdx(null); }}
                >
                  <img
                    src=${item.img}
                    alt=${item.n || key}
                    onClick=${() => openLightbox({
                      title: (s.client || 'Studio') + ' Board',
                      items: s.mood.map(mk => {
                        const it = anyImg(mk);
                        const pr = byKey(mk);
                        const mt = matByKey(mk);
                        return { img: it.img, label: it.n || mk, sub: pr ? `${pr.mat} · ${fmt(pr.price)}` : (mt ? mt.sub : ''), productKey: pr?.key, matKey: mt?.key };
                      }),
                      index: k
                    })}
                  />
                  <div class="mb-tools">
                    <div style=${{ display: 'flex', gap: 3 }}>
                      ${k > 0 && h`<button class="mb-tool-btn" aria-label="Move earlier" onClick=${e => { e.stopPropagation(); moveSlot(k, k - 1); }}>←</button>`}
                      ${k < s.mood.length - 1 && h`<button class="mb-tool-btn" aria-label="Move later" onClick=${e => { e.stopPropagation(); moveSlot(k, k + 1); }}>→</button>`}
                      <button class="mb-tool-btn" onClick=${e => { e.stopPropagation(); setMbExpanded(m => ({ ...m, [key]: !m[key] })); }}>
                        ${isBig ? 'Fit' : 'Grow'}
                      </button>
                    </div>
                    <button class="mb-tool-btn" aria-label="Remove image" onClick=${e => { e.stopPropagation(); tog('mood', key); }}>×</button>
                  </div>
                </div>
              `;
            })}
          </div>
        `;
      }

      /* 17 — SEARCH */
      case 16: {
        const activeFilter = { ...flt, col: s.col };
        const res = P.filter(x =>
          x.n.toLowerCase().includes(flt.q.toLowerCase()) &&
          ['cat', 'mat', 'color', 'col'].every(k => !activeFilter[k] || x[k] === activeFilter[k]) &&
          (!flt.max || x.price <= +flt.max)
        );
        return h`
          <div class="pg">
            <div class="abs fade-up" style=${at(38, 78, 248, null, { display: 'flex', flexDirection: 'column', gap: 14 })}>
              <div class="eyebrow">Chapter 17 · Index</div>
              <h2 style=${{ fontSize: 54 }}>Search</h2>

              <input
                class="input-ln"
                placeholder="Product name…"
                value=${flt.q}
                onChange=${e => setFlt({ ...flt, q: e.target.value })}
              />

              ${[
                ['cat', 'All categories'],
                ['mat', 'All materials'],
                ['color', 'All tones'],
                ['col', 'All collections'],
                ['max', 'Any budget']
              ].map(([k, lbl]) => h`
                <select
                  key=${k}
                  class="select-ln"
                  aria-label=${lbl}
                  value=${activeFilter[k]}
                  onChange=${e => k === 'col' ? set({ col: e.target.value }) : setFlt({ ...flt, [k]: e.target.value })}
                >
                  <option value="">${lbl}</option>
                  ${(k === 'max' ? [1000, 2000, 3500, 7000] : [...new Set(P.map(x => x[k]))]).map(v => h`
                    <option key=${v} value=${v}>${k === 'max' ? 'Up to ' + fmt(v) : v}</option>
                  `)}
                </select>
              `)}

              <div class="row" style=${{ marginTop: 10 }}>
                <span class="row-label">Matches</span>
                <span>${res.length}</span>
              </div>

              <button class="ln" style=${{ alignSelf: 'flex-start' }} onClick=${() => { setFlt({ q: '', cat: '', mat: '', color: '', max: '' }); set({ col: '' }); }}>
                Clear filters
              </button>
            </div>

            <div style=${at(322, 78, 834, 688, { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridAutoRows: 218, gap: '20px 18px', overflowY: 'auto', paddingBottom: 20 })} data-noswipe="1">
              ${res.map(x => h`
                <${Tile} key=${x.id} x=${x} onClick=${() => open(x)} />
              `)}
              ${!res.length && h`
                <div style=${{ gridColumn: 'span 4', paddingTop: 120 }}>
                  <h3 class="serif" style=${{ fontSize: 36 }}>No matching pieces.</h3>
                  <p class="muted" style=${{ marginTop: 8 }}>Try clearing one of the active filters.</p>
                </div>
              `}
            </div>
          </div>
        `;
      }

      /* 18 — PRESENTATION MODE (Products, Rooms & Concepts) */
      default: {
        let slides = [];
        if (s.show === 'fav') {
          const favs = s.fav.map(id => P[id]).filter(Boolean);
          slides = (favs.length ? favs : P).map(x => ({
            img: x.img, title: x.n, eyebrow: x.col, desc: x.desc, pos: x.pos,
            rows: [['Material', x.mat], ['Dimensions', x.dim + ' cm'], ['Indicative', fmt(x.price)]]
          }));
        } else if (s.show === 'rooms') {
          slides = ROOMS.map(r => ({
            img: r.img, title: r.n, eyebrow: 'Architectural Room', desc: r.desc,
            rows: [['Featured pieces', r.hotspots.map(h => h.label).join(' · ')]]
          }));
        } else if (s.show === 'concepts') {
          slides = CONCEPTS.map(c => ({
            img: c.img, title: c.n, eyebrow: 'Spatial Concept', desc: c.desc,
            rows: [['Material', matByKey(c.mat).n], ['Pairing', c.items.map(k => byKey(k).n).join(' · ')]]
          }));
        } else {
          const colList = P.filter(x => x.col === s.show);
          slides = (colList.length ? colList : P).map(x => ({
            img: x.img, title: x.n, eyebrow: x.col, desc: x.desc, pos: x.pos,
            rows: [['Material', x.mat], ['Dimensions', x.dim + ' cm'], ['Indicative', fmt(x.price)]]
          }));
        }

        const k = (s.k + slides.length * 99) % slides.length;
        const slide = slides[k];
        return h`
          <div
            class="pg white"
            data-noswipe="1"
            onPointerDown=${e => (downX.current = e.clientX)}
            onPointerUp=${e => {
              const dx = e.clientX - downX.current;
              if (Math.abs(dx) > 55) set({ k: k + (dx < 0 ? 1 : -1) });
            }}
          >
            <div key=${slide.img} class="pg white">
              <div class="abs reveal" style=${at(410, 44, 740, 720, { background: '#ece8e0', overflow: 'hidden' })}>
                <img src=${slide.img} alt=${slide.title} style=${{ objectPosition: slide.pos || 'center' }} />
              </div>

              <div class="abs fade-up" style=${at(48, 240, 326)}>
                <div class="eyebrow" style=${{ marginBottom: 12 }}>
                  ${String(k + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')} · ${slide.eyebrow}
                </div>
                <h2 style=${{ fontSize: 60, lineHeight: 0.94 }}>${slide.title}</h2>
                <p class="muted" style=${{ marginTop: 18, fontSize: 13.5 }}>${slide.desc}</p>
                <div style=${{ marginTop: 24 }}>
                  ${slide.rows.map(([lbl, val]) => h`
                    <div key=${lbl} class="row">
                      <span class="row-label">${lbl}</span>
                      <span style=${{ textAlign: 'right', fontSize: 12, maxWidth: 210 }}>${val}</span>
                    </div>
                  `)}
                </div>
              </div>
            </div>

            <div class="abs" style=${at(48, 44, 290)}>
              <select
                class="select-ln"
                aria-label="Selection to present"
                value=${s.show}
                onChange=${e => set({ show: e.target.value, k: 0 })}
              >
                <option value="fav">Client shortlist (${s.fav.length})</option>
                <option value="rooms">Architectural Rooms (${ROOMS.length})</option>
                <option value="concepts">Spatial Concepts (${CONCEPTS.length})</option>
                ${COLS.map(c => h`<option key=${c.n} value=${c.n}>${c.n}</option>`)}
              </select>
            </div>

            <div class="abs" style=${at(48, 726, 320, null, { display: 'flex', gap: 24 })}>
              <button class="ln" onClick=${() => set({ k: k - 1 })}><span class="arr left" /> Prev</button>
              <button class="ln" onClick=${() => set({ k: k + 1 })}>Next <span class="arr" /></button>
              <button class="ln" style=${{ opacity: 0.65 }} onClick=${() => go(1)}>Exit</button>
            </div>
          </div>
        `;
      }
    }
  }

  function Tablet({ i, s, set, go, interactive = true }) {
    const startX = useRef(null);
    const [lb, setLb] = useState(null);
    const bare = i === 0 || i === 17;
    const dark = DARK_SCREENS.has(i);
    const lightWm = LIGHT_WM_SCREENS.has(i);

    const open = (x, to = 6) => set({ pid: x.id, v: 0, i: to });
    const has = (k, v) => s[k].includes(v);
    const tog = (k, v, max = 99) =>
      set({ [k]: has(k, v) ? s[k].filter(x => x !== v) : [...s[k], v].slice(-max) });

    return h`
      <div
        class="scr"
        onPointerDown=${e => {
          startX.current = e.target.closest('button,select,input,[data-noswipe]') ? null : e.clientX;
        }}
        onPointerUp=${e => {
          if (startX.current !== null) {
            const dx = e.clientX - startX.current;
            if (Math.abs(dx) > 90) go(i + (dx < 0 ? 1 : -1));
          }
          startX.current = null;
        }}
      >
        <div key=${i} class=${dark ? 'pg dark' : 'pg'}>
          <${Screen}
            i=${i}
            s=${s}
            set=${set}
            go=${go}
            openLightbox=${interactive ? setLb : () => {}}
          />
        </div>

        ${!bare && h`
          <header class=${'scr-header ' + (dark ? 'dark' : '')}>
            <button class="scr-brand" onClick=${() => go(0)}>
              <span>ok cool. demo</span>
              <span class="dot" />
            </button>

            <nav class="scr-nav" aria-label="Showroom navigation">
              <button class=${i === 1 ? 'active' : ''} onClick=${() => go(1)}>Index</button>
              <button class=${i === 16 ? 'active' : ''} onClick=${() => go(16)}>Search</button>
              <button class=${i === 14 ? 'active' : ''} onClick=${() => go(14)}>
                Shortlist
                <span key=${s.fav.length} class="badge-count">${s.fav.length}</span>
              </button>
              <button class=${i === 13 ? 'active' : ''} onClick=${() => go(13)}>
                Compare
                <span key=${s.cmp.length} class="badge-count">${s.cmp.length}</span>
              </button>
              <button class=${i === 17 ? 'active' : ''} onClick=${() => go(17)}>Present</button>
            </nav>

            <div class="scr-pager">
              <button aria-label="Previous screen" disabled=${i <= 0} onClick=${() => go(i - 1)}>‹</button>
              <span>${String(i + 1).padStart(2, '0')} / 18</span>
              <button aria-label="Next screen" disabled=${i >= 17} onClick=${() => go(i + 1)}>›</button>
            </div>
          </header>
        `}

        ${interactive && lb && h`
          <${Lightbox}
            lb=${lb}
            s=${s}
            tog=${tog}
            open=${open}
            onClose=${() => setLb(null)}
            onStep=${d => setLb(prev => ({ ...prev, index: (prev.index + d + prev.items.length) % prev.items.length }))}
          />
        `}

        <footer class=${'scr-footer ' + (dark ? 'dark' : '')}>
          <span>Concept demonstration by ok cool. — Not for commercial use.</span>
          <span>${SCREENS[i]}</span>
        </footer>
      </div>
    `;
  }

  const INIT = {
    i: 0,
    pid: 0,
    v: 0,
    fav: [0, 17, 23],
    cmp: [0, 9],
    mood: ['FUR-01', 'LIG-13', 'MAT-05', 'COL-08'],
    client: '',
    col: '',
    show: 'fav',
    k: 0
  };

  function App() {
    const [s, u] = useState(INIT);
    const [all, setAll] = useState(false);
    const [fs, setFs] = useState(false);
    const [sc, setSc] = useState(0.65);
    const [resetKey, setResetKey] = useState(0);
    const [hintOpen, setHintOpen] = useState(true);
    const stageRef = useRef(null);

    const set = o => u(a => ({ ...a, ...o }));
    const go = i => set({ i: Math.max(0, Math.min(17, i)) });

    const toggleFull = v => {
      setFs(v);
      setAll(false);
      try {
        if (v) document.documentElement.requestFullscreen?.().catch(() => {});
        else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      } catch (e) {}
    };

    useEffect(() => {
      const fit = () => {
        const el = stageRef.current;
        if (!el) return;
        const isSmall = window.innerWidth <= 768 || window.innerHeight <= 520;
        const pad = fs ? 0 : (isSmall ? 12 : 40);
        const tw = fs ? 1194 : 1234;
        const th = fs ? 834 : 874;
        setSc(Math.min((el.clientWidth - pad) / tw, (el.clientHeight - pad) / th));
      };
      fit();
      window.addEventListener('orientationchange', fit);
      const ro = new ResizeObserver(fit);
      if (stageRef.current) ro.observe(stageRef.current);
      return () => { ro.disconnect(); window.removeEventListener('orientationchange', fit); };
    }, [fs, all]);

    useEffect(() => {
      const onKey = e => {
        if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
        if (e.key === 'Escape' && fs) toggleFull(false);
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          u(a => a.i === 17
            ? { ...a, k: a.k + d }
            : { ...a, i: Math.max(0, Math.min(17, a.i + d)) });
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [fs]);

    return h`
      <${React.Fragment}>
        ${!fs && hintOpen && h`
          <div class="rotate-hint">
            <span>Rotate phone to landscape for the best tablet view</span>
            <button aria-label="Dismiss hint" onClick=${() => setHintOpen(false)}>×</button>
          </div>
        `}

        ${!fs && h`
          <div class="ext-nav">
            <div class="ext-brand">
              <strong>ok cool. demo</strong>
              <span class="dot" />
              <span>Interactive Digital Showroom</span>
            </div>

            <div class="ext-controls">
              <button class=${'ext-btn ' + (!all ? 'on' : '')} onClick=${() => setAll(false)}>Interactive Tablet</button>
              <button class=${'ext-btn ' + (all ? 'on' : '')} onClick=${() => setAll(true)}>All 18 Screens</button>
              <button class="ext-btn" onClick=${() => toggleFull(true)}>Full Screen</button>
              <select
                class="ext-select"
                aria-label="Screen Selector"
                value=${s.i}
                onChange=${e => { go(+e.target.value); setAll(false); }}
              >
                ${SCREENS.map((t, k) => h`
                  <option key=${k} value=${k}>${String(k + 1).padStart(2, '0')} · ${t}</option>
                `)}
              </select>
              <button class="ext-btn" onClick=${() => { u(INIT); setResetKey(k => k + 1); setAll(false); }}>Reset Demo</button>
            </div>
          </div>
        `}

        ${all
          ? h`
            <div class="stage">
              <div class="all-grid">
                ${SCREENS.map((t, k) => h`
                  <div key=${k} class="all-item" onClick=${() => { go(k); setAll(false); }}>
                    <div class="th">
                      <div inert="">
                        <${Tablet} key=${resetKey + '-' + k} i=${k} s=${s} set=${set} go=${go} interactive=${false} />
                      </div>
                    </div>
                    <div class="th-cap">
                      <span>${String(k + 1).padStart(2, '0')}</span>
                      <span>${t}</span>
                    </div>
                  </div>
                `)}
              </div>
            </div>
          `
          : h`
            <div class=${fs ? 'fs' : 'stage'} ref=${stageRef}>
              <div class="dev" style=${{ transform: `translate(-50%, -50%) scale(${sc})` }}>
                <${Tablet} key=${resetKey} i=${s.i} s=${s} set=${set} go=${go} interactive=${true} />
              </div>
              ${fs && h`
                <button class="fs-exit" onClick=${() => toggleFull(false)}>Exit full screen</button>
              `}
            </div>
          `
        }
      <//>
    `;
  }

  ReactDOM.createRoot(document.getElementById('app')).render(h`<${App} />`);
})();
