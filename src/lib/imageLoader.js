const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE = 2048;

export function validateImageFile(file) {
  if (!file) throw new Error('Choose an image to upload.');
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!ACCEPTED_TYPES.has(file.type) && !['jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
    throw new Error('Please choose a JPG, JPEG, PNG, or WebP image.');
  }
  if (!ACCEPTED_TYPES.has(file.type) && file.type !== '') {
    throw new Error('That file does not look like a supported image.');
  }
  return file;
}

export function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(downsampleImage(image));
    image.onerror = () => reject(new Error('This image could not be opened. Try another file.'));
    if (typeof source === 'string' && !source.startsWith('blob:') && !source.startsWith('data:')) {
      image.crossOrigin = 'anonymous';
    }
    image.src = source;
  });
}

export function loadImageFile(file) {
  validateImageFile(file);
  const source = URL.createObjectURL(file);
  return loadImage(source).finally(() => URL.revokeObjectURL(source));
}

export function createPlaceholderImage() {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1100;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#f4cbaa');
  gradient.addColorStop(0.42, '#b46f68');
  gradient.addColorStop(1, '#25263b');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const glow = context.createRadialGradient(450, 390, 40, 450, 390, 430);
  glow.addColorStop(0, 'rgba(255,235,203,.88)');
  glow.addColorStop(1, 'rgba(255,235,203,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = 'rgba(17, 18, 30, .68)';
  context.beginPath();
  context.ellipse(450, 890, 300, 360, 0, Math.PI, 0);
  context.fill();
  context.fillStyle = '#d99c82';
  context.beginPath();
  context.ellipse(450, 440, 190, 245, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#272534';
  context.beginPath();
  context.ellipse(450, 300, 200, 125, 0, Math.PI, Math.PI * 2);
  context.fill();
  return loadImage(canvas.toDataURL('image/jpeg', 0.9));
}

function downsampleImage(image) {
  const scale = Math.min(1, MAX_IMAGE_SIZE / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));
  const width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));
  if (scale === 1) return image;

  const canvas = document.createElement('canvas');
  let currentWidth = image.naturalWidth || image.width;
  let currentHeight = image.naturalHeight || image.height;
  let currentSource = image;
  while (currentWidth / 2 >= width && currentHeight / 2 >= height) {
    const next = document.createElement('canvas');
    next.width = Math.max(width, Math.floor(currentWidth / 2));
    next.height = Math.max(height, Math.floor(currentHeight / 2));
    next.getContext('2d').drawImage(currentSource, 0, 0, next.width, next.height);
    currentSource = next;
    currentWidth = next.width;
    currentHeight = next.height;
  }
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(currentSource, 0, 0, width, height);
  return canvas;
}
