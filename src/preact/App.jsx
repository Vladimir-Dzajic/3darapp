import { useEffect, useMemo, useState } from 'preact/hooks';
import assets from '../js/assets.js';

const MESSAGE_TYPES = {
  READY: 'ARAPP_READY',
  RESIZE: 'ARAPP_RESIZE',
  SET_CHAIR: 'SET_CHAIR',
};

function setSelectedChairById(chairId) {
  const selectedChair = assets.find((chair) => chair.id === String(chairId));
  if (!selectedChair) {
    return false;
  }

  localStorage.setItem('selectedChair', JSON.stringify(selectedChair));
  return true;
}

export default function App() {
  const [activeChairId, setActiveChairId] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('selectedChair'));
      return stored?.id || assets[0]?.id || '10';
    } catch {
      return assets[0]?.id || '10';
    }
  });

  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const parentOrigin = useMemo(() => {
    const value = params.get('parentOrigin');
    return value && /^https?:\/\//.test(value) ? value : null;
  }, [params]);

  function postToParent(message) {
    if (window.parent === window) return;
    window.parent.postMessage(message, parentOrigin || '*');
  }

  function handleChairChange(chairId) {
    const changed = setSelectedChairById(chairId);
    if (!changed) return;

    setActiveChairId(String(chairId));
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('chairId', String(chairId));
    window.history.replaceState({}, '', nextUrl.toString());

    window.dispatchEvent(
      new CustomEvent('arapp:set-chair', {
        detail: { chairId: String(chairId) },
      })
    );
  }

  useEffect(() => {
    const chairId = params.get('chairId');
    if (chairId) {
      setSelectedChairById(chairId);
      setActiveChairId(String(chairId));
    }

    const onMessage = (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (parentOrigin && event.origin !== parentOrigin) return;

      if (data.type === MESSAGE_TYPES.SET_CHAIR && data.payload?.chairId) {
        handleChairChange(data.payload.chairId);
      }
    };

    window.addEventListener('message', onMessage);

    import('../js/main.js')
      .then(() => {
        postToParent({
          type: MESSAGE_TYPES.READY,
          payload: { chairId: activeChairId },
        });
      })
      .catch((error) => {
        console.error('Failed to boot legacy modules in Preact entry', error);
      });

    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, [params, parentOrigin]);

  useEffect(() => {
    if (window.parent === window) return;

    const sendHeight = () => {
      const height =
        document.documentElement.scrollHeight ||
        document.body.scrollHeight ||
        0;
      postToParent({
        type: MESSAGE_TYPES.RESIZE,
        payload: { height },
      });
    };

    sendHeight();
    window.addEventListener('resize', sendHeight);

    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(sendHeight);
      observer.observe(document.body);
    }

    return () => {
      window.removeEventListener('resize', sendHeight);
      if (observer) observer.disconnect();
    };
  }, [activeChairId, parentOrigin]);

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
          <div class='glide__track'>
            <ul class='glide__slides'>
              {assets.map((chair) => (
                <li class='glide__slide' key={chair.id}>
                  <button
                    type='button'
                    class='model'
                    data-chair-id={chair.id}
                    aria-pressed={String(activeChairId) === String(chair.id)}
                    onClick={() => handleChairChange(chair.id)}
                  >
                    <img
                      width='100px'
                      src={chair.pathFabric}
                      alt={chair.name}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
