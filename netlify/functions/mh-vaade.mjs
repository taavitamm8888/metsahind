import { onRobot, salvesta, TEGEVUSED } from '../lib/loendur.mjs';

const s = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').slice(0, n) : '');

export default async (req, context) => {
  const valmis = new Response(null, { status: 204 });
  try {
    const ua = req.headers.get('user-agent') ?? '';
    const origin = req.headers.get('origin');
    if (!origin || new URL(origin).host !== new URL(req.url).host || onRobot(ua)) return valmis;
    const keha = await req.text();
    if (keha.length > 2000) return valmis;
    const d = JSON.parse(keha);
    const e = s(d.e, 20), p = s(d.p, 140);
    if (!TEGEVUSED.includes(e) || !p.startsWith('/')) return valmis;
    await salvesta({ e, p, x: s(d.x, 80), r: s(d.r, 60), u: s(d.u, 30), c: d.c ? 1 : 0, m: d.m ? 1 : 0 }, context.ip ?? '', ua);
  } catch (viga) {
    console.error('loendur', viga?.message);
  }
  return valmis;
};

export const config = { path: '/mh-vaade', method: 'POST', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
