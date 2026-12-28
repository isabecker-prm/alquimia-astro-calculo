# Calculador do mapa natal · Alquimia das Virtudes

Este repositório é o código-fonte do cálculo do mapa natal usado na Área do Cliente do site
[alquimiadasvirtudes.com](https://alquimiadasvirtudes.com). Ele é público porque usa a
**Swiss Ephemeris**, da Astrodienst AG, distribuída sob a GNU Affero General Public License
(AGPL). Por essa licença, quem usa o cálculo pela internet tem direito de ver o código que roda.

## O que ele calcula

- Zodíaco tropical.
- Sol, Lua, Mercúrio, Vênus, Marte, Júpiter, Saturno, Urano, Netuno e Plutão.
- Nodo Norte verdadeiro e Lilith média.
- Quíron e os asteroides Ceres, Palas, Juno e Vesta.
- Casas topocêntricas, Polich-Page (Porfírio acima de 66° de latitude), Ascendente e Meio do Céu.
- Parte da Fortuna diurna e noturna.
- Para a esfera 3D: latitude eclíptica de cada ponto, obliquidade da eclíptica e tempo sideral local.

O fuso horário de cada data, inclusive os horários de verão antigos, vem do banco de fusos do
próprio Node (Intl/ICU).

## Arquivos

- `netlify/functions/_astro.mjs`: o cálculo.
- `netlify/functions/astro-calculo.mjs`: a função que recebe os dados de nascimento e devolve o cálculo (`POST /api/astro/calcular`).
- `netlify/ephe/`: os arquivos de efemérides da Swiss Ephemeris (`sepl_18`, `semo_18`, `seas_18`), que cobrem os anos de 1800 a 2399.

## Como usar

```
POST /api/astro/calcular
{ "entrada": { "data": "1978-07-20", "hora": "04:33", "lat": -23.55, "lon": -46.63, "tz": "America/Sao_Paulo" } }
```

Sem a hora de nascimento, mande `"horaDesconhecida": true`. O mapa sai sem Ascendente, casas e Parte da Fortuna.

## Licença

- Este código: GNU Affero General Public License v3 ou posterior (arquivo `LICENSE`).
- Swiss Ephemeris: Copyright Astrodienst AG, Suíça. Usada sob a AGPL (condições em `LICENSE-SwissEphemeris.txt`).
- O pacote `sweph` (ligação da Swiss Ephemeris com o Node) é de Timotej Valentin Rojko (https://github.com/timotejroiko/sweph).

Os textos, as leituras e o resto do site da Alquimia das Virtudes não fazem parte deste repositório.
