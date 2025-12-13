import Glide from '@glidejs/glide';
import './shoelace.js';
import assets from './assets.js';
import { setBasePath } from '@shoelace-style/shoelace/dist/utilities/base-path.js';

setBasePath('/shoelace');
const modelElements = document.querySelectorAll('.model');

if (modelElements.length) {
  modelElements.forEach((model) => {
    model.addEventListener('click', function () {
      const chairId = this.dataset.chairId;
      const selectedChair = assets.find(
        (chair) => chair.id === chairId.toString()
      );

      if (selectedChair) {
        localStorage.setItem('selectedChair', JSON.stringify(selectedChair));
        window.location.href = 'index.html';
      } else {
        console.error('Chair not found in assets');
      }
    });
  });
}

const glide = new Glide('.glide', {
  type: 'carousel',
  startAt: 0,
  perView: window.matchMedia('(max-width: 768px)').matches ? 1 : 3,
  focusAt: 'center',
  gap: 16,
  hoverpause: true,
});

glide.mount();
