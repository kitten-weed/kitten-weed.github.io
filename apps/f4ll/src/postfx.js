import * as THREE from 'three';

export function createColorGradingPass(renderer) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const isWebGL2 = renderer.capabilities.isWebGL2;

  const renderTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(window.innerWidth * dpr)),
    Math.max(1, Math.floor(window.innerHeight * dpr)),
    {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      type: isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
      samples: isWebGL2 ? 4 : 0
    }
  );

  const uniforms = {
    tDiffuse:    { value: renderTarget.texture },
    uShadowTint: { value: new THREE.Color(0.88, 0.91, 0.98) },
    uHighTint:   { value: new THREE.Color(1.04, 1.01, 0.94) },
    uExposure:   { value: 1.05 },
    uVibrance:   { value: 0.18 },
    uVignette:   { value: 0.24 },
    uChroma:     { value: 0.0 }
  };

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec3 uShadowTint;
      uniform vec3 uHighTint;
      uniform float uExposure;
      uniform float uVibrance;
      uniform float uVignette;
      uniform float uChroma;
      varying vec2 vUv;

      vec3 filmicCurve(vec3 x) {
        vec3 c = max(vec3(0.0), x);
        return clamp((c * (2.42 * c + 0.04)) / (c * (2.36 * c + 0.58) + 0.14), 0.0, 1.0);
      }

      void main() {
        vec2 dir = vUv - vec2(0.5, 0.5);
        vec2 off = dir * uChroma;

        float r = texture2D(tDiffuse, clamp(vUv + off, 0.0, 1.0)).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, clamp(vUv - off, 0.0, 1.0)).b;
        vec3 col = vec3(r, g, b) * uExposure;

        col = filmicCurve(col);

        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        vec3 splitTone = mix(uShadowTint, uHighTint, smoothstep(0.18, 0.82, lum));
        col = mix(col, col * splitTone, 0.42);

        float maxC = max(col.r, max(col.g, col.b));
        float minC = min(col.r, min(col.g, col.b));
        float sat = maxC - minC;
        col = mix(vec3(lum), col, 1.0 + uVibrance * (1.0 - sat));

        float vig = 1.0 - dot(dir, dir) * uVignette * 2.2;
        col *= clamp(vig, 0.68, 1.0);

        // Linear to sRGB encoding
        col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));

        col = clamp(col, 0.0, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  return {
    uniforms,
    resize(w, h, pixelRatio) {
      renderTarget.setSize(
        Math.max(1, Math.floor(w * pixelRatio)),
        Math.max(1, Math.floor(h * pixelRatio))
      );
    },
    render(scene, camera) {
      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    }
  };
}
