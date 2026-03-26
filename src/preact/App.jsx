import { useEffect, useMemo, useState } from 'preact/hooks';
import assets from '../js/assets.js';
import {
  animatePartRuntime,
  setChairRuntime,
  setPartColorRuntime,
} from './runtimeBridge.js';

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
  const activeChair = useMemo(
    () => assets.find((chair) => String(chair.id) === String(activeChairId)) || assets[0],
    [activeChairId]
  );

  function handleChairChange(chairId) {
    const changed = setSelectedChairById(chairId);
    if (!changed) return;

    setActiveChairId(String(chairId));
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('chairId', String(chairId));
    window.history.replaceState({}, '', nextUrl.toString());

    setChairRuntime(chairId);
  }

  function handleAnimatePart(partId) {
    animatePartRuntime(partId);
  }

  function handleColorChange(partId, color) {
    setPartColorRuntime(partId, color);
  }

  useEffect(() => {
    const chairId = params.get('chairId');
    if (chairId) {
      setSelectedChairById(chairId);
      setActiveChairId(String(chairId));
    }

    import('../js/main.js')
      .then(() => undefined)
      .catch((error) => {
        console.error('Failed to boot legacy modules in Preact entry', error);
      });
  }, [params]);

  return (
    <>
      <main id='main'>
        <div id='sidebar'>
          <div class='preact-controls'>
            <div class='preact-actions'>
              <button
                type='button'
                class='preact-action-btn'
                onClick={() => handleAnimatePart('fabric')}
              >
                Front
              </button>
              <button
                type='button'
                class='preact-action-btn'
                onClick={() => handleAnimatePart('legs')}
              >
                Back
              </button>
            </div>

            <div class='preact-parts'>
              {activeChair.parts.map((part) => (
                <div class='preact-part' key={part.id}>
                  <p class='preact-part-label'>{part.label || part.id}</p>
                  <div class='preact-swatches'>
                    {activeChair.colors.map((color) => (
                      <button
                        type='button'
                        key={`${part.id}-${color.color}`}
                        class='preact-swatch'
                        title={`${part.label || part.id}: ${color.name}`}
                        style={{ background: color.color }}
                        onClick={() => handleColorChange(part.id, color.color)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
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
