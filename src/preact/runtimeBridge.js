export function setChairRuntime(chairId) {
  window.dispatchEvent(
    new CustomEvent('arapp:set-chair', {
      detail: { chairId: String(chairId) },
    })
  );
}

export function animatePartRuntime(partId) {
  window.dispatchEvent(
    new CustomEvent('arapp:animate-part', {
      detail: { partId: String(partId) },
    })
  );
}

export function setPartColorRuntime(partId, color) {
  window.dispatchEvent(
    new CustomEvent('arapp:set-part-color', {
      detail: { partId: String(partId), color: String(color) },
    })
  );
}
