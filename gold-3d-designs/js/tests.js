// The checks every frame goes through. "result" stays null until the check has really been run and measured.
export const tests = [
  { name: "Bar fit", how: "Measure the space round the bar on all four sides, in every size.", result: null },
  { name: "Pocket depth", how: "Try the thinnest and thickest bar listed for each weight.", result: null },
  { name: "Front lip", how: "Measure how far the front covers the edge of the bar.", result: null },
  { name: "Holding tabs", how: "Fold each tab in the model and measure its reach over the back.", result: null },
  { name: "Thinnest metal", how: "Search each frame for its thinnest wall, line and groove.", result: null },
  { name: "Ring strength, 10 g frames", how: "Pull five fixed rings with 20 N in a stress model.", result: "3 hold, 2 bend early" },
  { name: "Casting shrinkage", how: "Scale a frame up for casting and measure it again.", result: null },
  { name: "CAD file check, 10 g frames", how: "Reopen every file and confirm that it is one closed solid.", result: "7 of 7 closed" },
];
