// In a stationary view only the signal values change. Render each visible
// component's owning block into RGB once, then look up the new measured
// power per pixel. Alpha 128 distinguishes addresses from solid surfaces,
// transparent background, and the faint surrounding geometry.
export const signalColor = `
  vec3 signalColor(float value) {
    float power = clamp((value * 255. - 1.) / 15., 0., 1.);
    vec3 hot = mix(vec3(1.,.135,.035),vec3(1.,.54,.14),power*power);
    return mix(vec3(.27,.065,.073),hot,sqrt(power));
  }
`;

export function createSignalCache(gl, shader, model) {
  const pass = gl.createProgram();
  const position = gl.getAttribLocation(model, "position");
  gl.bindAttribLocation(pass, position, "corner");
  gl.attachShader(pass, shader(gl.VERTEX_SHADER, `
    attribute vec2 corner;
    varying vec2 uv;
    void main() {
      uv = corner * .5 + .5;
      gl_Position = vec4(corner, 0., 1.);
    }`));
  gl.attachShader(pass, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform sampler2D surface, signalMap;
    varying vec2 uv;
    ${signalColor}
    void main() {
      vec4 pixel = texture2D(surface,uv);
      if (abs(pixel.a - .5) < .01) {
        vec3 block = floor(pixel.rgb * 255. + .5);
        float index = block.x + 91.*(block.z + 65.*block.y);
        float value = texture2D(signalMap,vec2((mod(index,512.)+.5)/512.,(floor(index/512.)+.5)/520.)).r;
        pixel = vec4(signalColor(value),1.);
      }
      gl_FragColor = pixel;
    }`));
  gl.linkProgram(pass);
  if (!gl.getProgramParameter(pass, gl.LINK_STATUS)) return null;
  gl.useProgram(pass);
  gl.uniform1i(gl.getUniformLocation(pass, "surface"), 2);
  gl.useProgram(model);
  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  const target = gl.createFramebuffer();
  const depth = gl.createRenderbuffer();
  let width, height;
  return {
    key: null,
    begin(w, h) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      if (w === width && h === height) return true;
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return false;
      }
      width = w;
      height = h;
      return true;
    },
    present(geometry, stride) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(pass);
      gl.disable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
      gl.vertexAttribPointer(position, 3, gl.FLOAT, false, stride, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(model);
    },
  };
}
