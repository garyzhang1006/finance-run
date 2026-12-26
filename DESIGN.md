# Finance Run: the look

The game is a book of savings stamps. Children once bought small savings stamps with pocket money and stuck them in a booklet until it was worth something. This game teaches the same lesson, so the interface borrows its objects: perforated stamps, round postmarks, a ruled passbook, coupons, price tags.

## Two signature details

- **The perforated edge** marks something you earn or choose: goals, runners, worlds, badges, quiz signs, the money strip. Buttons, panels, and tips stay plain.
- **The round postmark** marks something finished or dated: a payday, a cleared world, the final grade.

If a new element is neither, it gets no decoration.

## Color

Flat print inks on white paper. No gradients, glows, glass, or drop shadows. CSS tokens live at the top of `css/style.css`; the drawing inks are `INK` in `js/art.js`.

| Ink | Value | Job |
| --- | --- | --- |
| Ink | `#15323b` | Text, and the frame of a chosen stamp |
| Paper | `#fffdf6` | Stamps, signs, the money strip |
| Page | `#e3efe0` | Panels, like old ledger paper |
| Gold | `#ffbb24` | The one main button, and coins |
| Pink | `#f7aebd` | Savings, everywhere it appears |
| Green | `#2b8a57` | Money in, right answers |
| Red | `#d8392b` | Money out, traps |
| Blue | `#2a69ac` | Focus rings, questions, banks |

Each world has its own sky, scenery, and road in `THEMES` (`js/render.js`). Roads stay mid-dark so coins and traps read in all four. Color never carries meaning alone: a sign, a word, or a picture always says it too.

## Type

- **Ranchers** for titles, money, signs, and main buttons. It looks like hand-cut sign lettering. Its word spaces are tight, so they are opened by `.12em`.
- **Andika** for everything you read. It was drawn for people learning to read, with clear shapes for a, g, l, and 1. 14px is the smallest size on a computer, 12.5px on the smallest phones.

Sentence case. Numbers that change use tabular figures.

## Pictures

No emoji and no icon library. `js/art.js` holds one set of 48 by 48 pictures built from flat shapes with no outlines. `Art.svg()` puts one in the page and `Art.draw()` puts the same one on the canvas, so the cart on the road matches the cart in How to play. The four worlds and the three kids are drawn in `js/render.js`.

## Motion

- Things that answer you move: a coupon slides out, a number hops, a postmark lands, the runner cheers.
- Ease out, under 0.3 seconds, transform and opacity only. One entrance per panel. No loops on buttons.
- With reduced motion on, everything appears in place and the title scene holds still.

## Layout

- The road is always there. The title and every panel sit on top of the same live scene.
- Nothing covers a lane during a run. The quiz sign, messages, and power-ups stay in the sky.
- Tap targets are at least 44px. The strip across the top wraps to a second or third row on phones, and `--hud` moves everything below it.

## Words

Plain verbs, short sentences, no hype. A button says what it does. Losing money gets an explanation and never a scolding.
