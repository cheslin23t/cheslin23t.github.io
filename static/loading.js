// Reserve the dimensions supplied by the HTML. Never wait for window.load,
// a timeout or an offscreen asset to reveal a page.
(() => {
  for (const image of document.querySelectorAll('main img[src]')) {
    if (image.complete) continue;
    image.dataset.loadingImage = '';
    const done = () => {
      delete image.dataset.loadingImage;
      image.removeEventListener('error', done);
      image.removeEventListener('load', done);
    };
    image.addEventListener('load', done);
    image.addEventListener('error', done);
  }
})();
