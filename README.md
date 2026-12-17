# InstaProt

Doomscroll the Protein Data Bank.

A vertical, full-screen feed of protein structures pulled at random out of the
PDB, each one spinning, each one with a caption of fun facts assembled from its
own metadata and the paper that described it. Swipe up for the next protein.

Structures are drawn with [py2Dmol](https://github.com/sokrypton/py2Dmol)
(Sergey Ovchinnikov), on a transparent canvas so the page's colour shows
through.

It is a static site — no build step, no server, no API keys. Everything happens
in the browser against RCSB's public endpoints.

## Run it locally

```bash
python3 serve.py
```

Then open <http://localhost:8777>. (A server is needed only because the app is
written as ES modules, which browsers refuse to load over `file://`.)

## Deploy to GitHub Pages

`.github/workflows/pages.yml` publishes the repository root on every push to
`main`. Enable it once, under **Settings → Pages → Build and deployment →
Source → GitHub Actions**, and the next push goes live. There is nothing to
build and no output directory.

On the way out, `.github/stamp-version.py` adds the commit id to every script
and stylesheet URL in the published `index.html` (an import map covers the
modules). Pages lets browsers cache each file for 10 minutes on its own clock,
so without it a browser could pair a fresh page with stale scripts right after
a deploy. The committed `index.html` stays unversioned, and local development
is unaffected.

## Controls

| | |
| --- | --- |
| swipe / scroll, `↑` `↓` `j` `k` | previous / next structure |
| tap the fact card, swipe it left, `→` or `f` | next fact |
| swipe the fact card right, `←` | previous fact |
| `space` | stop and start the spin (and the narration) |
| `s` / `c` | cycle drawing style / colour scheme (this protein, or all of them with random looks off) |
| 🎲, `r` | re-roll this protein's look — with a small chance of a molart painting |
| 🔇 / 🔊 chip | narration and music on/off with their volumes, and random looks on/off |
| `v` / `m` | narration / music on/off |
| ♥ | keep a structure in your saved list ([see below](#saves-picks-and-sharing)) |
| ↗ | copy a link straight to that structure |
| ⤢ | re-centre the view after you have dragged it around |
| ⎙ | download a transparent PNG of the structure as posed (a molart slide saves its painting) |

`https://…/#1HHO` opens on that entry and then keeps shuffling.

## Saves, picks and sharing

There is no account and no server — GitHub Pages serves static files only — so
saves work in two layers.

**Yours.** ♥ writes to `localStorage`: per browser, private to you, and cleared
by iOS Safari after about a week of not opening the site. **copy link** in the
Saved sheet packs your ids into a `#saves=…` URL; opening it anywhere restores
them. That is the backup, and it works for visitors who have no repo access.
Adding the site to your Home Screen also makes Safari far less eager to evict.

**Picks.** [`picks.json`](picks.json) is a curated list committed to the repo
and shown to *everyone*, in its own section below their own saves, read-only. To
add to it, visit `#owner` once to unlock the **json** button, then paste what it
copies over `picks.json` and commit — editing on github.com is enough.

Your friends' saves never leave their own browsers, and nothing they do can
touch your picks.

## How it works

**Picking at random.** RCSB's search API has no shuffle, so `rcsb.js` asks for
the total number of entries matching the feed's filters (protein, 60–2000
residues, under 40,000 atoms — big enough to have a shape, small enough to draw
on a phone), then requests a single row at a uniformly random offset into that
result set. One request per structure, and a genuine uniform draw over the whole
filtered archive.

**The facts.** One GraphQL request per batch of entries returns everything
`facts.js` needs: source organism, method and resolution, bound ligands, EC
lineage, assembly symmetry, sequence, Pfam and GO annotations, crystallisation
conditions, the primary citation, and the PubMed abstract. `factDeck()` turns
that into a ranked deck of cards — some are lookups (what a heme is, why the
glycerol in the model is antifreeze rather than biology), most are computed from
the entry itself. The caption cycles through them.

**Keeping it smooth.** Every py2Dmol viewer owns a WebGL context and browsers
only allow a handful, so `viewer.js` keeps a pool of three and moves those
canvases through the DOM to whichever slides are near the reader, reloading
coordinates as they go. Only the slide being watched is allowed to spin. Slides
far behind the reader are dropped, with the scroll offset corrected by exactly
the height removed, so the feed can run indefinitely without growing.

**The caption order.** Every deck opens with four cards in a fixed order:
what the protein does (UniProt's curated function text, falling back to its
enzyme class, its GO terms, or what the depositors filed it under), one fun
fact, where it comes from, and how it evolved (its Pfam family and its
organism's branch of the tree of life). Everything else follows.

**Narration.** Off by default; the 🔇 chip opens a panel to turn it on and set
the volume. It uses the browser's own speech engine (Web Speech API) — no
server, no audio files — and reads those four cards in order, moving the
caption with the voice; then the normal fact timer takes over. It uses the
device's own default English voice at normal speed. Browsers
only let a page start speaking from a tap, so narration remembered from an
earlier visit starts on the first tap anywhere.

**Music.** Off by default. Every protein gets a random track from
`assets/music` (never the same as the previous protein's), starting at a
random point so the same intro does not keep coming round. Only the playing
track is downloaded. It plays through the Web Audio API so the volume slider
and ducking under the narrator also work on iPhone, and asks Safari to treat
it as playback, so it is heard with the ringer switch on silent.

**Random looks.** On by default. Every protein rolls a drawing style, a colour
scheme, a finish (flat, chunky, slim, inked, moody or classic) and an entrance
animation. Entrances only rotate, scale and move within the screen: a mirrored
protein would have helices of the wrong hand. About one protein in twelve
(`MOLART_ODDS` in `config.js`) is instead painted by
[molart](https://github.com/martin-steinegger/molart) in the style of a random
artist and shown as a framed still. molart is loaded only when such a slide
comes up. Turning random looks off gives every protein one look, chosen with
the style and colour chips, and no paintings.

## Layout

```
index.html              markup and the script tags
assets/css/app.css      the whole look
assets/js/config.js     tunables: filters, pool sizes, styles, timings
assets/js/rcsb.js       random sampling, metadata, coordinate files
assets/js/facts.js      metadata in, fun facts out
assets/js/viewer.js     the py2Dmol viewer pool
assets/js/feed.js       slides, scrolling, prefetching, the caption
assets/js/narrator.js   reads the lead cards aloud (Web Speech API)
assets/js/music.js      a random bundled track per protein (Web Audio API)
assets/music/           the tracks (Kevin MacLeod, CC BY 4.0 — see Credits)
assets/js/looks.js      random looks, finishes, entrances, molart odds
assets/js/painter.js    lazy loader for the molart painter
assets/js/app.js        wiring: toolbar, keys, saved list, panel, boot
picks.json              curated picks, shown to every visitor
vendor/                 py2Dmol and the molart painter (see vendor/README.md)
```

`window.instaprot` exposes the feed, the viewer pool and the saved list from the
console.

## Credits

Structures and metadata from the [RCSB Protein Data Bank](https://www.rcsb.org/).
Abstracts via RCSB from PubMed; protein function text from UniProt via RCSB.
Rendering by py2Dmol; the rare paintings by molart (Martin Steinegger, MIT).

Music: "Monkeys Spinning Monkeys", "Fluffing a Duck", "Sneaky Snitch", "Run
Amok", "Spazzmatica Polka", "Investigations", "Scheming Weasel (faster
version)", "Merry Go", "Quirky Dog", "Jaunty Gumption", "Le Grand Chase",
"Happy Happy Game Show", "Winner Winner!", "Farting Around", "Sneaky",
"Hyperfun", "Pixel Peeker Polka - faster", "Local Forecast - Elevator",
"Theme for Harold (var. 3)", "Silly Fun" — Kevin MacLeod (incompetech.com),
licensed under Creative Commons: By Attribution 4.0
(http://creativecommons.org/licenses/by/4.0/). Changes: re-encoded from the
published MP3s to 128 kbps AAC (.m4a) and renamed without spaces.
