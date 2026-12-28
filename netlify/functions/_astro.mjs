// ═══════════════════════════════════════════════════════════════════════════
// CÁLCULO DO MAPA NATAL — Matriz Natal da PRM. Criado em 03/11/2026.
//
// Motor: Swiss Ephemeris (Astrodienst), pelo pacote `sweph`.
//   LICENÇA: a Swiss Ephemeris é AGPL ou licença profissional paga. A decisão
//   ainda está com a Isa. Por isso o cálculo mora SÓ neste arquivo: se ela
//   escolher a AGPL, este arquivo e os de netlify/ephe/ vão para um repositório
//   público próprio, e o site passa a chamar esse serviço pela rede.
//
// Parâmetros (decididos pela Isa em 03/11/2026):
//   astrologia ocidental, pelas tabelas originais, como ensina o prof. Danilo
//   (no programa isso se chama "tropical"; nunca sideral nem védico) ·
//   casas topocêntricas, o sistema que o prof. Danilo usa (27/12/2026; antes
//   eram Placidus) · Nodo verdadeiro · Lilith média ·
//   Parte da Fortuna diurna/noturna · Quíron + Ceres, Palas, Juno e Vesta.
//
// Arquivos de efemérides em netlify/ephe/ (cobrem 1800–2400):
//   sepl_18.se1 (planetas) · semo_18.se1 (Lua) · seas_18.se1 (Quíron e asteroides)
// Sem eles o cálculo cai no modo Moshier (planetas certos, sem asteroides).
//
// Conferido em 03/11/2026 contra o mapa da Isa (20/07/1978 04:33 São Paulo):
//   Sol 27°14' Câncer · Lua 29°54' Capricórnio · Asc 24°03' Gêmeos — bate.
// ═══════════════════════════════════════════════════════════════════════════
import sweph from 'sweph';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const C = sweph.constants;

// ─── onde estão os arquivos de efemérides ─────────────────────────────────
let EPHE = null;
const acharEphe = () => {
  if (EPHE !== null) return EPHE;
  let aqui = '';
  try { aqui = path.dirname(fileURLToPath(import.meta.url)); } catch (e) {}
  const candidatos = [
    process.env.SWEPH_EPHE_PATH,
    path.join(process.cwd(), 'netlify', 'ephe'),
    aqui && path.join(aqui, '..', 'ephe'),
    aqui && path.join(aqui, '..', '..', 'netlify', 'ephe'),
    '/var/task/netlify/ephe'
  ].filter(Boolean);
  EPHE = candidatos.find((p) => { try { return fs.existsSync(path.join(p, 'seas_18.se1')); } catch (e) { return false; } }) || '';
  return EPHE;
};

// ─── fuso horário: hora local → UTC, com o histórico do fuso (Intl/ICU) ───
// O Node traz o banco de fusos completo (inclusive os horários de verão
// antigos do Brasil). O deslocamento é o da DATA do nascimento, não o de hoje.
const offsetMin = (ms, tz) => {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(new Date(ms));
  const g = (t) => Number((p.find((x) => x.type === t) || {}).value);
  return Math.round((Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - ms) / 60000);
};

export const fusoValido = (tz) => {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
};

// devolve { utcMs, offset (minutos, ex.: -180) }
export const localParaUtc = (ano, mes, dia, hora, minuto, tz, offsetManual) => {
  const local = Date.UTC(ano, mes - 1, dia, hora, minuto);
  if (typeof offsetManual === 'number' && isFinite(offsetManual)) return { utcMs: local - offsetManual * 60000, offset: offsetManual, manual: true };
  let off = offsetMin(local, tz);
  let utc = local - off * 60000;
  const off2 = offsetMin(utc, tz);
  if (off2 !== off) { off = off2; utc = local - off * 60000; }
  return { utcMs: utc, offset: off, manual: false };
};

// ─── os pontos ────────────────────────────────────────────────────────────
const CORPOS = [
  ['sol', C.SE_SUN], ['lua', C.SE_MOON], ['mercurio', C.SE_MERCURY], ['venus', C.SE_VENUS],
  ['marte', C.SE_MARS], ['jupiter', C.SE_JUPITER], ['saturno', C.SE_SATURN], ['urano', C.SE_URANUS],
  ['netuno', C.SE_NEPTUNE], ['plutao', C.SE_PLUTO],
  ['nodo', C.SE_TRUE_NODE],      // Nodo Norte verdadeiro
  ['lilith', C.SE_MEAN_APOG],    // Lilith média
  ['quiron', C.SE_CHIRON], ['ceres', C.SE_CERES], ['palas', C.SE_PALLAS], ['juno', C.SE_JUNO], ['vesta', C.SE_VESTA]
];
const PRECISA_SEAS = { quiron: 1, ceres: 1, palas: 1, juno: 1, vesta: 1 };

const norm = (x) => ((x % 360) + 360) % 360;
const r4 = (x) => Math.round(x * 1e4) / 1e4;

// entrada: { data:'AAAA-MM-DD', hora:'HH:MM', horaDesconhecida, lat, lon, tz, offsetManual? }
export const calcular = (e) => {
  const m = String(e.data || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error('data inválida');
  const ano = +m[1], mes = +m[2], dia = +m[3];
  if (ano < 1800 || ano > 2399) throw new Error('ano fora do intervalo 1800–2399');
  const semHora = !!e.horaDesconhecida;
  const h = semHora ? ['12', '00'] : String(e.hora || '').match(/^(\d{2}):(\d{2})$/)?.slice(1);
  if (!h) throw new Error('hora inválida');
  const lat = Number(e.lat), lon = Number(e.lon);
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error('local inválido');
  const tz = String(e.tz || '');
  const om = e.offsetManual === '' || e.offsetManual == null ? null : Number(e.offsetManual);
  if (om == null && !fusoValido(tz)) throw new Error('fuso horário inválido');

  const { utcMs, offset, manual } = localParaUtc(ano, mes, dia, +h[0], +h[1], tz, om);
  const u = new Date(utcMs);
  const jd = sweph.utc_to_jd(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), 0, C.SE_GREG_CAL);
  if (jd.flag !== C.OK) throw new Error('data fora do calendário: ' + jd.error);
  const jdUt = jd.data[1];

  const pasta = acharEphe();
  if (pasta) sweph.set_ephe_path(pasta);
  const flag = (pasta ? C.SEFLG_SWIEPH : C.SEFLG_MOSEPH) | C.SEFLG_SPEED;
  const avisos = [];
  if (!pasta) avisos.push('Arquivos de efemérides não encontrados: cálculo pelo modo Moshier, sem Quíron e asteroides.');

  const pontos = {};
  CORPOS.forEach(([k, id]) => {
    if (!pasta && PRECISA_SEAS[k]) return;
    const r = sweph.calc_ut(jdUt, id, flag);
    if (r.flag < 0) { avisos.push(k + ': ' + r.error); return; }
    pontos[k] = { lon: r4(r.data[0]), lat: r4(r.data[1]), vel: r4(r.data[3]) };   // lat = latitude eclíptica (esfera 3D)
  });

  // obliquidade da eclíptica (para desenhar o equador na esfera 3D)
  let eps = 23.44;
  try { const n = sweph.calc_ut(jdUt, C.SE_ECL_NUT, flag); if (n.flag >= 0) eps = r4(n.data[0]); } catch (e) {}

  let casas = null, sistema = null, armc = null;
  if (!semHora) {
    // 'T' = topocêntrico (Polich-Page), refinamento do Placidus feito no século 20
    sistema = 'topocêntricas';
    let hs = Math.abs(lat) < 66 ? sweph.houses(jdUt, lat, lon, 'T') : null;
    if (!hs || hs.flag !== C.OK || !hs.data || !hs.data.houses) {
      // perto dos polos as casas se deformam demais: Porfírio
      hs = sweph.houses(jdUt, lat, lon, 'O'); sistema = 'Porfírio (o topocêntrico não funciona bem nesta latitude)';
      avisos.push('Nascimento perto do polo: casas por Porfírio.');
    }
    casas = hs.data.houses.slice(0, 12).map(r4);
    pontos.asc = { lon: r4(hs.data.points[0]) };
    pontos.mc = { lon: r4(hs.data.points[1]) };
    armc = r4(hs.data.points[2]);   // tempo sideral local em graus (horizonte e meridiano na esfera 3D)
    // Parte da Fortuna: de dia Asc + Lua − Sol; de noite Asc + Sol − Lua.
    // Dia = Sol acima do horizonte = casas 7 a 12.
    const diurno = norm(pontos.sol.lon - pontos.asc.lon) >= 180;
    pontos.fortuna = {
      lon: r4(norm(diurno ? pontos.asc.lon + pontos.lua.lon - pontos.sol.lon : pontos.asc.lon + pontos.sol.lon - pontos.lua.lon)),
      diurno
    };
  }

  return {
    versao: 2,   // 2 = com latitude dos pontos, obliquidade e ARMC (03/11/2026, esfera 3D)
    motor: 'Swiss Ephemeris ' + sweph.version() + (pasta ? '' : ' (Moshier)'),
    zodiaco: 'tropical',
    casasSistema: sistema,
    horaDesconhecida: semHora,
    utc: u.toISOString(),
    eps, armc, geoLat: Math.round(lat * 1e4) / 1e4,
    offset, offsetManual: manual,
    jdUt: Math.round(jdUt * 1e6) / 1e6,
    pontos, casas, avisos
  };
};
