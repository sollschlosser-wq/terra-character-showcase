const lightbox = document.querySelector('#lightbox');
for (const button of document.querySelectorAll('[data-image]')) {
  button.addEventListener('click', () => {
    lightbox.querySelector('img').src = button.dataset.image;
    lightbox.querySelector('img').alt = button.dataset.title;
    document.querySelector('#lightbox-title').textContent = button.dataset.title;
    lightbox.showModal();
  });
}
document.querySelector('#close-lightbox').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });

// The shader displaces original eye pixels, fading to zero at the eye boundary.
// All coordinates are normalized against the supplied portrait, not the viewport.
const canvas = document.querySelector('#portrait');
const toggle = document.querySelector('#gaze-toggle');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let enabled = !reduced.matches;
let current = [0, 0];
let target = [0, 0];
let frame = 0;
let render;
function animate() {
  current = current.map((value, index) => value + (target[index] - value) * 0.15);
  render?.(current);
  if (current.some((value, index) => Math.abs(value - target[index]) > 0.00001)) frame = requestAnimationFrame(animate);
  else frame = 0;
}
function move(x, y) {
  target = [x, y];
  if (!frame && render) frame = requestAnimationFrame(animate);
}
function updateToggle() {
  toggle.setAttribute('aria-pressed', String(enabled));
  toggle.textContent = enabled ? '视线互动 开启' : '视线互动 关闭';
  if (!enabled) move(0, 0);
}
toggle.addEventListener('click', () => { enabled = !enabled; updateToggle(); });
reduced.addEventListener('change', () => { enabled = !reduced.matches; updateToggle(); });
updateToggle();
const hero = document.querySelector('.hero');
hero.addEventListener('pointermove', event => {
  if (!enabled || event.pointerType === 'touch') return;
  const box = canvas.getBoundingClientRect();
  move(Math.max(-1, Math.min(1, (event.clientX - box.left - box.width * .64) / (box.width * .6))), Math.max(-1, Math.min(1, (event.clientY - box.top - box.height * .395) / (box.height * .24))));
});
hero.addEventListener('pointerleave', () => move(0, 0));
function setupPortrait() {
  const gl = canvas.getContext('webgl', { alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL unavailable');
  const vertex = 'attribute vec2 position; varying vec2 uv; void main(){uv=vec2((position.x+1.0)*0.5,(1.0-position.y)*0.5);gl_Position=vec4(position,0.0,1.0);}';
  const fragment = `precision highp float;
    varying vec2 uv; uniform sampler2D portrait; uniform vec2 gaze;
    vec2 eye(vec2 point,vec2 center,vec2 radius){
      vec2 local=(point-center)/radius;
      float strength=pow(max(0.0,1.0-dot(local,local)),2.0);
      return gaze*vec2(0.009,0.0038)*strength;
    }
    void main(){
      vec2 offset=eye(uv,vec2(0.461,0.378),vec2(0.070,0.025));
      offset+=eye(uv,vec2(0.827,0.420),vec2(0.069,0.024));
      gl_FragColor=texture2D(portrait,uv-offset);
    }`;
  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
    return result;
  }
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Portrait shader link failed');
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const photo = new Image();
  photo.onload = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
    canvas.width = 1100;
    canvas.height = Math.round(1100 * photo.height / photo.width);
    gl.viewport(0,0,canvas.width,canvas.height);
    const gaze = gl.getUniformLocation(program,'gaze');
    render = value => { gl.uniform2f(gaze,...value); gl.drawArrays(gl.TRIANGLES,0,6); };
    render([0,0]);
    canvas.classList.add('ready');
  };
  photo.onerror = fallback;
  photo.src = 'assets/portrait.webp';
}
function fallback() {
  canvas.classList.remove('ready');
  toggle.hidden = true;
  document.querySelector('#gaze-hint').textContent = '地心失落生态探险 / 人物定稿';
}
canvas.addEventListener('webglcontextlost', fallback);
try { setupPortrait(); } catch { fallback(); }
