/* طبقة العالم الأبيض: أرضية وفراغ، من أول يوم بالمشروع */
export function buildWhite({ THREE, group, material, CONFIG, world }) {
  world.setEnvironment(CONFIG.worlds.white);
  const side = Math.sqrt(CONFIG.ground.area);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(side, side), material());
  mesh.rotation.x = -Math.PI / 2;          // الأرضية تُنشأ واقفة، فننومها
  mesh.receiveShadow = true;
  group.add(mesh);
  return { solids: [mesh] };
}
