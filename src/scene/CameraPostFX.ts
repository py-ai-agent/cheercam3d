import * as THREE from 'three';

export interface PostFXParams {
  evDelta: number; // -3..+3 exposure stops
  noiseAmount: number; // 0..1 ISO grain
  bokehStrength: number; // 0..1 aperture peripheral softness
  motionBlur: number; // 0..1 shutter blur
  vignette: number; // 0..1 viewfinder optical vignette
  shutterFlash: number; // 0..1 mechanical shutter blink
  time: number;
}

/**
 * Lightweight custom single-pass camera optical post-processing pipeline.
 * Renders the 3D scene into a WebGLRenderTarget and applies realistic exposure,
 * ISO film grain, aperture bokeh softness, shutter motion blur, and vignette.
 */
export class CameraPostFX {
  private target: THREE.WebGLRenderTarget;
  private quadScene: THREE.Scene;
  private quadCamera: THREE.OrthographicCamera;
  private material: THREE.ShaderMaterial;

  constructor(width: number, height: number) {
    this.target = new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.target.texture },
        uResolution: { value: new THREE.Vector2(width, height) },
        uEvDelta: { value: 0 },
        uNoise: { value: 0 },
        uBokeh: { value: 0 },
        uMotionBlur: { value: 0 },
        uVignette: { value: 0 },
        uShutterFlash: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 uResolution;
        uniform float uEvDelta;
        uniform float uNoise;
        uniform float uBokeh;
        uniform float uMotionBlur;
        uniform float uVignette;
        uniform float uShutterFlash;
        uniform float uTime;
        varying vec2 vUv;

        float rand(vec2 co) {
          return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
        }

        vec3 sampleScene(vec2 uv) {
          return texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).rgb;
        }

        void main() {
          vec2 texel = 1.0 / uResolution;
          vec2 centered = vUv - 0.5;
          float dist = length(centered * vec2(uResolution.x / uResolution.y, 1.0));

          vec3 col = sampleScene(vUv);

          // 1. Aperture peripheral bokeh / shallow DoF feel
          if (uBokeh > 0.01) {
            float blurMask = smoothstep(0.18, 0.62, dist) * uBokeh;
            if (blurMask > 0.005) {
              float r = blurMask * 7.5;
              vec3 acc = col;
              float total = 1.0;
              for (int i = 0; i < 8; i++) {
                float a = float(i) * 0.785398;
                vec2 off = vec2(cos(a), sin(a)) * r * texel;
                acc += sampleScene(vUv + off);
                total += 1.0;
              }
              col = acc / total;
            }
          }

          // 2. Shutter speed motion blur streak
          if (uMotionBlur > 0.01) {
            vec3 mAcc = col;
            float mRadius = uMotionBlur * 15.0;
            vec2 dir = normalize(vec2(0.85, 0.35)) * texel * mRadius;
            mAcc += sampleScene(vUv + dir * 0.35);
            mAcc += sampleScene(vUv - dir * 0.35);
            mAcc += sampleScene(vUv + dir * 0.75);
            mAcc += sampleScene(vUv - dir * 0.75);
            mAcc += sampleScene(vUv + dir * 1.1);
            mAcc += sampleScene(vUv - dir * 1.1);
            col = mAcc / 7.0;
          }

          // 3. Real exposure curve with gentle photographic highlight rolloff
          float gain = pow(2.0, clamp(uEvDelta, -3.2, 3.2) * 0.85);
          col *= gain;
          // Filmic soft shoulder so bright highlights bloom cleanly
          col = col / (1.0 + max(col - 0.85, 0.0) * 0.55);

          // 4. ISO grain (luminance + chroma noise)
          if (uNoise > 0.005) {
            float n1 = rand(vUv * uResolution * 0.65 + fract(uTime * 19.3)) - 0.5;
            float n2 = rand(vUv * uResolution * 0.65 + fract(uTime * 27.1 + 3.7)) - 0.5;
            float n3 = rand(vUv * uResolution * 0.65 + fract(uTime * 31.7 + 7.1)) - 0.5;
            vec3 grain = vec3(n1 * 0.7 + n2 * 0.3, n1 * 0.7 + n3 * 0.3, n1 * 0.65 + n2 * 0.35);
            col += grain * (uNoise * 0.38);
          }

          // 5. Telephoto optical vignette
          float vig = 1.0 - smoothstep(0.45, 1.02, dist) * (0.16 + uVignette * 0.42);
          col *= vig;

          // 6. Mechanical shutter curtain blink
          col = mix(col, vec3(0.02), uShutterFlash * 0.88);

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quadScene.add(quad);
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.target.setSize(w, h);
    this.material.uniforms.uResolution.value.set(w, h);
  }

  public render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    params: PostFXParams
  ): void {
    // 1. Render 3D world to offscreen target
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);

    // 2. Render post-processed camera image to screen
    this.material.uniforms.uEvDelta.value = params.evDelta;
    this.material.uniforms.uNoise.value = params.noiseAmount;
    this.material.uniforms.uBokeh.value = params.bokehStrength;
    this.material.uniforms.uMotionBlur.value = params.motionBlur;
    this.material.uniforms.uVignette.value = params.vignette;
    this.material.uniforms.uShutterFlash.value = params.shutterFlash;
    this.material.uniforms.uTime.value = params.time;

    renderer.render(this.quadScene, this.quadCamera);
  }
}
