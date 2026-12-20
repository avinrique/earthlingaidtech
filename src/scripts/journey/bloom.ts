/**
 * bloom — three's UnrealBloomPass without its last step, driven directly (no composer).
 *
 * The stock pass ends by blending the bloom back into the buffer it read from. Here that buffer
 * is a multisampled float target the size of the screen, so that one step is a full-screen blend
 * at four samples followed by a second resolve, every frame. This pass stops once the bloom has
 * been composited at half resolution and leaves it in `texture`; the finishing quad, which has
 * to touch every pixel anyway, adds it there.
 *
 * The glow is the sum of five blurs, each twice as wide as the one before. `spread` says how
 * much of the wide ones is let through: 1 is the logo's soft halo, 0 keeps light close to the
 * thing that made it (used while a piece is showing photos).
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const ACROSS = new THREE.Vector2(1, 0);
const DOWN = new THREE.Vector2(0, 1);

/** Weight of each blur, tightest first, when the glow is wide and when it is kept close. */
const WIDE = [0.74, 0.56, 0.36, 0.18, 0.07];
const CLOSE = [0.7, 0.42, 0.16, 0.05, 0.0];

type Uniforms = Record<string, THREE.IUniform>;

export class BloomLight extends UnrealBloomPass {
  /** 0..1: how far the glow is allowed to travel. */
  spread = 1;

  private quad = new FullScreenQuad();
  private clearWas = new THREE.Color();
  private levels = [0, 0, 0, 0, 0];

  constructor(strength: number, threshold: number, knee: number) {
    // Radius 0: the pass then uses the weights below as they are.
    super(new THREE.Vector2(1, 1), strength, 0, threshold);
    (this.highPassUniforms as Uniforms).smoothWidth.value = knee;
    this.compositeMaterial.uniforms.bloomFactors.value = this.levels;
  }

  /** The finished bloom: light only, half the size of the frame. */
  get texture(): THREE.Texture {
    return this.renderTargetsHorizontal[0].texture;
  }

  render(renderer: THREE.WebGLRenderer, _writeBuffer: THREE.WebGLRenderTarget | null, readBuffer: THREE.WebGLRenderTarget): void {
    renderer.getClearColor(this.clearWas);
    const alphaWas = renderer.getClearAlpha();
    const autoWas = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setClearColor(this.clearColor, 0);

    // Keep only what is brighter than the threshold.
    const high = this.highPassUniforms as Uniforms;
    high.tDiffuse.value = readBuffer.texture;
    high.luminosityThreshold.value = this.threshold;
    this.quad.material = this.materialHighPassFilter;
    renderer.setRenderTarget(this.renderTargetBright);
    renderer.clear();
    this.quad.render(renderer);

    // Blur it down the chain of mips.
    let input = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const blur = this.separableBlurMaterials[i];
      this.quad.material = blur;

      blur.uniforms.colorTexture.value = input.texture;
      blur.uniforms.direction.value = ACROSS;
      renderer.setRenderTarget(this.renderTargetsHorizontal[i]);
      renderer.clear();
      this.quad.render(renderer);

      blur.uniforms.colorTexture.value = this.renderTargetsHorizontal[i].texture;
      blur.uniforms.direction.value = DOWN;
      renderer.setRenderTarget(this.renderTargetsVertical[i]);
      renderer.clear();
      this.quad.render(renderer);

      input = this.renderTargetsVertical[i];
    }

    // Add the mips together, and stop there.
    for (let i = 0; i < this.levels.length; i++) this.levels[i] = CLOSE[i] + (WIDE[i] - CLOSE[i]) * this.spread;
    const mix = this.compositeMaterial.uniforms;
    mix.bloomStrength.value = this.strength;
    mix.bloomRadius.value = 0;
    mix.bloomTintColors.value = this.bloomTintColors;
    this.quad.material = this.compositeMaterial;
    renderer.setRenderTarget(this.renderTargetsHorizontal[0]);
    renderer.clear();
    this.quad.render(renderer);

    renderer.setClearColor(this.clearWas, alphaWas);
    renderer.autoClear = autoWas;
  }

  dispose(): void {
    super.dispose();
    this.quad.dispose();
  }
}
