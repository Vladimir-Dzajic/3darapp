// /src/js/main.js
import * as THREE from 'three';
import {
  initScene,
  animate,
  passModelToScene,
  sceneBackgroundSet,
} from './scene.js';
import { animateCamera } from './cameraAnimation.js';
import { ModelLoader } from './model.js';
import { ARButton } from './ARButton.js';
import assets from './assets.js';

// ---------- Globals ----------
let CAMERA;
let modelOnScene = null;
let oviniChair = null;
let rendererAR = null;
const isPreactMode = window.__ARAPP_PREACT__ === true;

// Load selected chair from localStorage (guard)
let chairAsset = (() => {
  try {
    return JSON.parse(localStorage.getItem('selectedChair')) || assets[0];
  } catch (e) {
    console.error('Could not parse selectedChair from localStorage', e);
    return null;
  }
})();

if (!chairAsset) {
  console.error(
    'No chairAsset found in localStorage -> aborting main initialization.'
  );
}

// ---------- UI - Sidebar: animations + color tabs ----------
function setupSidebar() {
  if (!chairAsset) return;

  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  // Hook animation menu items (if present)
  const frontAnimation = document.getElementById('front-animation');
  const backAnimation = document.getElementById('back-animation');
  if (frontAnimation) frontAnimation.onclick = () => animateFabric();
  if (backAnimation) backAnimation.onclick = () => animatelegs();

  if (isPreactMode) return;

  const existingColorDropdown = document.getElementById('color-dropdown');
  if (existingColorDropdown) existingColorDropdown.remove();

  // Create color dropdown (Shoelace)
  const colorDropdown = document.createElement('sl-dropdown');
  colorDropdown.setAttribute('placement', 'right-start');
  colorDropdown.setAttribute('distance', '4');
  colorDropdown.style.fontSize = '28px';
  colorDropdown.id = 'color-dropdown';

  // Trigger icon
  const triggerBtn = document.createElement('sl-icon-button');
  triggerBtn.setAttribute('slot', 'trigger');
  triggerBtn.setAttribute('name', 'palette2');
  triggerBtn.setAttribute('label', 'Colors');
  colorDropdown.appendChild(triggerBtn);

  // Tab group
  const tabGroup = document.createElement('sl-tab-group');
  tabGroup.style.width = '280px'; // constrain width

  chairAsset.parts.forEach((part, idx) => {
    // Tab button
    const tab = document.createElement('sl-tab');
    tab.setAttribute('slot', 'nav');
    tab.setAttribute('panel', part.id);
    tab.textContent = part.label || part.id;
    tabGroup.appendChild(tab);

    // Panel
    const panel = document.createElement('sl-tab-panel');
    panel.setAttribute('name', part.id);
    panel.style.padding = '8px';

    // swatches wrapper
    const swatchWrapper = document.createElement('div');
    swatchWrapper.style.display = 'flex';
    swatchWrapper.style.flexWrap = 'wrap';
    swatchWrapper.style.gap = '8px';

    chairAsset.colors.forEach((colorObj) => {
      const swatch = document.createElement('button'); // use button for accessibility
      swatch.type = 'button';
      swatch.className = 'color-swatch';
      swatch.title = colorObj.name || colorObj.color;
      swatch.dataset.name = colorObj.name || '';
      swatch.style.width = '30px';
      swatch.style.height = '30px';
      swatch.style.borderRadius = '50%';
      swatch.style.border = '1px solid rgba(0,0,0,0.12)';
      swatch.style.background = colorObj.color;
      swatch.style.cursor = 'pointer';
      swatch.style.padding = '0';
      swatch.style.outline = 'none';

      swatch.addEventListener('click', () => {
        // Defensive: modelOnScene might not be ready yet
        if (!modelOnScene) {
          console.warn('Model not loaded yet - color selection ignored.');
          return;
        }

        // Apply corresponding animation + color
        switch (part.id) {
          case 'body':
            activateAnimationBodyPart();
            modelOnScene.changeModelColor(
              chairAsset.materials.body,
              colorObj.color
            );
            break;
          case 'fabric':
            activateAnimationFabricPart();
            modelOnScene.changeModelColor(
              chairAsset.materials.fabric,
              colorObj.color
            );
            break;
          case 'laces':
            activateAnimationLacesPart();
            modelOnScene.changeModelColor(
              chairAsset.materials.laces,
              colorObj.color
            );
            break;
          case 'legs':
            activateAnimationLegsPart();
            modelOnScene.changeModelColor(
              chairAsset.materials.legs,
              colorObj.color
            );
            break;
          default:
            // If unknown part, try to look up material by id
            if (chairAsset.materials && chairAsset.materials[part.id]) {
              modelOnScene.changeModelColor(
                chairAsset.materials[part.id],
                colorObj.color
              );
            } else {
              console.warn('No material mapped for part', part.id);
            }
            break;
        }
      });

      swatchWrapper.appendChild(swatch);
    });

    panel.appendChild(swatchWrapper);
    tabGroup.appendChild(panel);

    // Set first tab active
    if (idx === 0) {
      tab.setAttribute('active', '');
    }
  });

  colorDropdown.appendChild(tabGroup);
  sidebar.appendChild(colorDropdown);
}

function applyPartColor(partId, color) {
  if (!modelOnScene || !chairAsset) return;

  switch (partId) {
    case 'body':
      activateAnimationBodyPart();
      modelOnScene.changeModelColor(chairAsset.materials.body, color);
      break;
    case 'fabric':
      activateAnimationFabricPart();
      modelOnScene.changeModelColor(chairAsset.materials.fabric, color);
      break;
    case 'laces':
      activateAnimationLacesPart();
      modelOnScene.changeModelColor(chairAsset.materials.laces, color);
      break;
    case 'legs':
      activateAnimationLegsPart();
      modelOnScene.changeModelColor(chairAsset.materials.legs, color);
      break;
    default:
      if (chairAsset.materials && chairAsset.materials[partId]) {
        modelOnScene.changeModelColor(chairAsset.materials[partId], color);
      }
      break;
  }
}

function animatePart(partId) {
  if (!chairAsset) return;

  if (partId === 'fabric') {
    animateFabric();
    return;
  }

  if (partId === 'legs') {
    animatelegs();
    return;
  }

  switch (partId) {
    case 'body':
      activateAnimationBodyPart();
      break;
    case 'laces':
      activateAnimationLacesPart();
      break;
    default:
      break;
  }
}

// ---------- Scene init ----------
function annotationiconPosition() {
  if (!chairAsset) return {};
  if (window.matchMedia('(max-width: 768px)').matches) {
    return {
      fabricPosition: chairAsset.annotationFabricMobilePos,
      legsPosition: chairAsset.annotationLegsMobilePos,
    };
  }
  return {
    fabricPosition: chairAsset.annotationFabricPos,
    legsPosition: chairAsset.annotationLegsPos,
  };
}

function getIconSize(mobileSize, desktopSize) {
  return window.matchMedia('(max-width: 768px)').matches
    ? mobileSize
    : desktopSize;
}

function getAnnotationIconSizes() {
  return {
    fabricIconSize: chairAsset
      ? getIconSize(
          chairAsset.fabricIconSizeMobile,
          chairAsset.fabricIconSizeDesktop
        )
      : { width: 0.2, height: 0.2 },
    legsIconSize: chairAsset
      ? getIconSize(
          chairAsset.legsIconSizeMobile,
          chairAsset.legsIconSizeDesktop
        )
      : { width: 0.2, height: 0.2 },
  };
}

function applyChairAnnotations() {
  if (!chairAsset || !oviniChair) return;

  oviniChair.clearAnnotations();
  const { fabricPosition, legsPosition } = annotationiconPosition();
  const { fabricIconSize, legsIconSize } = getAnnotationIconSizes();

  oviniChair.addAnnotation(
    'fabric',
    fabricPosition,
    chairAsset.pathFabric,
    fabricIconSize.width,
    fabricIconSize.height
  );
  oviniChair.addAnnotation(
    'legs',
    legsPosition,
    chairAsset.pathLegs,
    legsIconSize.width,
    legsIconSize.height
  );
  oviniChair.setAnnotationVisibility('all', false);
}

async function switchChair(nextChairAsset) {
  if (!nextChairAsset || !oviniChair) return;

  chairAsset = nextChairAsset;
  setupSidebar();
  await oviniChair.replaceModel(chairAsset.path);
  applyChairAnnotations();
  activateModifierBasedOnWidth();
}

function init() {
  if (!chairAsset) return;

  setupSidebar();

  const container =
    document.getElementById('canvas-container') || document.body;
  const canvas = document.getElementById('canvas');

  const { scene, camera, renderer } = initScene(canvas, chairAsset);
  CAMERA = camera;
  rendererAR = renderer;

  // Model loader
  oviniChair = new ModelLoader(scene, chairAsset.path, camera);
  modelOnScene = oviniChair;

  // add annotations
  if (oviniChair) {
    applyChairAnnotations();
  }

  function resize() {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height, true);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', resize);
  animate(scene, camera, renderer);
  resize();
}
init();

window.addEventListener('arapp:set-chair', (event) => {
  const chairId = event?.detail?.chairId;
  if (!chairId) return;

  const nextChairAsset = assets.find((asset) => asset.id === String(chairId));
  if (!nextChairAsset) return;

  switchChair(nextChairAsset).catch((error) => {
    console.error('Failed to switch chair at runtime', error);
  });
});

window.addEventListener('arapp:set-part-color', (event) => {
  const partId = event?.detail?.partId;
  const color = event?.detail?.color;
  if (!partId || !color) return;
  applyPartColor(String(partId), String(color));
});

window.addEventListener('arapp:animate-part', (event) => {
  const partId = event?.detail?.partId;
  if (!partId) return;
  animatePart(String(partId));
});

// ---------- AR Button ----------
(function setupARButton() {
  if (!rendererAR) {
    // rendererAR will be set after init; attach button once available
    // but attempt safe creation now if rendererAR exists
  }

  // create button only if ARButton.createButton exists
  try {
    const arBtn = ARButton.createButton(rendererAR, {
      requiredFeatures: ['hit-test'],
    });
    if (arBtn) {
      // append to .ar-div if present
      const arDiv = document.querySelector('.ar-div') || document.body;
      arDiv.appendChild(arBtn);

      // enable XR on renderer if present
      if (rendererAR && rendererAR.xr) rendererAR.xr.enabled = true;

      arBtn.addEventListener &&
        arBtn.addEventListener('click', () => {
          const el = document.getElementById('ARButton');
          if (el && el.textContent.trim() === 'AR NOT SUPPORTED') return;
          if (oviniChair && oviniChair.model) {
            oviniChair.model.visible = false;
            passModelToScene(oviniChair.model);
            sceneBackgroundSet(false);
          }
        });
    }
  } catch (e) {
    // ignore - AR may not be available in this environment
    console.warn('AR button init error', e);
  }
})();

// ---------- Animation helpers ----------
function fadeOut(element, duration = 400) {
  if (!element) return;
  element.style.transition = `opacity ${duration}ms, top ${duration}ms`;
  element.style.opacity = '0';
  element.style.top = `${-20}px`;
  setTimeout(() => (element.style.display = 'none'), duration);
}

function fadeIn(element, duration = 400) {
  if (!element) return;
  element.style.display = 'flex';
  element.style.transition = `opacity ${duration}ms, top ${duration}ms`;
  element.style.opacity = '1';
  element.style.top = '0px';
}

// Button handlers
const animationsBtn = document.querySelector('.animations-btn');
if (animationsBtn) {
  animationsBtn.addEventListener('click', () => {
    if (!oviniChair) return;
    oviniChair.setAnnotationVisibility('all', true);
    activateModifierBasedOnWidth();

    const lower = document.querySelector('.lower-btns');
    if (lower) lower.style.display = 'none';

    oviniChair.triggerInteraction('fabric', () => {
      animateFabric();
      oviniChair.setAnnotationVisibility('all', false);
      const closeBtn = document.querySelector('.close-animation');
      if (closeBtn) closeBtn.style.display = 'flex';
      fadeOut(document.querySelector('.upper-btns-container'));
    });

    oviniChair.triggerInteraction('legs', () => {
      animatelegs();
      oviniChair.setAnnotationVisibility('all', false);
      const closeBtn = document.querySelector('.close-animation');
      if (closeBtn) closeBtn.style.display = 'flex';
      fadeOut(document.querySelector('.upper-btns-container'));
    });
  });
}

// close animation button
(function bindCloseAnimation() {
  const btn = document.querySelector('.close-animation');
  if (!btn) return;
  btn.addEventListener('click', function () {
    fadeIn(document.querySelector('.upper-btns-container'));
    activateModifierBasedOnWidth();
    if (oviniChair) oviniChair.setAnnotationVisibility('all', true);
    this.style.display = 'none';
  });
})();

// configurator btn
const configuratorBtn = document.querySelector('.configurator-btn');
if (configuratorBtn) {
  configuratorBtn.addEventListener('click', () => {
    const closeAnim = document.querySelector('.close-animation');
    if (closeAnim) closeAnim.style.display = 'none';
    const lower = document.querySelector('.lower-btns');
    if (lower) lower.style.display = 'flex';
    activateModifierBasedOnWidth();
    if (oviniChair) oviniChair.setAnnotationVisibility('all', false);
  });
}

// ---------- helpers for camera animations and UI ----------
function activateModifierBasedOnWidth() {
  if (!chairAsset) return;
  if (window.matchMedia('(max-width: 768px)').matches) {
    animateCamera(CAMERA, chairAsset.cameraPosMobile);
  } else {
    animateCamera(CAMERA, chairAsset.cameraPos);
  }
}
function activateAnimationBodyPart() {
  if (!chairAsset) return;
  if (window.matchMedia('(max-width: 768px)').matches) {
    animateCamera(CAMERA, chairAsset.animationBodyMobile);
  } else {
    animateCamera(CAMERA, chairAsset.animationBodyDesktop);
  }
}
function activateAnimationFabricPart() {
  if (!chairAsset) return;
  if (window.matchMedia('(max-width: 768px)').matches) {
    animateCamera(CAMERA, chairAsset.animationFabricMobile);
  } else {
    animateCamera(CAMERA, chairAsset.animationFabricDesktop);
  }
}
function activateAnimationLacesPart() {
  if (!chairAsset) return;
  if (window.matchMedia('(max-width: 768px)').matches) {
    animateCamera(CAMERA, chairAsset.animationLacesMobile);
  } else {
    animateCamera(CAMERA, chairAsset.animationLacesDesktop);
  }
}
function activateAnimationLegsPart() {
  if (!chairAsset) return;
  if (window.matchMedia('(max-width: 768px)').matches) {
    animateCamera(CAMERA, chairAsset.animationLegsMobile);
  } else {
    animateCamera(CAMERA, chairAsset.animationLegsDesktop);
  }
}

function animateFabric() {
  if (!chairAsset) return;
  animateCamera(
    CAMERA,
    window.matchMedia('(max-width: 768px)').matches
      ? chairAsset.animateFabricMobile
      : chairAsset.animateFabricDesctop
  );
}
function animatelegs() {
  if (!chairAsset) return;
  animateCamera(
    CAMERA,
    window.matchMedia('(max-width: 768px)').matches
      ? chairAsset.animateLegsMobile
      : chairAsset.animateLegsDesctop
  );
}

// ---------- small utilities ----------
function smoothScrollBy(element, amount = 100, duration = 300) {
  if (!element) return;
  const start = element.scrollLeft;
  const startTime = performance.now();
  function step(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    const eased = t * (2 - t);
    element.scrollLeft = start + amount * eased;
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// left/right color slider controls
const leftBtn = document.querySelector('.left-btn');
const rightBtn = document.querySelector('.right-btn');
if (leftBtn)
  leftBtn.addEventListener('click', () =>
    smoothScrollBy(document.querySelector('.color-options'), -100, 300)
  );
if (rightBtn)
  rightBtn.addEventListener('click', () =>
    smoothScrollBy(document.querySelector('.color-options'), 100, 300)
  );

// model selector (glide) behavior - delegated to script.js usually
if (!isPreactMode) {
  document.querySelectorAll('.model').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.chairId;
      if (!id) return;
      try {
        const assets = JSON.parse(localStorage.getItem('assets') || '[]'); // fallback
        const selected = assets.find((a) => a.id === String(id)) || null;
        if (selected) {
          localStorage.setItem('selectedChair', JSON.stringify(selected));
          window.location.href = 'chair.html';
        } else {
          // existing code in your old project sometimes used a separate assets.js; avoid hard crash
          console.warn(
            'Model selected but assets list not found in localStorage'
          );
        }
      } catch (err) {
        console.warn('Error selecting model', err);
      }
    });
  });
}

// hide next/prev wrapper for single part
if (chairAsset && chairAsset.parts && chairAsset.parts.length <= 1) {
  const nextWrapper = document.querySelector('.next-wrapper');
  if (nextWrapper) nextWrapper.style.display = 'none';
}

// End of main.js
