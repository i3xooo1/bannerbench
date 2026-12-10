# Bannerbench

Bannerbench is a browser-based flag editor for creating flags from editable fields, shapes, symbols, text, and uploaded images.

- [Open the editor](https://glaiver.com/)

Start with a blank flag, an editable template, or a random design. Select layers on the canvas or in the inspector, drag symbols into place, and adjust colors, proportions, and silhouettes. Export as PNG, JPEG, PDF, or SVG. Use **Save project** to download an editable JSON file. The current project also saves in browser storage. Uploaded images and project files stay in the browser.

## Run locally

Bannerbench has no build step or application server dependencies.

```sh
python3 -m http.server 8000 --directory public
```

Open http://localhost:8000. For deployment, serve the contents of `public/` from a static web host over HTTPS.

The editor recreates the public flag-editing workspace of [Flag Creator](https://flag-creator.com/). Bannerbench runs independently with its own interface code, editable template artwork, project files, and export pipeline. Some national and regional emblems are simplified in the templates.

## License

[MIT](LICENSE)
