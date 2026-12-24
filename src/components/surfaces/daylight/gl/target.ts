/** A texture that a pass can paint on. */

export interface TargetOptions {
  width: number;
  height: number;
  /** The number of pixels for each px of the stage. */
  scale?: number;
  /** One internal format for each texture. */
  formats: number[];
  /** Keeps smaller copies of the texture, for a wide blur. */
  has_copies?: boolean;
  /** Takes the average of four samples for each pixel, for thin lines of light. */
  is_smooth?: boolean;
}

const MOST_SAMPLES = 4;

/** The pixel layout for each internal format that the passes use. */
function find_layout(gl: WebGL2RenderingContext, format: number): [layout: number, type: number] {
  const layouts: Record<number, [number, number]> = {
    [gl.RGBA16F]: [gl.RGBA, gl.HALF_FLOAT],
    [gl.RG32F]: [gl.RG, gl.FLOAT],
    [gl.RG16F]: [gl.RG, gl.HALF_FLOAT],
    [gl.SRGB8_ALPHA8]: [gl.RGBA, gl.UNSIGNED_BYTE],
  };
  return layouts[format] ?? [gl.RGBA, gl.HALF_FLOAT];
}

export class Target {
  readonly width: number;
  readonly height: number;
  readonly textures: WebGLTexture[];
  readonly #gl: WebGL2RenderingContext;
  readonly #frame: WebGLFramebuffer;
  readonly #has_copies: boolean;
  /** Four samples for each pixel. The average goes to the texture. */
  #sampled: { frame: WebGLFramebuffer; buffer: WebGLRenderbuffer } | undefined;

  constructor(gl: WebGL2RenderingContext, { width, height, scale = 1, formats, has_copies = false, is_smooth = false }: TargetOptions) {
    this.#gl = gl;
    this.width = Math.max(1, Math.round(width * scale));
    this.height = Math.max(1, Math.round(height * scale));
    this.#has_copies = has_copies;
    this.#frame = gl.createFramebuffer();
    this.textures = formats.map((format) => this.#make_texture(format));
    this.#attach_textures();
    if (is_smooth) this.#make_samples(formats[0] ?? gl.RGBA16F);
  }

  /** The first texture. */
  get texture(): WebGLTexture {
    return this.textures[0] as WebGLTexture;
  }

  get size(): [number, number] {
    return [this.width, this.height];
  }

  /** The next draw calls paint on this target. */
  open(): void {
    this.#gl.bindFramebuffer(this.#gl.FRAMEBUFFER, this.#sampled?.frame ?? this.#frame);
    this.#gl.viewport(0, 0, this.width, this.height);
  }

  /** Finishes the painting: takes the average of the samples and makes the smaller copies. */
  close(): void {
    const gl = this.#gl;
    if (this.#sampled) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.#sampled.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.#frame);
      gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    if (!this.#has_copies) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  dispose(): void {
    const gl = this.#gl;
    this.textures.forEach((texture) => gl.deleteTexture(texture));
    gl.deleteFramebuffer(this.#frame);
    if (!this.#sampled) return;
    gl.deleteFramebuffer(this.#sampled.frame);
    gl.deleteRenderbuffer(this.#sampled.buffer);
  }

  #make_texture(format: number): WebGLTexture {
    const gl = this.#gl;
    const texture = gl.createTexture();
    const [layout, type] = find_layout(gl, format);
    // No computer must be able to mix the pixels of a 32-bit texture.
    const filter = format === gl.RG32F ? gl.NEAREST : gl.LINEAR;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, this.width, this.height, 0, layout, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, this.#has_copies ? gl.LINEAR_MIPMAP_LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  #attach_textures(): void {
    const gl = this.#gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#frame);
    this.textures.forEach((texture, index) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + index, gl.TEXTURE_2D, texture, 0));
    gl.drawBuffers(this.textures.map((_, index) => gl.COLOR_ATTACHMENT0 + index));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** Some phones cannot do this for a texture with much detail in its light. Then a line of light has steps. */
  #make_samples(format: number): void {
    const gl = this.#gl;
    const [most_samples = 0] = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) as Int32Array;
    if (most_samples === 0) return;
    const frame = gl.createFramebuffer();
    const buffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(most_samples, MOST_SAMPLES), format, this.width, this.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, buffer);
    this.#sampled = { frame, buffer };
  }
}
