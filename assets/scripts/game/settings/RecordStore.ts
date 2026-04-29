import { sys } from 'cc';

const KEY_HIGH_SCORE = 'arkanoid.highscore';

export class RecordStore {
    public static getHighScore(): number {
        const v = sys.localStorage.getItem(KEY_HIGH_SCORE);
        if (v === null || v === undefined || v === '') return 0;
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    }

    public static setHighScore(score: number) {
        const s = Math.max(0, Math.floor(score));
        sys.localStorage.setItem(KEY_HIGH_SCORE, String(s));
        return s;
    }
}
