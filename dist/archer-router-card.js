// archer-router-card.js — a Home Assistant card for a TP-Link router (TP-Link Router integration, plus UPnP for the internet line).
(() => {
const CARD_VERSION = '1.2.0';
const STYLE = `
  /* Colours, surfaces, borders, corners and font come from the HA theme; the fallbacks only apply when the theme has none.
     The accent can be set from the theme with --netcard-accent. */
  :host { --rp-accent: var(--netcard-accent, #4acbd6); --rp-ok: var(--success-color, #3fb950); --rp-warn: var(--warning-color, #f0a530); --rp-danger: var(--error-color, #e5484d); --rp-text: var(--primary-text-color); --rp-muted: var(--secondary-text-color); --rp-line: var(--ha-card-border-color, var(--divider-color)); --rp-bw: var(--ha-card-border-width, 1px); --rp-fill: var(--frosted-glass-control-surface, color-mix(in srgb, var(--primary-text-color) 6%, transparent)); --rp-r: calc(var(--ha-card-border-radius, 24px) - 10px); }
  ha-card { position: relative; overflow: hidden; padding: 0; container-type: inline-size; font-family: var(--ha-font-family-body, inherit); }
  .toggle { width: 46px; height: 26px; flex: none; position: relative; border: 0; border-radius: 999px; background: var(--rp-fill); outline: var(--rp-bw) solid var(--rp-line); cursor: pointer; transition: background .2s, box-shadow .2s; }
  .toggle::after { content: ''; position: absolute; top: 3px; inset-inline-start: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--rp-muted); transition: inset-inline-start .2s, background .2s; }
  .toggle[aria-pressed=true] { background: var(--rp-accent); outline-color: var(--rp-accent); }
  .toggle[aria-pressed=true]::after { inset-inline-start: 23px; background: var(--text-primary-color, #fff); }
  /* Header: logo tile, the device name and its firmware under it, like the author's other cards. */
  .head { display: flex; align-items: center; gap: 12px; padding: 16px 18px 0; min-width: 0; }
  .head .badge { flex: none; width: 40px; height: 40px; border-radius: var(--card-badge-radius, 10px); display: grid; place-items: center; background: var(--rp-accent); box-shadow: 0 2px 10px color-mix(in srgb, var(--rp-accent) 45%, transparent); }
  .head .badge ha-icon { color: #fff; --mdc-icon-size: 26px; }
  .head .badge img { display: block; width: 82%; height: 82%; object-fit: contain; }
  .head .badge.logo { background: #fff; box-shadow: none; }
  .head .badge img[hidden], .head .badge ha-icon[hidden] { display: none; }
  .head .ttl { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .head .ttl b, .head .ttl small { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .head .title { font-size: var(--card-title-size, 1.1rem); font-weight: var(--card-title-weight, 500); }
  .head small { font-size: var(--card-sub-size, .85rem); color: var(--rp-muted); }
  .head .pill { flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; color: var(--rp-ok); background: color-mix(in srgb, var(--rp-ok) 14%, transparent); cursor: pointer; }
  .head .pill ha-icon { --mdc-icon-size: 16px; }
  /* Parts of the line under the name open their entity. */
  .lnk { cursor: pointer; border-radius: 6px; padding: 0 2px; transition: background .15s, box-shadow .15s; }
  .lnk:hover { background: color-mix(in srgb, var(--rp-accent) 16%, transparent); }
  .head .pill.danger { color: var(--rp-danger); background: color-mix(in srgb, var(--rp-danger) 14%, transparent); }
  .head .pill[hidden] { display: none; }
  /* Fixed height: the card never changes size when you switch sections. */
  .hero { flex: none; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: center; gap: 12px; }
  /* The photo keeps its proportions at any card width: a fixed-height frame, the picture contained inside it. */
  .board { position: relative; width: 100%; max-width: 260px; height: 170px; justify-self: center; display: grid; place-items: center; border-radius: 18px; }
  .board img[hidden] { display: none; }
  .board ha-icon { color: var(--rp-accent); --mdc-icon-size: 72px; }
  .board ha-icon[hidden] { display: none; }
  /* Two equal columns: the rings stay the same size whatever the text under them (a long line wraps at its separator). */
  .gauges { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .gauge { position: relative; display: grid; align-content: start; justify-items: center; min-width: 0; cursor: pointer; }
  .gauge svg { width: 100%; max-width: 132px; overflow: visible; }
  .gauge .track { fill: none; stroke: var(--rp-fill); stroke-width: 9; stroke-linecap: round; }
  .gauge .arc { fill: none; stroke: var(--rp-accent); stroke-width: 9; stroke-linecap: round; transition: stroke-dashoffset .6s ease, stroke .3s; }
  /* The rings take the colour of how much is used: green, then orange, then red (theme colours). */
  .gauge.ok .arc { stroke: var(--rp-ok); }
  .gauge.warn .arc { stroke: var(--rp-warn); }
  .gauge.danger .arc { stroke: var(--rp-danger); }
  .gauge .val { font-size: 22px; font-weight: 800; fill: var(--rp-text); text-anchor: middle; dominant-baseline: middle; }
  .gauge .unit { font-size: 11px; font-weight: 600; fill: var(--rp-muted); text-anchor: middle; }
  .gauge .lbl { margin-top: -6px; font-size: 13px; font-weight: 700; letter-spacing: .5px; }
  .gauge .sub { max-width: 100%; font-size: 12px; line-height: 1.25; color: var(--rp-muted); text-align: center; }
  .tabs { flex: none; display: grid; grid-template-columns: repeat(var(--n, 4), auto); justify-content: stretch; gap: 4px; padding: 4px; border-radius: var(--rp-r); background: var(--rp-fill); }
  .tabs button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 6px; min-width: 0; white-space: nowrap; border: 0; border-radius: max(4px, calc(var(--rp-r) - 4px)); color: var(--rp-muted); background: transparent; font: inherit; font-size: 14px; cursor: pointer; }
  .tabs button ha-icon { --mdc-icon-size: 18px; }
  .tabs button.active { background: var(--pick-bg); color: var(--pick-fg); box-shadow: var(--pick-ring); font-weight: 600; }
  /* Narrow cards: only the open tab keeps its label. */
  /* Narrow card: every tab keeps its name, under its icon and a little smaller, so all of them fit. */
  @container (max-width: 440px) { .tabs { grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); } .tabs button { flex-direction: column; gap: 2px; padding: 6px 2px; font-size: 11px; } .tabs button .lbl { max-width: 100%; overflow: hidden; text-overflow: ellipsis; } .tabs button.active { grid-column: span 1; } }
  .act { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 7px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); background: transparent; color: var(--rp-text); font: inherit; text-align: start; cursor: pointer; transition: background .2s, border-color .2s; }
  .act ha-icon { flex: none; color: var(--rp-accent); --mdc-icon-size: 20px; }
  .act span { display: flex; flex-direction: column; min-width: 0; }
  .act b { font-size: 14px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .act small { font-size: 12px; line-height: 1.25; color: var(--rp-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .act.wide { grid-column: span 2; }
  .act.armed { border-color: var(--rp-accent); background: color-mix(in srgb, var(--rp-accent) 16%, transparent); }
  .act.armed small { color: var(--rp-accent); font-weight: 600; }
  .act.running ha-icon { animation: rp-spin 1.2s linear infinite; }
  /* Like the author's other cards: an outline like the lines under it, filled with the accent only while it runs. */
  .act.running, .act.running:disabled { opacity: 1; border-color: var(--rp-accent); background: var(--rp-accent); color: var(--text-primary-color, #fff); }
  .act.running ha-icon, .act.running small { color: var(--text-primary-color, #fff); }
  .act:disabled { cursor: default; opacity: .55; }
  @keyframes rp-spin { to { transform: rotate(360deg); } }
  .rows { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: min-content; align-content: start; gap: 8px; overflow-y: auto; overscroll-behavior: auto; scrollbar-width: none; padding: 10px 6px 12px; margin: -10px -6px -12px; } /* room for the hover glow, which a scrolling box would cut */
  .rows::-webkit-scrollbar { display: none; }
  /* A small heading over a group of tiles inside a section. */
  .grp { grid-column: 1 / -1; margin: 6px 2px -2px; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--rp-muted); }
  .grp:first-child { margin-top: 0; }
  /* A row of small tiles (the router's ports), each one opens its entity. */
  .chips { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(var(--c, 5), minmax(0, 1fr)); gap: 8px; }
  .tile.chip { flex-direction: column; align-items: center; justify-content: center; gap: 0; padding: 6px 4px; text-align: center; }
  .tile.chip > span { display: block; max-width: 100%; }
  .tile.chip .k { font-size: 11px; }
  .tile.chip .v { font-size: 13px; }
  /* Tiles a little smaller inside the sections, in proportion to the card. */
  :host .tile, :host .act { padding: 5px 9px; gap: 8px; }
  :host .tile ha-icon, :host .act ha-icon { --mdc-icon-size: 18px; }
  /* Switches in proportion to the smaller tiles. */
  :host .toggle { width: 34px; height: 20px; }
  :host .toggle::after { top: 3px; width: 14px; height: 14px; }
  :host .toggle[aria-pressed=true]::after { inset-inline-start: 17px; }
  .tile .chev { margin-inline-start: auto; color: var(--rp-muted); --mdc-icon-size: 18px; }
  /* Pop-up: smaller than the card, on the theme's glass, with a Back button; the page keeps scrolling. */
  .pop { position: absolute; inset: 64px 12px 12px; z-index: 3; display: flex; flex-direction: column; gap: 10px; padding: 12px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); background: var(--card-popup-background, color-mix(in srgb, var(--ha-card-background, var(--card-background-color, #1c1c1c)) 90%, transparent)); -webkit-backdrop-filter: var(--card-popup-backdrop-filter, blur(10px)); backdrop-filter: var(--card-popup-backdrop-filter, blur(10px)); box-shadow: 0 14px 40px rgba(0,0,0,.45); }
  .pop[hidden] { display: none; }
  /* Every pop-up sits in the middle of the card, each at its own size, and keeps one size while it is open. A pop-up that always shows the same things is just big
     enough to show them without scrolling; a list (Connected devices) has one fixed size and scrolls inside only when
     it is longer. Never bigger than the card. */
  :host .pop { top: 50%; bottom: auto; max-height: calc(100% - 24px); box-sizing: border-box; transform: translateY(-50%); animation: net-pop-in .22s ease-out; }
  @keyframes net-pop-in { from { opacity: 0; } to { opacity: 1; } } /* a fade only: nothing grows or moves after it appears */
  :host .pop-list { flex: 0 1 auto; }
  :host .pop[data-pop="clients"] { height: min(calc(100% - 24px), 380px); }
  :host .pop[data-pop="clients"] .pop-list { flex: 1 1 auto; }
  .pop-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .pop-head b { font-size: 15px; }
  .pop-head small { margin-inline-start: auto; color: var(--rp-muted); font-size: 12px; white-space: nowrap; }
  .back { display: inline-flex; align-items: center; gap: 2px; min-height: 34px; margin-inline-start: -6px; padding: 4px 12px 4px 4px; border: 0; border-radius: 999px; color: color-mix(in srgb, var(--rp-accent) 55%, var(--primary-text-color)); background: color-mix(in srgb, var(--rp-accent) 13%, transparent); font: inherit; font-weight: 600; cursor: pointer; }
  .back:hover { background: color-mix(in srgb, var(--rp-accent) 22%, transparent); }
  .back ha-icon { --mdc-icon-size: 22px; }
  .pop .rc { flex: none; margin-inline-start: auto; padding: 4px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: 999px; background: transparent; color: var(--rp-text); font: inherit; font-size: 11px; cursor: pointer; transition: box-shadow .2s, color .2s, border-color .2s; }
  .pop .rc.armed { color: var(--rp-warn); border-color: var(--rp-warn); }
  /* Wi-Fi password pop-up: the QR code to scan, on white so phones read it in dark mode too. */
  .pop .qrbox { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 6px 0 2px; }
  .pop .qrbox svg { width: min(210px, 70%); height: auto; border-radius: 10px; }
  .pop .qrbox small { color: var(--rp-muted); font-size: 11px; }
  .pop .rc.done { color: var(--rp-ok, #34b870); border-color: currentColor; }
  /* A small tile that opens a pop-up (the passwords): its arrow sits where a switch would. */
  :host .tile.third > .chev { grid-area: t; margin: 0; justify-self: end; }
  .pop-list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: auto; display: grid; grid-auto-rows: min-content; gap: 6px; padding: 6px; margin: -6px; }
  /* Only a tab with more lines than fit scrolls, inside the card; a fade shows there's more below. */
  .rows.more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }
  .rows.more.end { -webkit-mask-image: none; mask-image: none; }
  .tile { position: relative; overflow: hidden; display: flex; align-items: center; gap: 10px; min-width: 0; padding: 7px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); }
  .tile.link { cursor: pointer; }
  /* Hover, as on the author's other cards: a shadow with a thin accent ring before the tap, on everything you can tap. */
  .tile, .act, .tabs button, .head .pill { transition: box-shadow .2s ease, background .2s ease, filter .2s ease; }
  .head .pill:hover { box-shadow: var(--card-hover); }
  /* One hover for everything you can tap: the same shadow and thin accent ring as on the author's other cards. */
  .tile.wide { grid-column: span 2; }
  .tile ha-icon { flex: none; color: var(--rp-accent); --mdc-icon-size: 20px; }
  /* Alerts look the same in every card: the whole tile gets a light tint of the alert colour and the value takes that colour. */
  .tile.warn .v { color: var(--rp-warn); }
  .tile.danger .v { color: var(--rp-danger); }
  .tile.tile.warn { background-image: linear-gradient(color-mix(in srgb,var(--rp-warn) 16%,transparent),color-mix(in srgb,var(--rp-warn) 16%,transparent)); }
  .tile.tile.danger { background-image: linear-gradient(color-mix(in srgb,var(--rp-danger) 16%,transparent),color-mix(in srgb,var(--rp-danger) 16%,transparent)); }
  .tile.ok .v { color: var(--rp-ok); }
  .tile div { display: flex; flex-direction: column; min-width: 0; }
  .tile .k { font-size: 12px; line-height: 1.25; color: var(--rp-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .v { font-size: 15px; line-height: 1.3; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--rp-fill); }
  .tile .bar span { display: block; height: 100%; border-radius: 0 3px 3px 0; background: var(--rp-accent); }
  .tile.warn .bar span { background: var(--rp-warn); }
  .tile.danger .bar span { background: var(--rp-danger); }
  /* Network cards: a switch inside a tile, a photo that opens the admin page. */
  .tile .toggle { margin-inline-start: auto; }
  .tile .toggle:disabled { opacity: .5; cursor: default; }
  .tile.off ha-icon { color: var(--rp-muted); }
  .board { cursor: default; }
  .board.link { cursor: pointer; }
  .board img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 8px 18px rgba(0,0,0,.30)); }
  /* Six columns: a tile takes half a row, a switch tile a third (three in a row), a wide tile the whole row. */
  :host .rows { gap: 6px; grid-template-columns: repeat(6, minmax(0, 1fr)); }
  :host .rows > * { grid-column: span 3; }
  :host .rows > .grp, :host .rows > .chips, :host .rows > .wide { grid-column: 1 / -1; }
  :host .rows > .third { grid-column: span 2; }
  /* A third-width tile: icon and name on top, the value and its switch below. */
  :host .tile.third { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "i k k" "v v t"; column-gap: 6px; row-gap: 1px; align-items: center; padding: 6px 8px 7px; }
  :host .tile.third > ha-icon { grid-area: i; --mdc-icon-size: 16px; }
  :host .tile.third > div { display: contents; }
  :host .tile.third .k { grid-area: k; }
  :host .tile.third .v { grid-area: v; }
  :host .tile.third .toggle { grid-area: t; margin: 0; }
  .board:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  /* A fixed size, set by the Overview section; only a much longer section scrolls inside the card, so the card never jumps. */
  .body { box-sizing: border-box; padding: 12px 18px 14px; display: flex; flex-direction: column; gap: 14px; overflow: hidden; height: var(--netcard-height, 520px); }
  /* Once measured, the list area takes the height the Overview needs (see _size). */
  .body.sized { height: auto; }
  .body.sized .rows { flex: none; box-sizing: border-box; }
  /* Each tile reads title first: its name in bold, the reading under it a little smaller (status colours stay). */
  :host .tile .k { font-size: 13px; font-weight: 600; color: var(--rp-text); }
  :host .tile .v { font-size: 12px; font-weight: 500; color: var(--rp-muted); }
  :host .tile.ok .v { color: var(--rp-ok); }
  :host .tile.warn .v, :host .tile.warn ha-icon { color: var(--rp-warn); }
  :host .tile.danger .v, :host .tile.danger ha-icon { color: var(--rp-danger); }
  :host .act b { font-size: 13px; font-weight: 600; }
  :host .act small { font-size: 12px; }
  /* Schedules (as on the boiler and AC cards): a list of schedules, and a form with a 24-hour time wheel and day buttons. */
  /* Schedules pop-up (System → Schedules): one fixed size like the other list pop-ups; it scrolls inside only when needed. */
  :host .pop[data-pop="schedule"] { height: min(calc(100% - 24px), 420px); }
  :host .pop[data-pop="schedule"] .pop-list { flex: 1 1 auto; }
  .sch-page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; min-width: 0; }
  .sch-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto auto; gap: 6px; align-items: center; min-width: 0; padding: 7px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); }
  .sch-row > ha-icon { color: var(--rp-accent); --mdc-icon-size: 20px; }
  .sch-row.off > ha-icon { color: var(--rp-muted); }
  .sch-row > div { display: flex; flex-direction: column; min-width: 0; }
  .sch-row strong { font-size: 17px; line-height: 1.25; font-variant-numeric: tabular-nums; }
  .sch-row small { font-size: 12px; color: var(--rp-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sch-ib { width: 34px; height: 34px; border: 0; border-radius: 50%; display: grid; place-items: center; color: var(--rp-muted); background: transparent; cursor: pointer; }
  .sch-ib ha-icon { --mdc-icon-size: 18px; }
  .sch-ib.confirm { color: var(--rp-danger); background: color-mix(in srgb, var(--rp-danger) 14%, transparent); }
  .sch-empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 6px; text-align: center; }
  .sch-empty .illus { display: grid; place-items: center; width: 72px; height: 72px; border-radius: 22px; color: var(--rp-accent); background: color-mix(in srgb, var(--rp-accent) 16%, transparent); }
  .sch-empty .illus ha-icon { --mdc-icon-size: 40px; }
  .sch-empty b { font-size: 15px; }
  .sch-muted { font-size: 12px; color: var(--rp-muted); }
  .sch-btns { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; }
  .sch-primary, .sch-secondary { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 6px 16px; border-radius: 999px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
  .sch-primary { border: 0; background: var(--rp-accent); color: var(--text-primary-color, #fff); }
  .sch-secondary { border: var(--rp-bw) solid var(--rp-line); background: transparent; color: var(--rp-text); }
  .sch-secondary.danger { color: var(--rp-danger); }
  .sch-secondary.danger.confirm { border-color: var(--rp-danger); background: color-mix(in srgb, var(--rp-danger) 14%, transparent); }
  .sch-primary ha-icon, .sch-secondary ha-icon { --mdc-icon-size: 18px; }
  .sch-primary:disabled, .sch-secondary:disabled { opacity: .55; cursor: default; }
  .sch-form { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; min-width: 0; }
  .sch-form h4 { margin: 0; text-align: center; font-size: 15px; font-weight: 600; }
  .sch-lbl { font-size: 12px; font-weight: 600; color: var(--rp-muted); }
  .sch-choice { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .sch-choice button { display: flex; align-items: center; justify-content: center; gap: 6px; min-width: 0; padding: 8px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); background: transparent; color: var(--rp-text); font: inherit; font-size: 13px; cursor: pointer; }
  .sch-choice button ha-icon { color: var(--rp-accent); --mdc-icon-size: 18px; }
  .sch-choice button.on, .sch-days button.on { background: var(--pick-bg); color: var(--pick-fg); box-shadow: var(--pick-ring); font-weight: 600; }
  .sch-choice button:disabled { opacity: .45; cursor: default; }
  .sch-time { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .time-field { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 44px; padding: 6px 8px; box-sizing: border-box; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); background: var(--rp-fill); color: var(--rp-text); font: inherit; font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; cursor: pointer; }
  .time-field.active { border-color: var(--rp-accent); box-shadow: 0 0 0 1px var(--rp-accent) inset; }
  .time-field ha-icon { --mdc-icon-size: 18px; color: var(--rp-muted); }
  .sch-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .sch-days button { min-width: 0; padding: 7px 0; border: var(--rp-bw) solid var(--rp-line); border-radius: 999px; background: transparent; color: var(--rp-text); font: inherit; font-size: 12px; cursor: pointer; }
  /* The wheel opens inside the form (the pop-up scrolls), not over it, so the pop-up's edge never cuts it. */
  .wheel-pop { position: relative; justify-self: center; z-index: 1; width: 230px; max-width: 100%; box-sizing: border-box; padding: 6px; border: var(--rp-bw) solid var(--rp-line); border-radius: 18px; background: var(--card-popup-background, color-mix(in srgb, var(--primary-background-color, #111) 94%, transparent)); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: 0 14px 40px rgba(0, 0, 0, .45); }
  .time-wheel { position: relative; display: flex; align-items: center; justify-content: center; gap: 4px; }
  .wheel-band { position: absolute; left: 4px; right: 4px; top: 72px; height: 36px; border-radius: 10px; background: color-mix(in srgb, var(--rp-text) 12%, transparent); pointer-events: none; }
  .wheel-col { position: relative; height: 180px; width: 44px; overflow-y: scroll; scroll-snap-type: y mandatory; overscroll-behavior: contain; scrollbar-width: none; -webkit-overflow-scrolling: touch; -webkit-mask-image: linear-gradient(transparent, #000 30%, #000 70%, transparent); mask-image: linear-gradient(transparent, #000 30%, #000 70%, transparent); }
  .wheel-col::-webkit-scrollbar { display: none; }
  .wheel-pad { height: 72px; }
  .wheel-item { height: 36px; line-height: 36px; text-align: center; scroll-snap-align: center; color: var(--rp-text); font-size: 20px; font-variant-numeric: tabular-nums; opacity: .45; cursor: pointer; user-select: none; }
  .wheel-item.on { opacity: 1; font-weight: 700; }
  .wheel-unit { font-size: 12px; color: var(--rp-muted); margin-inline-end: 6px; }
  .wheel-actions { display: flex; justify-content: flex-end; padding: 4px 4px 0; }
  .wheel-done { border: 0; border-radius: 999px; padding: 5px 14px; background: var(--rp-accent); color: var(--text-primary-color, #fff); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }

`;
/* ---------- Archer Router Card: a TP-Link router through the TP-Link Router integration (+ UPnP for the internet line) ---------- */
// An entity is found by the end of its unique id ("<entry>_tplink_router_<key>"). Newer versions of the integration
// give each entity a translation key (its key), which the page already has; older ones need the unique id from the
// entity registry. Without either, the default entity id is used instead.
const uid = (suffix, idRe) => (e) => {
  if (e.platform !== 'tplink_router') return false;
  if (uniqueIdOf(e) !== undefined) return String(uniqueIdOf(e)).endsWith(suffix);
  if (e.translation_key && `tplink_router_${e.translation_key}`.endsWith(suffix)) return true;
  return !!idRe && idRe.test(e.entity_id);
};
const upnp = (key, domain) => (e) => e.platform === 'upnp' && e.translation_key === key && (!domain || e.entity_id.startsWith(`${domain}.`));
const PORTS = [0, 1, 2, 3, 4];
/** Whether the router is online: its own internet status first, else UPnP/IGD's WAN status; undefined when neither knows. */
const internetOn = (card) => {
  const s = card._s('internet')?.state;
  if (s && !['unknown', 'unavailable'].includes(s)) return s === 'connected';
  const w = card._s('wan')?.state;
  return w === 'on' ? true : w === 'off' ? false : undefined;
};
/** The entity the Internet tile and the pill open: the one the status came from. */
const internetRole = (card) => (['unknown', 'unavailable', undefined].includes(card._s('internet')?.state) ? 'wan' : 'internet');
const PROFILE = {
  tag: 'archer-router-card',
  cardName: 'Archer Router Card',
  description: 'A TP-Link router: CPU and memory rings, internet, Wi-Fi switches, clients, ports and restart. Tap the photo for its admin page.',
  integration: 'tplink_router',
  accent: '#4acbd6',
  logo: 'data:image/webp;base64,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',
  photo: 'data:image/webp;base64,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',
  // Entities matched by the end of their unique id: only this integration's registry entries are read for them.
  uniqueIds: true,
  photoAlt: 'TP-Link router',
  notFound: 'No TP-Link router found. Add the TP-Link Router integration, or pick the router in the card editor.',
  isDevice: (d, hass) => Object.values(hass.entities).some((e) => e.device_id === d.id && e.platform === 'tplink_router' && uid('_cpu_used', /^sensor\..*_cpu_used$/)(e)),
  // The router's UPnP device (internet status, speed and traffic) is matched by its model.
  extraDevices: (hass, dev) => Object.values(hass.devices).filter((d) => d.id !== dev.id && d.model && dev.model && d.model === dev.model
    && Object.values(hass.entities).some((e) => e.device_id === d.id && e.platform === 'upnp')).map((d) => d.id),
  keys: {
    cpu: uid('_cpu_used', /^sensor\..*_cpu_used$/), ram: uid('_memory_used', /^sensor\..*_memory_used$/),
    clients: uid('_router_clients_total', /^sensor\..*_total_clients$/), wired: uid('_router_wired_clients_total', /^sensor\..*_total_wired_clients$/), wifi: uid('_router_wifi_clients_total', /^sensor\..*_total_main_wifi_clients$/), guest: uid('_router_guest_wifi_clients_total', /^sensor\..*_total_guest_wifi_clients$/), iot: uid('_router_iot_clients_total', /^sensor\..*_total_iot_clients$/),
    openvpn: uid('_openvpn_clients_total', /^sensor\..*_total_openvpn_clients$/), pptp: uid('_pptpvpn_clients_total', /^sensor\..*_total_pptp_clients$/), dhcp_res: uid('_dhcp_reservations', /^sensor\..*_dhcp_reservations$/),
    wan_uptime: uid('_wan_ipv4_uptime', /^sensor\..*_wan_uptime$/), wan_ip: uid('_wan_ipv4_addr', /^sensor\..*_wan_ipv4_address$/), lan_ip: uid('_lan_ipv4_addr', /^sensor\..*_lan_ipv4_address$/),
    wifi_24: uid('_wifi_24g', /^switch\.(?!.*_(guest|iot)_wifi).*(?<!mlo)_wifi_2_4g$/), wifi_5: uid('_wifi_5g', /^switch\.(?!.*_(guest|iot)_wifi).*(?<!mlo)_wifi_5g$/), guest_24: uid('_wifi_guest_24g', /^switch\..*_guest_wifi_2_4g$/), guest_5: uid('_wifi_guest_5g', /^switch\..*_guest_wifi_5g$/),
    iot_24: uid('_iot_24g', /^switch\..*_iot_wifi_2_4g$/), iot_5: uid('_iot_5g', /^switch\..*_iot_wifi_5g$/), mlo_24: uid('_wifi_mlo_24g', /^switch\..*_wifi_mlo_2_4g$/), mlo_5: uid('_wifi_mlo_5g', /^switch\..*_wifi_mlo_5g$/),
    dhcp: uid('_lan_ipv4_dhcp_enable', /^switch\..*_lan_ipv4_dhcp_server$/), access: uid('_access_control', /^switch\..*_access_control$/), vpn_openvpn: uid('_openvpn', /^switch\..*_vpn_server_openvpn$/), vpn_pptp: uid('_pptpvpn', /^switch\..*_vpn_server_pptp$/), vpn_client: uid('_vpn_client', /^switch\..*_vpn_client$/),
    reboot: (e) => e.entity_id.startsWith('button.') && uid('_reboot', /_reboot$/)(e),
    wan_ipv6_on: uid('_wan_ipv6_enabled', /^sensor\..*_wan_ipv6_enabled$/), wan_ipv6: uid('_wan_ipv6_addr', /^sensor\..*_wan_ipv6_address$/),
    fetching: uid('_scanning', /^switch\..*_router_data_fetching$/), vpn_ipsec: uid('_ipsec', /^switch\..*_vpn_server_ipsec$/),
    ...Object.fromEntries(PORTS.flatMap((p) => [[`port${p}_speed`, uid(`_port_${p}_link_speed`, new RegExp(`^sensor\\..*_port_${p}_link_speed$`))], [`port${p}_link`, uid(`_port_${p}_connectivity`, new RegExp(`^binary_sensor\\..*_port_${p}_connectivity$`))]])),
    // The router's own internet status (integration 2.50+), read first; UPnP/IGD's WAN status is the fallback.
    internet: uid('_internet_status', /^sensor\..*_internet_status$/),
    wan: upnp('wan_status', 'binary_sensor'), down: upnp('download_speed'), up: upnp('upload_speed'),
    rx: upnp('data_received'), tx: upnp('data_sent'), uptime: upnp('uptime'),
  },
  labels: { device_id: 'Router', url: 'Admin page address (opened from the photo), e.g. http://192.168.0.1', name: 'Name (default: the router model)', section: 'Section shown first', schedule_tag: `Schedule tag (default: ${'router'})` },
  title: (card, dev) => dev?.name_by_user || (dev?.model ? `${dev.manufacturer ?? 'TP-Link'} ${dev.model}`.replace(/^TP-Link\s+TP-Link/, 'TP-Link') : 'TP-Link Router'),
  /** The line under the name, in parts: [text, entity it opens]. */
  sub: (card, dev) => {
    const h = card._n('uptime');
    return [dev?.sw_version && [`Firmware ${dev.sw_version.split(' ')[0]}`, card._fwEntity(), dev.id && `/config/devices/device/${dev.id}`], h !== undefined && [`Up ${uptimeText(h * 3600)}`, card._map?.uptime]].filter(Boolean);
  },
  clientSource: 'router',
  // The pill opens the entity the status came from.
  pillRole: (card) => internetRole(card),
  pill: (card) => {
    const on = internetOn(card);
    if (on === undefined) return undefined;
    return on ? { text: 'Online', icon: 'mdi:web-check' } : { text: 'Offline', icon: 'mdi:web-off', bad: true };
  },
  gauges: (card) => {
    // Internet speed right now: download under the first ring, upload under the second, one short line each.
    const d = card._n('down'), u = card._n('up');
    return { cpu: card._n('cpu'), cpuSub: d !== undefined ? `↓ ${mbitText(d)}` : '', ram: card._n('ram'), ramSub: u !== undefined ? `↑ ${mbitText(u)}` : '' };
  },
  // Same four sections, in the same order, as the access point card: Overview · Wi-Fi · Clients · System.
  // Schedules (System → Schedules): the Scheduler tag (the card editor can change it) and how the device is named in it.
  scheduleTag: 'router', scheduleWhat: 'router',
  scheduleNoUpdate: "This router's integration has no firmware update entity yet, so only Restart can be scheduled for now.",
  sections: [
    { id: 'overview', label: 'Overview', icon: 'mdi:view-dashboard-outline', tiles: (c) => {
      const on = internetOn(c), known = on !== undefined, wu = c._n('wan_uptime');
      return [
        { group: 'Internet' },
        { icon: on ? 'mdi:web-check' : 'mdi:web-off', k: 'Internet', v: !known ? '—' : on ? 'Connected' : 'Disconnected', role: internetRole(c), lvl: !known ? '' : on ? 'ok' : 'danger' },
        { icon: 'mdi:timer-outline', k: 'Connected for', v: wu !== undefined ? uptimeText(wu) : '—', role: 'wan_uptime' },
        { icon: 'mdi:ip-network-outline', k: 'Public address (WAN)', v: c._s('wan_ip')?.state ?? '—', role: 'wan_ip', wide: true },
        // IPv6 only when the router has it on.
        /^(true|on)$/i.test(c._s('wan_ipv6_on')?.state ?? '') && { icon: 'mdi:ip-network-outline', k: 'IPv6 address (WAN)', v: c._s('wan_ipv6')?.state ?? '—', role: 'wan_ipv6', wide: true },
        { group: 'Traffic' },
        { icon: 'mdi:speedometer', k: 'Speed now', v: `↓ ${mbitText(c._n('down'))} · ↑ ${mbitText(c._n('up'))}`, role: 'down', wide: true },
        { icon: 'mdi:swap-vertical', k: 'Data since restart', v: `↓ ${bytesText(c._n('rx'))} · ↑ ${bytesText(c._n('tx'))}`, role: 'rx', wide: true },
      ];
    } },
    { id: 'wifi', label: 'Wi-Fi', icon: 'mdi:wifi', tiles: (c) => {
      // Grouped by band, three to a row, with the same names as the access point card: Wi-Fi, IoT, Guest.
      const t = (role, icon, k, band) => c._map[role] && { icon, k, v: c._on(role) ? 'On' : c._s(role)?.state === 'off' ? 'Off' : '—', role, toggle: role, third: true, title: `${k} ${band}`, aria: `${k} ${band}` };
      const band = (b, label) => { const list = [t(`wifi_${b}`, 'mdi:wifi', 'Wi-Fi', label), t(`iot_${b}`, 'mdi:home-automation', 'IoT', label), t(`guest_${b}`, 'mdi:account-multiple-outline', 'Guest', label)].filter(Boolean); return list.length ? [{ group: label }, ...list] : []; };
      const mlo = [t('mlo_24', 'mdi:wifi-plus', '2.4 GHz', 'MLO'), t('mlo_5', 'mdi:wifi-plus', '5 GHz', 'MLO')].filter(Boolean);
      // Passwords (router integration with "Read Wi-Fi network names and passwords" on): one tile per network.
      const pw = wifiPasswords(c, (e) => e.device_id === c._dev?.id);
      const nets = (net) => pw.filter((p) => p.a.network === net).map((p) => ({ ...p, band: String(p.a.band ?? '').replace(/GHz$/, ' GHz') })).sort((a, b) => a.band.localeCompare(b.band, undefined, { numeric: true }));
      const pwt = [['host', 'wifi', 'Wi-Fi'], ['iot', 'iot', 'IoT'], ['guest', 'guest', 'Guest']].map(([net, key, k]) => { const n = nets(net); return n.length ? passwordTile(key, 'mdi:wifi-lock', k, n) : null; }).filter(Boolean);
      // Passwords right under the networks, before the multi-link switches (usually off), so they show without scrolling.
      return [...band('24', '2.4 GHz'), ...band('5', '5 GHz'), pwt.length && { group: 'Passwords' }, ...pwt, mlo.length && { group: 'Multi-link (MLO)' }, ...mlo];
    } },
    { id: 'clients', label: 'Clients', icon: 'mdi:devices', tiles: (c) => {
      const v = (r) => { const n = c._n(r); return n === undefined ? '—' : String(Math.round(n)); };
      const vpn = (c._n('openvpn') ?? 0) + (c._n('pptp') ?? 0);
      return [
        // Tap for who is connected, by network.
        (() => { const cl = c._clientList(); return { icon: 'mdi:devices', k: 'All clients', v: v('clients'), role: 'clients', wide: true, pop: cl.count ? { id: 'clients', title: 'Connected devices', sub: `${cl.count} listed`, rows: cl.rows } : undefined }; })(),
        { group: 'By network' },
        { icon: 'mdi:wifi', k: 'Wi-Fi', v: v('wifi'), role: 'wifi' },
        { icon: 'mdi:home-automation', k: 'IoT', v: v('iot'), role: 'iot' },
        { icon: 'mdi:account-multiple-outline', k: 'Guests', v: v('guest'), role: 'guest' },
        { icon: 'mdi:ethernet', k: 'Wired', v: v('wired'), role: 'wired' },
        (c._map.openvpn || c._map.pptp || c._map.dhcp_res) && { group: 'More' },
        (c._map.openvpn || c._map.pptp) && { icon: 'mdi:vpn', k: 'VPN', v: String(vpn), role: c._map.openvpn ? 'openvpn' : 'pptp' },
        c._map.dhcp_res && { icon: 'mdi:format-list-numbered', k: 'DHCP reservations', v: v('dhcp_res'), role: 'dhcp_res' },
      ];
    } },
    { id: 'system', label: 'System', icon: 'mdi:cog-outline', tiles: (c) => {
      const ports = PORTS.filter((p) => c._map[`port${p}_link`] || c._map[`port${p}_speed`]).map((p) => {
        const link = c._s(`port${p}_link`), up = link ? link.state === 'on' : c._n(`port${p}_speed`) > 0;
        return { icon: up ? 'mdi:ethernet' : 'mdi:ethernet-off', k: p === 0 ? 'WAN port' : `LAN ${p}`, v: up ? `Connected · ${linkText(c._n(`port${p}_speed`))}` : 'Not connected', role: `port${p}_speed`, lvl: up ? '' : 'warn', up };
      });
      const sw = (role, icon, k) => c._map[role] && { icon, k, v: c._on(role) ? 'On' : 'Off', role, toggle: role };
      return [
        { group: 'Device' },
        { icon: 'mdi:ip-network', k: 'Router address (LAN)', v: c._s('lan_ip')?.state ?? '—', role: 'lan_ip', wide: true },
        // All the ports in one tile; tap it for a pop-up with each port, its link and speed.
        ports.length && { icon: 'mdi:ethernet', k: 'Ports', v: `${ports.filter((p) => p.up).length} of ${ports.length} connected`, wide: true, pop: { id: 'ports', title: 'Ports', sub: `${ports.filter((p) => p.up).length} of ${ports.length} connected`, rows: ports } },
        { group: 'Services' },
        sw('dhcp', 'mdi:lan-connect', 'DHCP server'), sw('access', 'mdi:shield-account-outline', 'Access control'),
        sw('vpn_openvpn', 'mdi:vpn', 'OpenVPN'), sw('vpn_pptp', 'mdi:vpn', 'PPTP'), sw('vpn_ipsec', 'mdi:vpn', 'IPsec'), sw('vpn_client', 'mdi:shield-lock-outline', 'VPN client'),
        // Turning this off stops Home Assistant from reading the router (the card then stops updating).
        sw('fetching', 'mdi:sync', 'Data updates'),
        { group: 'Actions' },
        { icon: 'mdi:restart', act: { role: 'reboot', label: 'Restart router', sub: 'Everything on the network drops for a minute or two', confirm: true, doneText: 'Restarting…' }, wide: true },
        // Restart or firmware update at set times (Scheduler integration): opens the Schedules pop-up.
        c._schedTile(),
        // The version comes last on all three cards (the access point's System tab and the Raspberry Pi's System tab end with it too).
        { group: 'Software' },
        (() => {
          const id = c._fwEntity(), fw = id ? c._hass.states[id] : undefined, ver = (fw?.attributes?.installed_version ?? c._dev?.sw_version ?? '').split(' ')[0];
          // Opens the firmware's update entity; the router integration has none, so then the router's device page.
          return (id || ver) && { icon: fw?.state === 'on' ? 'mdi:package-up' : 'mdi:package-variant-closed-check', k: 'Firmware', v: fw?.state === 'on' ? `${ver} → ${fw.attributes.latest_version ?? ''}` : `${ver || '—'}${fw ? ' · Up to date' : ''}`, entity: id, path: id ? undefined : c._dev?.id && `/config/devices/device/${c._dev.id}`, lvl: fw?.state === 'on' ? 'warn' : '', wide: !id };
        })(),
        (() => {
          const id = c._fwEntity(), on = id && c._hass.states[id]?.state === 'on';
          if (id) c._map.fw_update = id;
          return id && { icon: on ? 'mdi:download' : 'mdi:refresh', act: { role: 'fw_update', label: on ? 'Install update' : 'Check for updates', sub: on ? 'The router restarts while it updates' : 'Looks for new firmware', confirm: on, doneText: on ? 'Installing…' : 'Checked' } };
        })(),
      ];
    } },
  ],
};

/* ---------- Shared by the network device cards (built from src/base.js) ---------- */
/** Each network card's height on this page, so the router and the access point cards line up. */
const NET_SIZES = (window.__netcardSizes ??= new Map());
const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- Schedules (Scheduler integration), as on the boiler and AC cards ---------- */
const SCH_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SCH_DAY_LABEL = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
const SCH_ACTIONS = { restart: { label: 'Restart', icon: 'mdi:restart' }, update: { label: 'Firmware update', icon: 'mdi:package-up' } };
const SCH_WHEEL_ITEM = 36;
const schPad = (n) => String(n).padStart(2, '0');
const schHhmm = (value) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
  return m ? [Math.min(23, Number(m[1])), Math.min(59, Number(m[2]))] : [0, 0];
};
/** Always a 24-hour time (no AM/PM). */
const schTime = (value) => { const [h, m] = schHhmm(value); return `${schPad(h)}:${schPad(m)}`; };
const schValid = (time) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
const schWheelColumn = (part, values, selected) => `<div class="wheel-col" data-part="${part}" role="listbox" aria-label="${part}" tabindex="0"><div class="wheel-pad"></div>${values.map((v, i) => `<div class="wheel-item${i === selected ? ' on' : ''}" role="option" aria-selected="${i === selected}" data-wheel-value="${v}">${v}</div>`).join('')}<div class="wheel-pad"></div></div>`;
const schWheel = (value) => {
  const [h, m] = schHhmm(value);
  return `<div class="wheel-pop" role="dialog" aria-label="Time"><div class="time-wheel" dir="ltr"><div class="wheel-band"></div>${schWheelColumn('hour', Array.from({ length: 24 }, (_, i) => schPad(i)), h)}<span class="wheel-unit">hours</span>${schWheelColumn('minute', Array.from({ length: 60 }, (_, i) => schPad(i)), m)}<span class="wheel-unit">min</span></div><div class="wheel-actions"><button type="button" class="wheel-done" data-sch="wheel-done">Done</button></div></div>`;
};
/** The value under the band of a wheel column; marks it as selected. */
const schWheelValue = (col) => {
  const items = [...col.querySelectorAll('.wheel-item')];
  const i = Math.max(0, Math.min(items.length - 1, Math.round(col.scrollTop / SCH_WHEEL_ITEM)));
  items.forEach((el, j) => { el.classList.toggle('on', j === i); el.setAttribute('aria-selected', String(j === i)); });
  return items[i]?.dataset.wheelValue;
};
/** The next date a wall-clock time comes round, in Home Assistant's time zone (for a schedule that runs once). */
const schNextDate = (start, now = new Date(), timeZone) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
  const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  if (start <= `${parts.hour}:${parts.minute}`) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};
/** What a schedule does, from its first action. */
const schActionOf = (item) => (item?.timeslots?.[0]?.actions?.[0]?.service === 'update.install' ? 'update' : 'restart');
const schTargetOf = (item) => { const a = item?.timeslots?.[0]?.actions?.[0]; return a?.service_data?.entity_id ?? a?.entity_id; };
/**
 * The Scheduler payload. Restart presses the device's restart button; Firmware update installs the waiting update
 * (a condition on the update entity, so on a night with nothing to install it does nothing and logs no error).
 * No days selected runs once, at the next time it comes round.
 */
const schPayload = (edit, ids, base, tag, now = new Date(), timeZone) => {
  if (!schValid(edit.start)) return undefined;
  const target = edit.action === 'update' ? ids.update : ids.restart;
  if (!target) return undefined;
  const days = SCH_DAYS.filter((d) => edit.days.has(d));
  const once = days.length === 0;
  const slot = { start: `${edit.start}:00`, actions: [edit.action === 'update'
    ? { service: 'update.install', service_data: { entity_id: target } }
    : { service: 'button.press', service_data: { entity_id: target } }] };
  if (edit.action === 'update') Object.assign(slot, { conditions: [{ entity_id: target, value: 'on', match_type: 'is' }], condition_type: 'and', track_conditions: false });
  const repeatDate = edit.item?.repeat_type !== 'single' ? edit.item?.start_date ?? null : null;
  return {
    weekdays: once || days.length === 7 ? ['daily'] : days,
    timeslots: [slot],
    repeat_type: once ? 'single' : 'repeat',
    start_date: once ? schNextDate(edit.start, now, timeZone) : repeatDate,
    end_date: once ? null : (edit.item?.end_date ?? null),
    tags: [...new Set([...(edit.item?.tags ?? []), tag])],
    name: `${base} - ${SCH_ACTIONS[edit.action].label}`,
  };
};

/* ---------- Wi-Fi QR code (byte mode, error correction M, versions 1–10; no library) ----------
   Follows ISO/IEC 18004: Reed–Solomon over GF(256) (poly 0x11D), the eight masks scored by the four penalty rules. */
const qrMatrix = (text) => {
  const data = [...new TextEncoder().encode(text)];
  // [error-correction codewords per block, blocks of the first group, data per block, blocks of the second group (data + 1)]
  const M = [null, [10, 1, 16, 0], [16, 1, 28, 0], [26, 1, 44, 0], [18, 2, 32, 0], [24, 2, 43, 0], [16, 4, 27, 0], [18, 4, 31, 0], [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  let ver = 1;
  for (; ver <= 10; ver++) {
    const [, b1, d1, b2] = M[ver];
    if (4 + (ver < 10 ? 8 : 16) + 8 * data.length <= 8 * (b1 * d1 + b2 * (d1 + 1))) break;
  }
  if (ver > 10) return null;
  const [ecLen, b1, d1, b2] = M[ver], capacity = b1 * d1 + b2 * (d1 + 1);
  // Bit stream: mode 0100, length, bytes, terminator, padding.
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(data.length, ver < 10 ? 8 : 16); data.forEach((b) => put(b, 8));
  put(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const words = [];
  for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let p = 0; words.length < capacity; p++) words.push(p % 2 ? 0x11 : 0xEC);
  // Reed–Solomon.
  const EXP = new Array(512), LOG = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 0x80 ? 0x11D : 0); }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  let gen = [1];
  for (let i = 0; i < ecLen; i++) { const g = new Array(gen.length + 1).fill(0); gen.forEach((c, j) => { g[j] ^= c; g[j + 1] ^= mul(c, EXP[i]); }); gen = g; }
  const ecc = (block) => {
    const r = new Array(ecLen).fill(0);
    block.forEach((b) => { const f = b ^ r.shift(); r.push(0); for (let j = 0; j < ecLen; j++) r[j] ^= mul(gen[j + 1], f); });
    return r;
  };
  const blocks = [];
  for (let i = 0, at = 0; i < b1 + b2; i++) { const n = d1 + (i < b1 ? 0 : 1); blocks.push(words.slice(at, at + n)); at += n; }
  const ecs = blocks.map(ecc), out = [];
  for (let i = 0; i <= d1; i++) blocks.forEach((b) => i < b.length && out.push(b[i]));
  for (let i = 0; i < ecLen; i++) ecs.forEach((e) => out.push(e[i]));
  // Function patterns.
  const size = ver * 4 + 17, m = [], fn = [];
  for (let i = 0; i < size; i++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
  const set = (x, y, v) => { m[y][x] = v; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
    }
  };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const al = ALIGN[ver];
  al.forEach((ay, i) => al.forEach((ax, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const format = (mask) => {
    const d = (0 << 3) | mask; // level M = 00
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412;
    const bit = (i) => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (ver >= 7) {
    let r = ver;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) { const v = ((b >>> i) & 1) === 1, a = size - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, v); set(c, a, v); }
  }
  // Data, in the zigzag order.
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!fn[y][x] && k < out.length * 8) { m[y][x] = ((out[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
    }
  }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const apply = (mask) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x]; };
  const penalty = () => {
    let p = 0, dark = 0;
    const runs = (get) => {
      for (let a = 0; a < size; a++) {
        let run = 1;
        for (let b = 1; b <= size; b++) {
          if (b < size && get(a, b) === get(a, b - 1)) run++;
          else { if (run >= 5) p += run - 2; run = 1; }
        }
        for (let b = 0; b + 10 < size + 4; b++) {
          const at = (i) => (b + i - 4 >= 0 && b + i - 4 < size ? get(a, b + i - 4) : false);
          const pat = [1, 0, 1, 1, 1, 0, 1].map(Boolean);
          const core = pat.every((v, i) => at(i + 4) === v);
          if (core && ([0, 1, 2, 3].every((i) => !at(i)) || [11, 12, 13, 14].every((i) => !at(i)))) p += 40;
        }
      }
    };
    runs((a, b) => m[a][b]); runs((a, b) => m[b][a]);
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (m[y][x]) dark++;
    return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  };
  let best = 0, bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) { apply(mask); format(mask); const s = penalty(); if (s < bestScore) { bestScore = s; best = mask; } apply(mask); }
  apply(best); format(best);
  return m;
};

/** The QR code as an SVG (dark modules on white, with the quiet zone), sized by its container. */
const qrSvg = (text) => {
  const m = qrMatrix(text);
  if (!m) return '';
  const n = m.length + 8;
  let d = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Wi-Fi QR code"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
};

/** Wi-Fi password sensors of the integration (TP-Link Router with "Read Wi-Fi network names and passwords" on, Omada with "SSID password sensors" on): the ones
 *  whose state carries the network name, password and QR payload. `keep` picks the ones that belong to this card. */
const wifiPasswords = (card, keep) => Object.values(card._hass?.entities ?? {})
  .filter((e) => e.platform === PROFILE.integration && !e.disabled_by && keep(e))
  .map((e) => ({ id: e.entity_id, a: card._hass.states[e.entity_id]?.attributes ?? {} }))
  .filter((p) => p.a.wifi_qr !== undefined && p.a.ssid);
/** A password tile: the password hidden; a tap opens it with the QR code to scan and a Copy button. */
const passwordTile = (key, icon, k, nets) => {
  const n = nets[0], pw = n.a.password;
  const rows = nets.length > 1 && nets.some((x) => x.a.ssid !== n.a.ssid || x.a.password !== pw)
    ? nets.flatMap((x) => [{ group: x.band }, ...passwordRows(x)])
    : passwordRows(n);
  return { icon, k, v: pw ? '••••••••' : 'Open', title: n.a.ssid, third: true, pop: { id: `pw_${key}`, title: `${k} password`, sub: n.a.ssid, rows } };
};
const passwordRows = (n) => [
  { icon: 'mdi:wifi', k: 'Network', v: n.a.ssid, entity: n.id },
  { icon: 'mdi:key-variant', k: 'Password', v: n.a.password || 'None (open network)', copy: n.a.password || undefined },
  { qr: n.a.wifi_qr, label: `Scan to join ${n.a.ssid}` },
];

/** Puts html into a container but replaces only the children that changed (and keeps the scroll position),
 *  so a list that is being scrolled doesn't jump back or stop when a value in it updates. */
function patchChildren(el, html) {
  if (el.dataset.html === html) return;
  const top = el.scrollTop;
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const next = [...tmp.children], prev = [...el.children];
  next.forEach((n, i) => { const o = prev[i]; if (!o) el.appendChild(n); else if (o.outerHTML !== n.outerHTML) o.replaceWith(n); });
  prev.slice(next.length).forEach((o) => o.remove());
  el.dataset.html = html;
  if (el.scrollTop !== top) el.scrollTop = top;
}
const num = (state) => { const n = Number(state?.state); return state && Number.isFinite(n) ? n : undefined; };
const round = (n, d = 1) => (n === undefined ? undefined : Number(n.toFixed(d)));
/** Seconds → "4d 3h" / "3h 12m" / "12m". */
const uptimeText = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
};
/** Bytes → "812 MB" / "6.3 GB" / "1.2 TB". */
const bytesText = (b) => {
  if (b === undefined) return '—';
  const mb = b / 1048576;
  if (mb >= 1048576) return `${round(mb / 1048576, 2)} TB`;
  if (mb >= 1024) return `${round(mb / 1024, 1)} GB`;
  return `${Math.round(mb)} MB`;
};
/** Mbit/s → "850 kbit/s" / "6.6 Mbit/s". */
const mbitText = (v) => (v === undefined ? '—' : v < 1 ? `${Math.round(v * 1000)} kbit/s` : `${round(v, 1)} Mbit/s`);
/** MB/s → "28 kB/s" / "1.2 MB/s". */
/** Link speed in Mbit/s → "1 Gbps" / "100 Mbps". */
const linkText = (v) => (v === undefined ? '—' : v >= 1000 ? `${round(v / 1000, 1)} Gbps` : `${Math.round(v)} Mbps`);
const level = (value, warn, danger) => (value === undefined ? '' : value >= danger ? 'danger' : value >= warn ? 'warn' : '');

const R = 40, CIRC = 2 * Math.PI * R, ARC = CIRC * 0.75;
const gaugeSvg = () => `<svg viewBox="0 0 100 92"><circle class="track" cx="50" cy="50" r="${R}" stroke-dasharray="${ARC} ${CIRC}" transform="rotate(135 50 50)"/><circle class="arc" cx="50" cy="50" r="${R}" stroke-dasharray="${ARC} ${CIRC}" stroke-dashoffset="${ARC}" transform="rotate(135 50 50)"/><text class="val" x="50" y="48">—</text><text class="unit" x="50" y="66">%</text></svg>`;

/** The device of this card: the one picked in the editor, or the first one the profile recognises. */
const findDevice = (hass, profile, deviceId) => {
  const devices = Object.values(hass.devices ?? {});
  if (deviceId && hass.devices?.[deviceId]) return hass.devices[deviceId];
  return devices.find((d) => profile.isDevice(d, hass));
};
/** Unique ids are not in the frontend's entity list. Only this integration's entries are read (a few hundred, not the
 *  whole registry of every entity in the house), once, and shared by all cards; profiles that don't need them skip it. */
let REG_IDS = PROFILE.uniqueIds ? undefined : new Map();
let REG_LOAD;
const uniqueIdOf = (e) => e.unique_id ?? REG_IDS?.get(e.entity_id);
const loadRegistry = (hass) => (REG_LOAD ??= (async () => {
  const ids = Object.values(hass.entities ?? {}).filter((e) => e.platform === PROFILE.integration).map((e) => e.entity_id);
  try {
    const got = ids.length ? await hass.callWS({ type: 'config/entity_registry/get_entries', entity_ids: ids }) : {};
    REG_IDS = new Map(Object.entries(got ?? {}).filter(([, r]) => r).map(([id, r]) => [id, r.unique_id]));
  } catch (e) { REG_IDS = new Map(); }
})());
/** The device and entities found last time, kept in this browser so the card draws them at once on the next load. */
const mapCacheKey = (config) => `${PROFILE.tag}:map:${config.device_id ?? 'auto'}`;
/** Entities of a device, by the key the integration gives them (translation key, or the end of the unique id). */
const entityMap = (hass, deviceIds, keys) => {
  const out = {};
  const list = Object.values(hass.entities ?? {}).filter((e) => deviceIds.includes(e.device_id) && !e.disabled_by);
  for (const [role, test] of Object.entries(keys)) {
    const hit = list.find((e) => test(e));
    if (hit) out[role] = hit.entity_id;
  }
  return out;
};

/** A card for one network device: header with logo, device photo (tap: its admin page), CPU and RAM rings,
 *  sections of tiles (tap: the entity), switches you can flip in place, and buttons that need two taps. */
class NetCard extends HTMLElement {
  static get profile() { return PROFILE; }
  static getConfigElement() { return document.createElement(`${PROFILE.tag}-editor`); }
  static getStubConfig() { return {}; }

  setConfig(config) {
    this._config = { ...config };
    this._section = this._section ?? config.section ?? PROFILE.sections[0].id;
    this._built = false;
    this._map = undefined;
  }

  set hass(hass) {
    this._hass = hass;
    // Dark themes get a lighter accent where the brand colour is too dark to read (see :host([dark]) in the style).
    if (this.hasAttribute('dark') !== !!hass.themes?.darkMode) this.toggleAttribute('dark', !!hass.themes?.darkMode);
    if (!this._config) return;
    // Every entity of the integration has a translation key (newer versions): the registry isn't needed at all.
    if (!REG_IDS && hass.entities && Object.values(hass.entities).some((e) => e.platform === PROFILE.integration)
      && Object.values(hass.entities).every((e) => e.platform !== PROFILE.integration || e.translation_key || e.entity_id.startsWith('device_tracker.'))) REG_IDS = new Map();
    if (!REG_IDS && hass.entities && Object.keys(hass.entities).length) {
      if (!this._regWait) { this._regWait = true; loadRegistry(hass).then(() => { this._map = undefined; if (this._hass) this.hass = this._hass; }); }
      // Meanwhile, what was found last time (only if that device and its entities still exist), so there is no wait.
      if (!this._map && !this._cacheTried && hass.devices) {
        this._cacheTried = true;
        try {
          const cached = JSON.parse(localStorage.getItem(mapCacheKey(this._config)) || 'null');
          if (cached && hass.devices[cached.dev] && Object.values(cached.map).every((id) => hass.states[id])) {
            this._dev = hass.devices[cached.dev];
            this._map = { ...cached.map, ...(this._config.entities ?? {}) };
          }
        } catch (e) { /* nothing kept */ }
      }
    }
    if (!this._map && REG_IDS && hass.entities && hass.devices) {
      const dev = findDevice(hass, PROFILE, this._config.device_id);
      this._dev = dev;
      const ids = dev ? [dev.id, ...PROFILE.extraDevices(hass, dev)] : [];
      const found = entityMap(hass, ids, PROFILE.keys);
      this._map = { ...found, ...(this._config.entities ?? {}) };
      try { if (dev) localStorage.setItem(mapCacheKey(this._config), JSON.stringify({ dev: dev.id, map: found })); } catch (e) { /* private mode */ }
    }
    if (!this._built) this._build();
    // Home Assistant hands every card a new hass on each change anywhere in the house; draw again only when one of
    // this device's entities changed, or a connected client while the Clients tab (its client list) is showing.
    // The list of what to watch is refreshed every minute and when the tab changes.
    const now = Date.now();
    if (this._map && (!this._watch || now - this._watchAt > 60000 || this._watchSection !== this._section)) {
      const clients = this._section === 'clients' ? Object.keys(hass.states).filter((id) => id.startsWith('device_tracker.')) : [];
      const sched = this._pop === 'schedule' ? (this._schedules ?? []).map((s) => s.entity_id).filter(Boolean) : [];
      this._watch = [...new Set([...Object.values(this._map), ...clients, ...sched])];
      this._watchAt = now; this._watchSection = this._section;
    }
    const prev = this._prevStates;
    this._prevStates = hass.states;
    // A new set of entities (the registry finished loading, or the config changed) always draws, even with no state change.
    const fresh = this._drawnMap !== this._map;
    this._drawnMap = this._map;
    if (!fresh && prev && this._watch && this._watch.every((id) => prev[id] === hass.states[id])) return;
    this._render();
  }

  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }
  connectedCallback() {
    this._tick = setInterval(() => this._hass && !document.hidden && this._render(), 30000);
    this._onSize ??= () => this._applySize();
    window.addEventListener('netcard-size', this._onSize);
    // A new card width lays the sections out again.
    this._ro ??= new ResizeObserver(() => { if (this._root?.querySelector('.rows')?.clientWidth && this._hass) this._size(); });
    this._ro.observe(this);
  }
  disconnectedCallback() {
    clearInterval(this._tick);
    window.removeEventListener('netcard-size', this._onSize);
    this._ro?.disconnect();
    NET_SIZES.delete(this);
    window.dispatchEvent(new Event('netcard-size'));
  }

  _s(role) { const id = this._map?.[role]; return id ? this._hass.states[id] : undefined; }
  _n(role) { return num(this._s(role)); }
  _on(role) { return this._s(role)?.state === 'on'; }
  /** The device's firmware update entity, if it has one. */
  _fwEntity() {
    if (this._map?.firmware) return this._map.firmware;
    const id = this._dev?.id;
    return id ? Object.values(this._hass?.entities ?? {}).find((e) => e.device_id === id && e.entity_id.startsWith('update.'))?.entity_id : undefined;
  }
  _more(entityId) { if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true })); }

  _build() {
    this._built = true;
    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    this._root = root;
    const secs = PROFILE.sections;
    if (!secs.some((x) => x.id === this._section)) this._section = secs[0].id;
    root.innerHTML = `<style>${STYLE}</style>
      <ha-card>
        <div class="head">
          <div class="badge logo"><img alt="" src="${PROFILE.logo}"></div>
          <div class="ttl"><b class="title"></b><small class="sub"></small></div>
          <span class="pill" hidden><ha-icon></ha-icon><span></span></span>
        </div>
        <div class="body">
          <div class="hero">
            <div class="board" role="link" tabindex="0"><img alt="${esc(PROFILE.photoAlt)}" src="${PROFILE.photo}"></div>
            <div class="gauges">
              <div class="gauge" data-g="cpu">${gaugeSvg()}<span class="lbl">CPU</span><span class="sub"></span></div>
              <div class="gauge" data-g="ram">${gaugeSvg()}<span class="lbl">${PROFILE.ramLabel ?? 'RAM'}</span><span class="sub"></span></div>
            </div>
          </div>
          <div class="tabs" style="--n:${secs.length}">${secs.map((s) => `<button type="button" data-s="${s.id}"><ha-icon icon="${s.icon}"></ha-icon><span class="lbl">${s.label}</span></button>`).join('')}</div>
          <div class="rows"></div>
        </div>
        <div class="pop" hidden></div>
      </ha-card>`;
    // The photo opens the device's admin page (the address set in the card editor).
    const board = root.querySelector('.board');
    const open = () => { const url = this._url(); if (url) window.open(url, '_blank', 'noopener'); };
    board.addEventListener('click', open);
    board.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } });
    root.querySelector('.tabs').addEventListener('click', (ev) => {
      const id = ev.target.closest('button')?.dataset.s;
      if (id) { this._section = id; this._pop = null; this._render(); }
    });
    const rows = root.querySelector('.rows');
    rows.addEventListener('scroll', () => rows.classList.toggle('end', rows.scrollTop + rows.clientHeight >= rows.scrollHeight - 4), { passive: true });
    rows.addEventListener('click', (ev) => {
      const pop = ev.target.closest('[data-pop]');
      if (pop) { this._pop = pop.dataset.pop; this._watch = undefined; if (this._pop === 'schedule') { this._schedEdit = undefined; this._schedLoad(); } return this._renderPop(); }
      const tg = ev.target.closest('[data-toggle]');
      if (tg) return this._toggle(tg.dataset.toggle);
      const act = ev.target.closest('.act');
      if (act && !act.disabled) return this._press(act.dataset.role, act.dataset.confirm === '1');
      const path = ev.target.closest('.tile')?.dataset.path;
      if (path) { history.pushState(null, '', path); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); return; }
      this._more(ev.target.closest('.tile')?.dataset.entity);
    });
    // While a pop-up is open, a tap anywhere else on the card closes it (and does nothing else), like the other cards.
    root.addEventListener('click', (ev) => {
      if (!this._pop) return;
      const box = root.querySelector('.pop');
      if (box && !box.hidden && !ev.composedPath().includes(box)) { ev.stopPropagation(); ev.preventDefault(); this._pop = null; this._renderPop(); }
    }, true);
    root.querySelector('.pop').addEventListener('click', (ev) => {
      if (ev.target.closest('[data-back]')) { this._pop = null; this._schedEdit = undefined; return this._renderPop(); }
      if (this._pop === 'schedule') return this._schedClick(ev);
      // Copy: the password to the clipboard (the textarea way where the clipboard API is missing).
      const copy = ev.target.closest('[data-copy]')?.dataset.copy;
      if (copy !== undefined) {
        const done = () => { this._copied = copy; this._copiedAt = Date.now(); this._renderPop(); setTimeout(() => this._renderPop(), 2100); };
        const legacy = () => { const t = document.createElement('textarea'); t.value = copy; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } finally { t.remove(); } };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(copy).then(done, legacy); else legacy();
        return;
      }
      // Reconnect: the first tap asks, the second sends it.
      const rc = ev.target.closest('[data-rc]')?.dataset.rc;
      if (rc) {
        if (this._rcArmed === rc) {
          this._rcArmed = null; clearTimeout(this._rcTimer);
          this._rcSent = { id: rc, at: Date.now() };
          this._hass.callService('button', 'press', { entity_id: rc }).catch((e) => { this._msg = `${rc}: ${e?.message ?? e}`; this._render(); });
          setTimeout(() => this._renderPop(), 8100);
        } else {
          this._rcArmed = rc; clearTimeout(this._rcTimer);
          this._rcTimer = setTimeout(() => { this._rcArmed = null; this._renderPop(); }, 4000);
        }
        return this._renderPop();
      }
      this._more(ev.target.closest('.tile')?.dataset.entity);
    });
    root.querySelector('[data-g="cpu"]').addEventListener('click', () => this._more(this._map?.cpu));
    root.querySelector('[data-g="ram"]').addEventListener('click', () => this._more(this._map?.ram));
    root.querySelector('.pill').addEventListener('click', () => this._more(this._map?.[typeof PROFILE.pillRole === 'function' ? PROFILE.pillRole(this) : PROFILE.pillRole]));
    const sub = root.querySelector('.sub');
    const openPart = (el) => {
      if (el?.dataset.more) return this._more(el.dataset.more);
      if (el?.dataset.path) { history.pushState(null, '', el.dataset.path); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }
    };
    sub.addEventListener('click', (ev) => openPart(ev.target.closest('[data-more], [data-path]')));
    sub.addEventListener('keydown', (ev) => { const el = ev.target.closest?.('[data-more], [data-path]'); if (el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openPart(el); } });
  }

  _url() {
    const u = String(this._config.url ?? '').trim();
    if (!u) return '';
    return /^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : `http://${u}`;
  }

  /** Flip a switch in place; the tile shows the new state as soon as Home Assistant confirms it. */
  async _toggle(role) {
    const id = this._map?.[role];
    if (!id || this._busy?.[role]) return;
    this._busy = { ...(this._busy ?? {}), [role]: true }; this._render();
    try { await this._hass.callService('homeassistant', 'toggle', { entity_id: id }); } catch (e) { this._msg = `${this._s(role)?.attributes?.friendly_name ?? id}: ${e?.message ?? e}`; }
    delete this._busy[role]; this._render();
  }

  /** Buttons: the first tap arms (when it needs confirming), a second tap within 4 s presses it. */
  async _press(role, confirm) {
    const id = this._map?.[role];
    if (!id) return;
    if (confirm && this._armed !== role) { this._armed = role; clearTimeout(this._armTimer); this._armTimer = setTimeout(() => { this._armed = undefined; this._render(); }, 4000); return this._render(); }
    this._armed = undefined; this._pressing = role; this._render();
    // An update entity: install when an update is waiting, otherwise ask for a fresh check.
    const upd = id.startsWith('update.'), waiting = upd && this._hass.states[id]?.state === 'on';
    try {
      if (!upd) await this._hass.callService('button', 'press', { entity_id: id });
      else if (waiting) await this._hass.callService('update', 'install', { entity_id: id });
      else await this._hass.callService('homeassistant', 'update_entity', { entity_id: id });
      this._done = { role, at: Date.now() };
    } catch (e) { this._msg = `${e?.message ?? e}`; }
    this._pressing = undefined; this._render();
  }

  _gauge(key, value, sub, warn, danger) {
    const el = this._root.querySelector(`[data-g="${key}"]`);
    const v = value === undefined ? undefined : Math.max(0, Math.min(100, value));
    el.querySelector('.arc').setAttribute('stroke-dashoffset', String(v === undefined ? ARC : ARC * (1 - v / 100)));
    el.querySelector('.val').textContent = v === undefined ? '—' : String(Math.round(value));
    // Words of a value stay together ("4.4 GB"); a too-long line breaks only after a / or · separator.
    el.querySelector('.sub').textContent = String(sub ?? '').replace(/ /g, '\u00a0').replace(/\u00a0([/·])\u00a0/g, '\u00a0$1 ');
    el.className = `gauge ${value === undefined ? '' : level(value, warn, danger) || 'ok'}`;
  }

  /** One tile. t: {icon, k, v, role (opens it), lvl, bar, wide, toggle (role of a switch), act: {role, label, sub, confirm}}. */
  _tile(t) {
    if (t.group) return `<div class="grp">${esc(t.group)}</div>`;
    // A row of small tiles (the router's ports); each one opens its entity.
    if (t.chips) return `<div class="chips" style="--c:${t.chips.length}">${t.chips.map((c) => {
      const ent = c.role ? this._map?.[c.role] : undefined;
      return `<div class="tile chip ${c.lvl || ''} ${ent ? 'link' : ''}" ${ent ? `data-entity="${esc(ent)}"` : ''}><span class="k">${esc(c.k)}</span><span class="v">${esc(c.v)}</span></div>`;
    }).join('')}</div>`;
    if (t.act) {
      const a = t.act, armed = this._armed === a.role, running = this._pressing === a.role, done = this._done?.role === a.role && Date.now() - this._done.at < 8000;
      const sub = running ? 'Sending…' : armed ? 'Tap again to confirm' : done ? (a.doneText ?? 'Done') : a.sub;
      return `<button type="button" class="act ${t.wide ? 'wide' : ''} ${armed ? 'armed' : ''} ${running ? 'running' : ''}" data-role="${a.role}" data-confirm="${a.confirm ? 1 : 0}" ${!this._map?.[a.role] || this._s(a.role)?.state === 'unavailable' || running ? 'disabled' : ''}><ha-icon icon="${t.icon}"></ha-icon><span><b>${esc(a.label)}</b><small>${esc(sub ?? '')}</small></span></button>`;
    }
    const st = t.toggle ? this._s(t.toggle) : undefined;
    const tg = t.toggle && st ? `<button type="button" class="toggle" data-toggle="${t.toggle}" aria-pressed="${st.state === 'on'}" aria-label="${esc(t.aria ?? t.k)}" ${st.state === 'unavailable' || this._busy?.[t.toggle] ? 'disabled' : ''}></button>` : '';
    const ent = t.entity ?? (t.role ? this._map?.[t.role] : undefined);
    return `<div class="tile ${t.lvl || ''} ${ent || t.pop || t.path ? 'link' : ''} ${t.wide ? 'wide' : ''} ${t.third ? 'third' : ''} ${t.toggle && st?.state !== 'on' ? 'off' : ''}" ${ent ? `data-entity="${esc(ent)}"` : t.path ? `data-path="${esc(t.path)}"` : ''} ${t.pop ? `data-pop="${esc(t.pop.id)}"` : ''} ${t.title ? `title="${esc(t.title)}"` : ''}>
        <ha-icon icon="${t.icon}"></ha-icon>
        <div><span class="k">${esc(t.k)}</span><span class="v">${esc(t.v ?? '—')}</span>${t.bar !== undefined ? `<span class="bar"><span style="width:${Math.max(0, Math.min(100, t.bar))}%"></span></span>` : ''}</div>${tg}${t.pop ? '<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>' : ''}
      </div>`;
  }

  /** A section's tiles, in order. */
  _tiles(id) {
    const tiles = PROFILE.sections.find((s) => s.id === id).tiles(this).filter(Boolean);
    // Third-width tiles go three to a row; a run that doesn't divide by three ends with halves (or one whole row), so no row has a gap.
    for (let i = 0; i < tiles.length;) {
      if (!tiles[i].third) { i++; continue; }
      let j = i; while (j < tiles.length && tiles[j].third) j++;
      const n = j - i;
      if (n % 3 === 2) { tiles[j - 1] = { ...tiles[j - 1], third: false }; tiles[j - 2] = { ...tiles[j - 2], third: false }; }
      else if (n % 3 === 1) tiles[j - 1] = { ...tiles[j - 1], third: false, wide: true };
      i = j;
    }
    return tiles;
  }

  /**
   * The card's height comes from the Overview: every section is laid out once, out of sight, at the card's width.
   * A section a little taller than the Overview makes the card that much taller (no scrolling for a few pixels);
   * only a section much longer than the Overview scrolls. The router and access point cards on one page share
   * the tallest of their sizes, so they line up.
   */
  _size() {
    const rows = this._root?.querySelector('.rows');
    if (!rows || !this._dev || !rows.clientWidth) return;
    const counts = PROFILE.sections.map((s) => this._tiles(s.id).length).join(',');
    const key = `${rows.clientWidth}|${counts}`;
    if (key !== this._sizeKey) {
      this._sizeKey = key;
      const probe = document.createElement('div');
      probe.className = 'rows probe';
      probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;box-sizing:border-box;width:${rows.clientWidth}px;height:auto;max-height:none;overflow:visible`;
      rows.parentElement.appendChild(probe);
      const need = (id) => { probe.innerHTML = this._tiles(id).map((t) => this._tile(t)).join(''); return Math.ceil(probe.getBoundingClientRect().height); };
      const overview = need(PROFILE.sections[0].id);
      const all = PROFILE.sections.map((s) => need(s.id));
      probe.remove();
      this._need = Math.max(overview, ...all.filter((h) => h <= overview + 16));
      NET_SIZES.set(this, this._need);
      window.dispatchEvent(new Event('netcard-size'));
    }
    this._applySize();
  }
  _applySize() {
    const rows = this._root?.querySelector('.rows');
    if (!rows || !this._need) return;
    const h = Math.max(...[...NET_SIZES].filter(([c]) => c.isConnected).map(([, v]) => v), this._need);
    rows.style.height = `${h}px`;
    this._root.querySelector('.body').classList.add('sized');
    // Running over only into the bottom padding (the room left for the hover glow) is not a reason to scroll.
    rows.style.overflowY = rows.scrollHeight - rows.clientHeight > 12 ? 'auto' : 'hidden';
    rows.classList.toggle('more', rows.scrollHeight - rows.clientHeight > 12);
    rows.classList.toggle('end', rows.scrollTop + rows.clientHeight >= rows.scrollHeight - 4);
  }

  /**
   * Who is connected, for the "All clients" pop-up, grouped by network (Wi-Fi, IoT, Guest, through the access point, wired).
   * The router lists the clients its integration tracks; a client it sees on the cable from the access point is shown
   * with the access point's network, found by its address. The access point lists the clients Omada tracks.
   */
  _clientList() {
    const states = this._hass?.states ?? {};
    const all = Object.values(states).filter((s) => s.entity_id.startsWith('device_tracker.') && s.state === 'home');
    const kindOf = (net) => /guest/i.test(net ?? '') ? 'guest' : /iot/i.test(net ?? '') ? 'iot' : /wired/i.test(net ?? '') ? 'wired' : 'main';
    const label = { main: 'Wi-Fi', iot: 'IoT', guest: 'Guest', ap: 'Through the access point', wired: 'Wired' };
    const icon = { main: 'mdi:wifi', iot: 'mdi:home-automation', guest: 'mdi:account-multiple-outline', ap: 'mdi:access-point', wired: 'mdi:ethernet' };
    const band = (b) => !b || b === 'None' ? '' : String(b).replace(/^2G$/, '2.4 GHz').replace(/^5G$/, '5 GHz').replace(/^6G$/, '6 GHz');
    const name = (s) => String(s.attributes.friendly_name ?? s.entity_id).replace(/\s*wi-?fi$/i, '');
    const omada = all.filter((s) => s.attributes.connected_ap !== undefined);
    // A client on the access point can be told to reconnect (Omada's Reconnect button for that client).
    const entities = this._hass?.entities ?? {};
    const reconnectOf = (tracker) => { const dev = entities[tracker]?.device_id; return dev ? Object.values(entities).find((e) => e.device_id === dev && e.entity_id.startsWith('button.') && e.entity_id.endsWith('_reconnect'))?.entity_id : undefined; };
    let list;
    if (PROFILE.clientSource === 'router') {
      // The router's own clients: its integration's trackers (newer versions no longer publish ap_name),
      // without the router itself. A client it sees on the cable is shown with the access point's network
      // when exactly one wireless access point tracker has the same MAC.
      const macKey = (m) => String(m ?? '').replace(/[^0-9a-f]/gi, '').toLowerCase();
      const viaAp = new Map();
      for (const s of omada.filter((o) => o.attributes.connection_type !== 'wired')) {
        const key = macKey(s.attributes.mac);
        if (key.length === 12) viaAp.set(key, viaAp.has(key) ? null : s);
      }
      const ours = all.filter((s) => (entities[s.entity_id]?.platform === 'tplink_router' || s.attributes.ap_name !== undefined)
        && s.attributes.connection != null && entities[s.entity_id]?.device_id !== this._dev?.id);
      list = ours.map((s) => {
        const a = s.attributes, ap = /wired/i.test(a.connection ?? '') ? viaAp.get(macKey(a.mac)) ?? undefined : undefined;
        const kind = ap ? 'ap' : kindOf(a.connection);
        const sig = Number.isFinite(Number(a.signal)) && a.signal !== null ? `${a.signal} dBm` : '';
        const detail = ap ? `${ap.attributes.connected_ap} · ${label[kindOf(ap.attributes.ssid)]} · ${band(ap.attributes.band)}` : [band(a.band), sig].filter(Boolean).join(' · ');
        return { kind, entity: s.entity_id, k: name(s), v: [a.ip, detail].filter(Boolean).join(' · '), rc: ap && reconnectOf(ap.entity_id) };
      });
      // Without the router's trackers (its integration off), list what the access point reports.
      if (!list.length) list = omada.map((s) => ({ kind: kindOf(s.attributes.ssid), entity: s.entity_id, k: name(s), v: [s.attributes.ip, `${s.attributes.connected_ap} · ${band(s.attributes.band)}`].filter(Boolean).join(' · '), rc: reconnectOf(s.entity_id) }));
    } else {
      const dev = this._dev, mine = omada.filter((s) => [dev?.name_by_user, dev?.name, dev?.model].some((n) => n && String(n).toLowerCase().includes(String(s.attributes.connected_ap).toLowerCase())));
      list = (mine.length ? mine : omada).map((s) => ({ kind: kindOf(s.attributes.ssid), entity: s.entity_id, k: name(s), v: [s.attributes.ip, band(s.attributes.band)].filter(Boolean).join(' · '), rc: reconnectOf(s.entity_id) }));
    }
    const order = ['main', 'iot', 'guest', 'ap', 'wired'];
    const rows = [];
    for (const kind of order) {
      const group = list.filter((c) => c.kind === kind).sort((a, b) => a.k.localeCompare(b.k));
      if (!group.length) continue;
      rows.push({ group: `${label[kind]} · ${group.length}` }, ...group.map((c) => ({ icon: icon[kind], k: c.k, v: c.v, entity: c.entity, rc: c.rc })));
    }
    return { rows, count: list.length };
  }

  _render() {
    const root = this._root;
    if (!root || !this._hass) return;
    const dev = this._dev;
    root.querySelector('.title').textContent = this._config.name ?? PROFILE.title(this, dev);
    // Each part of the line under the name opens its entity (the firmware its update, the uptime its sensor);
    // a part without one can open a page instead (the router's firmware: its device page).
    const subHtml = PROFILE.sub(this, dev).map(([text, id, path]) => id ? `<span class="lnk" role="button" tabindex="0" data-more="${esc(id)}">${esc(text)}</span>` : path ? `<span class="lnk" role="button" tabindex="0" data-path="${esc(path)}">${esc(text)}</span>` : esc(text)).join(' · ');
    const subEl = root.querySelector('.sub');
    if (subEl.dataset.html !== subHtml) { subEl.dataset.html = subHtml; subEl.innerHTML = subHtml; }
    const pill = PROFILE.pill(this), pe = root.querySelector('.pill');
    pe.hidden = !pill;
    if (pill) { pe.classList.toggle('danger', !!pill.bad); pe.querySelector('ha-icon').setAttribute('icon', pill.icon); pe.querySelector('span').textContent = pill.text; }
    const board = root.querySelector('.board');
    board.classList.toggle('link', !!this._url());
    board.title = this._url() ? `Open ${this._url()}` : '';
    const g = PROFILE.gauges(this);
    this._gauge('cpu', g.cpu, g.cpuSub, 60, 85);
    this._gauge('ram', g.ram, g.ramSub, 75, 90);
    root.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.s === this._section));
    if (!dev) {
      const html = !REG_IDS || !this._map
        ? `<div class="tile wide"><ha-icon icon="mdi:timer-sand"></ha-icon><div><span class="k">Loading</span><span class="v">Finding the device…</span></div></div>`
        : `<div class="tile wide"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><div><span class="k">Not found</span><span class="v">${esc(PROFILE.notFound)}</span></div></div>`;
      if (root.querySelector('.rows').innerHTML !== html) root.querySelector('.rows').innerHTML = html;
      return;
    }
    const tiles = this._tiles(this._section);
    const html = (this._msg ? `<div class="tile wide danger"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><div><span class="k">Couldn't do that</span><span class="v">${esc(this._msg)}</span></div></div>` : '') + tiles.map((t) => this._tile(t)).join('');
    const rows = root.querySelector('.rows');
    if (rows.dataset.html !== html) {
      const same = rows.dataset.section === this._section;
      rows.dataset.section = this._section;
      // Same section: replace only the tiles that changed, so scrolling isn't interrupted.
      if (same) patchChildren(rows, html); else { rows.dataset.html = html; rows.innerHTML = html; }
      if (!same) { rows.scrollTop = 0; this._msg = undefined; }
      rows.classList.toggle('more', rows.scrollHeight > rows.clientHeight + 2);
      rows.classList.toggle('end', rows.scrollTop + rows.clientHeight >= rows.scrollHeight - 4);
    }
    this._size();
    this._pops = Object.fromEntries(tiles.filter((t) => t.pop).map((t) => [t.pop.id, t.pop]));
    this._renderPop();
  }


  /* ---------- Schedules (System → Schedules pop-up) ---------- */

  /** The Scheduler tag of this card's schedules, the device's restart button and firmware update entity, and the name. */
  _schedTag() { return String(this._config.schedule_tag ?? '').trim() || PROFILE.scheduleTag; }
  _schedIds() { return { restart: this._map?.reboot, update: this._fwEntity() }; }
  _schedBase() { return this._config.name ?? PROFILE.title(this, this._dev); }

  /** The System tile that opens the Schedules pop-up; its value says how many schedules are on. */
  _schedTile() {
    const ids = this._schedIds();
    if (!ids.restart && !ids.update) return null;
    if (this._schedules === undefined && !this._schedLoading && this._dev) this._schedLoad();
    const list = this._schedules ?? [], on = list.filter((s) => this._hass.states[s.entity_id]?.state !== 'off');
    const v = this._schedMissing ? 'Needs the Scheduler integration' : this._schedules === undefined ? '…'
      : !list.length ? `None · ${ids.update ? 'restart or update' : 'restart'} at set times`
      : `${on.length} of ${list.length} on${on.length ? ` · ${on.map((s) => `${SCH_ACTIONS[schActionOf(s)].label} ${schTime(s.timeslots[0].start)}`).slice(0, 2).join(', ')}` : ''}`;
    return { icon: 'mdi:calendar-clock', k: 'Schedules', v, wide: true, pop: { id: 'schedule', title: 'Schedules', schedule: true, rows: [] } };
  }

  /** Loads this device's schedules: the card's tag, and an action on this device's restart button or update entity. */
  async _schedLoad() {
    if (!this._hass?.callWS || this._schedLoading) return;
    this._schedLoading = true;
    try {
      const items = await this._hass.callWS({ type: 'scheduler' });
      const ids = this._schedIds(), mine = [ids.restart, ids.update].filter(Boolean);
      this._schedules = items.filter((item) => (item.tags ?? []).includes(this._schedTag()) && mine.includes(schTargetOf(item)));
      this._schedMissing = false;
    } catch (e) {
      this._schedules = [];
      this._schedMissing = true;
    }
    this._schedLoading = false;
    this._watch = undefined;
    this._render();
  }

  /** The pop-up's content: the list, or the form while a schedule is being added or edited. */
  _schedPage(force) {
    const box = this._pop === 'schedule' ? this._root?.querySelector('.pop .pop-list') : null;
    if (!box) return;
    let html;
    if (this._schedEdit) {
      if (!force && box.querySelector('.sch-form')) return;
      html = this._schedFormHtml();
    } else if (this._schedules === undefined) {
      html = `<div class="sch-page"><div class="tile"><ha-icon icon="mdi:timer-sand"></ha-icon><div><span class="k">Schedules</span><span class="v">Loading…</span></div></div></div>`;
    } else if (this._schedMissing) {
      html = `<div class="sch-page"><div class="tile"><ha-icon icon="mdi:calendar-alert"></ha-icon><div><span class="k">Schedules</span><span class="v">The Scheduler integration is needed for schedules.</span></div></div></div>`;
    } else {
      const ids = this._schedIds();
      const list = [...this._schedules].sort((a, b) => String(a.timeslots[0].start).localeCompare(String(b.timeslots[0].start))).map((item) => {
        const slot = item.timeslots[0], act = SCH_ACTIONS[schActionOf(item)];
        const days = item.repeat_type === 'single' ? `Once${item.start_date ? ` · ${item.start_date}` : ''}` : item.weekdays.includes('daily') ? 'Every day' : item.weekdays.map((d) => SCH_DAY_LABEL[d] ?? d).join(', ');
        const on = this._hass.states[item.entity_id]?.state !== 'off', del = this._schedConfirm === item.schedule_id;
        return `<div class="sch-row ${on ? '' : 'off'}" data-id="${esc(item.schedule_id)}"><ha-icon icon="${act.icon}"></ha-icon><div><strong>${esc(schTime(slot.start))}</strong><small>${esc(act.label)} · ${esc(days)}</small></div>
          <button type="button" class="sch-ib" data-sch="edit" aria-label="Edit" title="Edit"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>
          <button type="button" class="sch-ib ${del ? 'confirm' : ''}" data-sch="del" aria-label="${del ? 'Tap again to delete' : 'Delete'}" title="${del ? 'Tap again to delete' : 'Delete'}"><ha-icon icon="${del ? 'mdi:delete-alert' : 'mdi:delete-outline'}"></ha-icon></button>
          <button type="button" class="toggle" data-sch="toggle" aria-pressed="${on}" aria-label="On/off" ${this._schedBusy ? 'disabled' : ''}></button></div>`;
      }).join('');
      html = list
        ? `<div class="sch-page">${list}<div class="sch-btns"><button type="button" class="sch-primary" data-sch="add"><ha-icon icon="mdi:calendar-plus"></ha-icon>Add Schedule</button></div></div>`
        : `<div class="sch-page"><div class="sch-empty"><div class="illus"><ha-icon icon="mdi:calendar-clock"></ha-icon></div><b>No schedules yet</b><span class="sch-muted">${ids.update ? `Restart the ${PROFILE.scheduleWhat} or install its firmware update at set times.` : `Restart the ${PROFILE.scheduleWhat} at set times.`}</span><button type="button" class="sch-primary" data-sch="add"><ha-icon icon="mdi:calendar-plus"></ha-icon>Add your first Schedule</button></div></div>`;
    }
    if (this._schedMsg) html = `<div class="tile danger"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><div><span class="k">Couldn't do that</span><span class="v">${esc(this._schedMsg)}</span></div></div>` + html;
    if (!force && box.dataset.sch === html) return;
    box.dataset.sch = html;
    box.innerHTML = html;
    if (this._schedEdit?.wheel) {
      box.querySelectorAll('.wheel-col').forEach((col) => {
        const on = [...col.querySelectorAll('.wheel-item')].findIndex((el) => el.classList.contains('on'));
        if (on >= 0) col.scrollTop = on * SCH_WHEEL_ITEM;
        let timer;
        col.addEventListener('scroll', () => {
          clearTimeout(timer);
          timer = setTimeout(() => { if (col.isConnected) this._schedWheelRead(); }, 90);
        }, { passive: true });
      });
      // The open wheel comes into view inside the pop-up.
      const below = box.querySelector('.wheel-pop').getBoundingClientRect().bottom - box.getBoundingClientRect().bottom;
      if (below > 0) box.scrollTop += below + 8;
    }
  }

  _schedFormHtml() {
    const e = this._schedEdit, ids = this._schedIds();
    const choice = (key) => {
      const a = SCH_ACTIONS[key], ok = !!(key === 'update' ? ids.update : ids.restart);
      return `<button type="button" class="${e.action === key ? 'on' : ''}" data-sch="action" data-action="${key}" aria-pressed="${e.action === key}" ${ok ? '' : 'disabled'}><ha-icon icon="${a.icon}"></ha-icon>${a.label}</button>`;
    };
    const note = e.action === 'update'
      ? 'Runs only when an update is waiting; the device restarts while it installs.'
      : `The ${PROFILE.scheduleWhat} restarts; its network drops for a minute or two.`;
    return `<div class="sch-page"><div class="sch-form">
      <h4>${e.item ? 'Edit Schedule' : 'New Schedule'}</h4>
      <span class="sch-lbl">Action</span>
      <div class="sch-choice">${choice('restart')}${choice('update')}</div>
      <span class="sch-muted">${esc(ids.update ? note : `${note} ${PROFILE.scheduleNoUpdate}`)}</span>
      <div class="sch-time"><span class="sch-lbl">Time</span><button type="button" class="time-field ${e.wheel ? 'active' : ''}" dir="ltr" data-sch="time" aria-expanded="${!!e.wheel}"><span class="time-text">${esc(schTime(e.start))}</span><ha-icon icon="mdi:clock-outline"></ha-icon></button>${e.wheel ? schWheel(e.start) : ''}</div>
      <span class="sch-lbl">Days</span>
      <div class="sch-days">${SCH_DAYS.map((d) => `<button type="button" data-sch="day" data-day="${d}" class="${e.days.has(d) ? 'on' : ''}" aria-pressed="${e.days.has(d)}">${SCH_DAY_LABEL[d]}</button>`).join('')}</div>
      <span class="sch-muted">No days selected runs once, at the next ${esc(schTime(e.start))}.</span>
      <div class="sch-btns"><button type="button" class="sch-secondary" data-sch="cancel">Cancel</button><button type="button" class="sch-primary" data-sch="save" ${this._schedBusy ? 'disabled' : ''}><ha-icon icon="mdi:content-save-outline"></ha-icon>Save</button></div>
      ${e.item ? `<div class="sch-btns"><button type="button" class="sch-secondary danger ${e.confirmDelete ? 'confirm' : ''}" data-sch="delete" ${this._schedBusy ? 'disabled' : ''}>${e.confirmDelete ? 'Tap again to delete' : 'Delete Schedule'}</button></div>` : ''}
    </div></div>`;
  }

  /** The hour and minute under the wheel's band. */
  _schedWheelRead() {
    const e = this._schedEdit, box = this._root?.querySelector('.pop .pop-list');
    if (!e || !box) return;
    let [h, m] = schHhmm(e.start);
    box.querySelectorAll('.wheel-col').forEach((col) => {
      const v = schWheelValue(col);
      if (v == null) return;
      if (col.dataset.part === 'hour') h = Number(v); else m = Number(v);
    });
    e.start = `${schPad(h)}:${schPad(m)}`;
    const text = box.querySelector('.time-field .time-text');
    if (text) text.textContent = e.start;
  }

  async _schedClick(ev) {
    const e = this._schedEdit;
    const el = ev.target.closest('[data-sch]');
    // A tap outside the open wheel only closes it, like a native picker.
    if (e?.wheel && !ev.target.closest('.wheel-pop, [data-sch="time"]')) { this._schedWheelRead(); e.wheel = false; return this._schedPage(true); }
    if (!el) return;
    const what = el.dataset.sch;
    const ids = this._schedIds();
    this._schedMsg = undefined;
    if (what === 'add') {
      this._schedConfirm = undefined;
      this._schedEdit = { action: ids.restart ? 'restart' : 'update', start: '04:00', days: new Set(), wheel: false };
      return this._schedPage(true);
    }
    if (what === 'edit' || what === 'del' || what === 'toggle') {
      const item = this._schedules?.find((s) => s.schedule_id === el.closest('.sch-row')?.dataset.id);
      if (!item) return;
      if (what === 'edit') {
        this._schedConfirm = undefined;
        const days = item.repeat_type === 'single' ? new Set() : item.weekdays.includes('daily') ? new Set(SCH_DAYS) : new Set(item.weekdays.filter((d) => SCH_DAYS.includes(d)));
        this._schedEdit = { item, action: schActionOf(item), start: schTime(item.timeslots[0].start), days, wheel: false };
        return this._schedPage(true);
      }
      if (what === 'toggle') {
        const on = this._hass.states[item.entity_id]?.state !== 'off';
        try { await this._hass.callService('switch', on ? 'turn_off' : 'turn_on', { entity_id: item.entity_id }); } catch (err) { this._schedMsg = `${err?.message ?? err}`; }
        return this._schedPage(true);
      }
      // Delete from the list: the first tap asks, a second tap within 4 s deletes.
      if (this._schedConfirm !== item.schedule_id) {
        this._schedConfirm = item.schedule_id; clearTimeout(this._schedConfirmTimer);
        this._schedConfirmTimer = setTimeout(() => { this._schedConfirm = undefined; this._schedPage(true); }, 4000);
        return this._schedPage(true);
      }
      this._schedConfirm = undefined;
      return this._schedRun(() => this._hass.callApi('POST', 'scheduler/remove', { schedule_id: item.schedule_id }));
    }
    if (!e) return;
    if (what === 'action' && !el.disabled) { e.action = el.dataset.action; return this._schedPage(true); }
    if (what === 'time') { if (e.wheel) this._schedWheelRead(); e.wheel = !e.wheel; return this._schedPage(true); }
    if (what === 'wheel-done') { this._schedWheelRead(); e.wheel = false; return this._schedPage(true); }
    if (what === 'day') {
      const d = el.dataset.day;
      if (e.days.has(d)) e.days.delete(d); else e.days.add(d);
      return this._schedPage(true);
    }
    if (what === 'cancel') { this._schedEdit = undefined; return this._schedPage(true); }
    if (what === 'delete' && e.item) {
      if (!e.confirmDelete) {
        e.confirmDelete = true; clearTimeout(this._schedConfirmTimer);
        this._schedConfirmTimer = setTimeout(() => { if (this._schedEdit === e) { e.confirmDelete = false; this._schedPage(true); } }, 4000);
        return this._schedPage(true);
      }
      return this._schedRun(() => this._hass.callApi('POST', 'scheduler/remove', { schedule_id: e.item.schedule_id }), true);
    }
    if (what === 'save') {
      if (e.wheel) { this._schedWheelRead(); e.wheel = false; }
      const payload = schPayload(e, ids, this._schedBase(), this._schedTag(), new Date(), this._hass.config?.time_zone);
      if (!payload) { this._schedMsg = 'Pick an action this device has and a valid time.'; return this._schedPage(true); }
      if (!e.item) return this._schedRun(() => this._hass.callApi('POST', 'scheduler/add', payload), true);
      // The Scheduler drops a schedule whose name changes in an edit (it removes the switch and doesn't make it again),
      // so an edit keeps the name; a new action (its name says the action) is a new schedule: added first, then the
      // old one removed, so nothing is lost if the add fails.
      if (schActionOf(e.item) !== e.action) {
        return this._schedRun(async () => {
          await this._hass.callApi('POST', 'scheduler/add', payload);
          await this._hass.callApi('POST', 'scheduler/remove', { schedule_id: e.item.schedule_id });
        }, true);
      }
      return this._schedRun(() => this._hass.callApi('POST', 'scheduler/edit', { ...payload, name: e.item.name ?? payload.name, schedule_id: e.item.schedule_id }), true);
    }
  }

  /** Runs one Scheduler call, then reloads the list (and closes the form when asked). */
  async _schedRun(call, closeForm) {
    if (this._schedBusy) return;
    this._schedBusy = true; this._schedPage(true);
    let ok = true;
    try { await call(); } catch (err) { ok = false; this._schedMsg = `${err?.body?.message ?? err?.message ?? err}`; }
    this._schedBusy = false;
    if (ok && closeForm) this._schedEdit = undefined;
    await this._schedLoad();
    this._schedPage(true);
  }

  /** The open pop-up (a tile with pop: {id, title, sub, rows}); its rows are tiles that open their entity. */
  _renderPop() {
    const box = this._root?.querySelector('.pop');
    if (!box) return;
    const p = this._pop && this._pops?.[this._pop];
    box.hidden = !p;
    if (!p) { delete box.dataset.pop; return; }
    if (p.schedule) {
      const fresh = box.dataset.pop !== this._pop || !box.querySelector('.pop-list');
      if (fresh) { box.dataset.pop = this._pop; box.innerHTML = `<div class="pop-head"><button type="button" class="back" data-back><ha-icon icon="mdi:arrow-left"></ha-icon><span>Back</span></button><b>${esc(p.title)}</b></div><div class="pop-list"></div>`; }
      return this._schedPage(fresh);
    }
    const rows = p.rows.map((r) => {
      if (r.group) return `<div class="grp">${esc(r.group)}</div>`;
      if (r.qr) return `<div class="qrbox">${qrSvg(r.qr)}${r.label ? `<small>${esc(r.label)}</small>` : ''}</div>`;
      const ent = r.entity ?? (r.role ? this._map?.[r.role] : undefined);
      const armed = r.rc && this._rcArmed === r.rc, sent = r.rc && this._rcSent?.id === r.rc && Date.now() - this._rcSent.at < 8000;
      const copied = r.copy !== undefined && this._copied === r.copy && Date.now() - this._copiedAt < 2000;
      const cp = r.copy !== undefined ? `<button type="button" class="rc ${copied ? 'done' : ''}" data-copy="${esc(r.copy)}" title="Copy to the clipboard">${copied ? 'Copied' : 'Copy'}</button>` : '';
      const rc = r.rc ? `<button type="button" class="rc ${armed ? 'armed' : ''}" data-rc="${esc(r.rc)}" title="Disconnect it, so it connects again (to the strongest signal)">${armed ? 'Tap again' : sent ? 'Sent' : 'Reconnect'}</button>` : '';
      return `<div class="tile ${r.lvl || ''} ${ent ? 'link' : ''}" ${ent ? `data-entity="${esc(ent)}"` : ''}><ha-icon icon="${r.icon}"></ha-icon><div><span class="k">${esc(r.k)}</span><span class="v">${esc(r.v)}</span></div>${rc}${cp}</div>`;
    }).join('');
    const head = `<button type="button" class="back" data-back><ha-icon icon="mdi:arrow-left"></ha-icon><span>Back</span></button><b>${esc(p.title)}</b>${p.sub ? `<small>${esc(p.sub)}</small>` : ''}`;
    // The same pop-up stays in place while its values change: only the lines that changed are replaced,
    // so a list being scrolled keeps its position and its momentum.
    if (box.dataset.pop !== this._pop || !box.querySelector('.pop-list')) {
      box.dataset.pop = this._pop;
      box.innerHTML = `<div class="pop-head">${head}</div><div class="pop-list"></div>`;
    }
    const headEl = box.querySelector('.pop-head');
    if (headEl.dataset.html !== head) { headEl.dataset.html = head; headEl.innerHTML = head; }
    patchChildren(box.querySelector('.pop-list'), rows);
  }
}

/** Card editor: the device, the admin page address (opened from the photo), the name and the first section. */
class NetCardEditor extends HTMLElement {
  setConfig(config) { this._config = { ...config }; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => PROFILE.labels[s.name] ?? s.name;
      this._form.addEventListener('value-changed', (ev) => {
        const v = { ...ev.detail.value };
        Object.keys(v).forEach((k) => (v[k] === '' || v[k] === undefined) && delete v[k]);
        this._config = { type: this._config.type, ...v };
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    // Home Assistant sends the editor a new hass on every state change; give the form a new schema or data only when
    // it really changed, so the form isn't rebuilt (and a field being typed in doesn't lose focus) several times a second.
    const setIf = (key, value) => { const json = JSON.stringify(value); if (this._form[`__${key}`] !== json) { this._form[`__${key}`] = json; this._form[key] = value; } };
    this._form.hass = this._hass;
    setIf('data', this._config);
    setIf('schema', [
      { name: 'device_id', selector: { device: { integration: PROFILE.integration } } },
      { name: 'url', selector: { text: { type: 'url' } } },
      { type: 'grid', name: '', schema: [
        { name: 'name', selector: { text: {} } },
        { name: 'section', selector: { select: { mode: 'dropdown', options: PROFILE.sections.map((s) => ({ value: s.id, label: s.label })) } } },
      ] },
      { name: 'schedule_tag', selector: { text: {} } },
    ]);
  }
}

customElements.get(PROFILE.tag) || customElements.define(PROFILE.tag, NetCard);
customElements.get(`${PROFILE.tag}-editor`) || customElements.define(`${PROFILE.tag}-editor`, NetCardEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === PROFILE.tag)) window.customCards.push({ type: PROFILE.tag, name: PROFILE.cardName, description: PROFILE.description, preview: true });
console.info(`%c ${PROFILE.cardName.toUpperCase()} %c v${CARD_VERSION} `, `color:#fff;background:${PROFILE.accent};font-weight:700;padding:2px 4px;border-radius:3px 0 0 3px`, 'color:#fff;background:#333;padding:2px 4px;border-radius:0 3px 3px 0');

})();
/* ---- Shared look (hover glow, labels that fit) ---- */
(() => {
  const TAG = 'archer-router-card';
  // Hover: anything you can tap gets a soft shadow and a ring in the card's own accent; tabs too.
  const CSS = `
    /* The shared design rules of these cards (one template for all of them):
       hover: --card-hover (a glow in the card's colour, a ring and a light fill); keyboard focus: the same ring;
       selected (a chosen tab, mode, option or day): --pick-bg / --pick-fg / --pick-ring, a light tint and ring in the card's colour;
       header: the logo 40px with --card-badge-radius corners, the title --card-title-size / --card-title-weight, the line under it --card-sub-size. */
    /* The logo in the header opens the device's page in Settings. */
    :is(.head, header) .badge { cursor: pointer; transition: box-shadow .2s ease; }
    /* The header logo and the device picture stay tappable but do not light up under the mouse. */
    /* An icon keeps its place while it loads, so the text beside it never gets narrower afterwards. */
    ha-icon:not([hidden]) { min-width: var(--mdc-icon-size, 24px); min-height: var(--mdc-icon-size, 24px); }
    :host { --card-glow: 0 4px 14px color-mix(in srgb, var(--rp-accent) 30%, transparent), 0 0 0 1px color-mix(in srgb, var(--rp-accent) 45%, transparent); --card-hover: var(--card-glow), inset 0 0 0 999px color-mix(in srgb, var(--primary-text-color) 6%, transparent); --pick-bg: color-mix(in srgb, var(--rp-accent) 20%, transparent); --pick-fg: color-mix(in srgb, var(--rp-accent) 65%, var(--primary-text-color)); --pick-ring: inset 0 0 0 1px color-mix(in srgb, var(--rp-accent) 45%, transparent); --card-title-size: 1.1rem; --card-title-weight: 500; --card-sub-size: .85rem; --card-badge-radius: 10px; }
    :where(button, [role="button"], [role="tab"], select, a[href], .tile.link, .act, .board.link) { -webkit-tap-highlight-color: transparent; transition: box-shadow .2s ease, background-color .2s ease, border-color .2s ease; }
    :where(button, [role="button"], [role="tab"], select, a[href], .tile.link, .act, .board.link):not(:disabled):not([disabled]):not(:where(.badge, .pic, .board)):hover { box-shadow: var(--card-hover); }
    /* Keyboard focus: the same ring on every card. */
    :where(button, [role="button"], [role="tab"], select, input, summary, a[href]):focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  `;
  let sheet;
  const style = () => {
    if (!sheet && typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
    }
    return sheet;
  };
  // Labels that would be cut with "…" shrink instead (down to 75%). Labels of the same kind in the same place
  // (every title in a tile, every value in a wide row, every tab name) share one size, so they never differ,
  // and that size only goes down while the card keeps its width, so changing values don't make it jump.
  const STATE = /^(off|on|link|active|armed|running|ok|warn|danger|more|end|hidden)$/;
  const kind = (el) => {
    const own = [...el.classList].filter((c) => !STATE.test(c)).sort().join('.');
    const box = el.parentElement?.closest('[class]');
    const where = box ? [...box.classList].filter((c) => !STATE.test(c)).sort().join('.') : '';
    // Labels share a size within one section (tab) of a card, not across sections.
    return `${el.closest('[data-section]')?.dataset.section ?? ''}|${el.localName}.${own}<${box?.localName ?? ''}.${where}`;
  };
  // Whether an element is a label that can be cut with "…" is looked up once per element.
  const LABEL = new WeakMap();
  const isLabel = (el) => {
    let v = LABEL.get(el);
    if (v === undefined) { const t = getComputedStyle(el).textOverflow; v = t === 'ellipsis'; if (t) LABEL.set(el, v); } // not kept while the card is off the page (no style yet)
    return v;
  };
  // s: { sizes, bases, outliers } per card. Only groups that are new or have a label cut are measured again,
  // so a redraw that changes a few values costs one layout, not a few per group.
  const fit = (root, s) => {
    if (!root.host?.isConnected) return; // a late frame after the card left the page measures nothing
    const groups = new Map();
    for (const el of root.querySelectorAll('*')) {
      if (el.style.fontSize && el.dataset.fit === undefined) continue;
      if (!isLabel(el) || !el.clientWidth) continue; // the cached style check first: only labels are measured
      const key = kind(el);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(el);
    }
    // 1) Writes only: a new label in a group that already has its size takes it straight away.
    for (const [key, els] of groups) {
      const size = s.sizes.get(key), base = s.bases.get(key);
      if (size === undefined || base === undefined) continue;
      for (const el of els) if (el.dataset.fit === undefined) { el.style.fontSize = size < base ? `${size}px` : ''; el.dataset.fit = ''; }
    }
    // 2) Reads only: which groups are new, or have a label that is cut now (other than one too long at any size).
    const todo = [...groups].filter(([key, els]) => !s.sizes.has(key)
      || els.some((el) => el.scrollWidth > el.clientWidth && !s.outliers.get(key)?.has(el.textContent)));
    // 3) Only those are fitted again.
    for (const [key, els] of todo) {
      els.forEach((el) => { el.style.fontSize = ''; });
      const base = parseFloat(getComputedStyle(els[0]).fontSize);
      let size = Math.min(s.sizes.get(key) ?? base, base);
      const set = () => els.forEach((el) => { el.style.fontSize = size < base ? `${size}px` : ''; el.dataset.fit = ''; });
      // A label too long to fit even at the smallest size is cut with "…" instead, and doesn't make the others smaller.
      const keep = size;
      size = base * 0.75; set();
      const fitting = els.filter((el) => el.scrollWidth <= el.clientWidth);
      s.outliers.set(key, new Set(els.filter((el) => !fitting.includes(el)).map((el) => el.textContent)));
      size = keep; set();
      while (fitting.some((el) => el.scrollWidth > el.clientWidth) && size > base * 0.75) { size -= 0.5; set(); }
      s.sizes.set(key, size); s.bases.set(key, base);
    }
  };
  // A link to this card (…?card=<tag>, and &entity=<id> when the page has more than one) scrolls to it and
  // makes it glow once; the dashboard's pop-ups use it to jump to a device's own page.
  const focus = (card) => {
    const q = new URLSearchParams(location.search);
    if (q.get('card') !== TAG) return;
    const want = q.get('entity');
    if (want && card._config?.entity !== want) return;
    setTimeout(() => {
      if (!card.isConnected) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Cards above it can still be loading and grow, which pushes this one away: keep it in the middle while the
      // page settles (about 3 seconds), and stop as soon as the user scrolls, taps or types.
      let held = true;
      const release = () => { held = false; };
      for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(ev, release, { once: true, passive: true });
      for (const t of [700, 1300, 2000, 3000]) setTimeout(() => {
        if (!held || !card.isConnected) return;
        const r = card.getBoundingClientRect();
        if (Math.abs(r.top + r.height / 2 - innerHeight / 2) > 80) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, t);
      const ring = 'color-mix(in srgb, var(--primary-color) 70%, transparent)';
      card.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: `0 0 0 3px ${ring}`, offset: 0.25 }, { boxShadow: `0 0 0 3px ${ring}`, offset: 0.7 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 2200, easing: 'ease-out' });
      q.delete('card'); q.delete('entity');
      history.replaceState(history.state, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
    }, 450);
  };
  // Tapping the logo in the header opens the device's page in Settings (its integration, entities and logs).
  const deviceOf = (card) => {
    const direct = card._dev?.id ?? card._device?.id;
    if (direct) return direct;
    const entities = (card._hass ?? card.hass)?.entities ?? {};
    const ids = [];
    const take = (v) => { if (typeof v === 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(v) && !ids.includes(v)) ids.push(v); };
    for (const src of [card._entity, card._config?.entity, card._config, card._c, card._roles, card._map, card._entities]) {
      if (src && typeof src === 'object') Object.values(src).forEach(take); else take(src);
    }
    return ids.map((id) => entities[id]?.device_id).find(Boolean);
  };
  const openDevice = (card, ev) => {
    const badge = ev.composedPath().find((el) => el instanceof Element && el.classList.contains('badge') && el.closest('.head, header'));
    // A card can name its own page (the Raspberry Pi card opens the hardware page); otherwise the device's page.
    const id = badge && !card._logoPath && deviceOf(card);
    const path = badge && (card._logoPath ?? (id ? `/config/devices/device/${id}` : undefined));
    if (!path) return;
    ev.stopPropagation();
    history.pushState(null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
  };
  const setup = (card) => {
    const root = card.shadowRoot;
    if (!root || card.__shared) return !!card.__shared;
    card.__shared = true;
    const s = style();
    if (s && !root.adoptedStyleSheets.includes(s)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, s];
    // New text is fitted before the browser draws it, so a label never shows big and then shrinks.
    // A new card width (the dashboard laying itself out while it loads, a turned phone) starts the sizes over
    // straight away, also before the browser draws, and so does the font finishing loading.
    const sizes = { sizes: new Map(), bases: new Map(), outliers: new Map() };
    const later = () => { sizes.sizes.clear(); sizes.bases.clear(); sizes.outliers.clear(); fit(root, sizes); };
    // The second look, a frame later, catches an icon or font that finished loading; it only measures what changed.
    let next = 0;
    card.__sharedObs = [new MutationObserver(() => { fit(root, sizes); cancelAnimationFrame(next); next = requestAnimationFrame(() => fit(root, sizes)); }), new ResizeObserver(later)];
    card.__sharedObs[0].observe(root, { childList: true, subtree: true, characterData: true });
    card.__sharedObs[1].observe(card);
    later();
    document.fonts?.ready?.then(() => { if (card.isConnected) later(); });
    card.__focus = () => focus(card);
    window.addEventListener('location-changed', card.__focus);
    focus(card);
    if (!root.__deviceLink) { root.__deviceLink = true; root.addEventListener('click', (ev) => openDevice(card, ev)); }
    return true;
  };
  // The browser reads a card's connectedCallback once, when the card is defined, so the wrap below does not reach
  // cards on the dashboard; the first hass does. Home Assistant hands it over before the card is on the page, so
  // the card is looked at again every frame until it is (at most ~2 s): the labels are fitted before the first draw.
  const whenOn = (card, n = 0) => {
    if (card.__shared || card.__sharedWait && n === 0) return;
    card.__sharedWait = true;
    if ((card.isConnected && setup(card)) || n > 120 || typeof requestAnimationFrame !== 'function') { card.__sharedWait = false; return; }
    requestAnimationFrame(() => { card.__sharedWait = false; whenOn(card, n + 1); });
  };
  const patch = (C) => {
    if (!C || C.prototype.__sharedLook) return;
    C.prototype.__sharedLook = true;
    const connected = C.prototype.connectedCallback;
    const disconnected = C.prototype.disconnectedCallback;
    C.prototype.connectedCallback = function (...args) {
      const result = connected?.apply(this, args);
      if (!setup(this)) requestAnimationFrame(() => setup(this));
      return result;
    };
    C.prototype.disconnectedCallback = function (...args) {
      this.__sharedObs?.forEach((o) => o.disconnect());
      if (this.__focus) window.removeEventListener('location-changed', this.__focus);
      this.__shared = false;
      return disconnected?.apply(this, args);
    };
    // A card whose shadow root is made after it's attached (on the first hass) is picked up here.
    const hassDesc = Object.getOwnPropertyDescriptor(C.prototype, 'hass');
    if (hassDesc?.set) {
      Object.defineProperty(C.prototype, 'hass', {
        ...hassDesc,
        set(value) { hassDesc.set.call(this, value); if (!this.__shared) whenOn(this); },
      });
    }
  };
  if (customElements.get(TAG)) patch(customElements.get(TAG));
  else customElements.whenDefined(TAG).then(() => patch(customElements.get(TAG)));
})();
/* ---- end shared look ---- */
