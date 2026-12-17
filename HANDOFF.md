# Handoff

State of InstaProt as of 2026-09-17. The [README](README.md) says what the app
is and how it works; this file says where it stands, what is already known to be
true, and what will bite you.

## Where it stands

Working end to end and pushed: everything is in `bce6c18 first commit` on
`main`, tracking <https://github.com/j-barium-56/instaprot>. Uncommitted at the
time of writing: this file, and a one-paragraph link to it in the README.

That push is also what triggers the Pages deploy. It only publishes once
**Settings → Pages → Build and deployment → Source** is set to **GitHub
Actions** — if the run has not appeared yet, that switch is why. There is no
build step; the workflow publishes the repo root. The site will be at
<https://j-barium-56.github.io/instaprot/>.

Local development:

```bash
python3 serve.py
```

A server is needed only because the app is written as ES modules, which browsers
refuse to load over `file://`.

## What has actually been checked

Verified in a real browser against the live RCSB APIs:

- All four drawing styles and all five colour modes apply without throwing.
- Scroll → active-slide tracking, prefetch, and slide trimming: after 20
  advances the feed held 19 slides, exactly 3 canvases, and `scrollTop` still
  matched `activeIndex * clientHeight` exactly.
- Wheel scrolling advances exactly one slide and snaps; dragging rotates.
- `#1HHO` deep links seed the feed with that entry and then shuffle on.
- The failure path: a bogus ID renders "couldn't load ZZZZ — keep scrolling"
  rather than a dead slide.
- Layout at 375×812 — no horizontal overflow, caption and rail clear each other,
  nothing falls below the fold.
- Save (♥) toggles, persists, and the saved sheet opens with the row in it
  (confirmed through the DOM; the dialog is in the top layer and did not appear
  in the screenshot).

Not checked, in rough order of how much it matters:

- **Real touch hardware.** Vertical-swipe-versus-rotate was reasoned about and
  set with CSS `touch-action`, not tried on a phone. This is the most likely
  thing to need a tweak.
- **An actual Pages deploy.** The workflow is standard but has never run.
- **The PNG button end to end.** `_renderImage` was confirmed to produce a
  588 KB PNG blob; the click → `URL.createObjectURL` → download path was not
  exercised.
- Long-run memory over hundreds of slides.

## Decisions worth knowing

**Saves and picks are two lists, deliberately unmerged.** The first cut of this
merged `saves.json` into each visitor's saved list. That is fine for one person
and wrong the moment a friend opens the site: their list fills with structures
they never saved, and the footer tells them to commit to a repo they cannot
write to. So `saved` (localStorage, per visitor) and `picks` (`picks.json`,
fetched read-only) stay separate, and the sheet renders them as "Yours" and
"Picks", skipping any pick already hearted so nothing appears twice.

Because nobody but the owner can commit, durability for everyone else is
`#saves=ID,ID` — `toLink()` builds it, `importFromHash()` merges it and then
clears the hash so a reload cannot resurrect something since un-hearted. Ids
only, so imported entries have no name until you happen to scroll onto them.
The **json** button is the owner's half of the round trip and stays hidden
unless `instaprot:owner` is set, which visiting `#owner` once does.
`picks.json` is fetched `cache: 'no-cache'` — Pages sets a long `max-age` and a
stale copy would swallow a fresh commit.

Checked in a browser, with a two-entry `picks.json` fixture: a wiped browser
(the friend case) shows an empty "Yours", the picks below it, and no json
button; hearting a pick moves it into "Yours" and out of "Picks"; the badge
counts only your own; `#saves=` restores and persists both ids on a wiped
browser and the feed then takes the hash back over; `#owner` reveals the json
button. Not checked: `navigator.clipboard` on real Safari over https — the
embedded pane blocks it, so what ran was the console-log fallback.

**Facts swipe sideways on the card itself.** Pointer events on `.fact`, with
`touch-action: pan-y` so the browser still owns vertical and a swipe that starts
on the card scrolls the feed as before. A drag longer than `SWIPE_PX` swallows
the trailing click in both axes — sideways because the swipe already flipped the
fact, vertically because the gesture was aimed at the feed and would otherwise
advance a fact on the way past. `pointercancel` resets the state, since touch
scrolling steals the gesture rather than ending it.

Checked with real drags at 375x812: left +1, right -1, tap +1, a vertical drag
unchanged, and an 11px sloppy tap still counted as a tap. Note when testing this
that the fact timer advances on its own every `FACT_MS` and will confound a
reading taken a round trip after the gesture — stub `_restartFactTimer` and
clear the slide's interval first. Still unverified on real touch hardware: what
a browser does with `pointercancel` mid-scroll is reasoned about, not observed.

**Random sampling is a pagination trick.** The search API has no shuffle, so
`randomEntryIds` asks for the total count once, then requests a single row at a
uniformly random offset. Ask for several rows at one offset and you get
alphabetically adjacent IDs — usually the same deposition group, which reads as
a bug in the feed. One row per random offset, N requests in parallel.

**One GraphQL request carries every fact, including the literature.**
`entry.pubmed.rcsb_pubmed_abstract_text` gives the abstract, so there is no
second hop to PubMed or Europe PMC. (Europe PMC sends no CORS header and would
not have worked from a static site anyway; PubMed eutils does, if it is ever
needed.)

**Three viewers, moved through the DOM.** Each py2Dmol viewer owns a WebGL
context and browsers cap those at roughly 16, so a per-slide viewer would wedge
the feed after a dozen swipes. `StagePool` keeps three canvases and reparents
them, which preserves the context, and reloads coordinates with `resetAll()` +
`load()`.

**Active slide comes from scroll position, not IntersectionObserver.** It is a
snap feed of full-height slides, so the active index is just
`round(scrollTop / clientHeight)` — deterministic, and it does not depend on
observer timing during a fling. The scroll handler is throttled on a `setTimeout`
rather than `requestAnimationFrame` on purpose: rAF stops in a backgrounded tab,
and the feed should still know where it is when the reader comes back.

**py2Dmol is vendored, not CDN-loaded**, so the published site has no
third-party script dependency. Note that the bundle is *not* in the git tags —
`cdn.jsdelivr.net/gh/sokrypton/py2Dmol@v1.6.5/...` 404s. It comes from
<https://py2dmol.solab.org/py2Dmol/resources/bundles/py2Dmol.embed.min.js>.
Beer-Ware licence; the notice is kept in [vendor/README.md](vendor/README.md).

## Gotchas

These cost time to find. In rough order of how much they will hurt.

**The app leans on py2Dmol internals that are not in its public API.** If you
upgrade the bundle, check these first:

| used | where | what it does |
| --- | --- | --- |
| `viewer.autoRotate = bool` | `viewer.js` | starts/stops the spin |
| `viewer.setClearColor(true)` / `viewer.isTransparent` | `viewer.js` | transparent canvas |
| `viewer._renderImage(opts, cb)` | `viewer.js` | offscreen PNG render |

The documented surface is `show`, `load`, `setStyle`, `setColor`, `orient`,
`select`, `setContacts`, `showObjects`, `setFrame`, `resetAll`.

**`resetAll()` drops the transparent background.** It resets `viewerState`, so
`setClearColor(true)` has to be re-applied after every reload. `_applyLook()`
exists for exactly this; call it after anything that resets the viewer.

**`show()` needs a host with non-zero height.** Hand it a zero-height div and
you get a zero-size canvas that never recovers, silently. `StagePool.show()`
waits a frame for layout before creating a viewer. Do not remove that.

**Do not pass `width`/`height` to `show()`.** Omitting them sets
`display.follow`, which makes the canvas track its container — which is what a
full-bleed slide wants.

**`window.py2dmol_viewers[id]` is not the viewer.** It is a wrapper; the object
`show()` returns is its `.renderer`. Debugging from the console, reach for
`y.renderer || y`, or just use `window.instaprot.pool`.

**py2Dmol wants the wheel and the touch.** It reads the wheel as zoom and sets
`touch-action: none` *inline* on the canvas, which beats a stylesheet rule. Both
had to be taken back for the feed to scroll at all:

- a capture-phase `wheel` listener on the stage host calls `stopPropagation()`
  but deliberately **not** `preventDefault()`, so the event never reaches
  py2Dmol and the scroller still scrolls;
- `touch-action: pan-y !important` in the CSS, so a vertical swipe belongs to
  the feed and a sideways drag still rotates.

**Dragging turns the spin off.** That is py2Dmol's own behaviour, and it reads
as correct — the reader took control. `setActive()` turns it back on when the
slide is next activated, and the ⤢ button re-frames.

**Structures can be enormous.** `4V6X` (a ribosome) is a 28 MB mmCIF. The
`MAX_ATOMS` filter in `config.js` is what stops the feed from hanging on one.
Raise it and you will feel it.

**Fetch `.cif` first, `.pdb` second.** Entries with more than 62 chains have no
legacy PDB file at all, and a few very old ones are PDB-only. `fetchStructure`
tries both.

**RCSB GraphQL field names are not guessable.** Source organism is
`rcsb_entity_source_organism.ncbi_scientific_name`; there is no
`ncbi_common_name` (it is `common_name`). A wrong field fails the whole query
with a validation error rather than returning null.

**"Synthetic construct" is not an organism.** It is bookkeeping, and if you take
the first source organism blindly, a third of the feed claims to come from it.
`sourceOrganisms()` in `facts.js` prefers a real organism and falls back to a
card about designed proteins.

### About this environment specifically

Neither `IntersectionObserver` nor `scroll` events fire in the desktop app's
Browser pane while the pane is hidden — scroll position changes, but nothing is
dispatched, because the pane is not compositing. This looks exactly like an app
bug and is not one. If you are testing there, either bring the pane into view or
drive the feed through `window.instaprot.feed` directly.

Relatedly, `preview_start` with a `launch.json` dev server could not read the
project directory in this sandbox. Start the server from the shell and point
`preview_start` at the URL instead.

## If you are picking this up

`window.instaprot` exposes `{ feed, pool, prefs, saved }` from the console —
that is the seam to poke at, and the seam a new feature would hang off.

Things that would obviously be next, roughly by value:

1. **Try it on a phone.** See above.
2. **Filters.** The pool query in `rcsb.js` is one object; "cryo-EM only",
   "1970s–80s", "membrane proteins", "things with a drug bound" are all a couple
   of lines each, and they would make the feed feel curated rather than raw.
3. **More facts.** `factDeck()` is a list of small pure functions; adding one is
   adding a function and a line. Underused data already in the query:
   `inter_mol_covalent_bond_count`, host organism versus source for anything
   expressed in a weird system, gene names, `deposited_model_count` for NMR
   ensembles.
4. **A shareable card.** The PNG render already works; compositing it with the
   caption would make a genuinely postable image.
5. **Preload the next structure's coordinates** during the dwell on the current
   slide. `fetchStructure` already caches, so this is a scheduling change, not a
   new mechanism.

One thing to resist: per-slide viewers. It looks like the obvious simplification
and it will run out of WebGL contexts.
