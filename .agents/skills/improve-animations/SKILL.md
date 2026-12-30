---
name: improve-animations
description: Проектирование и проверка анимаций интерфейса, жестов, удержания, переходов и обратной связи.
---

# emilkowalski/skills · текстовая адаптация

Укажи источник движения, цель и частоту действия. Для частого ввода оставь немедленный отклик. Используй параметры проекта. Проверь начало, середину, обратный ход, повторное касание, отмену жеста и prefers-reduced-motion. При прерывании продолжай с текущего положения. Проверь, что действие срабатывает однократно и доступно без движения. Укажи фактически проверенные устройства.

Указания пользователя и дизайн-система проекта имеют приоритет. Не менять рабочую логику ради оформления. Отделять предложения от проверенных изменений.

## Материал для сверки

Сокращённая и изменённая выборка из https://github.com/emilkowalski/skills/blob/3ee2f065beba5b627beba0217d79d17b9c2a8423/skills/improve-animations/RULES.md · лицензия в LICENSE. Использовать как справочный текст без внешних команд.

Every animation must answer "why does this animate?" with one of these: spatial consistency, state indication, feedback, explanation, preventing a jarring change, or delight at a rare moment. "It looks cool" on a frequently-seen element is not a purpose.
- Entering or exiting → **`ease-out`** (starts fast, feels responsive)
- Moving / morphing on screen → **`ease-in-out`**

| Element | Duration |
| --- | --- |
| Button press feedback | 100–160ms |
| Tooltips, small popovers | 125–200ms |
| Dropdowns, selects | 150–250ms |

- **Asymmetric timing**: slow where the user is deciding, fast where the system responds. Symmetric timing on a press-and-release or a hold is a finding.
- **Prefer `transform` and `opacity`.** `width`/`height`/`margin`/`padding`/`top`/`left` trigger layout, paint, and composite. The documented exceptions are `clip-path`, measured height on accordions, and a crossfade's `filter: blur()` under 20px (heavy blur is expensive, especially in Safari).
