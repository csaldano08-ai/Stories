// sky_gradient_sun — extracted verbatim from engine/world.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
uniform vec3 sun; varying vec3 vD; void main(){ float h = clamp(vD.y, -.1, 1.);
      vec3 c = mix(vec3(1., .55, .32), vec3(.95, .42, .38), smoothstep(0., .12, h)); c = mix(c, vec3(.55, .32, .55), smoothstep(.1, .35, h)); c = mix(c, vec3(.22, .17, .38), smoothstep(.35, .8, h));
      float s = max(0., dot(vD, sun)); c = mix(c, vec3(1., .86, .55), pow(s, 60.) * .9 + pow(s, 8.) * .25); if (s > .9985) c = vec3(1., .95, .78);
      gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
    }
