import { quantizeColor } from './palettes.js';

export function sampleImage(image, options) {
  const { width, height, density, pixelSize, palette } = options;
  const area = width * height;
  const baseCell = Math.sqrt(area / density);
  const cellSize = Math.max(1, baseCell * pixelSize);
  const columns = Math.max(1, Math.floor(width / cellSize));
  const rows = Math.max(1, Math.floor(height / cellSize));
  const sampleWidth = columns;
  const sampleHeight = rows;
  const canvas = document.createElement('canvas');
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });

  let sourceWidth = image.naturalWidth || image.width;
  let sourceHeight = image.naturalHeight || image.height;
  let source = image;
  while (sourceWidth / 2 >= sampleWidth && sourceHeight / 2 >= sampleHeight) {
    const next = document.createElement('canvas');
    next.width = Math.max(sampleWidth, Math.floor(sourceWidth / 2));
    next.height = Math.max(sampleHeight, Math.floor(sourceHeight / 2));
    next.getContext('2d').drawImage(source, 0, 0, next.width, next.height);
    source = next;
    sourceWidth = next.width;
    sourceHeight = next.height;
  }
  context.drawImage(source, 0, 0, sampleWidth, sampleHeight);
  const pixels = context.getImageData(0, 0, sampleWidth, sampleHeight).data;
  const positions = [];
  const colors = [];
  const drawWidth = columns * cellSize;
  const drawHeight = rows * cellSize;

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const offset = (row * sampleWidth + column) * 4;
      const alpha = pixels[offset + 3];
      if (alpha < 16) continue;

      const color = quantizeColor(pixels[offset], pixels[offset + 1], pixels[offset + 2], palette);
      const x = -drawWidth / 2 + (column + 0.5) * cellSize;
      const y = drawHeight / 2 - (row + 0.5) * cellSize;
      positions.push(x, y, 0);
      colors.push(color[0] / 255, color[1] / 255, color[2] / 255);
    }
  }

  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    width: drawWidth,
    height: drawHeight,
    count: positions.length / 3,
    pointSize: cellSize,
  };
}
