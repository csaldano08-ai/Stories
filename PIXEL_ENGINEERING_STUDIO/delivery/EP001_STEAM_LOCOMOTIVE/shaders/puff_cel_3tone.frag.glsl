// puff_cel_3tone — extracted verbatim from engine/puffs.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
uniform vec3 cT, cM, cB, L; varying vec3 vN; void main(){ float d = dot(normalize(vN), L); vec3 c = d > .45 ? cT : d > -.1 ? cM : cB; gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
      }
