export function buildButtons(world, layers) {
  const bar = document.getElementById('layers');
  const syncs = [];
  world.onChange = () => syncs.forEach(sync => sync());
  for (const { id, label } of layers) {
    const button = document.createElement('button');
    const sync = () => button.setAttribute('aria-pressed', world.isEnabled(id));
    button.id = `layer-${id}`;
    button.textContent = label;
    button.onclick = e => { world.toggle(id); if (e.detail) button.blur(); };
    syncs.push(sync);
    sync();
    bar.append(button);
  }
}
