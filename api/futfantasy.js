// /api/futfantasy.js — Proxy con fallback y CORS
const SHEET_ID = '15DV08jiGUmd8YmoPpBW1V2_kgPFKwTSteyzRwYf0r-o';
const APPSSCRIPT = 'https://script.google.com/macros/s/AKfycbyEv20hDleCv_FwiTjWKewbNGaQ-rVBpiMc42GyaQj_8G7F4_5Vhy5RAxg8QwNq4Old6A/exec';

export default async function handler(req, res) {
  const { sheet='Plantilla,Fichajes,Finanzas', pretty='0', key } = req.query;
  if (process.env.FUTFANTASY_KEY && key !== process.env.FUTFANTASY_KEY) {
    res.setHeader('Access-Control-Allow-Origin','*');
    return res.status(401).json({ error: 'unauthorized' });
  }
  const ua = { headers: { 'User-Agent': 'Mozilla/5.0 (Futfantasy Proxy)' }, redirect: 'follow' };
  try {
    const url = `${APPSSCRIPT}?sheet=${encodeURIComponent(sheet)}&pretty=${pretty==='1'?'1':'0'}`;
    const r = await fetch(url, ua);
    if (r.ok) {
      const txt = await r.text();
      res.setHeader('Access-Control-Allow-Origin','*');
      res.setHeader('Cache-Control','no-store');
      return res.status(200).type(r.headers.get('content-type')||'application/json').send(txt);
    }
    throw new Error(`HTTP ${r.status}`);
  } catch {
    const names = sheet.split(',').map(s=>s.trim()).filter(Boolean);
    const out = {};
    for (const n of names) {
      try {
        const rr = await fetch(`https://opensheet.elk.sh/${SHEET_ID}/${encodeURIComponent(n)}`, ua);
        out[n] = rr.ok ? await rr.json() : { error:`No se pudo leer ${n}` };
      } catch { out[n] = { error:`No se pudo leer ${n}` }; }
    }
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Cache-Control','no-store');
    return res.status(200).json(out);
  }
}
