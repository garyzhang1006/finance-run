"use strict";
/* =================================================================
   FINANCE RUN: the picture set. Every picture is a list of flat
   shapes in a few print inks on a 48 x 48 grid, so the same drawing
   works as an SVG in a panel and as a sprite on the game canvas.
   ================================================================= */
const INK = {
  ink: "#15323b", paper: "#fffdf6", page: "#e3efe0", rule: "#a9c9ae",
  red: "#d8392b", brick: "#a82a22", gold: "#ffbb24", amber: "#e88a12", pink: "#f7aebd", rose: "#c93a66",
  blue: "#2a69ac", sky: "#8fcde0", green: "#2b8a57", leaf: "#8dc26f", brown: "#8a4a2c", tan: "#e0a878", night: "#2b2e5c", mist: "#c9dcd4"
};

const Art = (() => {
  // shape helpers: each returns [path data, fill, stroke, stroke width]
  const c = (x, y, r, f) => [`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, f];
  const e = (x, y, a, b, f) => [`M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`, f];
  const r = (x, y, w, h, q, f) => [q
    ? `M${x + q} ${y}h${w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${h - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${2 * q - w}a${q} ${q} 0 0 1 ${-q} ${-q}v${2 * q - h}a${q} ${q} 0 0 1 ${q} ${-q}Z`
    : `M${x} ${y}h${w}v${h}h${-w}Z`, f];
  const p = (d, f) => [d, f];
  const s = (d, k, w = 3) => [d, null, k, w];
  const I = INK;
  const STAR = "M24 5l5.6 12.2 13.3 1.6-9.8 9.1 2.6 13.1L24 34.4 12.3 41l2.6-13.1-9.8-9.1 13.3-1.6Z";
  const HEART = "M24 42C10 32 4 25 4 16.5C4 10.5 8.5 6 14 6c4 0 7.8 2.2 10 6 2.2-3.8 6-6 10-6 5.5 0 10 4.5 10 10.5C44 25 38 32 24 42Z";
  const SHIELD = "M24 4c6 4 12 5.5 18 5.5C42 26 37 37 24 44 11 37 6 26 6 9.5 12 9.5 18 8 24 4Z";
  const face = (mouth, tint) => [c(24, 24, 20, tint), c(17, 20, 2.6, I.ink), c(31, 20, 2.6, I.ink), s(mouth, I.ink, 3)];

  const PICS = {
    /* ---------- money ---------- */
    coin: [c(24, 24, 20, I.amber), c(24, 24, 15.5, I.gold), s("M29.5 18.5c-1-2-3-3-5.5-3-3 0-5.5 1.5-5.5 4.2 0 5.6 11.5 2.8 11.5 8.6 0 2.7-2.6 4.2-6 4.2-2.8 0-5-1.2-6-3.3M24 12v24", I.brown, 3)],
    note: [r(3, 12, 42, 25, 3, I.green), r(7, 16, 34, 17, 1, I.leaf), c(24, 24.5, 6.5, I.paper), s("M24 21v7", I.green, 3), c(11.5, 24.5, 2, I.green), c(36.5, 24.5, 2, I.green)],
    wallet: [p("M9 17C9 10 15 6 24 6s15 4 15 11Z", I.amber), p("M7 18h34c3 6 4 11 4 15 0 7-6 10-21 10S3 40 3 33c0-4 1-9 4-15Z", I.red), r(6, 14, 36, 6, 3, I.gold), c(21, 13, 3.6, I.gold), c(27, 13, 3.6, I.amber), p("M3 33c0 7 6 10 21 10s21-3 21-10c0-1 0-2-.3-3-3 6-10 8-20.7 8S6.3 36 3.3 30c-.2 1-.3 2-.3 3Z", I.brick)],
    pig: [r(12, 34, 6, 9, 2, I.rose), r(29, 34, 6, 9, 2, I.rose), e(23, 26, 18.5, 13.5, I.pink), p("M31 13l9-5-1 11Z", I.rose), e(40.5, 26, 5, 6, I.rose), c(39.5, 26, 1.2, I.ink), c(42.7, 26, 1.2, I.ink), c(33.5, 22, 2, I.ink), r(16, 13.5, 11, 3, 1.5, I.ink), s("M5 24c-3 0-3-5 0-5", I.rose, 2.5)],
    sprout: [p("M12 31h24l-3 13H15Z", I.red), r(10, 28, 28, 6, 1, I.brick), s("M24 29V13", I.green, 3), p("M24 20C24 11 17 7 7 7c0 9 6 14 17 13Z", I.leaf), p("M24 15c0-7 6-11 16-11 0 8-5 13-16 11Z", I.green)],
    bill: [p("M9 4h30v40l-5-4-5 4-5-4-5 4-5-4-5 4Z", "#ffe6ac"), p("M29 4h10v40l-5-4-5 4Z", "#f3cd80"), r(14, 11, 14, 3, 0, I.red), r(14, 18, 20, 3, 0, I.ink), r(14, 25, 20, 3, 0, I.ink), r(24, 32, 10, 3, 0, I.red)],
    stack: [e(12, 39, 8, 3.5, I.amber), e(12, 36, 8, 3.5, I.gold), ...[39, 34, 29].flatMap(y => [e(25, y, 8, 3.5, I.amber), e(25, y - 3, 8, 3.5, I.gold)]), ...[39, 34, 29, 24, 19].flatMap(y => [e(38, y - 1, 8, 3.5, I.amber), e(38, y - 4, 8, 3.5, I.gold)])],
    bank: [p("M24 5 45 18H3Z", I.blue), c(24, 13, 3, I.gold), r(5, 18, 38, 4, 0, I.ink), ...[9, 18, 26, 35].map(x => r(x, 23, 5, 14, 0, I.sky)), r(5, 38, 38, 3, 0, I.blue), r(2, 41, 44, 4, 0, I.ink)],
    /* ---------- goals ---------- */
    bike: [s("M12 31 19 17h14l4 14M19 17l6 14h-13M25 31l8-14M31 11h5M15 13h7M19 17l-1-4M33 17l-1-6", I.red, 3), s("M20.5 31a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0ZM45 31a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0Z", I.ink, 3), c(12, 31, 2.5, I.gold), c(36.5, 31, 2.5, I.gold), c(25, 31, 3, I.gold)],
    puppy: [p("M12 44c-2-10 2-17 12-17s14 7 12 17Z", I.tan), p("M19 44c0-6 2-9 5-9s5 3 5 9Z", I.paper), e(24, 19, 13, 12.5, I.tan), p("M13 9C6 8 3 14 5 24c5 1 8-4 9-9Z", I.brown), p("M35 9c7-1 10 5 8 15-5 1-8-4-9-9Z", I.brown), e(24, 24, 7, 5.5, I.paper), c(18.5, 17, 2.2, I.ink), c(29.5, 17, 2.2, I.ink), e(24, 22, 3, 2.2, I.ink), p("M21.5 27h5c0 5-5 5-5 0Z", I.rose), r(15, 31, 18, 3.5, 1.5, I.red), c(24, 35.5, 2.6, I.gold)],
    console: [r(8, 5, 32, 22, 3, I.ink), r(11, 8, 26, 16, 1, I.sky), p("M11 24l8-8 6 5 5-7 7 6v4Z", I.green), c(31, 12, 2, I.gold), p("M13 29h22c6 0 9 5 9 10 0 4-2 5-4 5-3 0-4-4-7-4H15c-3 0-4 4-7 4-2 0-4-1-4-5 0-5 3-10 9-10Z", I.red), s("M14 32v6M11 35h6", I.paper, 2.6), c(32, 36.5, 2, I.gold), c(36, 33, 2, I.paper)],
    /* ---------- the road ---------- */
    cart: [s("M3 9h6l5 24h24", I.ink, 3), p("M10 13h34l-4 16H13Z", I.red), s("M18 14l2 14M25.5 14v14M33 14l-1.5 14", I.paper, 2), c(18, 39, 4, I.ink), c(34, 39, 4, I.ink)],
    trap: [r(4, 8, 40, 32, 3, I.paper), p("M4 17V11a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v6Z", I.rose), s("M36 10.5l4 4M40 10.5l-4 4", I.paper, 2), p("M13 24c3-2 7-2 9 1-1 5-8 5-9-1ZM35 24c-3-2-7-2-9 1 1 5 8 5 9-1Z", I.ink), s("M17 34c4-3 10-3 14 0", I.ink, 2.6)],
    shield: [p(SHIELD, I.blue), p("M24 4c6 4 12 5.5 18 5.5C42 26 37 37 24 44Z", I.sky), r(21, 14, 6, 19, 0, I.paper), r(14.5, 20.5, 19, 6, 0, I.paper)],
    magnet: [p("M6 6h12v18a6 6 0 0 0 12 0V6h12v18a18 18 0 0 1-36 0Z", I.red), r(6, 6, 12, 8, 0, I.paper), r(30, 6, 12, 8, 0, I.paper), p("M24 42a18 18 0 0 0 18-18V14H30v10a6 6 0 0 1-6 6Z", I.brick)],
    x2: [c(18, 27, 14, I.amber), c(18, 27, 10.5, I.gold), c(31, 20, 14, I.amber), c(31, 20, 10.5, I.gold), s("M31 14v12M25 20h12", I.brown, 3)],
    bolt: [p("M28 2 8 27h13l-4 19 22-27H25Z", I.gold), p("M28 2 25 19h14L17 46l4-19Z", I.amber)],
    flame: [p("M25 3c2 8 14 13 14 26 0 9-6 16-15 16S9 38 9 29c0-6 3-9 6-13 1 3 2 5 4 6 1-7 2-13 6-19Z", I.red), p("M25 21c1 5 7 7 7 14 0 6-4 9-8 9s-8-3-8-9c0-4 2-6 4-8 1 2 2 3 3 3 0-3 0-6 2-9Z", I.gold)],
    question: [c(24, 24, 20, I.blue), s("M17 19c0-9 14-9 14 0 0 5-7 5-7 10", I.paper, 4), c(24, 35.5, 2.8, I.paper)],
    flag: [r(9, 4, 4, 41, 1, I.ink), p("M13 6h28l-7 9 7 9H13Z", I.red)],
    /* ---------- feelings and status ---------- */
    heart: [p(HEART, I.red), p("M34 6c5.5 0 10 4.5 10 10.5C44 25 38 32 24 42c10-9 15-16 14-24-.4-5-2-9-4-12Z", I.brick)],
    heartEmpty: [p(HEART, I.mist)],
    joyHigh: [c(24, 24, 20, I.gold), c(17, 19, 2.8, I.ink), c(31, 19, 2.8, I.ink), p("M13 26h22c0 14-22 14-22 0Z", I.ink), p("M17.5 34c3-3 10-3 13 0-3 3-10 3-13 0Z", I.red)],
    joyMid: face("M15 29c4 6 14 6 18 0", I.gold),
    joyLow: face("M16 33c3-5 13-5 16 0", I.sky),
    star: [p(STAR, I.gold), p("M24 5l5.6 12.2 13.3 1.6-9.8 9.1 2.6 13.1L24 34.4Z", I.amber)],
    starEmpty: [p(STAR, I.mist)],
    check: [c(24, 24, 20, I.green), s("M14 25l7 7 14-16", I.paper, 5)],
    cross: [c(24, 24, 20, I.red), s("M16 16l16 16M32 16 16 32", I.paper, 5)],
    open: [c(24, 24, 20, I.mist), c(24, 24, 14, I.paper)],
    bulb: [p("M24 3a16 16 0 0 1 9 29v4H15v-4a16 16 0 0 1 9-29Z", I.gold), p("M24 3a16 16 0 0 1 9 29v4h-9Z", I.amber), r(16, 38, 16, 3, 1, I.ink), r(19, 42.5, 10, 3, 1, I.ink), s("M18 19l6 5 6-5M24 24v10", I.brown, 2.4)],
    briefcase: [s("M17 14V8h14v6", I.ink, 3.5), r(4, 13, 40, 28, 3, I.brown), r(4, 24, 40, 4, 0, I.ink), r(20, 21, 8, 10, 1, I.gold)],
    /* ---------- payday stories ---------- */
    robot: [r(12, 19, 24, 18, 2, I.sky), r(24, 19, 12, 18, 0, I.blue), r(14, 5, 20, 13, 3, I.red), c(20, 11.5, 2.8, I.paper), c(28, 11.5, 2.8, I.paper), s("M24 5V1M8 22v10M40 22v10", I.ink, 3), c(24, 27, 4, I.gold), r(15, 37, 6, 8, 1, I.ink), r(27, 37, 6, 8, 1, I.ink)],
    cake: [p("M5 25c0-4 3-5 6-5h26c3 0 6 1 6 5v17H5Z", I.pink), p("M5 26c4 6 7 0 10 2s4 5 8 1 6 4 10 0 6 3 10-3c0-5-3-6-6-6H11c-3 0-6 1-6 6Z", I.paper), r(3, 41, 42, 4, 1, I.blue), ...[14, 24, 34].flatMap(x => [r(x - 1.5, 11, 3, 9, 0, I.red), e(x, 7, 2, 3.5, I.gold)])],
    shoe: [p("M4 14c5 2 9 1 12-3 5 8 12 12 22 13 5 .5 7 4 7 9H4Z", I.red), p("M4 33h41v5c0 2-1 3-3 3H7c-2 0-3-1-3-3Z", I.paper), r(4, 38, 41, 3, 0, I.mist), s("M19 16l-4 4M23.5 19.5l-4 4M28 22l-3 4", I.paper, 2.4), c(36, 29, 3.5, I.ink)],
    lemon: [p("M5 30C3 16 14 7 28 8c4 0 6-3 9-3 3 3 2 6 3 9 4 14-6 26-20 26-4 0-6 3-9 2-3-2-1-5-3-7-1-1-3-3-3-5Z", I.gold), p("M37 5c3 3 2 6 3 9 4 14-6 26-20 26C32 36 38 25 37 5Z", I.amber), p("M30 10c-6-5-14-5-19-1 5 5 13 6 19 1Z", I.green)],
    leash: [s("M4 6c10 0 6 16 18 15", I.red, 3), p("M14 25h20c4 0 6 3 6 7v11h-5v-7H19v7h-5V31Z", I.brown), p("M30 26V13l5 4h6c3 0 4 3 3 6l-6 3Z", I.brown), p("M30 13l5 4-2 9-5-3Z", I.ink), c(38, 20, 1.5, I.ink), s("M14 27 9 20", I.brown, 4), r(28, 25, 8, 3, 1, I.red)],
    megaphone: [p("M7 19h9L38 7v32L16 29H7Z", I.red), p("M16 19 38 7v32L16 29Z", I.gold), r(36, 6, 5, 34, 2, I.ink), p("M11 29h7l3 13h-7Z", I.brick)],
    cookie: [c(24, 24, 20, I.tan), p("M24 44a20 20 0 0 0 19-26c-3 2-6 0-6-3-4 1-6-2-5-5-2-1-4-3-3-5a20 20 0 0 0-5-1Z", I.amber), c(16, 17, 3, I.brown), c(26, 23, 3, I.brown), c(15, 29, 3, I.brown), c(27, 34, 3, I.brown), c(36, 27, 2.5, I.brown)],
    sunset: [r(3, 6, 42, 24, 0, I.pink), p("M11 30a13 13 0 0 1 26 0Z", I.red), r(3, 30, 42, 13, 0, I.blue), r(13, 32.5, 22, 2.5, 0, I.gold), r(17, 37, 14, 2.5, 0, I.gold)],
    clock: [p("M8 6 2 13l6 5 7-8ZM40 6l6 7-6 5-7-8Z", I.red), c(24, 26, 18, I.red), c(24, 26, 13.5, I.paper), s("M24 17v9l6 4", I.ink, 3), s("M12 40l-4 5M36 40l4 5", I.ink, 3.5)],
    chocolate: [r(9, 3, 30, 26, 2, I.brown), s("M19 4v18M29 4v18M10 13h28", I.ink, 1.8), p("M7 21l6 3 5-3 6 3 6-3 5 3 6-3v21c0 2-1 3-3 3H10c-2 0-3-1-3-3Z", I.red), r(7, 30, 34, 8, 0, I.gold)],
    share: [p("M22 26V6a20 20 0 1 0 17.3 30Z", I.blue), p("M27 21V2a20 20 0 0 1 16.5 28.5Z", I.gold), r(10, 24, 5, 8, 0, I.paper), r(17, 31, 5, 8, 0, I.paper)],
    dip: [r(4, 5, 40, 34, 2, I.paper), s("M9 12l9 6 6-3 14 17", I.red, 4), p("M41 36 29 33l9-8Z", I.red), r(4, 39, 40, 4, 1, I.ink)],
    sister: [p("M3 45c0-10 4-15 11-15s11 5 11 15Z", I.red), c(14, 20, 8, I.tan), p("M6 20c0-13 16-13 16 0-5-1-7-3-8-5-1 3-4 5-8 5Z", I.brown), p("M23 45c0-14 5-20 12-20s11 6 11 20Z", I.blue), c(35, 14, 9, I.tan), p("M25 25C22 6 30 3 35 3s13 3 10 22c-3-3-3-8-3-12-4 0-7-2-8-4-2 4-5 5-6 5 0 5-1 9-3 11Z", I.ink)],
    wheel: [s("M24 22 13 45h22Z", I.ink, 3), s("M41 21a17 17 0 1 1-34 0 17 17 0 1 1 34 0Z", I.red, 3), s("M24 4v34M7 21h34M12 9l24 24M36 9 12 33", I.sky, 2), ...[[24, 4, I.gold], [41, 21, I.blue], [24, 38, I.gold], [7, 21, I.blue], [12, 9, I.rose], [36, 9, I.green], [36, 33, I.rose], [12, 33, I.green]].map(([x, y, f]) => c(x, y, 4, f)), c(24, 21, 4, I.ink)],
    school: [r(4, 21, 40, 22, 0, I.red), p("M14 21 24 11l10 10v22H14Z", I.gold), s("M24 11V3", I.ink, 2.5), p("M25 3h9l-3 3 3 3h-9Z", I.blue), r(20.5, 32, 7, 11, 0, I.ink), c(24, 23, 3.5, I.paper), ...[7, 37].flatMap(x => [r(x, 25, 5, 5, 0, I.paper), r(x, 34, 5, 5, 0, I.paper)])],
    bait: [s("M24 1v9c0 6-10 6-10 0", I.ink, 3), r(7, 23, 34, 21, 1, I.rose), r(5, 16, 38, 9, 1, I.red), r(20.5, 16, 7, 28, 0, I.gold), p("M24 16c-8 0-12-3-9-6s9 1 9 6c0-5 6-9 9-6s-1 6-9 6Z", I.gold)],
    /* ---------- shop and badges ---------- */
    shades: [p("M3 17h42l-2 4c0 9-4 13-9 13-6 0-8-5-9-10h-2c-1 5-3 10-9 10-5 0-9-4-9-13Z", I.ink), s("M11 22l5 6M32 22l5 6", I.sky, 2.5)],
    crown: [p("M4 14l10 9L24 7l10 16 10-9-4 25H8Z", I.gold), p("M24 7l10 16 10-9-4 25H24Z", I.amber), r(8, 36, 32, 6, 1, I.red), c(24, 7, 3.5, I.red), c(4.5, 14, 3, I.red), c(43.5, 14, 3, I.red)],
    paw: [p("M24 23c7 0 13 8 13 14 0 7-8 6-13 6s-13 1-13-6c0-6 6-14 13-14Z", I.brown), e(9, 22, 4.5, 6, I.brown), e(18.5, 12.5, 4.8, 6.5, I.brown), e(29.5, 12.5, 4.8, 6.5, I.brown), e(39, 22, 4.5, 6, I.brown)],
    lens: [s("M31 31l12 12", I.brown, 6.5), c(20, 20, 17, I.ink), c(20, 20, 12.5, I.sky), s("M13 19c1-4 4-6 7-6", I.paper, 3)],
    gift: [p(HEART, I.rose), p("M22 12h4v27l-2 3-2-3Z", I.gold), p("M5 20h38c-.5 1.5-1 3-1.6 4H6.6C6 23 5.5 21.5 5 20Z", I.gold)],
    cape: [p("M13 13h22l9 30c-6-3-10-3-13 0-4-3-10-3-14 0-3-3-7-3-13 0Z", I.red), c(24, 11, 8.5, I.tan), p("M15 9h18v4c-3 3-7 2-9 0-2 2-6 3-9 0Z", I.ink), p("M24 20l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8Z", I.gold)],
    cup: [s("M12 10H5c0 9 3 13 9 14M36 10h7c0 9-3 13-9 14", I.amber, 3.5), p("M11 5h26c0 15-3 25-13 25S11 20 11 5Z", I.gold), p("M24 5h13c0 15-3 25-13 25Z", I.amber), r(21, 28, 6, 9, 0, I.amber), r(13, 37, 22, 6, 1, I.ink)],
    paid: [p("M9 4h30v40l-5-4-5 4-5-4-5 4-5-4-5 4Z", "#ffe6ac"), r(14, 11, 20, 3, 0, I.mist), r(14, 18, 20, 3, 0, I.mist), s("M13 26l8 8 15-18", I.green, 6)],
    /* ---------- controls: one ink, one weight ---------- */
    sound: [p("M6 18h8l11-9v30l-11-9H6Z", "currentColor"), s("M31 17c4 4 4 10 0 14M36 11c8 8 8 18 0 26", "currentColor", 4)],
    mute: [p("M6 18h8l11-9v30l-11-9H6Z", "currentColor"), s("M32 18l11 12M43 18 32 30", "currentColor", 4)],
    music: [s("M17 36V10l22-4v26", "currentColor", 4), e(12, 37, 6, 5, "currentColor"), e(34, 33, 6, 5, "currentColor")],
    home: [p("M24 5 44 23h-6v20H28V30h-8v13H10V23H4Z", "currentColor")],
    pause: [r(11, 8, 9, 32, 2, "currentColor"), r(28, 8, 9, 32, 2, "currentColor")],
    up: [p("M24 9 42 35H6Z", "currentColor")],
    down: [p("M24 39 6 13h36Z", "currentColor")],
    jump: [s("M6 40c4-30 30-34 34-12", "currentColor", 5), p("M46 24 40 40 28 28Z", "currentColor")],
    lock: [s("M15 22v-7c0-12 18-12 18 0v7", "currentColor", 4.5), r(8, 21, 32, 23, 3, "currentColor")]
  };

  // ink disappears on a dark road, so the cart that rolls there has a paper-white frame
  PICS.cartRoad = PICS.cart.map(q => q.map(v => (v === I.ink ? I.paper : v)));

  const NS = "http://www.w3.org/2000/svg";
  /* a picture as an inline SVG; give it a label only when no text next to it says the same thing */
  function svg(name, cls, label) {
    const n = document.createElementNS(NS, "svg");
    n.setAttribute("viewBox", "0 0 48 48");
    n.setAttribute("class", "art" + (cls ? " " + cls : ""));
    if (label) { n.setAttribute("role", "img"); n.setAttribute("aria-label", label); } else n.setAttribute("aria-hidden", "true");
    for (const [d, f, k, w] of PICS[name] || PICS.question) {
      const q = document.createElementNS(NS, "path");
      q.setAttribute("d", d); q.setAttribute("fill", f || "none");
      if (k) { q.setAttribute("stroke", k); q.setAttribute("stroke-width", w); q.setAttribute("stroke-linecap", "round"); q.setAttribute("stroke-linejoin", "round"); }
      n.appendChild(q);
    }
    return n;
  }

  const paths = {};
  /* the same picture on a canvas, centered on x, y */
  function draw(g, name, x, y, size) {
    const list = paths[name] || (paths[name] = (PICS[name] || PICS.question).map(([d, f, k, w]) => [new Path2D(d), f, k, w]));
    g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 48, size / 48);
    g.lineCap = "round"; g.lineJoin = "round";
    for (const [q, f, k, w] of list) {
      if (f) { g.fillStyle = f; g.fill(q); }
      if (k) { g.strokeStyle = k; g.lineWidth = w; g.stroke(q); }
    }
    g.restore();
  }
  /* the outline of a stamp as path data: straight edges bitten by half circles of radius r, corners left whole */
  function edge(w, h, r) {
    const nx = Math.max(2, Math.round(w / (r * 3))), ny = Math.max(2, Math.round(h / (r * 3))), sx = w / nx, sy = h / ny, out = ["M0 0"];
    const bite = (x0, y0, x1, y1) => out.push(`L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)}`);
    for (let i = 1; i < nx; i++) bite(i * sx - r, 0, i * sx + r, 0);
    out.push(`L${w} 0`);
    for (let i = 1; i < ny; i++) bite(w, i * sy - r, w, i * sy + r);
    out.push(`L${w} ${h}`);
    for (let i = nx - 1; i > 0; i--) bite(i * sx + r, h, i * sx - r, h);
    out.push(`L0 ${h}`);
    for (let i = ny - 1; i > 0; i--) bite(0, i * sy + r, 0, i * sy - r);
    return out.join("") + "Z";
  }
  return { svg, draw, edge, names: Object.keys(PICS) };
})();
