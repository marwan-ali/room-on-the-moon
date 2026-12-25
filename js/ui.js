export function buildButtons(world, layers) {
  const bar = Object.assign(document.createElement('div'), { id: 'layers' });
  document.body.append(bar);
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

// شاشة البداية: المتصفح ما يسمح بملء الشاشة إلا من لمسة، وبيها المصادر الي تشترطها رخص الصور
export function openStart(restart) {
  const start = document.getElementById('start'), touch = matchMedia('(pointer: coarse)').matches;
  const fill = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  };
  document.getElementById('how').innerHTML = (touch
    ? ['يسار الشاشة للمشي، ويمينها للنظر', 'المس الباب أو الخزانة حتى تنفتح', 'داخل المصعد، المس لوحة الأزرار', 'لمستين ورا بعض للقفز']
    : ['WASD للمشي، والماوس للنظر، وShift للركض', 'انقر الباب أو الخزانة، أو اضغط E', 'Space للقفز، والعجلة للزوم']).map(line => `<li>${line}</li>`).join('');
  const again = document.getElementById('again');
  again.hidden = !restart;
  again.onclick = restart || null;
  start.hidden = false;
  document.getElementById('go').onclick = () => {
    start.hidden = true;
    fill();
    if (touch) addEventListener('pointerup', fill); // إذا طلع من ملء الشاشة، أول لمسة ترجعه
  };
}
