import { Enum } from 'cc';

export enum BonusKind {
    SpeedUp = 0,
    SlowDown = 1,
    LongPaddle = 2,
    ShortPaddle = 3,
    AddBall = 4,
    Fireball = 5,
    StickyPaddle = 6,
}

export const BonusKindType = Enum(BonusKind);

export function bonusKindToHudText(kind: BonusKind): string {
    switch (kind) {
        case BonusKind.SpeedUp:
            return 'Ускорение';
        case BonusKind.SlowDown:
            return 'Замедление';
        case BonusKind.LongPaddle:
            return 'Длинная доска';
        case BonusKind.ShortPaddle:
            return 'Короткая доска';
        case BonusKind.AddBall:
            return '+Шар';
        case BonusKind.Fireball:
            return 'Огненный шар';
        case BonusKind.StickyPaddle:
            return 'Липкая доска';
        default:
            return '';
    }
}
