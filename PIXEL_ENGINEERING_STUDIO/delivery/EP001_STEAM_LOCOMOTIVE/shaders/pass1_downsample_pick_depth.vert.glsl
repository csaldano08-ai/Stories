// pass1_downsample_pick_depth — extracted verbatim from engine/pixel.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }
