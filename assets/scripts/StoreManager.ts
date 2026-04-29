import { _decorator, Component, Node } from 'cc';
import super_html_playable from './super_html_playable';
const { ccclass, property } = _decorator;

@ccclass('StoreManager')
export class StoreManager extends Component {

    onLoad(){
        //super_html_playable.set_google_play_url('');
        //super_html_playable.set_app_store_url('');
    }

    start() {

        this.node.on(Node.EventType.TOUCH_START, () => {
            super_html_playable.download();
            super_html_playable.game_end();
        });

    }

    update(deltaTime: number) {
        
    }
}


