// Cel-shading utilities, shared 3-step DataTexture gradient, Fresnel rim + Ben-Day
// halftone shader patches, and selective BackSide inverted-hull ink outlines.
// 100% DOM-free so Node test suites (combat.test.mjs) run without a browser.
import * as T from 'three';

let _toonGrad = null;
const _outlineMatCache = new Map();
export const celSharedUniforms = { uCelPixelRatio: { value: 1 } };

/**
 * Returns a cached 3-step toon gradient DataTexture (shadow / mid / highlight)
 * using NearestFilter and no mipmaps. DOM-free.
 */
export function toonGradient() {
  if (_toonGrad) return _toonGrad;
  const data = new Uint8Array([
    72, 72, 72, 255,
    168, 168, 168, 255,
    255, 255, 255, 255,
  ]);
  const tex = new T.DataTexture(data, 3, 1, T.RGBAFormat, T.UnsignedByteType);
  tex.minFilter = T.NearestFilter;
  tex.magFilter = T.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = T.ClampToEdgeWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  tex.colorSpace = T.NoColorSpace;
  tex.needsUpdate = true;
  _toonGrad = tex;
  return _toonGrad;
}

/**
 * Patches a MeshToonMaterial or MeshStandardMaterial with cel-quantized
 * lighting (when preservePbrMaps is used on MeshStandardMaterial), optional
 * stepped Fresnel rim light, and Ben-Day halftone shadow band.
 * Chains any existing onBeforeCompile and customProgramCacheKey cleanly.
 */
export function applyCelPatch(mat, opts = {}) {
  if (!mat || mat.isMeshBasicMaterial || mat.isShaderMaterial) return mat;
  if (mat.userData?.celPatched || mat.userData?.isOutline) return mat;

  const preservePbrMaps = !!opts.preservePbrMaps && mat.isMeshStandardMaterial;
  const rimEnabled = opts.rim !== false;
  const halftoneEnabled = opts.halftone !== false;
  const rimColor = new T.Color(opts.rimColor ?? 0x8fe8ff);
  const rimStrength = opts.rimStrength ?? 0.34;
  const rimPower = opts.rimPower ?? 3.1;
  const halftoneStrength = opts.halftoneStrength ?? 0.16;

  mat.userData = mat.userData || {};
  mat.userData.celPatched = true;

  const prevCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
  const prevCacheKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey : null;
  const tag = `-cel-${preservePbrMaps ? 'std' : 'toon'}-${rimEnabled ? 'r1' : 'r0'}-${halftoneEnabled ? 'h1' : 'h0'}`;

  mat.customProgramCacheKey = function () {
    const base = prevCacheKey ? prevCacheKey.call(this) : '';
    return base + tag;
  };

  mat.onBeforeCompile = function (shader, renderer) {
    if (prevCompile) prevCompile.call(this, shader, renderer);

    shader.uniforms.uCelRimColor = { value: rimColor.clone() };
    shader.uniforms.uCelRimStrength = { value: rimStrength };
    shader.uniforms.uCelRimPower = { value: rimPower };
    shader.uniforms.uCelHalftone = { value: halftoneStrength };
    shader.uniforms.uCelPixelRatio = celSharedUniforms.uCelPixelRatio;

    const decls = `
      uniform vec3 uCelRimColor;
      uniform float uCelRimStrength;
      uniform float uCelRimPower;
      uniform float uCelHalftone;
      uniform float uCelPixelRatio;
    `;

    let celBody = '';
    if (preservePbrMaps) {
      celBody += `
        float _celLum = dot(totalDiffuse, vec3(0.299, 0.587, 0.114));
        float _celStep = _celLum < 0.20 ? 0.34 : (_celLum < 0.56 ? 0.72 : 1.08);
        vec3 _celDiff = totalDiffuse * min(_celStep / max(_celLum, 0.08), 2.2);
      `;
      if (halftoneEnabled) {
        celBody += `
          float _htFade = 1.0 - smoothstep(0.18, 0.38, _celLum);
          vec2 _htCell = fract(gl_FragCoord.xy / (6.0 * max(1.0, uCelPixelRatio))) - 0.5;
          float _htDot = step(length(_htCell), 0.25 * _htFade);
          _celDiff *= (1.0 - _htDot * uCelHalftone);
        `;
      }
      celBody += `
        outgoingLight = _celDiff + totalSpecular * 0.55 + totalEmissiveRadiance;
      `;
    } else if (halftoneEnabled) {
      celBody += `
        float _toonDirect = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
        float _htFade = 1.0 - smoothstep(0.12, 0.32, _toonDirect);
        vec2 _htCell = fract(gl_FragCoord.xy / (6.0 * max(1.0, uCelPixelRatio))) - 0.5;
        float _htDot = step(length(_htCell), 0.24 * _htFade);
        outgoingLight *= (1.0 - _htDot * uCelHalftone);
      `;
    }

    if (rimEnabled) {
      celBody += `
        vec3 _celN = normalize(normal);
        vec3 _celV = normalize(vViewPosition);
        float _celFres = pow(1.0 - clamp(dot(_celN, _celV), 0.0, 1.0), uCelRimPower);
        float _celRimMask = smoothstep(0.42, 0.58, _celFres);
        outgoingLight += uCelRimColor * (_celRimMask * uCelRimStrength);
      `;
    }

    if (shader.fragmentShader.includes('#include <opaque_fragment>')) {
      shader.fragmentShader = decls + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        celBody + '\n#include <opaque_fragment>'
      );
    }
  };

  mat.needsUpdate = true;
  return mat;
}

/**
 * Converts standard/physical materials to MeshToonMaterial with toonGradient()
 * and cel shader patch, OR keeps MeshStandardMaterial when opts.preservePbrMaps
 * is true (e.g. FlightSuit keeping normalMap, roughnessMap, aoMap).
 */
export function toCelMaterial(mat, opts = {}) {
  if (!mat) return mat;
  if (Array.isArray(mat)) return mat.map((m) => toCelMaterial(m, opts));
  if (mat.isMeshBasicMaterial || mat.isShaderMaterial || mat.userData?.isOutline) return mat;

  const hasPbrMaps = !!(mat.normalMap || mat.roughnessMap || mat.aoMap);
  const keepStandard = !!opts.preservePbrMaps && mat.isMeshStandardMaterial;

  if (keepStandard || (opts.preservePbrMapsIfPresent && hasPbrMaps && mat.isMeshStandardMaterial)) {
    return applyCelPatch(mat, { ...opts, preservePbrMaps: true });
  }

  if (mat.isMeshToonMaterial) {
    if (!mat.gradientMap) mat.gradientMap = toonGradient();
    return applyCelPatch(mat, opts);
  }

  const toon = new T.MeshToonMaterial({
    name: mat.name || '',
    color: mat.color ? mat.color.clone() : new T.Color(0xffffff),
    gradientMap: toonGradient(),
    map: mat.map || null,
    emissive: mat.emissive ? mat.emissive.clone() : new T.Color(0x000000),
    emissiveMap: mat.emissiveMap || null,
    emissiveIntensity: mat.emissiveIntensity ?? 1,
    normalMap: mat.normalMap || null,
    normalScale: mat.normalScale ? mat.normalScale.clone() : new T.Vector2(1, 1),
    bumpMap: mat.bumpMap || null,
    bumpScale: mat.bumpScale ?? 1,
    aoMap: mat.aoMap || null,
    aoMapIntensity: mat.aoMapIntensity ?? 1,
    alphaMap: mat.alphaMap || null,
    alphaTest: mat.alphaTest ?? 0,
    transparent: !!mat.transparent,
    opacity: mat.opacity ?? 1,
    side: mat.side ?? T.FrontSide,
    vertexColors: !!mat.vertexColors,
    fog: mat.fog ?? true,
    depthWrite: mat.depthWrite ?? true,
    depthTest: mat.depthTest ?? true,
    wireframe: !!mat.wireframe,
  });

  if (mat.userData) {
    for (const [k, v] of Object.entries(mat.userData)) {
      if (typeof v !== 'function' && (!v || typeof v !== 'object')) toon.userData[k] = v;
    }
  }
  return applyCelPatch(toon, { ...opts, preservePbrMaps: false });
}

/**
 * Applies toCelMaterial across an Object3D subtree, preserving shared material
 * instances via an optional cache Map so instanced/shared draw calls stay batched.
 */
export function applyCelToTree(root, opts = {}) {
  if (!root) return root;
  const cache = opts.cache || new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.userData?.isOutline) return;
    if (opts.filter && !opts.filter(o)) return;
    const convert = (m) => {
      if (!m) return m;
      if (cache.has(m)) return cache.get(m);
      const next = toCelMaterial(m, opts);
      cache.set(m, next);
      return next;
    };
    o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
  });
  return root;
}

function getOutlineMaterial(thickness = 0.024, color = 0x0b0d14) {
  const qThick = Math.max(0.004, Math.round(thickness * 1000) / 1000);
  const cHex = new T.Color(color).getHex();
  const key = `${qThick.toFixed(3)}:${cHex}`;
  if (_outlineMatCache.has(key)) return _outlineMatCache.get(key);

  const mat = new T.MeshBasicMaterial({
    color: cHex,
    side: T.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  mat.userData = { isOutline: true };
  mat.customProgramCacheKey = () => `ink-outline-${key}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutlineThickness = { value: qThick };
    shader.vertexShader = 'uniform float uOutlineThickness;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       transformed += normalize(normal) * uOutlineThickness;`
    );
  };
  _outlineMatCache.set(key, mat);
  return mat;
}

/**
 * Adds a selective BackSide inverted-hull black ink outline child mesh tagged
 * with outline.userData.isOutline = true. Skips non-meshes, outlines,
 * instanced meshes, and translucent/additive effects.
 */
export function addInkOutline(mesh, thickness = 0.024, color = 0x0b0d14) {
  if (!mesh || !mesh.isMesh || !mesh.geometry || mesh.isInstancedMesh) return null;
  if (mesh.userData?.isOutline || mesh.userData?.hasOutline) return null;
  if (!mesh.geometry.attributes?.normal) return null;

  const firstMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (firstMat) {
    if (firstMat.blending === T.AdditiveBlending) return null;
    if (firstMat.transparent && (firstMat.opacity ?? 1) < 0.92) return null;
  }

  const s = mesh.scale;
  const avgScale = (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.z)) / 3 || 1;
  const localThick = thickness / Math.max(0.25, avgScale);
  const outlineMat = getOutlineMaterial(localThick, color);

  let outline;
  if (mesh.isSkinnedMesh) {
    outline = new T.SkinnedMesh(mesh.geometry, outlineMat);
    outline.bind(mesh.skeleton, mesh.bindMatrix);
    outline.bindMode = mesh.bindMode;
    outline.frustumCulled = false;
  } else {
    outline = new T.Mesh(mesh.geometry, outlineMat);
  }

  outline.name = (mesh.name || 'mesh') + '_outline';
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.userData.isOutline = true;

  mesh.userData = mesh.userData || {};
  mesh.userData.hasOutline = true;
  mesh.add(outline);
  return outline;
}

/**
 * Applies addInkOutline to all matching meshes in an Object3D subtree.
 * Collects targets before mutating hierarchy so newly added outlines are not re-visited.
 */
export function addInkOutlines(root, thickness = 0.024, color = 0x0b0d14, filter = null) {
  if (!root) return [];
  const targets = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData?.isOutline || o.userData?.hasOutline) return;
    if (filter && !filter(o)) return;
    targets.push(o);
  });
  const created = [];
  for (const m of targets) {
    const out = addInkOutline(m, thickness, color);
    if (out) created.push(out);
  }
  return created;
}
