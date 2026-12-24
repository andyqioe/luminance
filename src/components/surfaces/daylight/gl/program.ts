/** A shader program that takes its inputs by name. */

export type Input = number | readonly number[] | WebGLTexture;
export type Inputs = Record<string, Input>;

interface Slot {
  place: WebGLUniformLocation;
  type: number;
  /** The texture unit, for a texture. */
  unit: number;
}

type Setter = (gl: WebGL2RenderingContext, slot: Slot, input: Input) => void;

const as_list = (input: Input): number[] => (typeof input === "number" ? [input] : (input as number[]));

function bind_texture(gl: WebGL2RenderingContext, { place, unit }: Slot, input: Input): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, input as WebGLTexture);
  gl.uniform1i(place, unit);
}

/** The numbers that WebGL gives to the types of an input. A server has no WebGL, so they are here as numbers. */
enum InputType {
  FLOAT = 0x1406,
  VECTOR_2 = 0x8b50,
  VECTOR_3 = 0x8b51,
  VECTOR_4 = 0x8b52,
  TEXTURE = 0x8b5e,
}

const SETTERS: Record<number, Setter> = {
  [InputType.FLOAT]: (gl, { place }, input) => gl.uniform1fv(place, as_list(input)),
  [InputType.VECTOR_2]: (gl, { place }, input) => gl.uniform2fv(place, as_list(input)),
  [InputType.VECTOR_3]: (gl, { place }, input) => gl.uniform3fv(place, as_list(input)),
  [InputType.VECTOR_4]: (gl, { place }, input) => gl.uniform4fv(place, as_list(input)),
  [InputType.TEXTURE]: bind_texture,
};

function compile_shader(gl: WebGL2RenderingContext, type: number, code: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("The graphics context is lost.");
  gl.shaderSource(shader, code);
  gl.compileShader(shader);
  return shader;
}

export class Program {
  readonly #gl: WebGL2RenderingContext;
  readonly #program: WebGLProgram;
  readonly #shaders: WebGLShader[];
  /** Asks for the state of the work, on a computer that prepares programs in the background. */
  readonly #background: KHR_parallel_shader_compile | null;
  #slots: Map<string, Slot> | undefined;

  constructor(gl: WebGL2RenderingContext, vertex_code: string, fragment_code: string) {
    this.#gl = gl;
    this.#background = gl.getExtension("KHR_parallel_shader_compile");
    this.#shaders = [compile_shader(gl, gl.VERTEX_SHADER, vertex_code), compile_shader(gl, gl.FRAGMENT_SHADER, fragment_code)];
    this.#program = gl.createProgram();
    this.#shaders.forEach((shader) => gl.attachShader(this.#program, shader));
    gl.linkProgram(this.#program);
  }

  /** The preparation of a program can take a second. To use it before it is ready stops the page. */
  get is_ready(): boolean {
    if (!this.#background) return true;
    return this.#gl.getProgramParameter(this.#program, this.#background.COMPLETION_STATUS_KHR) as boolean;
  }

  /** Makes the program active and sets its inputs. A name that the program does not use has no effect. */
  use(inputs: Inputs): void {
    this.#slots ??= this.#list_slots();
    this.#gl.useProgram(this.#program);
    this.set(inputs);
  }

  set(inputs: Inputs): void {
    for (const [name, input] of Object.entries(inputs)) {
      const slot = this.#slots?.get(name);
      if (slot) SETTERS[slot.type]?.(this.#gl, slot, input);
    }
  }

  #list_slots(): Map<string, Slot> {
    this.#check_links();
    const gl = this.#gl;
    const count = gl.getProgramParameter(this.#program, gl.ACTIVE_UNIFORMS) as number;
    const slots = new Map<string, Slot>();
    let unit = 0;
    for (let index = 0; index < count; index += 1) {
      const uniform = gl.getActiveUniform(this.#program, index);
      const place = uniform && gl.getUniformLocation(this.#program, uniform.name);
      if (!uniform || !place) continue;
      slots.set(uniform.name.replace("[0]", ""), { place, type: uniform.type, unit });
      unit += Number(uniform.type === InputType.TEXTURE);
    }
    return slots;
  }

  #check_links(): void {
    const gl = this.#gl;
    const is_linked = gl.getProgramParameter(this.#program, gl.LINK_STATUS) as boolean;
    if (is_linked || gl.isContextLost()) return;
    const reasons = [...this.#shaders.map((shader) => gl.getShaderInfoLog(shader)), gl.getProgramInfoLog(this.#program)];
    throw new Error(`A shader does not work: ${reasons.filter(Boolean).join("\n")}`);
  }
}
