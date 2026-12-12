// A temporary overlay keeps the accessible, zoomable image intact between frames.
function createLiquidTransition(host, motion) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  let draw, raf, disabled = false;
  function stop() {
    cancelAnimationFrame(raf);
    canvas.remove();
  }
  motion.addEventListener('change', stop);
  document.addEventListener('visibilitychange', stop);
  window.addEventListener('resize', stop);
  canvas.addEventListener('webglcontextlost', () => { disabled = true; stop(); });

  return (from, to) => {
    stop();
    if (disabled || motion.matches || document.hidden || !from.naturalWidth || !host.clientWidth) return;
    try {
      draw ??= liquidRenderer(canvas);
      const ratio = Math.min(devicePixelRatio, 1440 / host.clientWidth);
      canvas.width = Math.round(host.clientWidth * ratio);
      canvas.height = Math.round(host.clientHeight * ratio);
      const render = draw(from, to);
      render(0);
      host.append(canvas);
      const start = performance.now();
      function tick(now) {
        const t = Math.max(0, (now - start) / 920);
        if (t >= 1) return stop();
        render(t);
        raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
    } catch (error) {
      disabled = true;
      stop();
      console.warn('Liquid transition unavailable', error);
    }
  };
}

function liquidRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) throw new Error('WebGL unavailable');
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position * vec2(.5, -.5) + .5;
      gl_Position = vec4(position, 0., 1.);
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D beforeTex, afterTex;
    uniform vec2 crop0, crop1;
    uniform float t, aspect, focus0, focus1;
    void main() {
      vec2 p = (uv - .5) * vec2(aspect, 1.);
      float phase = 5.0 * t;
      // Bend successive wave fronts so the reveal travels through uneven currents.
      vec2 flow = vec2(sin(p.y * 8. + phase), cos(p.x * 6. - phase));
      flow += .55 * sin(p.yx * 17. + 2.4 * flow.yx - phase);
      flow += .18 * sin(p * 38. + 3. * flow + phase);
      float front = t * 2. - .5 - uv.x + flow.x * .12;
      float blend = smoothstep(-.28, .28, front);
      float swell = sin(t * 3.14159) * (1. - smoothstep(.04, .55, abs(front)));
      vec2 offset = flow * vec2(1. / aspect, 1.) * .048 * swell;
      vec2 edge = 4. * uv * (1. - uv);
      vec2 pos = (uv - .5) * (1. - .055 * swell);
      vec3 a = texture2D(beforeTex, .5 + (pos + offset * edge) * crop0 + vec2(focus0, 0.)).rgb;
      vec3 b = texture2D(afterTex, .5 + (pos - offset * edge) * crop1 + vec2(focus1, 0.)).rgb;
      gl_FragColor = vec4(mix(a, b, blend), 1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = name => gl.getUniformLocation(program, name);
  const time = uniform('t');
  const textures = ['beforeTex','afterTex'].map((name, i) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform(name), i);
    return texture;
  });
  return (from, to) => {
    const aspect = canvas.width / canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uniform('aspect'), aspect);
    [from, to].forEach((image, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      const fit = aspect * image.naturalHeight / image.naturalWidth;
      const focus = aspect < 1 ? Number(image.dataset.focus || 50) / 100 : .5;
      gl.uniform1f(uniform('focus' + i), (focus - .5) * Math.max(0, 1 - fit));
      gl.uniform2f(uniform('crop' + i), Math.min(1, fit), Math.min(1, 1 / fit));
    });
    return progress => {
      gl.uniform1f(time, progress);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };
}
