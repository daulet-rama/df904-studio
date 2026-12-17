import { ultra } from './ultra'
import * as T from 'three'
import { finishMaterial as finishBase } from './baseline'

// Local grain is measured in model space so it stays attached to moving parts.
function grain(m, cut, amp, tone) {
  m.customProgramCacheKey = () => [cut, amp, tone].join('/')
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    localPos=mat3(modelMatrix)*position;
   `,
      )
    shader.fragmentShader =
      'varying vec3 localPos;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
     #include <normal_fragment_maps>
     vec3 cell=localPos*${cut.toFixed(1)};
     float attenuation = 1.-smoothstep(.65,5.,length(fwidth(cell)));
     vec3 p=fract(floor(cell)*vec3(.1099,.1337,.1733));
     p+=dot(p,p.yzx+19.19);
     vec3 dust=fract((p.xxy+p.yxx)*p.zyz)-.5;
     normal=normalize(normal+mat3(viewMatrix)*dust*attenuation*${amp.toFixed(3)});
     diffuseColor.rgb *= 1.+dust.x*attenuation*${tone.toFixed(3)};
   `,
      )
  }
}
const soft = ultra || import.meta.env.MODE === 'soft'
export function finishMaterial(m, id) {
  const name = m.name
  if (m.map) m.map.anisotropy = 8
  if (ultra && ['casting', 'castAl', 'oxide', 'hoseRubber', 'paint', 'cellulose'].includes(name)) {
    grain(m, 970, name === 'paint' ? 0.052 : 0.134, 0.099)
    return m
  }
  if (id === 'cap' && name === 'silver') {
    m.roughness = 0.325
    m.metalness = 0.803
    return m
  }
  if (name === 'body') {
    const coat = new T.MeshPhysicalMaterial()
    T.MeshStandardMaterial.prototype.copy.call(coat, m)
    coat.name = m.name
    coat.clearcoat = soft ? 0.27 : 0.38
    coat.clearcoatRoughness = 0.214
    coat.metalness = 0.28
    coat.normalScale.setScalar(0.35)
    coat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
     #include <roughnessmap_fragment>
     float bluePanel = smoothstep(.013,.089,diffuseColor.b-diffuseColor.r);
     roughnessFactor=clamp(roughnessFactor+.052,.24,.724);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(${soft ? '1.10,.943,.87' : '1.22,1.085,.98'}),bluePanel);
    `,
      )
    }
    return coat
  }
  if (name === 'window') {
    m.transparent = true
    m.depthWrite = false
    m.opacity = 1
    m.side = T.FrontSide
    m.roughness = 0.175
    m.metalness = 0.145
    m.normalMap = m.roughnessMap = m.metalnessMap = null
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     vec3 paint=diffuseColor.rgb;
     float pane=smoothstep(.032,.215,min(paint.r,min(paint.b,paint.g)));
     float edge=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
     diffuseColor.rgb=mix(paint,vec3(.127,.167,.193)+.16*paint,pane);
     diffuseColor.a*=mix(1.,.245+.56*edge,pane);
     `,
      )
    }
  } else if (name === 'tread' || name === 'rubber' || name === 'sidewall') {
    m.color.multiplyScalar(soft ? (name === 'tread' ? 0.93 : 0.943) : name === 'tread' ? 1.586 : 1.64)
    m.roughness = name === 'tread' ? 0.649 : 0.57
    m.metalness = 0.012
    soft ? grain(m, 1050, 0.065, 0.091) : grain(m, 790, 0.095, 0.177)
  } else if (name === 'ivory') {
    m.color.set(0xe5e5de)
    m.roughness = 0.336
    m.metalness = 0.329
  } else if (name === 'motor' || name === 'alloy') {
    if (name === 'motor') m.color.set(0x505969)
    if (soft && name === 'alloy') m.color.set(0xbcbfbe)
    soft ? grain(m, 1590, 0.045, 0.047) : grain(m, 1145, 0.122, 0.137)
  } else if (name === 'leather' || name === 'belt' || name === 'black')
    soft ? grain(m, 1350, 0.055, 0.053) : grain(m, 1190, 0.118, 0.121)
  else if (['silver', 'metal', 'steel', 'iron', 'brass', 'copper'].includes(name) && id !== 'exhaust') {
    soft ? grain(m, 3160, 0.024, 0.033) : grain(m, 2350, 0.047, 0.069)
  } else if (id === 'exhaust' && name === 'steel') finishBase(m, id)
  else if (name === 'frame') {
    m.normalScale.setScalar(0.58)
    m.metalness = 0.235
  }
  return m
}
