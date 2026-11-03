// /api/astro/calcular — o calculador do mapa natal (Swiss Ephemeris). Criado em 03/11/2026.
//
// LICENÇA: este arquivo e o _astro.mjs usam a Swiss Ephemeris (Astrodienst AG) e
// estão sob a GNU Affero General Public License v3 (AGPL), por decisão da Isa em
// 03/11/2026. O código-fonte público está em:
//   https://github.com/isabecker-prm/alquimia-astro-calculo
// Quando este arquivo, o _astro.mjs ou os arquivos de netlify/ephe/ mudarem, a
// cópia pública tem que receber a mesma mudança (a AGPL exige que o código que
// roda seja o código publicado).
//
// Ele fica separado do resto da Área do Cliente de propósito: o painel
// (portal-mapa.mjs) só conversa com ele pela rede, mandando os dados de
// nascimento e recebendo as posições. Assim só o cálculo é código aberto.
//
//   POST { entrada: { data:'AAAA-MM-DD', hora:'HH:MM', horaDesconhecida, lat, lon, tz, offsetManual } }
//     → { calculo }
//   GET  → { codigo: <link do código-fonte>, licenca: 'AGPL-3.0-or-later' }
import { calcular } from './_astro.mjs';

const CODIGO = 'https://github.com/isabecker-prm/alquimia-astro-calculo';

const json = (d, st = 200) => new Response(JSON.stringify(d), {
  status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export default async (req) => {
  if (req.method === 'GET') return json({ codigo: CODIGO, licenca: 'AGPL-3.0-or-later', motor: 'Swiss Ephemeris (Astrodienst AG)' });
  if (req.method !== 'POST') return json({ erro: 'método não permitido' }, 405);
  let b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  const e = (b && b.entrada) || {};
  try {
    return json({ calculo: calcular(e), codigo: CODIGO });
  } catch (err) {
    return json({ erro: (err && err.message) || 'não consegui calcular' }, 400);
  }
};

export const config = { path: '/api/astro/calcular' };
