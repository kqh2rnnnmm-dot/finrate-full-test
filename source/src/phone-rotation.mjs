const scrollAreas = '[data-section-scroll],.np-body,.fr-list,.fr-section-form,.fr-review-body,'+
  '.fr-operation-list,.fr-payment-actions-list,.fr-menu-list,.fr-calendar,.fu-help-body,.fu-sheet-inner';
const textField = 'textarea,input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit]),[contenteditable=true]';
const stableFor = 90;
const returnLimit = 480;
const standaloneStableFor = 150;
const standaloneReturnLimit = 650;

export function bindPhoneRotation(root, layout) {
  const html = document.documentElement;
  const notice = document.querySelector('#fr-orientation-notice');
  const phone = matchMedia('(pointer:coarse) and (max-width:550px), (pointer:coarse) and (max-height:550px)');
  const viewport = window.visualViewport;
  const standalone = root.classList.contains('fr-ios-standalone');
  const probe = standalone ? document.createElement('div') : null;
  if (probe) {
    html.dataset.frStandalone = '';
    probe.className = 'fr-viewport-probe';
    probe.setAttribute('aria-hidden','true');
    document.body.append(probe);
  }
  let portraitWidth = 0;
  let portrait = null;
  let pinned = false;
  let savedScroll = new Map();
  let turn = null;
  let frame = 0;
  let layoutRequested = false;

  function physicalLandscape() {
    // iPhone exposes the physical angle before the keyboard and viewport finish moving.
    return typeof navigator.standalone === 'boolean' && typeof window.orientation === 'number'
      ? Math.abs(window.orientation) === 90 : null;
  }

  function landscape() {
    const wide = window.innerWidth > window.innerHeight;
    const physical = physicalLandscape();
    if (physical !== null) {
      // Also cover the case where iOS reports new bounds before updating the angle.
      return physical || (!turn && wide && portraitWidth > 0 && html.clientWidth > portraitWidth+2);
    }
    const typing = document.activeElement?.matches(textField);
    return wide && !(typing && html.clientWidth === portraitWidth);
  }

  function remember(element) {
    if (element.scrollTop || element.scrollLeft) {
      savedScroll.set(element, [Math.max(0, element.scrollTop), element.scrollLeft]);
    } else {
      savedScroll.delete(element);
    }
  }

  function snapshot() {
    savedScroll = new Map([...savedScroll].filter(([element]) => element.isConnected));
    document.querySelectorAll(scrollAreas).forEach(remember);
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function resetPageOffset() {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  }

  function standaloneBounds() {
    const style = getComputedStyle(probe);
    return {
      width: html.clientWidth,
      height: probe.offsetHeight,
      top: parseFloat(style.paddingTop),
      bottom: parseFloat(style.paddingBottom)
    };
  }

  function matchesPortrait(bounds) {
    return bounds.height > bounds.width && (!portrait ||
      (widthRestored(bounds) && Math.abs(bounds.height - portrait.height) <= 2 &&
       Math.abs(bounds.top - portrait.top) <= 2 && Math.abs(bounds.bottom - portrait.bottom) <= 2));
  }

  function widthRestored(bounds) {
    return portrait && Math.abs(bounds.width - portrait.width) <= 2;
  }

  function pinPortrait() {
    if (!portrait) return;
    html.style.setProperty('--fr-pinned-width', portrait.width+'px');
    html.style.setProperty('--fr-pinned-height', portrait.height+'px');
    html.style.setProperty('--fr-pinned-top', portrait.top+'px');
    html.style.setProperty('--fr-pinned-bottom', portrait.bottom+'px');
    pinned = true;
  }

  function releasePortrait() {
    if (!pinned) return;
    html.style.removeProperty('--fr-pinned-width');
    html.style.removeProperty('--fr-pinned-height');
    html.style.removeProperty('--fr-pinned-top');
    html.style.removeProperty('--fr-pinned-bottom');
    pinned = false;
  }

  function settlePinnedViewport(schedule) {
    const bounds = standaloneBounds();
    if (!matchesPortrait(bounds)) return;
    releasePortrait();
    portrait = bounds;
    layoutRequested = true;
    if (schedule) requestFrame();
  }

  function sync(schedule = true) {
    if (phone.matches && landscape()) {
      if (!turn) {
        // A resize can clamp the scroll offsets before JS receives its first notification.
        if (html.clientWidth === portraitWidth) snapshot();
        const focused = document.activeElement;
        turn = {focus: focused?.matches(textField) ? null : focused, returningAt: null};
        html.dataset.frRotating = '';
        pinPortrait();
        notice.hidden = false;
        if (focused?.matches(textField)) focused.blur();
        root.inert = true;
      }
      turn.returningAt = null;
      return;
    }
    if (turn && turn.returningAt === null) {
      turn.returningAt = performance.now();
      turn.lastChange = turn.returningAt;
      turn.geometry = '';
    }
    if (turn) {
      if (schedule) requestFrame();
    } else if (phone.matches) {
      portraitWidth = pinned ? portrait.width : html.clientWidth;
      if (standalone && !document.activeElement?.matches(textField)) {
        if (pinned) {
          settlePinnedViewport(schedule);
        } else {
          const bounds = standaloneBounds();
          if (bounds.height > bounds.width &&
              (!portrait || bounds.width !== portrait.width || bounds.height >= portrait.height-32)) portrait = bounds;
        }
      }
    }
  }

  function update(now) {
    frame = 0;
    sync(false);
    if (!turn) {
      if (layoutRequested) layout();
      layoutRequested = false;
      return;
    }
    if (turn.returningAt === null) return;

    if (!standalone) resetPageOffset();
    // The visual viewport can still report keyboard offsets in an installed iOS app.
    const bounds = standalone ? standaloneBounds() : null;
    const geometry = (bounds ? Object.values(bounds) : [
      html.clientWidth, html.clientHeight, viewport?.width, viewport?.height,
      viewport?.offsetTop, viewport?.offsetLeft
    ]).map(value => Math.round(value || 0)).join('/');
    if (geometry !== turn.geometry) {
      turn.geometry = geometry;
      turn.lastChange = now;
    }
    const portraitBounds = bounds ? matchesPortrait(bounds) :
      window.innerWidth <= window.innerHeight || (portraitWidth > 0 && html.clientWidth === portraitWidth);
    const limit = bounds ? standaloneReturnLimit : returnLimit;
    const quietPeriod = bounds ? standaloneStableFor : stableFor;
    // The previous portrait frame is already usable as soon as iOS restores its width.
    // Keep it on screen while the new height and insets catch up.
    const canShowPinnedFrame = pinned && bounds && widthRestored(bounds);
    if (!canShowPinnedFrame && now - turn.returningAt < limit &&
        (!portraitBounds || now - turn.lastChange < quietPeriod)) {
      requestFrame();
      return;
    }
    if (bounds && portraitBounds) {
      releasePortrait();
      portrait = bounds;
    }

    // Reflow and restore the exact screen under the opaque notice, then reveal it in one frame.
    layoutRequested = false;
    resetPageOffset();
    root.inert = false;
    layout(true);
    for (const [element, [top, left]] of savedScroll) {
      if (element.isConnected) {
        element.scrollTop = top;
        element.scrollLeft = left;
      }
    }
    const focus = turn.focus;
    turn = null;
    portraitWidth = pinned ? portrait.width : html.clientWidth;
    notice.hidden = true;
    delete html.dataset.frRotating;
    if (focus?.isConnected && focus !== document.activeElement) focus.focus({preventScroll:true});
    resetPageOffset();
    snapshot();
  }

  window.addEventListener('scroll', event => {
    const element = event.target;
    if (!turn && phone.matches && !landscape() && html.clientWidth === portraitWidth &&
        element instanceof Element && (root.contains(element) || element.closest('dialog'))) {
      remember(element);
    }
  }, {capture:true, passive:true});
  phone.addEventListener('change', sync);
  window.screen.orientation?.addEventListener?.('change', sync);
  window.addEventListener('orientationchange', sync);
  window.addEventListener('resize', () => {
    sync();
    if (!turn) {
      layoutRequested = true;
      requestFrame();
    }
  });
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', sync);
  viewport?.addEventListener('resize', () => {if (turn) sync();});
  if (probe) new ResizeObserver(() => {if (!turn) sync();}).observe(probe);
  sync();
  return {
    rendered() {
      sync();
      if (!turn && phone.matches) snapshot();
    }
  };
}
