import { Animation, AnimationClip, Node, tween, Tween, warn } from 'cc';

type AnimationTarget = Animation | Node;

export class AnimationManager {

    private static activeTweens: Map<Node, Tween<Node>> = new Map();

    /* ---------------------------------- */
    /* Animation (play / stop / control)  */
    /* ---------------------------------- */

    static play(target: AnimationTarget, clipName?: string): void {
        const anim = this.resolveAnimation(target);
        if (!anim) return;

        clipName ? anim.play(clipName) : anim.play();
    }

    static stop(target: AnimationTarget): void {
        const anim = this.resolveAnimation(target);
        if (!anim) return;

        anim.stop();
    }

    static pause(target: AnimationTarget): void {
        const anim = this.resolveAnimation(target);
        if (!anim) return;

        anim.pause();
    }

    static resume(target: AnimationTarget): void {
        const anim = this.resolveAnimation(target);
        if (!anim) return;

        anim.resume();
    }

    static restart(target: AnimationTarget, clipName?: string): void {
        const anim = this.resolveAnimation(target);
        if (!anim) return;

        const name = clipName ?? anim.defaultClip?.name;
        if (!name) {
            warn('[AnimationManager] Нет клипа для restart');
            return;
        }

        const state = anim.getState(name);
        if (!state) return;

        state.stop();
        state.time = 0;
        state.play();
    }

    static isPlaying(target: AnimationTarget, clipName?: string): boolean {
        const anim = this.resolveAnimation(target);
        if (!anim) return false;

        const name = clipName ?? anim.defaultClip?.name;
        if (!name) return false;

        return anim.getState(name)?.isPlaying ?? false;
    }

    /* ---------------------------------- */
    /* Async animation (await support)    */
    /* ---------------------------------- */

    static playAsync(target: AnimationTarget, clipName?: string): Promise<void> {
        const anim = this.resolveAnimation(target);
        if (!anim) return Promise.resolve();

        return new Promise(resolve => {
            const listener = () => {
                anim.off(Animation.EventType.FINISHED, listener);
                resolve();
            };

            anim.on(Animation.EventType.FINISHED, listener);
            clipName ? anim.play(clipName) : anim.play();
        });
    }

    /* ---------------------------------- */
    /* Tween control (safe override)      */
    /* ---------------------------------- */

    static playTween(
        node: Node,
        tweenBuilder: (t: Tween<Node>) => Tween<Node>
    ): void {

        this.stopTween(node);

        const t = tweenBuilder(tween(node))
            .call(() => {
                this.activeTweens.delete(node);
            })
            .start();

        this.activeTweens.set(node, t);
    }

    static stopTween(node: Node): void {
        const t = this.activeTweens.get(node);
        if (t) t.stop();

        this.activeTweens.delete(node);
    }

    /* ---------------------------------- */
    /* Utils                              */
    /* ---------------------------------- */

    private static resolveAnimation(target: AnimationTarget): Animation | null {
        if (target instanceof Animation) return target;

        const anim = target.getComponent(Animation);
        if (!anim) {
            warn('[AnimationManager] Animation component not found');
            return null;
        }

        return anim;
    }

    static async playSequence(target: AnimationTarget, clips: string[]): Promise<void> {

        if (!clips.length) return;

        const anim = this.resolveAnimation(target);
        if (!anim) return;

        for (const clip of clips) {
            await this.playAsync(anim, clip);
        }
        
    }
}
