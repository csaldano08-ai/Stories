// particles_clipped_points — extracted verbatim from engine/particles.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
attribute float size; attribute vec3 color; varying vec3 vC; varying vec3 vW; uniform float ss;
      void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
        gl_PointSize = size <= 0. ? 0. : max(1., floor(size + .5)) * ss; }
