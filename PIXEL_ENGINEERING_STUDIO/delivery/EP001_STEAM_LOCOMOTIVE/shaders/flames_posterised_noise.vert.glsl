// flames_posterised_noise — extracted verbatim from engine/flames.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
varying vec2 vUv;
        #include <clipping_planes_pars_vertex>
        void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        #include <clipping_planes_vertex>
        gl_Position = projectionMatrix * mvPosition; }
