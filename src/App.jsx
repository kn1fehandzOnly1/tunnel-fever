import React, { useEffect, useRef } from 'react';
import * as pc from 'playcanvas';
import './App.css';

function App() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const pc = window.pc;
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
    <div className="App">
      <header className="App-header">
        <h1>Match-3 Game</h1>
      </header>
      <canvas ref={canvasRef} id="application-canvas"></canvas>
    </div>
  );
}

export default App;