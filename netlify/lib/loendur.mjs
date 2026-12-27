import { createHmac, randomBytes } from 'node:crypto';
import { getStore } from '@netlify/blobs';

/* Külastuste loendur. Iga sündmus on eraldi võti hoidlas (sündmus ise on võtme nimes),
   nii et lugemiseks piisab nimekirjast. IP-aadressi ei salvestata: sellest tehakse päevane
   anonüümne räsi, mille sool järgmisel päeval kustub. */
export const hoidla = () => getStore({ name: 'kylastused', consistency: 'strong' });
export const TEGEVUSED = ['vaade', 'telefon', 'e-kiri', 'ostunupp', 'allalaadimine', 'vorm'];
const ROBOT = /bot|crawl|spider|slurp|externalhit|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|java\/|go-http|node-fetch|axios|scrapy|phantom|selenium|playwright|puppeteer|claude|perplexity|bytespider|petal|semrush|ahrefs/i;
export const onRobot = (ua) => ua.length < 20 || ROBOT.test(ua);
const paev = (t = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Tallinn' }).format(new Date(t));

async function sool(p) {
  const h = hoidla();
  const v = await h.get(`sool/${p}`);
  if (v) return v;
  await h.set(`sool/${p}`, randomBytes(32).toString('hex'), { onlyIfNew: true });
  const { blobs } = await h.list({ prefix: 'sool/' });
  await Promise.all(blobs.filter((b) => b.key !== `sool/${p}`).map((b) => h.delete(b.key)));
  return h.get(`sool/${p}`);
}

export async function salvesta(k, ip, ua) {
  const p = paev();
  const v = createHmac('sha256', await sool(p)).update(`${ip}|${ua}`).digest('hex').slice(0, 12);
  const voti = (x) => `s/${p}/${Buffer.from(JSON.stringify([v, k.e, k.p, x, k.r, k.u, k.c, k.m])).toString('base64url')}/${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
  let nimi = voti(k.x);
  if (nimi.length > 580) nimi = voti('');
  if (nimi.length > 580) return;
  await hoidla().set(nimi, '1');
}

function allikas(r, u) {
  if (u) return u.toLowerCase();
  const h = r.toLowerCase().replace(/^www\./, '');
  if (!h || h === 'metsahind.com') return 'Otse või teadmata';
  const t = [['google.', 'Google'], ['bing.', 'Bing'], ['facebook.', 'Facebook'], ['instagram.', 'Instagram'], ['tiktok.', 'TikTok'], ['chatgpt.', 'ChatGPT']];
  return t.find(([k]) => `${h}.`.includes(k))?.[1] ?? h;
}

export async function koond(paevi) {
  const n = Math.max(1, Math.min(90, Math.floor(paevi) || 7));
  const kesk = Date.parse(`${paev()}T12:00:00Z`);
  const lehed = new Map(), allikad = new Map(), teg = new Map();
  const lisa = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
  const kokku = { kylastajad: 0, vaated: 0, eesti: 0, mobiil: 0 };
  const paevad = [];
  const { blobs } = await hoidla().list({ prefix: 's/' });
  const jaotus = new Map();
  let algus = null;
  for (const { key } of blobs) {
    const [, p, b, id] = key.split('/');
    if (!algus || p < algus) algus = p;
    if (!jaotus.has(p)) jaotus.set(p, []);
    try { jaotus.get(p).push([id, JSON.parse(Buffer.from(b, 'base64url').toString())]); } catch { /* vigane kirje */ }
  }
  for (let i = n - 1; i >= 0; i--) {
    const p = paev(kesk - i * 86_400_000);
    const kes = new Set();
    for (const [, [v, e, q, x, r, u, c, m]] of (jaotus.get(p) ?? []).sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      if (e === 'vaade') {
        kokku.vaated++; lisa(lehed, q);
        if (!kes.has(v)) { kes.add(v); kokku.eesti += c; kokku.mobiil += m; lisa(allikad, allikas(r, u)); }
      } else lisa(teg, JSON.stringify([e, x, x ? '' : q]));
    }
    kokku.kylastajad += kes.size;
    paevad.push({ d: `${p.slice(8)}.${p.slice(5, 7)}`, k: kes.size });
  }
  const j = (m) => [...m].sort((a, b) => b[1] - a[1]);
  return {
    algus: algus ? algus.split('-').reverse().join('.') : null, kokku, paevad,
    lehed: j(lehed).map(([p, x]) => ({ p, n: x })), allikad: j(allikad).map(([s, x]) => ({ s, n: x })),
    tegevused: j(teg).map(([k, x]) => { const [e, d, p] = JSON.parse(k); return { e, x: d, p, n: x }; }), pood: false, paringud: null,
  };
}
