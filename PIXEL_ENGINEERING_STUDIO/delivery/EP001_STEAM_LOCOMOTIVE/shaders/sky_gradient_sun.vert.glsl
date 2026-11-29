// sky_gradient_sun — extracted verbatim from engine/world.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
