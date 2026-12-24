/** A net of squares. The shader finds the place of each corner from its number, so the net has no list of places. */
export class Net {
  readonly columns: number;
  readonly rows: number;
  readonly #gl: WebGL2RenderingContext;
  readonly #links: WebGLVertexArrayObject;
  readonly #buffer: WebGLBuffer;

  constructor(gl: WebGL2RenderingContext, columns: number, rows: number) {
    this.#gl = gl;
    this.columns = columns;
    this.rows = rows;
    this.#links = gl.createVertexArray();
    this.#buffer = gl.createBuffer();
    gl.bindVertexArray(this.#links);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.#buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.#list_corners(), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  /** Draws the net one time for each slice of light. */
  draw(count: number): void {
    const gl = this.#gl;
    gl.bindVertexArray(this.#links);
    gl.drawElementsInstanced(gl.TRIANGLES, this.columns * this.rows * 6, gl.UNSIGNED_INT, 0, count);
    gl.bindVertexArray(null);
  }

  dispose(): void {
    this.#gl.deleteVertexArray(this.#links);
    this.#gl.deleteBuffer(this.#buffer);
  }

  #list_corners(): Uint32Array {
    const stride = this.columns + 1;
    const corners = new Uint32Array(this.columns * this.rows * 6);
    for (let index = 0; index < this.columns * this.rows; index += 1) {
      const first = index + Math.floor(index / this.columns);
      corners.set([first, first + 1, first + stride, first + 1, first + stride + 1, first + stride], index * 6);
    }
    return corners;
  }
}
