// pass3_nearest_upscale — extracted verbatim from engine/pixel.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
uniform sampler2D tA; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tA, vUv); }
