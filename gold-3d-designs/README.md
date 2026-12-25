# Al Naeem Jewellery L.L.C: 3D gold designs

The website that shows our 22K gold designs in 3D. It has no build step: GitHub Pages serves these files as they are.

## Where it is

It is served from this folder by the repository's GitHub Pages site, at `/gold-3d-designs/`. Changes committed to `main` go live by themselves after a minute or two.

## Add a design

Open `js/designs.js` on GitHub, press the pencil, add one line inside `designs: [ ... ]`, and commit.

A frame drawn by the site:

```js
{ id: "my-frame", name: "My frame", style: "pillow", text: "One line about it." },
```

`style` can be `plain`, `rope`, `diamond`, `halo`, `coin`, `greek` or `pillow`.

Any other piece, such as a ring or bangle:

1. Export it from your CAD program as a `.glb` file, with Y pointing up.
2. Upload it to the `models` folder.
3. Add this line:

```js
{ id: "ring-1", name: "Ring 1", model: "models/ring-1.glb", text: "One line about it." },
```

It is shown in polished gold. Add `ownColours: true` to keep the file's own colours.

A new collection, such as rings, is one more block in the same file:

```js
{ id: "rings", name: "Rings", designs: [ /* designs go here */ ] },
```

## Keep the CAD files out of this repository

Anyone can download what is in a public repository, and any `.glb` shown on the website. The frames here are display shapes, not production files. Keep STEP and STL files somewhere private, and put only a light `.glb` here.

## What is where

| File | What it is |
|---|---|
| `js/designs.js` | The designs, collections and bar sizes |
| `js/frames.js` | Draws the seven frame styles |
| `js/main.js` | The 3D scene and page controls |
| `css/style.css` | Colours and layout |
| `js/specs.js`, `js/tests.js` | The engineering sizes and test results |
| `assets/logo.svg`, `js/logo.js` | The logo, flat and in 3D |
| `vendor/` | three.js 0.170 (MIT licence) |
