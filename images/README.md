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
| 6–11 | Film strip: steps 01–06 thumbnails | 566 × 194 each | desktop only |
| 12 | Build: 13 chatbots, 13 patterns | 598 × 386 | |
| 13 | Build: all research | 804 × 386 | |
| 14 | Build: three flow directions | 1318 × 518 | |
| 15 | Build: every chat part | 984 × 518 | |
| 16 | Build: five verdicts | 1600 × 1082 | |
| 17 | Highlights: six connected tools strip | 2706 × 240 | |
| 18 | Moment: Opt-in | 1412 × 866 | phone crops to ~2.2:1 |
| 19 | Moment: Tutorial mode | 1412 × 866 | phone crops to ~2.2:1 |
| 20 | Moment: Free to learn | 1120 × 664 | phone crops to ~2.2:1 |
| 21 | Moment: Prompts that teach | 1706 × 664 | phone crops to ~2.2:1 |
| 22 | Moment: Highlighting hidden interaction | 2618 × 1636 | 1.6:1 on all sizes |
| 23 | Moment: For visual learners | 1412 × 866 | phone crops to ~2.2:1 |
| 24 | Moment: Progress dashes | 1412 × 866 | phone crops to ~2.2:1 |
| 25 | Moment: A finished ad | 2852 × 1156 | phone crops to ~2.2:1 |
| 26 | Home: first fold, left image | 1260 × 984 | |
| 27 | Home: first fold, product shot (inside the grey panel) | 900 × 566 | |
| 28 | Home: Conversational AI Chatbot card | 2792 × 1884 | |
| 29 | Home: Norton Connect App card | 2792 × 1884 | |

Images 1–25 here belong to the Conversational AI Chatbot page. The Norton Connect App page uses its own
copies, with the same numbers and sizes, in `images/norton/`.

Videos (optional): slots 5 and 18–25 can also play a video. Put the file next to the page and
set `data-src="videos/N.mp4"` on the matching `<video>` in index.html; the video covers the image
once it loads.
