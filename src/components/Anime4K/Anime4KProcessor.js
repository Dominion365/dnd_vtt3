import clampHighlights from '../GLSL_Windows_Low-end/shaders/Anime4K_Clamp_Highlights.glsl?raw';
import restoreM from '../GLSL_Windows_Low-end/shaders/Anime4K_Restore_CNN_M.glsl?raw';
import restoreSoftM from '../GLSL_Windows_Low-end/shaders/Anime4K_Restore_CNN_Soft_M.glsl?raw';
import restoreS from '../GLSL_Windows_Low-end/shaders/Anime4K_Restore_CNN_S.glsl?raw';
import restoreSoftS from '../GLSL_Windows_Low-end/shaders/Anime4K_Restore_CNN_Soft_S.glsl?raw';
import upscaleM from '../GLSL_Windows_Low-end/shaders/Anime4K_Upscale_CNN_x2_M.glsl?raw';
import upscaleS from '../GLSL_Windows_Low-end/shaders/Anime4K_Upscale_CNN_x2_S.glsl?raw';
import upscaleDenoiseM from '../GLSL_Windows_Low-end/shaders/Anime4K_Upscale_Denoise_CNN_x2_M.glsl?raw';
import downscaleX2 from '../GLSL_Windows_Low-end/shaders/Anime4K_AutoDownscalePre_x2.glsl?raw';
import downscaleX4 from '../GLSL_Windows_Low-end/shaders/Anime4K_AutoDownscalePre_x4.glsl?raw';

const MODE_CHAINS = {
  A: [clampHighlights, restoreM, upscaleM, downscaleX2, downscaleX4, upscaleS],
  B: [clampHighlights, restoreSoftM, upscaleM, downscaleX2, downscaleX4, upscaleS],
  C: [clampHighlights, upscaleDenoiseM, downscaleX2, downscaleX4, upscaleS],
  AA: [clampHighlights, restoreM, upscaleM, restoreS, downscaleX2, downscaleX4, upscaleS],
  BB: [clampHighlights, restoreSoftM, upscaleM, downscaleX2, downscaleX4, restoreSoftS, upscaleS],
  CA: [clampHighlights, upscaleDenoiseM, downscaleX2, downscaleX4, restoreS, upscaleS]
};

const VERTEX_SHADER = `#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
  vec2 position = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = position;
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}`;

const FINAL_FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D u_texture;
in vec2 v_uv;
out vec4 outColor;
void main() {
  outColor = texture(u_texture, v_uv);
}`;

const parseShaderFile = (source) => source
  .split(/(?=^\/\/!DESC)/m)
  .filter(block => block.startsWith('//!DESC'))
  .map((block) => {
    const directives = { binds: [] };
    const body = [];

    block.split(/\r?\n/).forEach((line) => {
      const match = line.match(/^\/\/!(\w+)\s*(.*)$/);
      if (!match) {
        body.push(line);
        return;
      }

      const [, key, value] = match;
      if (key === 'BIND') directives.binds.push(value.trim());
      else directives[key.toLowerCase()] = value.trim();
    });

    return {
      description: directives.desc || 'Anime4K pass',
      binds: directives.binds,
      save: directives.save || null,
      width: directives.width || null,
      height: directives.height || null,
      when: directives.when || null,
      body: body.join('\n')
    };
  });

const getSourceDimensions = (source) => ({
  width: source?.videoWidth || source?.naturalWidth || source?.width || 0,
  height: source?.videoHeight || source?.naturalHeight || source?.height || 0
});

const isSourceReady = (source) => {
  if (!source) return false;
  if (source instanceof HTMLVideoElement) return source.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
  if (source instanceof HTMLImageElement) return source.complete && source.naturalWidth > 0;
  return Boolean(source.width && source.height);
};

const evaluateRpn = (expression, resources, outputSize) => {
  if (!expression) return null;
  const stack = [];
  const operators = {
    '+': (a, b) => a + b,
    '-': (a, b) => a - b,
    '*': (a, b) => a * b,
    '/': (a, b) => b === 0 ? 0 : a / b,
    '>': (a, b) => Number(a > b),
    '<': (a, b) => Number(a < b),
    '>=': (a, b) => Number(a >= b),
    '<=': (a, b) => Number(a <= b),
    '==': (a, b) => Number(a === b)
  };

  expression.trim().split(/\s+/).forEach((token) => {
    if (operators[token]) {
      const b = stack.pop() ?? 0;
      const a = stack.pop() ?? 0;
      stack.push(operators[token](a, b));
      return;
    }

    const dimension = token.match(/^([A-Za-z0-9_]+)\.(w|h)$/);
    if (dimension) {
      const [, name, axis] = dimension;
      const resource = name === 'OUTPUT' ? outputSize : resources[name];
      stack.push(resource?.[axis === 'w' ? 'width' : 'height'] || 0);
      return;
    }

    stack.push(Number.parseFloat(token) || 0);
  });

  return stack.pop() ?? 0;
};

const createShader = (gl, type, source, label) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`${label}: ${message}`);
  }
  return shader;
};

const createProgram = (gl, vertexSource, fragmentSource, label) => {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexSource, `${label} vertex shader`);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentSource, `${label} fragment shader`);
  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`${label}: ${message}`);
  }
  return program;
};

const getShaderResourceNames = (pass) => {
  const names = new Set(['MAIN', 'HOOKED', 'NATIVE', ...pass.binds]);
  return [...names].filter(name => /^[A-Za-z_][A-Za-z0-9_]*$/.test(name));
};

const buildPassFragmentShader = (pass, resourceNames) => {
  const declarations = resourceNames.map(name => `
uniform sampler2D u_${name};
uniform vec2 ${name}_size;
#define ${name}_pos v_uv
#define ${name}_pt (1.0 / ${name}_size)
#define ${name}_tex(position) texture(u_${name}, position)
#define ${name}_texOff(offset) texture(u_${name}, v_uv + (offset) / ${name}_size)
`).join('\n');

  return `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 v_uv;
out vec4 outColor;
${declarations}
${pass.body}
void main() {
  outColor = hook();
}`;
};

export class Anime4KProcessor {
  constructor(canvas, mode) {
    this.canvas = canvas;
    this.mode = mode;
    this.gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false
    });

    if (!this.gl) throw new Error('WebGL2 is unavailable');
    if (!this.gl.getExtension('EXT_color_buffer_float')) {
      throw new Error('Floating-point render targets are unavailable');
    }

    const chain = MODE_CHAINS[mode];
    if (!chain) throw new Error(`Unknown Anime4K mode: ${mode}`);

    this.gl.getExtension('OES_texture_float_linear');
    this.maxTextureSize = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE);
    this.vao = this.gl.createVertexArray();
    this.gl.bindVertexArray(this.vao);
    this.sourceTexture = this.createTexture(false);
    this.targets = [];
    this.passes = chain.flatMap(parseShaderFile).map((pass) => {
      const resourceNames = getShaderResourceNames(pass);
      return {
        ...pass,
        resourceNames,
        program: createProgram(
          this.gl,
          VERTEX_SHADER,
          buildPassFragmentShader(pass, resourceNames),
          pass.description
        )
      };
    });
    this.finalProgram = createProgram(this.gl, VERTEX_SHADER, FINAL_FRAGMENT_SHADER, 'Anime4K final pass');
  }

  createTexture(floatTexture) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texture.__anime4kFloat = floatTexture;
    return texture;
  }

  ensureTarget(index, width, height) {
    const { gl } = this;
    let target = this.targets[index];
    if (!target) {
      const texture = this.createTexture(true);
      const framebuffer = gl.createFramebuffer();
      target = this.targets[index] = { texture, framebuffer, width: 0, height: 0 };
    }

    if (target.width !== width || target.height !== height) {
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error(`Unable to create ${width}x${height} Anime4K render target`);
      }
      target.width = width;
      target.height = height;
    }
    return target;
  }

  uploadSource(source, width, height) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.sourceTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return { texture: this.sourceTexture, width, height };
  }

  resolveResource(name, resources) {
    if (name === 'HOOKED') return resources.MAIN;
    return resources[name] || resources.MAIN;
  }

  bindProgramResources(pass, resources) {
    const { gl } = this;
    pass.resourceNames.forEach((name, index) => {
      const resource = this.resolveResource(name, resources);
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, resource.texture);
      gl.uniform1i(gl.getUniformLocation(pass.program, `u_${name}`), index);
      gl.uniform2f(gl.getUniformLocation(pass.program, `${name}_size`), resource.width, resource.height);
    });
  }

  getTargetSize(sourceWidth, sourceHeight, requestedWidth, requestedHeight) {
    const scale = Math.min(1, this.maxTextureSize / requestedWidth, this.maxTextureSize / requestedHeight);
    return {
      width: Math.max(1, Math.round(requestedWidth * scale)),
      height: Math.max(1, Math.round(requestedHeight * scale)),
      sourceWidth,
      sourceHeight
    };
  }

  render(source, requestedWidth, requestedHeight) {
    if (!isSourceReady(source)) return false;
    const sourceSize = getSourceDimensions(source);
    if (!sourceSize.width || !sourceSize.height) return false;

    const { gl } = this;
    const outputSize = this.getTargetSize(
      sourceSize.width,
      sourceSize.height,
      requestedWidth,
      requestedHeight
    );
    if (this.canvas.width !== outputSize.width || this.canvas.height !== outputSize.height) {
      this.canvas.width = outputSize.width;
      this.canvas.height = outputSize.height;
    }

    const native = this.uploadSource(source, sourceSize.width, sourceSize.height);
    const resources = { MAIN: native, HOOKED: native, NATIVE: native };

    this.gl.bindVertexArray(this.vao);
    this.gl.disable(this.gl.BLEND);
    this.passes.forEach((pass, index) => {
      if (pass.when && !evaluateRpn(pass.when, resources, outputSize)) return;

      const width = Math.max(1, Math.round(evaluateRpn(pass.width, resources, outputSize) || resources.MAIN.width));
      const height = Math.max(1, Math.round(evaluateRpn(pass.height, resources, outputSize) || resources.MAIN.height));
      if (width > this.maxTextureSize || height > this.maxTextureSize) return;

      const target = this.ensureTarget(index, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.viewport(0, 0, width, height);
      gl.useProgram(pass.program);
      this.bindProgramResources(pass, resources);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const output = { texture: target.texture, width, height };
      if (pass.save && pass.save !== 'MAIN') {
        resources[pass.save] = output;
      } else {
        resources.MAIN = output;
        resources.HOOKED = output;
      }
    });

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, outputSize.width, outputSize.height);
    gl.useProgram(this.finalProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, resources.MAIN.texture);
    gl.uniform1i(gl.getUniformLocation(this.finalProgram, 'u_texture'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  dispose() {
    const { gl } = this;
    if (!gl) return;
    this.passes?.forEach(pass => gl.deleteProgram(pass.program));
    if (this.finalProgram) gl.deleteProgram(this.finalProgram);
    if (this.sourceTexture) gl.deleteTexture(this.sourceTexture);
    this.targets.forEach((target) => {
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.framebuffer);
    });
    if (this.vao) gl.deleteVertexArray(this.vao);
  }
}

export { MODE_CHAINS, isSourceReady };
