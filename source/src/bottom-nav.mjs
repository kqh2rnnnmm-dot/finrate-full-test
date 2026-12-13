export function bindBottomNav(nav, activate, openPlanSettings) {
  if (!nav) return;

  const screen = nav.parentElement;
  const drawer = screen.querySelector('.fr-plan-drawer');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = [...nav.querySelectorAll('button')];
  const current = nav.querySelector('[aria-current=page]');
  const highlight = nav.querySelector('.fr-tab-highlight');
  const plan = nav.querySelector('[data-action=tab-plan]');
  let gesture;
  let suppressClick = false;

  function cancelHold() {
    clearTimeout(gesture?.hold);
    plan.removeAttribute('data-tab-holding');
  }

  function paint(x) {
    const {rail, tabs} = gesture;
    const first = tabs[0];
    const last = tabs.at(-1);
    const center = Math.min(last.center, Math.max(first.center, x));
    const nearest = tabs.reduce((best, tab) =>
      Math.abs(tab.center - center) < Math.abs(best.center - center) ? tab : best);

    highlight.style.width = nearest.box.width + 'px';
    highlight.style.height = nearest.box.height + 'px';
    highlight.style.left = center - rail.left - nearest.box.width / 2 + 'px';
    highlight.style.top = nearest.box.top - rail.top + 'px';
    if (gesture.target !== nearest.button) {
      gesture.target?.removeAttribute('data-drag-target');
      gesture.target = nearest.button;
      nearest.button.setAttribute('data-drag-target', '');
    }
    return center;
  }

  screen.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const rail = nav.getBoundingClientRect();
    const {clientX:x, clientY:y} = event;
    if (!nav.contains(event.target) &&
        (!drawer?.contains(event.target) || x < rail.left || x > rail.right || y < rail.top || y > rail.bottom)) return;
    const tabs = buttons.map(button => {
      const box = button.getBoundingClientRect();
      return {button, box, center: box.left + box.width / 2};
    });
    gesture = {
      id: event.pointerId,
      x,
      y,
      rail,
      tabs,
      from: tabs.find(tab => tab.button === current)
    };
    if (plan.contains(event.target)) {
      plan.setAttribute('data-tab-holding', '');
      gesture.hold = setTimeout(() => {
        finish(event, false);
        suppressClick = true;
        if (plan.isConnected) openPlanSettings(plan);
      }, 500);
    }
    if (current.contains(event.target)) {
      paint(gesture.from.center);
      nav.setAttribute('data-tab-drag', '');
    }
  });

  screen.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    if (!gesture.moving) {
      const horizontal = Math.abs(event.clientX - gesture.x);
      const vertical = Math.abs(event.clientY - gesture.y);
      if (Math.max(horizontal, vertical) < 6) return;
      cancelHold();
      if (vertical > horizontal) {
        finish(event, false);
        return;
      }
      gesture.moving = true;
      nav.setPointerCapture(event.pointerId);
      const center = paint(event.clientX);
      nav.setAttribute('data-tab-drag', '');
      const offset = gesture.from.center - center;
      if (!reducedMotion.matches && offset !== 0) {
        gesture.arrival = highlight.animate(
          [{transform: `translateX(${offset}px) scale(1.08)`}, {transform: 'translateX(0) scale(1.08)'}],
          {duration: 145, easing: 'cubic-bezier(.2,.75,.25,1)'}
        );
      }
      return;
    }
    paint(event.clientX);
  });

  function finish(event, commit) {
    if (gesture?.id !== event.pointerId) return;
    const {rail, moving} = gesture;
    const inRange = event.clientY >= rail.top - 24 && event.clientY <= rail.bottom + 24;
    if (commit && inRange && moving) paint(event.clientX);
    const target = gesture.target;
    cancelHold();
    gesture.arrival?.cancel();
    gesture = null;
    target?.removeAttribute('data-drag-target');
    nav.removeAttribute('data-tab-drag');

    suppressClick = !!moving;
    if (commit && inRange && moving && target !== current) activate(target.dataset.action);
  }

  screen.addEventListener('pointerup', event => finish(event, true));
  screen.addEventListener('pointercancel', event => finish(event, false));
  screen.addEventListener('lostpointercapture', event => {
    if (event.target === nav) finish(event, false);
  });
  screen.addEventListener('pointerleave', event => {
    if (!nav.hasPointerCapture(event.pointerId)) finish(event, false);
  });
  plan.addEventListener('contextmenu', event => {
    event.preventDefault();
    if (event.button === 2 && event.pointerType !== 'touch') openPlanSettings(plan);
  });
  plan.addEventListener('keydown', event => {
    if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
    event.preventDefault();
    openPlanSettings(plan);
  });
  screen.addEventListener('click', event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}
