#!/usr/bin/env node
// Penpot design-system lint gate.
// Collects the live design state through the Penpot MCP plugin and checks it
// against the rules this project enforces (M3 touch targets, WCAG AA contrast,
// type scale, 8px rhythm, component replication, stray root shapes, off-canvas mains).
// Usage: node penpot_lint.js   (writes lint-report.md and prints it)

const fs = require('fs');
const path = require('path');
const { initialize, callTool } = require('./penpot_mcp_client.js');

const TYPE_SCALE = [11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 44, 48];
const BOLD_WEIGHTS = ['700', '800', '900'];
const INTERACTIVE = /btn|button|chip|link|forgot|password|settings/i;
const EPS = 0.6;

function lum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const la = lum(a), lb = lum(b);
  if (la == null || lb == null) return null;
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
const same = (a, b) => Math.abs(a - b) <= EPS;
const sameFill = (a, b) => (a || null) === (b || null);

const COLLECT = `
  const comps = penpot.library.local.components.map(c => {
    const m = c.mainInstance();
    return { name: c.name, mainX: m.x, mainY: m.y, w: m.width, h: m.height,
      kids: m.children.map(k => ({ name: k.name, type: k.type, w: k.width, h: k.height,
        fill: k.fills && k.fills[0] ? k.fills[0].fillColor : null })) };
  });
  const names = penpotUtils.getPages().map(p => p.name);
  const pages = [];
  for (const n of names) {
    const p = penpotUtils.getPageByName(n);
    penpot.openPage(p);
    const boards = [];
    for (const k of p.root.children) {
      if (k.type === 'board') {
        const flat = c => ({
          name: c.name, type: c.type, x: c.x, y: c.y, w: c.width, h: c.height,
          fill: c.fills && c.fills[0] ? c.fills[0].fillColor : null,
          fontSize: c.fontSize || null, fontWeight: c.fontWeight || null,
          chars: c.characters || null });
        const inner = [];
        const walk = s => { for (const c of s.children || []) { if (c.type !== 'board') inner.push(flat(c)); walk(c); } };
        for (const c of k.children) if (c.type === 'board') walk(c);
        boards.push({ name: k.name, x: k.x, y: k.y, fill: k.fills && k.fills[0] ? k.fills[0].fillColor : null, shapes: k.children.map(flat), inner });
      }
    }
    pages.push({ name: n, rootKids: p.root.children.map(c => ({ name: c.name, type: c.type, x: c.x, y: c.y })), boards });
  }
  return { comps, pages };
`;

function analyze(data) {
  const { comps, pages } = data;
  const findings = [];
  const add = (sev, check, where, detail) => findings.push({ sev, check, where, detail });

  // 7. component mains must stay off-canvas
  for (const c of comps) {
    if (c.mainX < 900) add('HIGH', 'main-offcanvas', c.name, `main at x=${c.mainX} (off-canvas convention: x>=900)`);
  }

  for (const page of pages) {
    // 1. stray non-board shapes at page root
    for (const k of page.rootKids) {
      if (k.type !== 'board') add('HIGH', 'stray-root', `${page.name} / root`, `non-board shape "${k.name}" (${k.type}) parented to page root`);
    }
    const compNames = new Set(comps.map(c => c.name));
    const isMain = (b, pageName) => compNames.has(b.name) && b.x >= 900;
    for (const board of page.boards) {
      if (isMain(board)) continue; // off-canvas component masters are not replication candidates
      // 2. replicated shapes: plain shape matching a component child
      for (const c of comps) {
        for (const kid of c.kids) {
          for (const s of board.shapes) {
            if (s.type === 'board' || compNames.has(s.name)) continue;
            if (s.name === kid.name && s.type === kid.type && same(s.w, kid.w) && same(s.h, kid.h) && sameFill(s.fill, kid.fill)) {
              add('HIGH', 'replicated-shape', `${page.name} / ${board.name} / ${s.name}`,
                `matches component "${c.name}" child ${kid.name} (${kid.type} ${kid.w}x${kid.h} ${kid.fill}) — should be a component instance`);
            }
          }
        }
      }
      // check direct children plus descendants of component instances
      const all = board.shapes.concat(board.inner || []);
      const targets = all.filter(s => s.type === 'rectangle' && /target/i.test(s.name));
      const covered = s => targets.some(t => s.x >= t.x - EPS && s.y >= t.y - EPS && s.x + s.w <= t.x + t.w + EPS && s.y + s.h <= t.y + t.h + EPS);
      // 3. touch targets
      for (const s of all) {
        if (!INTERACTIVE.test(s.name) || /target|label/i.test(s.name)) continue;
        if ((s.w < 48 || s.h < 48) && !covered(s)) {
          add('MEDIUM', 'touch-target', `${page.name} / ${board.name} / ${s.name}`,
            `${s.w}x${s.h} below 48dp with no *target hit-rect covering it`);
        }
      }
      // 4. contrast: text vs smallest containing opaque rect (else board fill)
      const texts = all.filter(s => s.type === 'text');
      for (const t of texts) {
        if (!t.fill) continue;
        let bg = null, bgArea = Infinity;
        for (const s of all) {
          if (s.type !== 'rectangle' || !s.fill) continue;
          if (t.x >= s.x - EPS && t.y >= s.y - EPS && t.x + t.w <= s.x + s.w + EPS && t.y + t.h <= s.y + s.h + EPS) {
            const area = s.w * s.h;
            if (area < bgArea) { bgArea = area; bg = s.fill; }
          }
        }
        const boardFill = board.fill || '#ffffff';
        const ratio = contrast(t.fill, bg || boardFill);
        if (ratio != null && ratio < 4.5) {
          add('HIGH', 'contrast', `${page.name} / ${board.name} / ${t.name}`,
            `${t.fill} on ${bg || boardFill} = ${ratio.toFixed(2)}:1 (<4.5:1) chars="${(t.chars || '').slice(0, 24)}"`);
        }
      }
      // 5. type scale / weights
      for (const t of texts) {
        const fs_ = Number(t.fontSize);
        if (fs_ && !TYPE_SCALE.includes(fs_)) add('MEDIUM', 'type-scale', `${page.name} / ${board.name} / ${t.name}`, `fontSize ${fs_} not on M3 scale ${TYPE_SCALE.join('/')}`);
        if (BOLD_WEIGHTS.includes(String(t.fontWeight))) add('HIGH', 'type-weight', `${page.name} / ${board.name} / ${t.name}`, `fontWeight ${t.fontWeight} (M3 caps at 500 for buttons/labels)`);
      }
      // 6. vertical rhythm: stacked shapes with 0-2px gap
      const stacked = all.filter(s => s.type === 'text' || (s.type === 'rectangle' && s.h <= 96))
        .sort((a, b) => a.y - b.y);
      for (let i = 1; i < stacked.length; i++) {
        const a = stacked[i - 1], b = stacked[i];
        if (Math.abs(a.x - b.x) > EPS * 4) continue;
        const gap = b.y - (a.y + a.h);
        if (gap >= 0 && gap <= 2) add('LOW', 'rhythm', `${page.name} / ${board.name} / ${a.name}→${b.name}`, `vertical gap ${gap.toFixed(1)}px (use 8px grid)`);
      }
    }
  }
  return findings;
}
async function main() {
  await initialize();
  const res = await callTool('execute_code', { code: COLLECT });
  const txt = res.result?.content?.[0]?.text;
  if (!txt) { console.error('No result from execute_code:', JSON.stringify(res).slice(0, 400)); process.exit(1); }
  const parsed = JSON.parse(txt);
  const data = parsed.result !== undefined ? parsed.result : parsed;
  const findings = analyze(data);
  const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  findings.sort((a, b) => order[a.sev] - order[b.sev]);
  const lines = ['# Penpot lint report', '', `Findings: ${findings.length} (HIGH ${findings.filter(f => f.sev === 'HIGH').length}, MEDIUM ${findings.filter(f => f.sev === 'MEDIUM').length}, LOW ${findings.filter(f => f.sev === 'LOW').length})`, ''];
  for (const f of findings) lines.push(`- **${f.sev}** \`${f.check}\` ${f.where}: ${f.detail}`);
  if (!findings.length) lines.push('No findings.');
  const report = lines.join('\n') + '\n';
  fs.writeFileSync(path.join(__dirname, 'lint-report.md'), report);
  console.log(report);
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });
