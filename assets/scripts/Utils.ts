import { _decorator, Component, Node, UITransform, Vec3, UIOpacity, tween, TweenEasing } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('Utils')
export class Utils extends Component {
    start() {

    }

    update(deltaTime: number) {
        
    }

    static wait(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    static changeParent(element: Node, newParent: Node): void {
        if (!element || !newParent) {
            console.warn("Utils.changeParent: element или newParent не задан");
            return;
        }

        element.parent = newParent;
        element.setPosition(new Vec3(0, 0, 0));
    }

    static animateActivate(
        element: Node,
        targetScale: Vec3 = new Vec3(1, 1, 1),
        duration: number = 0.3,
        easing: TweenEasing | ((k: number) => number) = "linear"
    ): Promise<void> {
        return new Promise(resolve => {
            if (!element) {
                console.warn("Utils.animateActivate: element не задан");
                resolve();
                return;
            }

            // Делаем активным
            element.active = true;

            // Сбрасываем scale
            element.setScale(new Vec3(0, 0, 0));

            // Запускаем анимацию с easing
            tween(element)
                .to(duration, { scale: targetScale }, { easing })
                .call(() => resolve())
                .start();
        });
    }

    static animateFadeOut(element: Node, duration: number = 0.3): Promise<void> {
        return new Promise(resolve => {
            if (!element?.isValid) {
                console.warn("Utils.animateFadeOut: element не задан или уничтожен");
                resolve();
                return;
            }

            // Для работы UIOpacity нода должна быть UI-нодой (с UITransform).
            if (!element.getComponent(UITransform)) {
                element.addComponent(UITransform);
            }

            // Берём или добавляем компонент UIOpacity
            let opacityComp = element.getComponent(UIOpacity);
            if (!opacityComp) {
                opacityComp = element.addComponent(UIOpacity);
            }

            // Запускаем анимацию прозрачности
            tween(opacityComp)
                .to(duration, { opacity: 0 })
                .call(() => {
                    resolve();
                })
                .start();
        });
    }

    static animateFadeIn(element: Node, duration: number = 0.3): Promise<void> {
        return new Promise(resolve => {
            if (!element?.isValid) {
                console.warn("Utils.animateFadeIn: element не задан или уничтожен");
                resolve();
                return;
            }

            // Делаем узел активным сразу
            element.active = true;

            // Для работы UIOpacity нода должна быть UI-нодой (с UITransform).
            if (!element.getComponent(UITransform)) {
                element.addComponent(UITransform);
            }

            // Берём или добавляем компонент UIOpacity
            let opacityComp = element.getComponent(UIOpacity);
            if (!opacityComp) {
                opacityComp = element.addComponent(UIOpacity);
            }

            // Начинаем всегда с 0 (чтобы fade-in выглядел корректно)
            opacityComp.opacity = 0;

            // Запускаем анимацию прозрачности
            tween(opacityComp)
                .to(duration, { opacity: 255 }) // 255 = полностью видимый
                .call(() => {
                    resolve();
                })
                .start();
        });
    }

    public static rotateTo(element: Node, angle: number, duration: number = 0.3): Promise<void> {
        return new Promise(resolve => {
            if (!element) {
                console.warn("Utils.rotateTo: element не задан");
                resolve();
                return;
            }

            tween(element)
                .to(duration, { eulerAngles: new Vec3(0, 0, angle) })
                .call(() => resolve())
                .start();
        });
    }



    public static shakeHorizontal(element: Node, amplitude: number = 10, duration: number = 0.3): Promise<void> {
        return new Promise(resolve => {
            if (!element) {
                console.warn("Utils.shakeHorizontal: element не задан");
                resolve();
                return;
            }

            const originalPos = element.position.clone();
            const halfDuration = duration / 4;

            tween(element)
                .to(halfDuration, { position: new Vec3(originalPos.x + amplitude, originalPos.y, originalPos.z) })
                .to(halfDuration, { position: new Vec3(originalPos.x - amplitude, originalPos.y, originalPos.z) })
                .to(halfDuration, { position: new Vec3(originalPos.x + amplitude / 2, originalPos.y, originalPos.z) })
                .to(halfDuration, { position: originalPos })
                .call(() => resolve())
                .start();
        });
    }



}


