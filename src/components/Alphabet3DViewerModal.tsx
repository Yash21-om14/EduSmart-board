import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ALL_ALPHABET_ITEMS, type AlphabetItem } from '../data/alphabetCatalog';
import { AlphabetPictureArt, speakAlphabetPhrase } from './AlphabetPictureArt';

interface Alphabet3DViewerModalProps {
  open: boolean;
  item: AlphabetItem | null;
  onSelectItem: (item: AlphabetItem) => void;
  onClose: () => void;
  onAddCardToBoard: (item: AlphabetItem) => void;
  onCaptureSnapshot: (dataUrl: string, item: AlphabetItem) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintFrontFaceCanvas(
  canvas: HTMLCanvasElement,
  item: AlphabetItem,
  artImg?: HTMLImageElement | null
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const size = canvas.width;
  ctx.clearRect(0, 0, size, size);

  const bgGrad = ctx.createLinearGradient(0, 0, size, size);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(0.55, item.colors.accent);
  bgGrad.addColorStop(1, '#F1F5F9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Outer painted wooden block trim
  ctx.strokeStyle = item.colors.primary;
  ctx.lineWidth = 22;
  drawRoundedRect(ctx, 20, 20, size - 40, size - 40, 34);
  ctx.stroke();

  ctx.strokeStyle = item.colors.secondary;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 36, 36, size - 72, size - 72, 24);
  ctx.stroke();

  // Letter badge top-left
  const letterText = item.secondary ? `${item.letter} ${item.secondary}` : item.letter;
  ctx.font = `800 ${item.script === 'hindi' ? 84 : 88}px "Wix Madefor Display", "Noto Sans Devanagari", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  ctx.fillText(letterText, 64, 58);
  ctx.fillStyle = item.colors.primary;
  ctx.fillText(letterText, 58, 52);

  // Script label top-right
  ctx.fillStyle = item.colors.primary;
  drawRoundedRect(ctx, size - 156, 56, 102, 40, 12);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px "Spline Sans Mono", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.script === 'hindi' ? 'हिन्दी' : 'ENGLISH', size - 105, 76);

  // Picture pedestal area
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  drawRoundedRect(ctx, 74, 152, size - 148, 224, 28);
  ctx.fill();

  if (artImg) {
    ctx.drawImage(artImg, 124, 162, 264, 210);
  }

  // Word label at bottom
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 50px "Wix Madefor Display", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(item.word, size / 2, 434);

  ctx.fillStyle = '#475569';
  ctx.font = '600 22px "Instrument Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(item.meaning, size / 2, 468);
  ctx.textAlign = 'left';
}

function paintSideFaceCanvas(canvas: HTMLCanvasElement, item: AlphabetItem, showLetter: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const size = canvas.width;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, item.colors.secondary);
  grad.addColorStop(1, item.colors.primary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 14;
  drawRoundedRect(ctx, 26, 26, size - 52, size - 52, 28);
  ctx.stroke();

  if (showLetter) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.font = '800 220px "Wix Madefor Display", "Noto Sans Devanagari", sans-serif';
    ctx.fillText(item.letter, size / 2 + 8, size / 2 + 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(item.letter, size / 2, size / 2);
  }
}

export function Alphabet3DViewerModal({
  open,
  item,
  onSelectItem,
  onClose,
  onAddCardToBoard,
  onCaptureSnapshot,
}: Alphabet3DViewerModalProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const svgWrapRef = useRef<HTMLDivElement>(null);
  const captureRef = useRef<(() => string | null) | null>(null);

  const [autoSpin, setAutoSpin] = useState(true);
  const autoSpinRef = useRef(true);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    if (!open || !item) return;
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth || 520);
    const height = Math.max(280, container.clientHeight || 380);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });

    // Software WebGL guard
    let isSoftwareGl = false;
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const glName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(glName);
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(2.5, 1.8, 3.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 3.0;
    controls.maxDistance = 7.2;
    controls.target.set(0, 0.08, 0);

    // Three-point + hemisphere studio lighting
    const hemiLight = new THREE.HemisphereLight('#F8FAFC', '#334155', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.8);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(item.colors.secondary, 1.15);
    rimLight.position.set(-4, 2, -4);
    scene.add(rimLight);

    // Build dynamic CanvasTextures
    const frontCanvas = document.createElement('canvas');
    frontCanvas.width = 512;
    frontCanvas.height = 512;
    paintFrontFaceCanvas(frontCanvas, item, null);
    const frontTexture = new THREE.CanvasTexture(frontCanvas);
    frontTexture.colorSpace = THREE.SRGBColorSpace;
    frontTexture.anisotropy = 4;

    const sideLetterCanvas = document.createElement('canvas');
    sideLetterCanvas.width = 512;
    sideLetterCanvas.height = 512;
    paintSideFaceCanvas(sideLetterCanvas, item, true);
    const sideLetterTexture = new THREE.CanvasTexture(sideLetterCanvas);
    sideLetterTexture.colorSpace = THREE.SRGBColorSpace;
    sideLetterTexture.anisotropy = 4;

    const topCanvas = document.createElement('canvas');
    topCanvas.width = 512;
    topCanvas.height = 512;
    paintSideFaceCanvas(topCanvas, item, false);
    const topTexture = new THREE.CanvasTexture(topCanvas);
    topTexture.colorSpace = THREE.SRGBColorSpace;

    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.28,
      metalness: 0.06,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      map: sideLetterTexture,
      roughness: 0.34,
      metalness: 0.08,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: topTexture,
      roughness: 0.38,
      metalness: 0.08,
    });

    // Beveled 3D Toy Block (+x, -x, +y, -y, +z, -z)
    const blockGeo = new RoundedBoxGeometry(1.95, 1.95, 1.95, 5, 0.14);
    const blockMesh = new THREE.Mesh(blockGeo, [
      sideMat,
      sideMat,
      topMat,
      topMat,
      frontMat,
      frontMat,
    ]);
    blockMesh.position.y = 0.2;
    scene.add(blockMesh);

    // Turntable Pedestal + Metallic Gold Accent Ring
    const pedestalGeo = new THREE.CylinderGeometry(1.38, 1.52, 0.24, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.42,
      metalness: 0.3,
    });
    const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestalMesh.position.y = -1.06;
    scene.add(pedestalMesh);

    const ringGeo = new THREE.TorusGeometry(1.41, 0.035, 16, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#FBBF24',
      roughness: 0.22,
      metalness: 0.85,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = -0.94;
    scene.add(ringMesh);

    let disposed = false;
    let rafId = 0;

    function renderScene() {
      if (disposed) return;
      renderer.render(scene, camera);
    }

    captureRef.current = () => {
      if (disposed) return null;
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    };

    // Rasterize the crisp SVG 3D picture onto the front/back cube faces
    let svgBlobUrl: string | null = null;
    const svgEl = svgWrapRef.current?.querySelector('svg');
    if (svgEl) {
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', '264');
      clone.setAttribute('height', '210');
      const xml = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      svgBlobUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        if (!disposed) {
          paintFrontFaceCanvas(frontCanvas, item, img);
          frontTexture.needsUpdate = true;
          renderScene();
        }
        if (svgBlobUrl) {
          URL.revokeObjectURL(svgBlobUrl);
          svgBlobUrl = null;
        }
      };
      img.onerror = () => {
        if (svgBlobUrl) {
          URL.revokeObjectURL(svgBlobUrl);
          svgBlobUrl = null;
        }
      };
      img.src = svgBlobUrl;
    }

    const animate = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);
      if (autoSpinRef.current && !isSoftwareGl) {
        blockMesh.rotation.y += 0.007;
      }
      controls.update();
      renderScene();
    };

    controls.addEventListener('change', renderScene);
    renderScene();
    if (!isSoftwareGl) {
      rafId = window.requestAnimationFrame(animate);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !mountRef.current) return;
      const w = Math.max(320, mountRef.current.clientWidth);
      const h = Math.max(280, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderScene();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      captureRef.current = null;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', renderScene);
      controls.dispose();
      if (svgBlobUrl) URL.revokeObjectURL(svgBlobUrl);
      blockGeo.dispose();
      pedestalGeo.dispose();
      ringGeo.dispose();
      frontMat.dispose();
      sideMat.dispose();
      topMat.dispose();
      pedestalMat.dispose();
      ringMat.dispose();
      frontTexture.dispose();
      sideLetterTexture.dispose();
      topTexture.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [open, item]);

  if (!open || !item) return null;

  const currentIdx = ALL_ALPHABET_ITEMS.findIndex((entry) => entry.id === item.id);
  const prevItem =
    currentIdx > 0 ? ALL_ALPHABET_ITEMS[currentIdx - 1] : ALL_ALPHABET_ITEMS[ALL_ALPHABET_ITEMS.length - 1];
  const nextItem =
    currentIdx >= 0 && currentIdx < ALL_ALPHABET_ITEMS.length - 1
      ? ALL_ALPHABET_ITEMS[currentIdx + 1]
      : ALL_ALPHABET_ITEMS[0];

  async function handleSpeak() {
    if (!item || speaking) return;
    setSpeaking(true);
    try {
      await speakAlphabetPhrase(
        item.spokenPhrase,
        item.script === 'hindi' ? 'hi-IN' : 'en-US'
      );
    } finally {
      setSpeaking(false);
    }
  }

  function handleCaptureSnapshot() {
    if (!item || !captureRef.current) return;
    const dataUrl = captureRef.current();
    if (dataUrl) {
      onCaptureSnapshot(dataUrl, item);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`3D Alphabet Showcase — ${item.letter} ${item.word}`}
        className="w-full max-w-2xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded flex items-center justify-center font-headline text-title-md text-white shrink-0"
              style={{ backgroundColor: item.colors.primary }}
            >
              {item.letter}
            </span>
            <div className="min-w-0">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                {item.spokenPhrase}
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Drag to rotate 360° · Scroll to zoom · {item.meaning}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onSelectItem(prevItem)}
              title={`Previous (${prevItem.letter})`}
              className="p-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectItem(nextItem)}
              title={`Next (${nextItem.letter})`}
              className="p-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 3D viewer"
              className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Hidden SVG source for crisp CanvasTexture painting */}
        <div ref={svgWrapRef} className="hidden" aria-hidden="true">
          <AlphabetPictureArt artKind={item.artKind} colors={item.colors} />
        </div>

        {/* Interactive Three.js 3D Stage */}
        <div className="relative h-[340px] sm:h-[380px] bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-label text-label-sm backdrop-blur-sm transition-colors ${
                autoSpin
                  ? 'bg-dark-primary-container/90 border-dark-primary text-dark-on-primary-container'
                  : 'bg-black/45 border-white/20 text-white/85'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">360</span>
              <span>{autoSpin ? 'Auto-Spin On' : 'Auto-Spin Off'}</span>
            </button>
          </div>
        </div>

        {/* Action Footer */}
        <div className="px-4 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={speaking}
            onClick={handleSpeak}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-lg disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">volume_up</span>
            <span>{speaking ? 'Speaking...' : 'Speak Aloud'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCaptureSnapshot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              <span>Snapshot 3D to Board</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddCardToBoard(item);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]">add_to_photos</span>
              <span>Add 3D Card</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
