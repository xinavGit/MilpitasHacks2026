# Feature sigils

Hand-drawn atmospheric motifs — one per feature. These are **not icons**. They
live *behind the glass* as a soft, glowing background presence that gives each
feature its own identity. Icons say "tap here"; sigils set a mood.

Drop your finished SVGs in this folder using the **exact filenames** below
(they match each feature's `id`, so the app can auto-wire them).

## The set

| File              | Feature              | id           | Symbol to draw                          | Accent var | Aurora hex |
| ----------------- | -------------------- | ------------ | --------------------------------------- | ---------- | ---------- |
| `patterns.svg`    | Pattern Detective    | `patterns`   | constellation / linked nodes            | `--a2`     | `#9d7cff`  |
| `weather.svg`     | Emotional Weather    | `weather`    | a horizon arc / rolling band            | `--a3`     | `#5fe0c8`  |
| `experiments.svg` | Personal Experiments | `experiments`| a luminous flask / beaker               | `--a3`     | `#5fe0c8`  |
| `decompress.svg`  | Decompression        | `decompress` | a crescent moon                         | `--a2`     | `#9d7cff`  |
| `values.svg`      | Values Compass       | `values`     | a compass needle                        | `--a1`     | `#7c9cff`  |
| `mirror.svg`      | The Mirror           | `mirror`     | a soft reflected curve / mirrored arc   | `--a4`     | `#ffa9d4`  |
| `energy.svg`      | Energy Budget        | `energy`     | a rising ember / spark                  | `--a5`     | `#ffd27a`  |
| `sleep.svg`       | Sleep Journal        | `sleep`      | stars + a soft horizon                  | `--a1`     | `#7c9cff`  |

The **hex codes** are the default ("aurora") accent for reference while you
draw. Don't bake them in — see "Make it theme-aware" below.

## Drawing spec

- **Artboard / viewBox:** `512 × 512`. (SVG scales, so this is just the canvas;
  in the app it renders ~140–180px and bleeds off the card's top-right edge.)
- **Draw light, not objects.** Thin glowing strokes (~2–4px at 512 scale), no
  flat fills, one color, generous bloom. Think *light through frosted glass*.
- **Simplicity test:** if it still has crisp fiddly detail after a heavy blur,
  simplify it. It will sit at low opacity behind text — readability of the card
  content always wins.
- **One color.** The card supplies the glow color; your art just needs shape.

## Color: don't worry about it

The app uses your drawing's **shape** as a stencil (a CSS mask) and fills it
with the feature's accent color itself — and it follows all 7 themes
automatically. So **the colors inside your SVG don't matter.** Two rules only:

1. **Transparent background.** Draw your shapes on nothing. If you export a
   solid white page behind the art, the whole card lights up as a rectangle.
2. **Shape = brightness.** Anywhere your art is opaque, the glow shows; thin
   strokes glow thin, filled areas glow solid. Draw in plain white/black — it's
   ignored anyway.

(If you'd rather it keep its own multi-color look instead of the accent glow,
say so and the slot can switch from "mask" to a full-color image.)

## Status

Folder is empty / placeholder. Add an SVG and tell Claude — it'll wire the slot
so the sigil renders behind that feature's card and the dashboard hero.
