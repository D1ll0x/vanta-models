# Shared models (Dillon + Kyara)

One site with every avatar model. Live at `https://<user>.github.io/<repo>/` once Pages is on.

## Layout
- `index.html` - the preview site (static, no build). Reads `models/manifest.json`.
- `lib/runtime.js` - `mood()`, the state-to-numbers helper that `draw` models use.
- `models/<id>/model.json` + files - one folder per model (or pack of models).
- `models/manifest.json` - generated from all `model.json` files by the GitHub Action on every push.

## model.json
```json
{ "id": "<folder name>", "type": "draw | pack | page", "name": "...", "author": "Dillon | Kyara",
  "about": "one line", "entry": "model.js", "preview": "optional.gif" }
```
- `draw`: `entry` is a JS module with `export default { name, about, draw(ctx, S) }`
  (ctx centered at 0,0, model about 200 units; S = t, listen, think, talk, work, amp, roll, c, mem).
- `pack`: `entry` exports `MODELS = { key: { name, about, draw } }` (like Backdrop's vanta-models.js).
- `page`: `entry` is a standalone HTML page, shown in a sandboxed iframe.

## Add a model
1. `git pull`
2. Make `models/<new-id>/` with `model.json` and the files.
3. `git add models/<new-id>` ; `git commit -m "Add <name>"` ; `git push`
The Action rebuilds the manifest and republishes; it shows up for both of you in about a minute.

## Get updates locally
`git pull` in your clone (e.g. `Documents\Voice Assistant\shared_models\repo`).

No keys, logins, voice models (.onnx) or personal data go in here.
