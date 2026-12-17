import { STYLES } from "../ui/styles";

const FONTS = `
@font-face { font-family: "Nunito"; font-style: normal; font-weight: 200 1000; src: url("fonts/nunito.woff2") format("woff2"); }
@font-face { font-family: "Nunito"; font-style: italic; font-weight: 200 1000; src: url("fonts/nunito-italic.woff2") format("woff2"); }
`;

export const POPUP_STYLES = `${FONTS}${STYLES}
html, body { margin: 0; padding: 0; background: transparent; }
.hub { box-sizing: border-box; width: 380px; align-items: stretch; background: var(--bg); }
.hub h3 { margin: 0; font: 600 12px var(--sans); letter-spacing: .09em; text-transform: uppercase; color: var(--muted); }
.hub .ph { padding: 12px 20px 10px; }
.tot { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 12px 20px; border-bottom: 1px solid var(--rule); }
.tot h3 { margin: 0 0 4px; }
.tot .small { margin: 0; max-width: 230px; }
.tnum { font: 300 60px/0.9 var(--sans); letter-spacing: -0.04em; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tnum span { margin-left: 6px; font-size: 18px; letter-spacing: 0; color: var(--muted); }
.csec h3 { padding: 10px 20px 2px; }
.crow { display: flex; align-items: center; gap: 6px; padding: 0 12px 0 20px; border-bottom: 1px solid var(--rule); }
.crow:last-child { border-bottom: 0; }
.cmain { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 6px 0; color: inherit; text-decoration: none; }
.cmain:hover .cname { text-decoration: underline; text-decoration-color: var(--rule); text-underline-offset: 3px; }
.cmain:focus-visible { outline: 3px solid var(--muted); outline-offset: 1px; }
.cinfo { flex: 1; min-width: 0; }
.cname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; font-size: 16px; }
.ctag { margin-left: 6px; font-size: 12px; font-weight: 400; color: var(--muted); }
.cmeta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.cgrade { min-width: 58px; text-align: right; }
.cgrade b { display: block; font: 600 30px/1 var(--sans); }
.cgrade time { display: block; margin-top: 2px; font-size: 10.5px; color: var(--muted); white-space: nowrap; }
.crow.none .cgrade b { font-weight: 300; color: var(--muted); }
.hub .foot { padding: 8px 20px 10px; }
.empty { margin: 0; padding: 16px 20px 20px; font: italic 14px var(--serif); }
`;