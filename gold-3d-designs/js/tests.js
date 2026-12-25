// The checks every frame goes through. "result" stays null until the check has really been run and measured.
export const tests = [
  { name: "Bar fit", how: "Measure the space round the bar on all four sides, in every size.", result: "0.12 to 0.20 mm each side" },
  { name: "Pocket depth", how: "Try the thinnest and thickest bar listed for each weight.", result: "All 9 weights fit" },
  { name: "Holding lip", how: "Measure how far the fixed lip covers the edge of the bar.", result: "0.5 to 1.2 mm" },
  { name: "Holding tabs and prongs", how: "Fold each one in the model and measure its reach over the bar.", result: "0.5 mm or more" },
  { name: "Thinnest metal", how: "Search each frame for its thinnest spot. The finest are the raised lines, beads and strands of the pattern.", result: "0.29 mm" },
  { name: "Ring strength, 10 g frames", how: "Pull each ring with 20 N, about 2 kg, in a stress model.", result: "7 of 7 hold" },
  { name: "Casting shrinkage", how: "Scale a frame up for casting and measure it again.", result: null },
  { name: "CAD file check", how: "Reopen every file and confirm that the frame is one closed solid.", result: "63 of 63 closed" },
];
