// section_cap_hatch — extracted verbatim from engine/cutaway.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
uniform vec3 c, h; uniform float k, per; varying vec3 vW; void main(){ float s = fract((vW.x + vW.y + vW.z) / (per * .01)); gl_FragColor = vec4(s < .22 ? mix(c, h, k) : c, 1.); }
