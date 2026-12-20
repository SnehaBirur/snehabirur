# Images

Every image on the page loads from this folder by number. To change one, export your design as
`N.png` (same number, same `.png` extension) and overwrite the file here; reload the page.

Sizes below are 2x the desktop frame, so they stay sharp on retina screens. The frame crops
to fill (object-fit: cover), so keep the same proportions; on phones some frames are a
different shape (noted), so keep key content near the centre.

| # | Where | Export size (px) | Note |
|---|---|---|---|
| 1 | Hero badge 1 | 210 × 206 | shown twice (desktop + phone) |
| 2 | Hero badge 2 | 210 × 206 | shown twice (desktop + phone) |
| 3 | Final experience: cover photo | 888 × 1280 | desktop only |
| 4 | Final experience: product shot (inside the grey panel) | 914 × 574 | |
| 5 | Film: main walkthrough frame | 3564 × 1756 | phone crops to ~16:10 |
| 12 | Build: 13 chatbots, 13 patterns | 598 × 386 | |
| 13 | Build: all research | 804 × 386 | |
| 14 | Build: three flow directions | 1318 × 518 | |
| 15 | Build: every chat part | 984 × 518 | |
| 16 | Build: five verdicts | 1600 × 1082 | |
| 22 | Making, breaking & testing: the only image in that section | 2647 × 3388 | any shape works, shown in its own proportions |
| 26 | Home: first fold, left image | 1260 × 984 | |
| 27 | Home: first fold, product shot (inside the grey panel) | 900 × 566 | |
| 28 | Home: Conversational AI Chatbot card | 2792 × 1884 | |
| 29 | Home: Norton Connect App card | 2792 × 1884 | |

The images above (except 26–29, which are on the homepage) belong to the Conversational AI Chatbot page. The Norton
Connect App page uses its own copies, with the same numbers, in `images/norton/`. On the chatbot page,
"Making, breaking & testing" shows only image 22, without a card or caption.

On the Norton page, "Making, breaking & testing" shows only images 18, 19 and 22, without cards or captions. Each one
keeps the shape of its own file, so any proportions work (18 and 19 sit side by side, so keep those two the same
size).

Three more images are used only on the Norton Connect App page, also in `images/norton/`:

| # | Where | Export size (px) |
|---|---|---|
| 30 | How I did it differently: Personas (phone crops the sides to 3:2) | 2794 × 1344 |
| 31 | How I did it differently: Benchmarking | 2372 × 1582 |
| 32 | How I did it differently: Release scope | 2372 × 1582 |

Videos (optional): slot 5 can also play a video. Put the file next to the page and
set `data-src="videos/N.mp4"` on the `<video>` in the case study page; the video covers the image
once it loads.
