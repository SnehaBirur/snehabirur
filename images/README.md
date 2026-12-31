# Images

Every image on the page loads from this folder by number. To change one, export your design as
`N.png` (same number, same `.png` extension) and overwrite the file here; reload the page.
Exception: 26, 27, 28, 29, 33 and `norton/3` load from the lighter `.jpg` copies, and 5 from `5-poster-small.jpg`
(chatbot page). Replace those files for a change to show. The full-size originals are not in this folder: they are kept
in `tvs-case-study originals`, next to the project folder on the Mac.

Sizes below are 2x the desktop frame, so they stay sharp on retina screens. The frame crops
to fill (object-fit: cover), so keep the same proportions; on phones some frames are a
different shape (noted), so keep key content near the centre.

| # | Where | Export size (px) | Note |
|---|---|---|---|
| 1 | Hero badge 1 | 210 × 206 | shown twice (desktop + phone) |
| 2 | Hero badge 2 | 210 × 206 | shown twice (desktop + phone) |
| 3 | Final experience: cover photo | 888 × 1280 | phones crop it narrower |
| 4 | Final experience: product shot (inside the grey panel) | 914 × 574 | |
| 5 | Film: main walkthrough frame | 3564 × 1756 | phone crops to ~16:10 |
| 12 | Build: 13 chatbots, 13 patterns | 598 × 386 | |
| 13 | Build: all research | 804 × 386 | |
| 14 | Build: chat icon explorations | 1318 × 518 | |
| 15 | Build: chat button states | 984 × 518 | |
| 16 | Build: design system | 1600 × 1082 | |
| 26 | Home: first fold, left image | 1260 × 984 | |
| 27 | Home: first fold, product shot (inside the grey panel) | 900 × 566 | |
| 28 | Home: Conversational AI Chatbot cover | 2792 × 1884 | crop and colours are tuned to the picture in `case-studies.js` and `page-transition.js` |
| 29 | Home: Norton Connect App cover | 2792 × 1884 | same; the full-size original is `norton/29.png` in the originals folder |
| 33 | Home: Board Games cover | same as 28 and 29 | same |

The images above (except 26–29 and 33, which are on the homepage) belong to the Conversational AI Chatbot page. The Norton
Connect App page uses its own copies, with the same numbers, in `images/norton/`. 
"Making, breaking & testing" uses videos and named pictures on both pages instead of numbers:

| Page | Pictures | Videos |
|---|---|---|
| Chatbot | `images/chatbot/features/`: close-ups 1272 × 1074; posters 540 × 960 (`breakdown-poster` 1280 × 720) | `chatbot new video/` |
| Norton | `images/norton/features/`: close-ups 1272 × 1074; posters 1080 × 1920, transparent | `home.webm`, `navigation.webm`, `stats.webm` in the main folder |

A poster is the still shown until its video starts. To change a picture, overwrite the file with the same name.

Three more images are used only on the Norton Connect App page, also in `images/norton/`:

| # | Where | Export size (px) |
|---|---|---|
| 30 | How I did it differently: Personas | 2794 × 1344 |
| 31 | How I did it differently: Benchmarking | 2372 × 1582 |
| 32 | How I did it differently: user flow | 2372 × 1582 |

The Board Games page uses named pictures in `images/games/` (`.webp`):

- Photos and posters: `prayana-play-1`, `variety-poster` and so on. Overwrite the file with the same name and proportions.
- Loose pieces of the moving game artworks: names starting `p-` (Prayana), `v-` (99 Variety), `m-` (Mundina Nildhana),
  `c-` (Map of Change) and `e-` (EdQuest). Their places are set in `board-games.html`, how they move in `games.css`.

Videos (optional): slot 5 can also play a video. Put the file next to the page and
set `data-src="videos/N.mp4"` on the `<video>` in the case study page; the video covers the image
once it loads.

Share previews (shown when a page link is pasted in chat or social apps): `share-chatbot.jpg`, `share-norton.jpg`, `share-board-games.jpg`, 1200 x 630.
The site font loads from the `fonts` folder next to the HTML files: publish that folder too.
