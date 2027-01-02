/*
  A pair of velvet stage curtains under a draped top, drawn live so the cloth can
  move. The folds are a height map: they bunch up as a curtain is pulled aside,
  lean with its trailing edge, and sway. The gold is one picture, laid over them.
*/
const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;      // of the screen, in CSS px
uniform float ratio;    // drawn px per CSS px
uniform float time;
uniform float shut;     // 0 is open, 1 is closed
uniform float closing;  // 1 while they close, 0 while they open
uniform sampler2D gold; // band, fringe and tassel

const float TAU = 6.28318;
float small;

float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

// How far a curtain reaches in from its side. It is pulled along a rail at the
// top, and the cloth below drags behind, more and more toward the hem.
float reach(float y) {
  float late = pow(y / size.y, 1.35) * 0.45;
  float drawn = ease(shut * 1.45 - (closing > 0.5 ? late : 0.45 - late));
  float ripple = sin(y * 0.012 + time * 1.7) * 7.0 * sin(3.14159 * clamp(drawn, 0.0, 1.0));
  return drawn * (size.x * 0.5 + 2.0) + ripple;
}

// Uneven folds, in px toward the viewer. s runs across the cloth from 0 to 1.
float folds(float s, float y, float wide) {
  float v = y / size.y;
  float n = small > 0.5 ? 4.0 : 7.0;
  float sway = (0.10 * sin(time * 1.1 + v * 2.6) + 0.05 * sin(time * 1.9 + s * 9.0)) * (0.25 + v);
  float u = s * n + 0.22 * sin(s * 13.0 + 1.0) + 0.10 * sin(s * 29.0) + sway + 0.10 * sin(v * 4.0 + s * 7.0);
  float a = u * TAU;
  float wave = sin(a + 0.55 * sin(a)) + 0.24 * sin(2.0 * a + 1.3 + v * 1.6) + 0.10 * sin(3.0 * a + v * 3.0);
  // The same cloth in less room makes deeper folds
  float depth = min(wide / n * 0.30, small > 0.5 ? 15.0 : 26.0);
  return wave * depth * (0.72 + 0.28 * v);
}

float cloth(vec2 p) {
  float wide = max(reach(p.y), 1.0);
  return folds(p.x / wide, p.y, wide);
}

// Swags: cloth hung between two points, so its folds are deep curves
float drop(float u, float deep) { return deep * (0.40 + 0.60 * (1.0 - u * u)); }
float swag(vec2 p, float half_, float deep) {
  float u = p.x / half_;
  float q = p.y / drop(u, deep);
  float a = (pow(max(q, 0.0), 0.85) * 4.4 + 0.05 * sin(time * 1.2 + u * 2.0) + 0.10 * sin(u * 5.0)) * TAU;
  return (sin(a + 0.5 * sin(a)) + 0.25 * sin(2.0 * a + u * 3.0)) * deep * 0.042 * (0.35 + 0.65 * (1.0 - u * u)) - 16.0 * u * u * q;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

vec3 velvet(vec2 slope, float height, vec2 p) {
  vec3 n = normalize(vec3(-slope, 1.0));
  float light = clamp(dot(n, normalize(vec3(-0.45, -0.38, 0.80))), 0.0, 1.0);
  // Velvet is brightest where it turns away from you
  float edge = pow(1.0 - n.z, 1.6) * clamp(0.35 - n.x * 0.9 - n.y * 0.4, 0.0, 1.0);
  float hollow = smoothstep(-1.25, 0.7, height);
  vec3 c = mix(vec3(0.115, 0.006, 0.026), vec3(0.450, 0.034, 0.085), pow(light, 1.5) * (0.35 + 0.65 * hollow));
  c += vec3(0.50, 0.085, 0.125) * edge * hollow;
  return c * (0.965 + 0.07 * hash(floor(p * ratio)));
}

vec4 stitch(vec2 corner, vec2 area, vec2 at) { return texture2D(gold, (corner + clamp(at, vec2(0.004), vec2(0.996)) * area) / 256.0); }

void lay(inout vec3 c, vec4 g, float shade) { c = mix(c, g.rgb * shade, g.a); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  small = size.x < 760.0 ? 1.0 : 0.0;
  bool flip = p.x > size.x * 0.5;
  vec2 q = vec2(flip ? size.x - p.x : p.x, p.y);
  vec4 o = vec4(0.0);

  float e = reach(q.y);
  float scale = small > 0.5 ? 0.42 : 0.62;
  if (e > 1.0) {
    float h = cloth(q);
    vec2 slope = vec2(cloth(q + vec2(1.0, 0.0)) - h, cloth(q + vec2(0.0, 1.0)) - h);
    if (flip) slope.x = -slope.x;
    float wide = e / (small > 0.5 ? 4.0 : 7.0);
    float tall = h / max(min(wide * 0.30, small > 0.5 ? 15.0 : 26.0), 0.5);
    vec3 c = velvet(slope, tall, p);
    float shade = 0.42 + 0.62 * smoothstep(-1.3, 0.8, tall) - 0.28 * clamp(slope.x * 0.6, -0.6, 1.0);

    // The hem: fringe under a band of lace, rising and falling with the folds
    float hem = size.y - q.y + tall * 5.0;
    float along = (q.x / e) * floor(size.x * 0.5 / (160.0 * scale) + 0.5) * 1.15;
    float fringe = 96.0 * scale;
    if (hem < fringe) { c *= 0.45; lay(c, stitch(vec2(0.0, 96.0), vec2(160.0, 96.0), vec2(fract(along), 1.0 - hem / fringe)), shade); }
    else if (hem < fringe * 2.0 + 4.0) lay(c, stitch(vec2(0.0), vec2(160.0, 96.0), vec2(fract(along), 1.0 - (hem - fringe - 4.0) / fringe)), shade);

    // Lace down the leading edge
    float in_ = e - q.x;
    float band = 96.0 * scale;
    float above = smoothstep(fringe * 2.0 + 3.0, fringe * 2.0 + 5.0, hem);
    if (in_ < band && above > 0.0) {
      vec4 g = stitch(vec2(0.0), vec2(160.0, 96.0), vec2(fract(q.y / (160.0 * scale)), 1.0 - in_ / band));
      lay(c, g, mix(shade, 1.0, 0.45));
    }
    // Where the two meet, and the shadow under the draped top
    c *= 0.55 + 0.45 * smoothstep(0.0, 7.0, in_);
    o = vec4(c, clamp(e - q.x + 0.5, 0.0, 1.0));
  }

  // The draped top comes down as the curtains close
  float deep = small > 0.5 ? size.y * 0.13 : min(size.y * 0.23, 230.0);
  float count = small > 0.5 ? 2.0 : max(3.0, floor(size.x / 430.0 + 0.5));
  float half_ = size.x / count * 0.5;
  float fringe = 96.0 * scale * 0.85;
  float total = deep + fringe + 190.0 * scale;
  float y = p.y + (1.0 - ease(shut * 1.35)) * total;
  float cell = mod(p.x, half_ * 2.0) - half_;
  float u = cell / half_;
  float d = drop(u, deep);
  float under = y - d;
  o.rgb *= 1.0 - 0.62 * (1.0 - smoothstep(0.0, 90.0, under - fringe * 0.7));

  // Tassels hang where two swags meet
  float joint = mod(p.x + half_, half_ * 2.0) - half_ + sin(time * 1.3 + floor((p.x + half_) / (half_ * 2.0)) * 1.7) * max(y - deep * 0.3, 0.0) * 0.035;
  vec2 hang = vec2(joint / (96.0 * scale) + 0.5, (y - deep * 0.30) / (256.0 * scale));
  vec4 tassel = vec4(0.0);
  if (hang.x > 0.0 && hang.x < 1.0 && hang.y > 0.0 && hang.y < 1.0) tassel = stitch(vec2(160.0, 0.0), vec2(96.0, 256.0), hang);

  if (under < 0.0) {
    vec2 at = vec2(cell, y);
    float h = swag(at, half_, deep);
    vec2 slope = vec2(swag(at + vec2(1.0, 0.0), half_, deep) - h, swag(at + vec2(0.0, 1.0), half_, deep) - h);
    vec3 c = velvet(slope, h / (deep * 0.042), p) * 1.08;
    c *= 0.5 + 0.5 * smoothstep(1.0, 0.86, abs(u));
    o = vec4(c, 1.0);
  } else if (under < fringe) {
    vec4 g = stitch(vec2(0.0, 96.0), vec2(160.0, 96.0), vec2(fract(p.x / (160.0 * scale * 0.85) + 0.02 * sin(time * 1.5 + p.x * 0.01) * under / fringe), under / fringe));
    o = vec4(mix(o.rgb, g.rgb * (0.80 + 0.25 * (1.0 - u * u)), g.a), max(o.a, g.a));
  }
  o = vec4(mix(o.rgb, tassel.rgb, tassel.a), max(o.a, tassel.a));
  gl_FragColor = vec4(o.rgb * o.a, o.a);
}`;

export function makeCurtains() {
  const canvas = document.createElement("canvas");
  canvas.className = "curtains";
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  const at: Record<string, WebGLUniformLocation | null> = {};
  let ready = false;
  let shut = 0;
  let closing = true;

  const picture = new Image();
  picture.src = "/images/dresses/gold.webp";
  const loaded = picture.decode().then(() => {
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "p");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const name of ["size", "ratio", "time", "shut", "closing"]) at[name] = gl.getUniformLocation(program, name);
    ready = true;
  }).catch(() => {});

  function paint(now: number) {
    if (!gl || !ready) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.round(innerWidth * ratio);
    const height = Math.round(innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(at.size, width / ratio, height / ratio);
    gl.uniform1f(at.ratio, ratio);
    gl.uniform1f(at.time, (now / 1000) % 600);
    gl.uniform1f(at.shut, shut);
    gl.uniform1f(at.closing, closing ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* Moves them to closed (1) or open (0). Without WebGL they are skipped. */
  function move(to: number, duration: number) {
    return new Promise<void>((done) => {
      const from = shut;
      closing = to > from;
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const t = duration && ready ? Math.min(1, (now - start) / duration) : 1;
        shut = from + (to - from) * t;
        paint(now);
        if (t < 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
  }

  return { canvas, loaded, move };
}
