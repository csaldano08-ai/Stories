// section_cap_hatch — extracted verbatim from engine/cutaway.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
