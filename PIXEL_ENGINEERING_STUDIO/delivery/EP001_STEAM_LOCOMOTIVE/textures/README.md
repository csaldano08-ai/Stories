# Textures

The film uses **no bitmap textures**. Every surface is a flat palette colour (`palette.png`, from `engine/materials.js`)
lit through a 3-step cel ramp (`toon_ramp_3step.png`, a 3×1 nearest-filtered gradient map). The remaining "texture" is
generated in shaders at render time:

| Look | Where | How |
|---|---|---|
| 45° hatching on cut faces | `shaders/section_cap_hatch.frag.glsl` | world-space stripes, so the hatching does not swim when the camera moves |
| Sky gradient and sun | `shaders/sky_gradient_sun.frag.glsl` | analytic gradient in view direction |
| Pixel grain, 1-px ink outline | `shaders/pass2_outline_palette.frag.glsl` | depth edges at art resolution (270×480), then nearest ×4 upscale |

So there are no third-party texture files and no licences to clear for textures.
