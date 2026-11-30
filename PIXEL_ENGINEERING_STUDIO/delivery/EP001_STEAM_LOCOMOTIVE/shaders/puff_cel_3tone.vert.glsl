// puff_cel_3tone — extracted verbatim from engine/puffs.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal);
      #ifdef USE_INSTANCING
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.);
      #else
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.);
      #endif
      }
