// pass1_downsample_depth — extracted verbatim from engine/pixel.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }
