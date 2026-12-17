# Vendored dependency

`py2Dmol.embed.min.js` is the WebGL2 embed bundle from
[sokrypton/py2Dmol](https://github.com/sokrypton/py2Dmol) by Sergey Ovchinnikov,
downloaded from <https://py2dmol.solab.org/py2Dmol/resources/bundles/py2Dmol.embed.min.js>.

It is checked in rather than loaded from a CDN so the published site has no
third-party script dependency at runtime. To update it, download that URL again.

It is distributed under the Beer-Ware License (Revision 42):

```
 * ----------------------------------------------------------------------------
 * "THE BEER-WARE LICENSE" (Revision 42):
 * <so3@mit.edu> wrote this file.  As long as you retain this notice you
 * can do whatever you want with this stuff. If we meet some day, and you think
 * this stuff is worth it, you can buy me a beer in return.  Sergey Ovchinnikov
 * ----------------------------------------------------------------------------
```

## molart

`molart.painter.js` is a build of
[martin-steinegger/molart](https://github.com/martin-steinegger/molart)
(commit `4f524aa`), artist-inspired renderings of real structures by Martin
Steinegger, used for the rare "molart" slides. It is not the full molart app:
`molart.painter.entry.ts` is the one-file entry it was built from, exposing
only `styles()` and `paint(text, name, styleId, size, seed)` over molart's own
`loadStructure`, style registry and `MolartRenderer`. To rebuild, copy that
file into `src/instaprot-entry.ts` of a molart checkout, `npm install`, and run
Vite in library mode (ES format, single file) on it. It is loaded with a
dynamic `import()` only when a molart slide comes up.

molart is distributed under the MIT License:

```
MIT License

Copyright (c) 2026 Martin Steinegger

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
