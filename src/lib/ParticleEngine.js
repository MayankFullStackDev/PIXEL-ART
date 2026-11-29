import * as THREE from 'three';
import { sampleImage } from './imageSampler.js';

const VERTEX_SHADER = `
  attribute vec3 aHome;
  uniform float uTime;
  uniform float uDpr;
  uniform float uPointSize;
  uniform float uFloat;
  varying vec3 vColor;
  void main() {
    vec3 animatedPosition = position;
    float phase = aHome.x * 0.018 + aHome.y * 0.014;
    float wave = sin(uTime * 0.72 + phase) * 0.55 + cos(uTime * 0.48 + phase * 0.63) * 0.45;
    animatedPosition.x += sin(uTime * 0.52 + phase) * uFloat * 0.55;
    animatedPosition.y += wave * uFloat;
    vec4 mvPosition = modelViewMatrix * vec4(animatedPosition, 1.0);
    float displacement = distance(position.xy, aHome.xy);
    float shrink = clamp(1.0 - displacement * 0.0028, 0.72, 1.0);
    gl_PointSize = max(1.0, uPointSize * uDpr * shrink);
    gl_Position = projectionMatrix * mvPosition;
    vColor = color;
  }
`;

const FRAGMENT_SHADER = `
  varying vec3 vColor;
  void main() {
    gl_FragColor = vec4(vColor, 1.0);
  }
`;

export class ParticleEngine {
  constructor(canvas, image, options, callbacks) {
    this.canvas = canvas;
    this.image = image;
    this.options = options;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();
    this.pointer = { x: 0, y: 0, active: false, lastMove: performance.now() };
    this.elapsed = 0;
    this.frame = 0;
    this.rebuildTimer = 0;
    this.disposed = false;
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handleResize = this.handleResize.bind(this);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch (error) {
      throw new Error('WebGL is unavailable in this browser. Try enabling hardware acceleration or using another browser.');
    }

    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    this.camera.position.z = 10;
    this.scene.add(this.camera);
    this.canvas.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    this.canvas.addEventListener('pointercancel', this.handlePointerLeave, { passive: true });
    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.canvas.parentElement);
    this.handleResize();
    this.rebuild();
    this.animate();
  }

  setOptions(options) {
    const densityChanged = this.options.density !== options.density;
    this.options = options;
    if (densityChanged) {
      window.clearTimeout(this.rebuildTimer);
      this.rebuildTimer = window.setTimeout(() => this.rebuild(), 180);
      return;
    }
    if (this.geometry && (this.lastPixelSize !== options.pixelSize || this.lastPalette !== options.palette)) {
      this.rebuild();
    }
    if (this.material) {
      this.material.uniforms.uFloat.value = options.floating;
    }
  }

  setImage(image) {
    this.image = image;
    this.rebuild();
  }

  rebuild() {
    if (this.disposed || !this.image || !this.viewWidth || !this.viewHeight) return;
    const aspect = (this.image.naturalWidth || this.image.width) / (this.image.naturalHeight || this.image.height);
    const maxWidth = Math.min(this.viewWidth * 0.78, 980);
    const maxHeight = this.viewHeight * 0.73;
    let width = maxWidth;
    let height = width / aspect;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspect;
    }

    const sampled = sampleImage(this.image, {
      width: Math.max(1, Math.floor(width)),
      height: Math.max(1, Math.floor(height)),
      density: this.options.density,
      pixelSize: this.options.pixelSize,
      palette: this.options.palette,
    });

    if (this.points) {
      this.scene.remove(this.points);
      this.geometry.dispose();
      this.material.dispose();
    }

    const count = sampled.count;
    const current = new Float32Array(sampled.positions.length);
    const velocity = new Float32Array(sampled.positions.length);
    for (let index = 0; index < count; index += 1) {
      const offset = index * 3;
      current[offset] = sampled.positions[offset] + (Math.random() - 0.5) * this.viewWidth * 0.9;
      current[offset + 1] = sampled.positions[offset + 1] + (Math.random() - 0.5) * this.viewHeight * 0.9;
    }

    this.home = sampled.positions;
    this.current = current;
    this.velocity = velocity;
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(current, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aHome', new THREE.BufferAttribute(sampled.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(sampled.colors, 3));
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uPointSize: { value: sampled.pointSize },
        uFloat: { value: this.options.floating },
      },
      vertexColors: true,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this.portraitWidth = sampled.width;
    this.portraitHeight = sampled.height;
    this.lastPixelSize = this.options.pixelSize;
    this.lastPalette = this.options.palette;
    this.callbacks.onCount(count);
  }

  handleResize() {
    if (!this.canvas.parentElement) return;
    const bounds = this.canvas.parentElement.getBoundingClientRect();
    this.viewWidth = Math.max(1, bounds.width);
    this.viewHeight = Math.max(1, bounds.height);
    this.renderer.setSize(this.viewWidth, this.viewHeight, false);
    this.camera.left = -this.viewWidth / 2;
    this.camera.right = this.viewWidth / 2;
    this.camera.top = this.viewHeight / 2;
    this.camera.bottom = -this.viewHeight / 2;
    this.camera.updateProjectionMatrix();
    this.rebuild();
  }

  handlePointerMove(event) {
    const bounds = this.canvas.getBoundingClientRect();
    this.pointer.x = event.clientX - bounds.left - bounds.width / 2;
    this.pointer.y = bounds.height / 2 - (event.clientY - bounds.top);
    this.pointer.active = true;
    this.pointer.lastMove = performance.now();
    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.callbacks.onInteraction();
    }
  }

  handlePointerLeave() {
    this.pointer.active = false;
    this.pointer.lastMove = performance.now();
  }

  animate() {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(() => this.animate());
    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += delta;
    if (!this.points) return;

    const now = performance.now();
    let pointerActive = this.pointer.active;
    let pointerX = this.pointer.x;
    let pointerY = this.pointer.y;
    if (!pointerActive && this.options.ghost && now - this.pointer.lastMove > 4000) {
      const phase = this.elapsed * 0.42;
      pointerX = Math.cos(phase) * this.viewWidth * 0.22;
      pointerY = Math.sin(phase * 0.77) * this.viewHeight * 0.18;
      pointerActive = true;
    }

    const radius = this.options.radius;
    const strength = this.options.strength;
    const spring = 34;
    const damping = Math.exp(-7.5 * delta);
    const intro = Math.min(1, this.elapsed / 1.6);
    const introEase = 1 - (1 - intro) * (1 - intro);
    const count = this.home.length / 3;
    for (let index = 0; index < count; index += 1) {
      const offset = index * 3;
      const homeX = this.home[offset];
      const homeY = this.home[offset + 1];
      let targetX = homeX;
      let targetY = homeY;

      if (pointerActive) {
        const dx = this.current[offset] - pointerX;
        const dy = this.current[offset + 1] - pointerY;
        const distanceSq = dx * dx + dy * dy;
        const radiusSq = radius * radius;
        if (distanceSq < radiusSq && distanceSq > 0.01) {
          const distance = Math.sqrt(distanceSq);
          const falloff = Math.pow(1 - distance / radius, 2);
          const magnitude = strength * falloff;
          const inverseDistance = 1 / distance;
          const swirl = magnitude * 0.105;
          targetX += dx * inverseDistance * magnitude - dy * inverseDistance * swirl;
          targetY += dy * inverseDistance * magnitude + dx * inverseDistance * swirl;
        }
      }

      const introX = homeX + (this.current[offset] - homeX) * (1 - introEase);
      const introY = homeY + (this.current[offset + 1] - homeY) * (1 - introEase);
      const destinationX = targetX + (introX - homeX) * (1 - introEase);
      const destinationY = targetY + (introY - homeY) * (1 - introEase);
      this.velocity[offset] = (this.velocity[offset] + (destinationX - this.current[offset]) * spring * delta) * damping;
      this.velocity[offset + 1] = (this.velocity[offset + 1] + (destinationY - this.current[offset + 1]) * spring * delta) * damping;
      this.current[offset] += this.velocity[offset] * delta;
      this.current[offset + 1] += this.velocity[offset + 1] * delta;
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.material.uniforms.uTime.value = this.elapsed;
    this.material.uniforms.uFloat.value = this.options.floating;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.rebuildTimer);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('pointercancel', this.handlePointerLeave);
    if (this.points) {
      this.scene.remove(this.points);
      this.geometry.dispose();
      this.material.dispose();
    }
    this.renderer.dispose();
  }
}
