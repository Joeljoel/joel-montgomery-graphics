export const presets = [
  { name: '3up DL', width: 99, height: 210, columns: 3, rows: 1 },
  { name: '6up DL', width: 99, height: 210, columns: 3, rows: 2 },
  { name: '2up A5', width: 148, height: 210, columns: 2, rows: 1 },
  { name: '2up A4', width: 210, height: 297, columns: 2, rows: 1 },
  { name: '4up A6', width: 105, height: 148, columns: 2, rows: 2 },
  { name: '4up A5', width: 148, height: 210, columns: 2, rows: 2 }
];

export function orientation(size, preset) {
  const fits = (a, b) => Math.abs(size.width - a) < 0.55 && Math.abs(size.height - b) < 0.55;
  if (fits(preset.width, preset.height)) return 0;
  if (fits(preset.height, preset.width)) return 90;
  return null;
}
