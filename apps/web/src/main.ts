import './style.css';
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

window.addEventListener('hashchange', showTool);
showTool();
