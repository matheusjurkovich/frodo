const page = document.documentElement;
const stage = document.querySelector('#stage');
const original = stage.innerHTML;

page.classList.add('js');
try {
    await import('./stage.js');
    page.dataset.ready = 'true';
} catch (error) {
    stage.innerHTML = original;
    page.classList.remove('js');
    throw error;
}
