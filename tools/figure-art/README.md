# Figure sheets

From the repository root:

```sh
uv run --with pillow --with numpy python tools/figure-art/figure.py build thietGiac --preview review/foes-pilot.png
uv run --with pillow --with numpy python tools/figure-art/figure.py validate all
uv run --with pillow --with numpy python tools/figure-art/review.py
```

`build` uses the stored original rather than calling a generator. It writes lossy WebP art with lossless alpha and a lossless white tint mask under `public/assets/art/foes/`, records the frames in `src/art/foes/frames.json`, then reopens and checks both files. `validate` checks saved files without rebuilding. Use `all` in place of the key for batch processing. `--preview` flattens a single strip on moss.

For a new character, generate all poses together on flat vivid green with no spill or exterior shadows, reserving cyan for the tintable cloth. Run `uv run --with pillow --with numpy python tools/figure-art/ingest.py KEY SOURCE COLUMNS ROWS GAME_HEIGHT` with the prompt on stdin. For windup-only figures add `--legacy SHEET ROW`. The importer archives the source losslessly, records provenance, finds connected silhouettes and writes initial settings. Review `review/check.png`, adjust settings and rebuild. Measure `standingHeight` from the feet to the upright head (beasts: shoulder), excluding raised weapons. `frames.json` counts only the frames in the delivered strip: windup-only rows have `run: 0`, bosses have `windup: 4` in A then B order.

`review.py` makes the two full-size contact sheets and lineup in `review/`. The latter uses `gameHeight / standingHeight` on the first frame of each delivered strip. The second contact sheet places the original runs beside the new windups for identity checks; the original 160 px runs remain in the stage sheets. To repeat a legacy identity crop, take the indicated zero-based 960×160 row, enlarge 2× with Lanczos and arrange its six poses as three columns and two rows on pure green. `sha256:` references identify earlier generated passes; the archived final inputs are sufficient for offline builds.

- `source` is relative to this directory. `scale` is shared across poses; optional per-frame `factor` compensates for generator scale variation. `gameHeight` sets the lineup height.
- A frame can specify its own `source` for a single-pose repaint. Its `box` and `center` then refer to the replacement image; the original sheet stays intact. Optional `rotation` levels the feet in counterclockwise degrees inside that box.
- Each `box` isolates a complete figure with empty margins. Optional `cloth` polygons restrict the cyan key; `center` overrides the automatic horizontal midpoint with a source x coordinate. Rectangles are `[left, top, right, bottom]` in the original sheet, right and bottom exclusive.
- `isolate` keeps the largest connected silhouette inside each box. Check fine details such as bowstrings and weapons for gaps. `separateBlue` distinguishes navy costume regions from cyan.
- Optional `erase` polygons remove occluded fragments. `behind` layers use a source `polygon`, the destination `at` for its bounding box's top left, and a `light` multiplier. All coordinates are original sheet pixels, including destinations. These cutouts only separate limbs; each cell starts with a distinct painting.

Check the contact sheet for an intact silhouette and readable stride at game scale. Validation rejects wrong dimensions, missing frames or masks, border contact, bright edge specks unsupported by a light interior, foot offsets above three pixels, and visible mask pixels that are nonwhite or extend past the art.
