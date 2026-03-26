(function (global) {
  var MESSAGE_TYPES = {
    READY: 'ARAPP_READY',
    RESIZE: 'ARAPP_RESIZE',
    SET_CHAIR: 'SET_CHAIR',
  };

  function createArappEmbed(options) {
    if (!options || !options.target) {
      throw new Error('target is required');
    }

    var target =
      typeof options.target === 'string'
        ? document.querySelector(options.target)
        : options.target;

    if (!target) {
      throw new Error('target element not found');
    }

    var baseUrl = options.baseUrl || window.location.origin;
    var chairId = options.chairId || '';
    var src = new URL('/preact.html', baseUrl);
    var iframeOrigin = src.origin;
    var parentOrigin = options.parentOrigin || window.location.origin;
    var autoResize = options.autoResize !== false;
    src.searchParams.set('parentOrigin', parentOrigin);
    if (chairId) {
      src.searchParams.set('chairId', String(chairId));
    }

    var iframe = document.createElement('iframe');
    iframe.src = src.toString();
    iframe.title = options.title || '3DAR Embed';
    iframe.style.width = options.width || '100%';
    iframe.style.height = options.height || '760px';
    iframe.style.border = options.border || '0';
    iframe.setAttribute('loading', options.loading || 'lazy');
    iframe.setAttribute(
      'allow',
      options.allow || 'camera; xr-spatial-tracking; fullscreen',
    );

    target.innerHTML = '';
    target.appendChild(iframe);

    function onMessage(event) {
      if (event.source !== iframe.contentWindow) return;
      if (event.origin !== iframeOrigin) return;

      var data = event.data;
      if (!data || typeof data !== 'object') return;

      if (
        data.type === MESSAGE_TYPES.READY &&
        typeof options.onReady === 'function'
      ) {
        options.onReady();
      }

      if (data.type === MESSAGE_TYPES.RESIZE && autoResize) {
        var nextHeight = data.payload && Number(data.payload.height);
        if (!Number.isNaN(nextHeight) && nextHeight > 0) {
          iframe.style.height = nextHeight + 'px';
        }
      }

      if (typeof options.onMessage === 'function') {
        options.onMessage(data, event);
      }
    }

    window.addEventListener('message', onMessage);

    return {
      iframe: iframe,
      setChair: function setChair(nextChairId) {
        if (!iframe.contentWindow) return;
        iframe.contentWindow.postMessage(
          {
            type: MESSAGE_TYPES.SET_CHAIR,
            payload: { chairId: String(nextChairId) },
          },
          iframeOrigin,
        );
      },
      destroy: function destroy() {
        window.removeEventListener('message', onMessage);
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      },
    };
  }

  global.createArappEmbed = createArappEmbed;
  global.createArapEmbed = createArappEmbed;
})(window);
