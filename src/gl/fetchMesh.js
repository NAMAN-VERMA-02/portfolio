// Meshes exported from Blender, stored gzipped.
export async function fetchMesh(name) {
  const r = await fetch(`/3d/${name}.mesh`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

const frame = () => new Promise((r) => { requestAnimationFrame(r); });

// Compile off the main thread, then draw one object per frame so no single frame pays for every upload.
export async function warmUp(renderer, scene, camera, objects) {
  await renderer.compileAsync(scene, camera);
  objects.forEach((o) => { o.visible = false; });
  for (const o of objects) {
    o.visible = true;
    renderer.render(scene, camera);
    o.visible = false;
    await frame();
  }
  objects.forEach((o) => { o.visible = true; });
}
