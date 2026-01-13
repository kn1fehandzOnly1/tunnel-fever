import React, { useEffect, useRef } from 'react';
import * as pc from 'playcanvas';

const PlayCanvasScene = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const app = new pc.Application(canvas, {
      mouse: new pc.Mouse(canvas),
      touch: new pc.TouchDevice(canvas),
      keyboard: new pc.Keyboard(window),
    });

    // Create camera entity
    const camera = new pc.Entity('camera');
    camera.addComponent('camera', {
      clearColor: new pc.Color(0.1, 0.1, 0.1)
    });
    app.root.addChild(camera);
    camera.setPosition(0, 0, 20);
    camera.lookAt(0, 0, 0);

    // Create light
    const light = new pc.Entity('light');
    light.addComponent('light');
    light.light.intensity = 2;
    light.addComponent('script');
    light.script.create('lightController');
    app.root.addChild(light);
    light.setEulerAngles(45, 0, 0);

    // Create the spawner entity
    const spawner = new pc.Entity('spawner');
    spawner.addComponent('script');
    spawner.script.create('gemGenerator');
    spawner.script.create('gemGridSpawner');
    app.root.addChild(spawner);

    app.start();

    app.scene.activeCamera = camera.camera;

    return () => {
      app.destroy();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="application-canvas"
      style={{ width: '800px', height: '600px', border: '1px solid #ccc' }}
    />
  );
};

export default PlayCanvasScene;