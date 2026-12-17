import * as T from 'three'
import { blockers, game } from './model'
import { doors } from './layout'

// Sweep a sphere by casting its centre against expanded obstacle bounds.
// Shorten immediately at obstructions. Only damp the unobstructed recovery.
export function cameraRig() {
  const ray = new T.Ray(),
    box = new T.Box3(),
    hit = new T.Vector3(),
    focus = new T.Vector3(),
    eye = new T.Vector3(),
    desired = new T.Vector3(),
    target = new T.Vector3(),
    smoothTarget = new T.Vector3()
  let initialized = false
  return (
    cam: T.PerspectiveCamera,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    dt: number,
    reduced: boolean,
    first: boolean,
    smoothing: number,
    sleeping = false,
  ) => {
    const a = reduced || !initialized || !smoothing ? 1 : 1 - Math.exp(-dt * Math.max(12,smoothing))
    focus.set(x, Math.min(y + (sleeping ? 0.28 : 1.35), 3.27), z)
    cam.rotation.set(-pitch, yaw, 0, 'YXZ')
    const reach = sleeping ? 2.46 : Math.abs(x) < 2.5 ? 2.08 : 2.48
    desired
      .set(game.p.held ? 0.44 : 0.38, 0.025, 1)
      .applyQuaternion(cam.quaternion)
      .multiplyScalar(reach)
      .add(focus)
    target
      .set(0, 0, sleeping ? -2.7 : -4)
      .applyQuaternion(cam.quaternion)
      .add(desired)
    if (game.front && !first && !sleeping) {
      desired.set(0.36, 0.13, -2.5).applyQuaternion(cam.quaternion).add(focus)
      target.copy(focus).y -= .12
    }
    if (sleeping) {
      desired.set(-7.2, 2.05, 9.0)
      target.set(-9.4, 1.02, 11.6)
    }
    if (eye.distanceToSquared(focus) > 15 || first) initialized = false
    smoothTarget.lerp(target, initialized ? a : 1)
    eye.lerp(desired, initialized ? a : 1)
    initialized = !first
    if (first) {
      cam.position.copy(focus)
      eye.copy(desired)
      return false
    }
    cam.lookAt(smoothTarget)
    ray.origin.copy(focus)
    ray.direction.subVectors(eye, focus)
    let distance = ray.direction.length()
    ray.direction.normalize()
    const clip = (
      cx: number,
      cy: number,
      cz: number,
      w: number,
      h: number,
      d: number,
      pad = 0.165,
    ) => {
      box.min.set(cx - w / 2 - pad, cy - h / 2 - pad, cz - d / 2 - pad)
      box.max.set(cx + w / 2 + pad, cy + h / 2 + pad, cz + d / 2 + pad)
      if (box.containsPoint(focus)) {
        distance = 0
        return
      }
      if (ray.intersectBox(box, hit))
        distance = Math.min(distance, focus.distanceTo(hit))
    }
    for (const b of blockers())
      clip(
        b.x,
        b.h / 2,
        b.z,
        b.w,
        b.h,
        b.d,
        b.kind === 'wall' || b.kind === 'window' ? 0.215 : 0.145,
      )
    for (const d of doors)
      clip(d.x, 3.25, d.z, d.side ? 0.56 : 2.8, 1.15, d.side ? 2.8 : 0.56)
    clip(-7, 2.19, 5.267, 4.98, 1.54, 0.118)
    
    
    clip(5.96, 1.152, 7.3, 0.42, 0.6, 0.42)
    clip(-8.8, 1, 6.06, .48,.22,.62)
    clip(-10.42, 1.26, 5.64, 1.04,.67,.1)
    clip(-4.25, 1.13, 13.55, 1,.56,.34)
    clip(8.5, 1.46, 12.38, 3.94, 0.55, 0.52)
    for (const [tx, tz, width] of [
      [-7, -4.59, 4],
      [5.7, -14.44, 3],
      [0, -21.94, 4.8],
    ])
      clip(tx, 1.57, tz, width, 0.88, 0.1)
    clip(-2.73, 1.61, 7.72, 0.04, 0.46, 0.72)
    clip(0, -0.5, 0, 40, 1, 55)
    clip(0, 4, 0, 40, 1.46, 55)
    cam.position.copy(focus).addScaledVector(ray.direction, distance)
    if (distance < eye.distanceTo(focus)) eye.copy(cam.position)
    return distance > 0.78
  }
}






