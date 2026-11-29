// particles_clipped_points — extracted verbatim from engine/particles.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
varying vec3 vC; varying vec3 vW; uniform vec4 plane; uniform float usePlane;
      void main(){ if (usePlane > .5 && dot(vW, plane.xyz) + plane.w < 0.) discard; gl_FragColor = vec4(vC, 1.); }
