const stages = [
  {title:'Source inspection', output:'[OK] Source collection found\n     ~/.agents/skills\n\nReading SKILL.md files in real folders.\nExisting nested links are not traversed.'},
  {title:'Preview: no changes made', output:'[PLAN] Create main link\n\n~/.claude/skills\n  → ~/.agents/skills\n\nWindows: junction · macOS / Linux: symlink'},
  {title:'Metadata marker check', output:'[OK] frontend: frontmatter markers found\n[OK] python: frontmatter markers found\n[OK] .system/review: markers found\n\nNot a YAML parser or compatibility test.'},
  {title:'Optional: --expose-nested', output:'[PLAN] Expose nested skill\n\n~/.agents/skills/review\n  → ~/.agents/skills/.system/review\n\nThis alias would be created in the source.'}
];
let stage = 0;
const steps = [...document.querySelectorAll('[data-stage]')];
function showStage(index) {
  stage = index;
  steps.forEach((button, i) => { button.classList.toggle('active', i === index); button.setAttribute('aria-pressed', String(i === index)); });
  document.querySelector('#demo-output').textContent = stages[index].output;
  document.querySelector('#demo-caption').textContent = stages[index].title;
  document.querySelector('#next-stage').textContent = index === 3 ? 'Restart preview' : 'Next stage';
}
steps.forEach(button => button.addEventListener('click', () => showStage(Number(button.dataset.stage))));
document.querySelector('#next-stage').addEventListener('click', () => showStage((stage + 1) % stages.length));
showStage(0);
let platform = 'windows';
const platformButtons = [...document.querySelectorAll('[data-platform]')];
function updateCommand() {
  const executable = platform === 'windows' ? 'py -3' : 'python3';
  const flags = `${document.querySelector('#dry-run').checked ? ' --dry-run' : ''}${document.querySelector('#nested').checked ? ' --expose-nested' : ''}`;
  document.querySelector('#command').textContent = `${executable} sync_and_verify_skills.py${flags}`;
  document.querySelector('#custom-command').textContent = `${executable} sync_and_verify_skills.py --source "${platform === 'windows' ? 'C:\\path\\to\\skills' : '/path/to/skills'}"${flags}`;
  document.querySelector('#copy-status').textContent = '';
}
platformButtons.forEach(button => button.addEventListener('click', () => {
  platform = button.dataset.platform;
  platformButtons.forEach(item => { item.classList.toggle('selected', item === button); item.setAttribute('aria-pressed', String(item === button)); });
  updateCommand();
}));
document.querySelectorAll('input[type="checkbox"]').forEach(input => input.addEventListener('change', updateCommand));
document.querySelector('#copy-command').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(document.querySelector('#command').textContent); document.querySelector('#copy-status').textContent = 'Command copied. Paste it into your terminal.'; }
  catch { document.querySelector('#copy-status').textContent = 'Copy unavailable here. Select and copy the command above.'; }
});
function updateProgress() { const height = document.documentElement.scrollHeight - innerHeight; document.querySelector('.reading-progress').style.width = `${height > 0 ? scrollY / height * 100 : 0}%`; }
addEventListener('scroll', updateProgress, {passive:true});
addEventListener('resize', updateProgress);
updateProgress();


const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const motionToggle = document.createElement('button');
motionToggle.type = 'button';
motionToggle.className = 'motion-toggle';
document.body.append(motionToggle);
function setMotion(paused) {
  document.documentElement.dataset.motion = paused ? 'paused' : 'active';
  if (paused) document.querySelectorAll('#demo-output, #command').forEach(element => element.getAnimations().forEach(animation => animation.cancel()));
  motionToggle.textContent = paused ? 'Play effects' : 'Pause effects';
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionToggle.setAttribute('aria-label', paused ? 'Play decorative effects' : 'Pause decorative effects');
}
setMotion(motionPreference.matches);
motionToggle.addEventListener('click', () => setMotion(document.documentElement.dataset.motion !== 'paused'));
motionPreference.addEventListener('change', event => setMotion(event.matches));
function effectsAllowed() { return !motionPreference.matches && document.documentElement.dataset.motion !== 'paused'; }
document.querySelectorAll('.button').forEach(button => button.addEventListener('click', event => {
  if (!effectsAllowed()) return;
  const bounds = button.getBoundingClientRect();
  const size = Math.max(bounds.width, bounds.height);
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.setAttribute('aria-hidden', 'true');
  Object.assign(ripple.style, {width:`${size}px`,height:`${size}px`,left:`${(event.detail ? event.clientX - bounds.left : bounds.width / 2) - size / 2}px`,top:`${(event.detail ? event.clientY - bounds.top : bounds.height / 2) - size / 2}px`});
  button.append(ripple);
  setTimeout(() => ripple.remove(), 750);
}));
document.querySelectorAll('.step, .segments button').forEach(button => button.addEventListener('click', () => {
  if (!effectsAllowed()) return;
  const target = button.classList.contains('step') ? document.querySelector('#demo-output') : document.querySelector('#command');
  target.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'});
}));
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.bridge,.command-panel').forEach(panel => {
    panel.addEventListener('pointermove', event => {
      if (!effectsAllowed()) return;
      const box = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', `${(event.clientX - box.left) / box.width * 100}%`);
      panel.style.setProperty('--my', `${(event.clientY - box.top) / box.height * 100}%`);
    });
    panel.addEventListener('pointerleave', () => { panel.style.removeProperty('--mx'); panel.style.removeProperty('--my'); });
  });
}

