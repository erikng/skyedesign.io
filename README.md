# [skyedesign.io](https://skyedesign.io/)

## Local development

Use the Node version in `.nvmrc` and the npm version listed under `packageManager` in `package.json`.
Run `npm ci` and `npm run dev` to start Astro. To test a production build, run
`npm run build` followed by `npm run preview`.

## Publishing

GitHub Actions builds pull requests against `web`. A push to `web` or a manual run
on that branch publishes `dist/` to GitHub Pages. The domain is in `public/CNAME`.

Check the `css-select` and `css-what` overrides for SVGO when updating Astro.
The fonts and their licenses are in `public/fonts/`.

## Interactive preview

Drag through the Skye mark to bend the lines. Choose an app below the
drawing or use the left and right arrows. Escape returns to the studio.

* Fun Fidget Factory starts on the 4 × 4 pad. You can tap, swipe, play
  chords, or use the 1234, QWER, ASDF and ZXCV rows. Space or Enter plays
  the focused pad. By default the bottom two rows play a major scale from left
  to right, starting at the lower left. The upper two play the next octave.
  Each pad keeps its pitch while the mechanical clicks vary slightly.
* Open **C major** to choose a root and scale. Try major, natural minor,
  major or minor pentatonic, blues, harmonic minor, Dorian or Mixolydian.
  Changing either setting retunes the next notes of a live loop without
  changing its rhythm. Press Escape to close the picker.
* Choose **Make a loop**, play a rhythm and hit **Loop it** on the next
  downbeat. The tab keeps the pad numbers and timing in memory for
  up to 30 seconds or 512 taps per loop. It never uses the microphone.
  Changing the layout, leaving the demo or reloading clears the loop.
* Tap the Blossom Rain dropper once for each drop, or hold it to work
  through the recipe. Changing the recipe or amount starts a new batch.
* The empirical water animation shows concentrate pouring into water.
  Press to swirl the mix. The volume and recipe controls update the
  amounts of hardness concentrate, buffer and pure water.

The recipes use Blossom Rain’s round tips and the Glacial light roast and
tea presets from the empirical water app. Calculations run in the browser.
The page starts with a still drawing when reduced motion is on.
