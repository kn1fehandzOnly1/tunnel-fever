import * as pc from 'playcanvas';

var LightController = pc.createScript('lightController');

LightController.attributes.add('speed', { type: 'number', default: 1.0 });

LightController.prototype.update = function (dt) {
    // Rotate the light around the Y axis
    this.entity.rotate(0, this.speed * dt * 10, 0);
};