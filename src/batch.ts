import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Bake static GLB transforms into one draw per material.
export function batchStatic(root: T.Object3D, shadows = false) {
  root.updateMatrixWorld(true)
  const groups = new Map<T.Material, T.BufferGeometry[]>()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return
    let geo=o.geometry.clone()
    if (geo.index) { const flat=geo.toNonIndexed(); geo.dispose(); geo=flat }
    for (const name of Object.keys(geo.attributes))
      if (!['position','normal','uv','color'].includes(name)) geo.deleteAttribute(name)
    if ((o.material as T.MeshStandardMaterial).vertexColors && !geo.getAttribute('color')) {
      const colors=new Float32Array(geo.getAttribute('position').count*3).fill(1)
      geo.setAttribute('color',new T.BufferAttribute(colors,3))
    }
    if (!geo.getAttribute('normal')) geo.computeVertexNormals()
    if (!geo.getAttribute('uv')) geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.getAttribute('position').count*2),2))
    geo.applyMatrix4(o.matrixWorld)
    const list=groups.get(o.material) ?? []
    list.push(geo); groups.set(o.material,list)
  })
  const result=new T.Group()
  for(const [material,geometries] of groups) {
    const merged=mergeGeometries(geometries,false)
    geometries.forEach(g=>g.dispose())
    if(!merged) continue
    const mesh=new T.Mesh(merged,material)
    mesh.castShadow=shadows;mesh.receiveShadow=true;result.add(mesh)
  }
  return result
}

