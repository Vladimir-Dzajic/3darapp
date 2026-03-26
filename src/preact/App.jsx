import { useEffect } from 'preact/hooks';
import assets from '../js/assets.js';

function setSelectedChairById(chairId) {
  const selectedChair = assets.find((chair) => chair.id === String(chairId));
  if (!selectedChair) {
    return false;
  }

  localStorage.setItem('selectedChair', JSON.stringify(selectedChair));
  return true;
}

export default function App() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const chairId = params.get('chairId');
    if (chairId) {
      setSelectedChairById(chairId);
    }

    const onMessage = (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'SET_CHAIR' && data.payload?.chairId) {
        const changed = setSelectedChairById(data.payload.chairId);
        if (changed) {
          window.location.reload();
        }
      }
    };

    window.addEventListener('message', onMessage);

    Promise.all([import('../js/main.js'), import('../js/script.js')])
      .then(() => {
        if (window.parent !== window) {
          window.parent.postMessage({ type: 'ARAPP_READY' }, '*');
        }
      })
      .catch((error) => {
        console.error('Failed to boot legacy modules in Preact entry', error);
      });

    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, []);

  return (
    <>
      <main id='main'>
        <div id='sidebar'>
          <sl-dropdown
            placement='right-start'
            distance='4'
            style='font-size: 32px'
            id='animation-menu'
          >
            <sl-icon-button
              name='play-circle'
              slot='trigger'
              label='Animation'
            ></sl-icon-button>
            <sl-menu>
              <sl-menu-item id='front-animation'>Front</sl-menu-item>
              <sl-menu-item id='back-animation'>Back</sl-menu-item>
            </sl-menu>
          </sl-dropdown>
        </div>

        <div id='canvas-container'>
          <canvas id='canvas'></canvas>
        </div>
      </main>

      <div class='glide-cont'>
        <div class='glide'>
          <div class='glide__track' data-glide-el='track'>
            <ul class='glide__slides'>
              <li
                class='glide__slide model'
                id='load-chair-1'
                data-chair-id='10'
              >
                <img width='100px' src='/textures/ovini3.png' />
              </li>
              <li
                class='glide__slide model'
                id='load-chair-2'
                data-chair-id='11'
              >
                <img width='100px' src='/textures/tamarack.png' />
              </li>
              <li class='glide__slide model' id='sofa' data-chair-id='12'>
                <img width='100px' src='/textures/sofa.png' />
              </li>
            </ul>
          </div>

          <div class='controls' data-glide-el='controls'>
            <button class='glide__arrow glide__arrow--left' data-glide-dir='<'>
              ‹
            </button>
            <button class='glide__arrow glide__arrow--right' data-glide-dir='>'>
              ›
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
