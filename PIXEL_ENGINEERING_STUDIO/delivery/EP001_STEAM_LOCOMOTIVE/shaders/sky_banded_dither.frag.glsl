// sky_banded_dither — extracted verbatim from engine/world.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
uniform float ss; uniform vec3 C[6]; varying vec3 vD;
      float bayer(vec2 p){ int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.)), i = x + y * 4; float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
        for (int k = 0; k < 16; k++) if (k == i) return (m[k] + .5) / 16.; return .5; }
      void main(){ float t = clamp(pow(max(vD.y + .02, 0.) / .62, .8), 0., 1.) * 5.;
        float b = bayer(floor(gl_FragCoord.xy / ss)), f = fract(t); int i = int(floor(t)) + ((f > .62 && f - .62 > b * .38) ? 1 : 0);
        vec3 c = C[5]; for (int k = 0; k < 6; k++) if (k == i) c = C[k];
        gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
      }
