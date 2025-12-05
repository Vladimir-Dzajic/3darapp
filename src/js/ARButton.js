// ARButton.js
class ARButton {
  static createButton(
    renderer,
    sessionInit = {},
    positionClass = 'ar-fixed-right'
  ) {
    // -------------------------------------------------------
    // CREATE BUTTON
    // -------------------------------------------------------
    const button = document.createElement('sl-button');
    button.variant = 'default';
    button.size = 'medium';
    button.classList.add(positionClass, 'ar-button');
    button.innerHTML = `<sl-icon name="box"></sl-icon> View in AR`;
    button.disabled = true; // will be enabled if supported

    // Ensure container
    let container = document.querySelector('#ar-button-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'ar-button-container';
      document.body.appendChild(container);
    }

    container.appendChild(button);

    let currentSession = null;

    // -------------------------------------------------------
    // CREATE SHOELACE ALERT (TOP INFO MESSAGE)
    // -------------------------------------------------------
    function showAlert(message, variant = 'warning') {
      const alert = document.createElement('sl-alert');
      alert.variant = variant;
      alert.open = true;
      alert.closable = false;
      alert.style.margin = '12px';
      alert.style.position = 'fixed';
      alert.style.top = '5%';
      alert.style.left = '50%';
      alert.style.transform = 'translateX(-50%)';
      alert.style.zIndex = '9999';
      alert.innerHTML = `
        <sl-icon slot="icon" name="exclamation-triangle"></sl-icon>
        ${message}
      `;
      document.body.prepend(alert);
      return alert;
    }

    // -------------------------------------------------------
    // SESSION START
    // -------------------------------------------------------
    function setupARStart() {
      if (!sessionInit.domOverlay) {
        const overlay = document.createElement('div');
        overlay.style.display = 'none';
        document.body.appendChild(overlay);

        sessionInit.optionalFeatures = sessionInit.optionalFeatures || [];
        sessionInit.optionalFeatures.push('dom-overlay');
        sessionInit.domOverlay = { root: overlay };
      }

      button.disabled = false;

      button.addEventListener('click', () => {
        if (currentSession == null) {
          navigator.xr
            .requestSession('immersive-ar', sessionInit)
            .then(startSession)
            .catch((err) => {
              console.warn('Could not start AR', err);
              showAlert('AR could not start in this browser.', 'danger');
            });
        } else {
          currentSession.end();
        }
      });
    }

    async function startSession(session) {
      session.addEventListener('end', endSession);
      renderer.xr.setReferenceSpaceType('local');
      await renderer.xr.setSession(session);

      currentSession = session;

      if (sessionInit.domOverlay)
        sessionInit.domOverlay.root.style.display = '';
    }

    function endSession() {
      if (!currentSession) return;
      currentSession.removeEventListener('end', endSession);
      currentSession = null;

      if (sessionInit.domOverlay)
        sessionInit.domOverlay.root.style.display = 'none';
    }

    // -------------------------------------------------------
    // DISABLE STATES
    // -------------------------------------------------------
    function disableButton() {
      button.disabled = true;
    }

    function arNotSupported() {
      disableButton();

      if (!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        showAlert(
          'AR is not supported on desktop. Please try a mobile device.'
        );
      } else {
        showAlert(
          'Your browser does not support WebXR AR. Try Chrome or Safari.',
          'warning'
        );
      }
    }

    function arNotAllowed(exception) {
      console.warn('Exception during XR check:', exception);
      disableButton();
      showAlert('AR is blocked or not allowed on this device.', 'warning');
    }

    // -------------------------------------------------------
    // WEBXR SUPPORT CHECK
    // -------------------------------------------------------
    if ('xr' in navigator) {
      navigator.xr
        .isSessionSupported('immersive-ar')
        .then((supported) => (supported ? setupARStart() : arNotSupported()))
        .catch(arNotAllowed);
    } else {
      arNotSupported();
    }

    return button;
  }
}

export { ARButton };
