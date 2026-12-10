# Glavier

Glavier is an open-source, browser-based flag editor. [Open Glavier](https://glaiver.com/).

Choose a template or start a blank flag. Template emblems with separable artwork load as movable layers. Browse patterns and symbols by category, and use the in-app picker to edit fills, outlines, and gradient stops. Use **Repeat** to arrange a selected symbol in a row, staggered grid, ring, or concentric rings. Repeat fields remain editable and can be expanded into individual layers. Use **Tools → Canvas grid** for visual guides and snapping.

Glavier keeps projects, palettes, and canvas preferences in the browser. Use **Projects** to switch between designs or recover a recently deleted design. **Save project** downloads editable JSON. The editor can also open previously saved version 1 project files and migrate a version 1 browser save.

Export PNG, JPG, SVG, or PDF, or print from the export panel. Color, shape, and arrangement changes use the same SVG renderer in the editor and export. Detailed catalog flags with unsupported SVG features retain their complete art as embedded artwork. Simple imported vectors remain recolorable and editable.

## Run locally

No build step or application backend is needed.

~~~sh
python3 -m http.server 8000 --directory public
~~~

Open http://localhost:8000. In production, serve the contents of public/ from a static HTTPS virtual host. The hosted editor runs on Caddy. If the host sets a Content Security Policy, allow same-origin catalog reads with `connect-src 'self'` and local image previews with `img-src 'self' data: blob:`.

## License

Glavier source is distributed under the [MIT license](LICENSE). See [asset credits](ASSET-CREDITS.md) for the bundled flag artwork and geographic data.
