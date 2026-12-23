import './style.css';
import { applyLang, setLang, t, type Lang } from './i18n';
import './image';
import './pdf';

function showTool(): void {
  const tool = location.hash === '#pdf' ? 'pdf' : 'image';
  document.getElementById('tool-image')!.hidden = tool !== 'image';
  document.getElementById('tool-pdf')!.hidden = tool !== 'pdf';
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.tools a')) {
    if (a.dataset.tool === tool) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

// Quick-pick size chips and the "N means about N KB" hint under each size input.
function wireSizeHelpers(): void {
  for (const chips of document.querySelectorAll<HTMLElement>('.chips')) {
    const input = document.getElementById(chips.dataset.for!) as HTMLInputElement;
    const hint = document.querySelector<HTMLElement>(`.hint[data-for="${input.id}"]`)!;
    const sync = () => {
      const kb = Number(input.value);
      hint.textContent = kb > 0 ? t('hint.size', { kb }) : t('hint.empty');
      for (const chip of chips.querySelectorAll<HTMLButtonElement>('.chip')) {
        chip.classList.toggle('active', Number(chip.dataset.kb) === kb);
      }
    };
    chips.addEventListener('click', (e) => {
      const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.chip');
      if (!chip) return;
      input.value = chip.dataset.kb!;
      sync();
    });
    input.addEventListener('input', sync);
    document.addEventListener('langchange', sync);
    sync();
  }
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('.lang button')) {
  btn.addEventListener('click', () => setLang(btn.dataset.lang as Lang));
}

applyLang();
window.addEventListener('hashchange', showTool);
showTool();
wireSizeHelpers();
