import * as T from 'three'
// Give the AgX view transform a contrast shoulder closer to the Blender scene.
// The standard transform is retained for the comparison view.
export function installFilm() {
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping(vec3 color) {
    vec3 display=pow(AgXToneMapping(color), vec3(.454545));
    vec3 result=display+1.37*display*(display-.54)*(1.-display);
    float luma=dot(result,vec3(.2126,.7152,.0722));
    return pow(clamp(mix(vec3(luma),result,1.065),0.,1.),vec3(2.2));
  }`,
  )
}
export function metalOcclusion(m) {
  if (m.name === 'window') return m
  const setup = m.onBeforeCompile,
    key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => key + 'studioOcclusion'
  m.onBeforeCompile = (shader, renderer) => {
    setup.call(m, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `
    #include <aomap_fragment>
    #ifdef USE_COLOR
      float cavity = clamp(vColor.r,.0,1.);
      reflectedLight.indirectSpecular *= mix(.24,1.,cavity);
      reflectedLight.indirectDiffuse *= mix(.44,1.,cavity);
    #endif
    `,
    )
  }
  return m
}
