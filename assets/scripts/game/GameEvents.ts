export const GameEvents = {
    UI_START: 'ui:start',
    UI_TOGGLE_SOUND: 'ui:toggle-sound',

    INPUT_FIRST_TOUCH: 'input:first-touch',
    INPUT_DRAG_X: 'input:drag-x',
    /** Отпускание пальца (для липкой доски: запуск после остановки касания) */
    INPUT_TOUCH_END: 'input:touch-end',

    /** Огненный шар закончился после отскока от твёрдой поверхности */
    BONUS_FIREBALL_ENDED: 'bonus:fireball-ended',

    /** Липкая доска: шар отпущен и запущен */
    BONUS_STICKY_RELEASED: 'bonus:sticky-released',

    LEVEL_LOADED: 'level:loaded',
    LEVEL_RESTART: 'level:restart',
    LEVEL_NEXT: 'level:next',

    BALL_LAUNCHED: 'ball:launched',
    BALL_LOST: 'ball:lost',

    /** Шар физически упал за границы (до списания жизней/удаления ноды). */
    BALL_FELL: 'ball:fell',

    /** Отскок/отталкивание от препятствия (доска/стена/камень). */
    BALL_BOUNCED: 'ball:bounced',

    TIMER_EXPIRED: 'timer:expired',
    TIMER_TICK: 'timer:tick',
    BRICK_BROKEN: 'brick:broken',
    BRICKS_ALL_BROKEN: 'bricks:all-broken',

    /** Победа уровня (разрешить звук/анимации без привязки к BRICKS_ALL_BROKEN напрямую). */
    LEVEL_WIN: 'level:win',
    /** Проигрыш уровня. */
    LEVEL_FAIL: 'level:fail',
    /** Победа всей игры (после прохождения всех уровней). */
    GAME_WIN: 'game:win',

    BONUS_PICKED: 'bonus:picked',
    BONUS_EXPIRED: 'bonus:expired',

    SETTINGS_SOUND_CHANGED: 'settings:sound-changed',
} as const;

export type GameEventId = typeof GameEvents[keyof typeof GameEvents];

