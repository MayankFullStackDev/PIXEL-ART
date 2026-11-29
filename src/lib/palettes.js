export const PALETTES = [
  { value: 'original', label: 'Original' },
  { value: '32', label: '32 colors' },
  { value: '16', label: '16 colors' },
  { value: '8', label: '8 colors' },
  { value: 'gameboy', label: 'Gameboy green' },
  { value: 'bw', label: 'Black & white' },
];

const GAMEBOY = [
  [15, 56, 15],
  [48, 98, 48],
  [139, 172, 15],
  [155, 188, 15],
];

export function quantizeColor(r, g, b, palette) {
  if (palette === 'original') return [r, g, b];
  if (palette === 'gameboy') return nearestColor(r, g, b, GAMEBOY);
  if (palette === 'bw') {
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const value = luminance < 128 ? 16 : 244;
    return [value, value, value];
  }

  const channelLevels = {
    32: [4, 4, 2],
    16: [4, 2, 2],
    8: [2, 2, 2],
  }[palette];
  if (!channelLevels) return [r, g, b];
  const quantize = (channel, levels) => Math.round((channel / 255) * (levels - 1)) * (255 / (levels - 1));
  return [
    quantize(r, channelLevels[0]),
    quantize(g, channelLevels[1]),
    quantize(b, channelLevels[2]),
  ];
}

function nearestColor(r, g, b, colors) {
  let nearest = colors[0];
  let distance = Number.POSITIVE_INFINITY;
  for (const color of colors) {
    const dr = r - color[0];
    const dg = g - color[1];
    const db = b - color[2];
    const nextDistance = dr * dr + dg * dg + db * db;
    if (nextDistance < distance) {
      distance = nextDistance;
      nearest = color;
    }
  }
  return nearest;
}
