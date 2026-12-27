import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { leht } from '../lib/html.mjs';
import { hoidla, koond } from '../lib/loendur.mjs';

/* Külastuste ülevaade parooliga. Seadistuskoodist on siin ainult räsi, parool on hoidlas räsina. */
const KOOD = '2ce362d3e457972c56c9d6a1d980255d5f654cbaa63e49a7c41776b0545a6f13';
const P = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' };
const json = (d, status = 200, h = {}) => Response.json(d, { status, headers: { ...P, ...h } });
const sama = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const rasi = (p, sool) => scryptSync(p, sool, 32).toString('hex');

export default async (req) => {
  const h = hoidla();
  let par = await h.get('seaded/parool', { type: 'json' });
  const mark = (t) => `${t}.${createHmac('sha256', par.v + par.h).update(String(t)).digest('hex')}`;
  const kypsis = () => { const t = Math.floor(Date.now() / 1000) + 15552000; return { 'Set-Cookie': `mh_sees=${mark(t)}; Max-Age=15552000; Path=/ulevaade; Secure; HttpOnly; SameSite=Strict` }; };
  const url = new URL(req.url);

  if (req.method === 'POST') {
    const origin = req.headers.get('origin');
    if (!origin || new URL(origin).host !== url.host) return json({ viga: 'Keelatud.' }, 403);
    let kt = (await h.get('seaded/katsed', { type: 'json' })) ?? { n: 0, t: 0 };
    if (Date.now() - kt.t > 900_000) kt = { n: 0, t: Date.now() };
    if (kt.n >= 10) return json({ viga: 'Liiga palju katseid. Proovi 15 minuti pärast uuesti.' }, 429);
    const f = await req.formData();
    const p = String(f.get('parool') ?? '').slice(0, 200);
    const viga = async (t) => { await h.setJSON('seaded/katsed', { ...kt, n: kt.n + 1 }); return json({ viga: t }, 403); };
    if (!par) {
      if (!sama(createHash('sha256').update(String(f.get('kood') ?? '')).digest('hex'), KOOD)) return viga('Seadistuse link ei kehti.');
      if (p.length < 10) return json({ viga: 'Parool peab olema vähemalt 10 märki pikk.' }, 400);
      const s = randomBytes(16).toString('hex');
      par = { s, h: rasi(p, s), v: randomBytes(32).toString('hex') };
      const { modified } = await h.setJSON('seaded/parool', par, { onlyIfNew: true });
      if (!modified) return json({ viga: 'Parool on juba määratud.' }, 409);
      return json({ ok: 1 }, 200, kypsis());
    }
    return sama(rasi(p, par.s), par.h) ? json({ ok: 1 }, 200, kypsis()) : viga('Vale parool.');
  }

  const m = /(?:^|;\s*)mh_sees=((\d+)\.[0-9a-f]+)/.exec(req.headers.get('cookie') ?? '');
  const sees = !!(par && m && Number(m[2]) > Date.now() / 1000 && sama(mark(m[2]), m[1]));
  if (url.searchParams.has('paevi')) return sees ? json(await koond(Number(url.searchParams.get('paevi')))) : json({}, 401);
  return new Response(leht(sees ? 'sees' : par ? 'logi' : 'uus'), { headers: { ...P, 'Content-Type': 'text/html; charset=utf-8' } });
};

export const config = { path: '/ulevaade', method: ['GET', 'POST'] };
