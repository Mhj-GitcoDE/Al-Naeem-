// ─────────────────────────────────────────────────────────────
//  YOUR DESIGNS. This is the only file you edit to add more.
//
//  A frame drawn by the site:
//    { id: "my-frame", name: "My frame", style: "pillow", text: "One line about it." }
//    style can be: plain, rope, diamond, halo, coin, greek, pillow
//
//  Anything else you have modelled (ring, bangle, pendant):
//    1. Export it from your CAD program as a .glb file.
//    2. Upload it to the models folder.
//    3. Add: { id: "ring-1", name: "Ring 1", model: "models/ring-1.glb", text: "..." }
//
//  A new collection is one more { id, name, designs: [ ... ] } block.
// ─────────────────────────────────────────────────────────────

export const collections = [
  {
    id: "bar-frames",
    name: "Gold bar frames",
    designs: [
      { id: "plain",   name: "Plain",       style: "plain",   text: "A slim polished rim with a second fine line stepped inside it." },
      { id: "rope",    name: "Rope",        style: "rope",    text: "Three strands twisted all the way round the bar." },
      { id: "diamond", name: "Diamond-cut", style: "diamond", text: "Angled facets that flash as the pendant moves." },
      { id: "halo",    name: "Stone halo",  style: "halo",    text: "A single row of round stones set into the border." },
      { id: "coin",    name: "Coin edge",   style: "coin",    text: "A smooth face with a reeded edge, like a gold coin." },
      { id: "greek",   name: "Greek key",   style: "greek",   text: "A raised key pattern running between two fine lines." },
      { id: "pillow",  name: "Pillow",      style: "pillow",  text: "A wide, soft border with no hard edges, polished all over." },
    ],
  },
];

// Gold bar sizes the frames are drawn for: width, height and thickness in millimetres.
export const sizes = [
  { id: "1g",   name: "1 g", stamp: "1 GRAM",   w: 8.9,  h: 14.7, t: 0.40 },
  { id: "2-5g", name: "2.5 g", stamp: "2.5 GRAMS", w: 11.5, h: 19,   t: 0.60 },
  { id: "5g",   name: "5 g", stamp: "5 GRAMS",   w: 13.1, h: 22.1, t: 0.90 },
  { id: "10g",  name: "10 g", stamp: "10 GRAMS",  w: 15.8, h: 26.5, t: 1.25 },
  { id: "half-oz", name: "1/2 oz", stamp: "1/2 OUNCE", w: 17.1, h: 29.5, t: 1.61 },
  { id: "20g",  name: "20 g", stamp: "20 GRAMS",  w: 18,   h: 31,   t: 1.88 },
  { id: "1oz",  name: "1 oz", stamp: "1 OUNCE",  w: 24,   h: 41,   t: 1.73 },
  { id: "50g",  name: "50 g", stamp: "50 GRAMS",  w: 27,   h: 47,   t: 2.06 },
  { id: "100g", name: "100 g", stamp: "100 GRAMS", w: 27,   h: 47,   t: 4.12 },
];
