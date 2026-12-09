import { _decorator, Component, Node, view, ResolutionPolicy, Camera, Color } from 'cc';
import { GameView } from './GameView';

const { ccclass } = _decorator;

@ccclass('Main')
export class Main extends Component {
    onLoad() {
        view.setDesignResolutionSize(720, 1280, ResolutionPolicy.FIXED_WIDTH);
        const cam = this.node.getComponentInChildren(Camera);
        if (cam) cam.clearColor = new Color(250, 248, 239, 255);
        const viewNode = new Node('GameView');
        viewNode.setParent(this.node);
        viewNode.addComponent(GameView);
    }
}