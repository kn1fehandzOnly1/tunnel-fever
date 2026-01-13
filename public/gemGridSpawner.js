import * as pc from 'playcanvas';

var GemGridSpawner = pc.createScript('gemGridSpawner');

GemGridSpawner.attributes.add('cols', { type: 'number', default: 16 });
GemGridSpawner.attributes.add('rows', { type: 'number', default: 16 });
GemGridSpawner.attributes.add('spacing', { type: 'number', default: 1.0 });

GemGridSpawner.prototype.initialize = function () {
    // assumes this entity also has gemGenerator script
    const gen = this.entity.script.gemGenerator;

    const shapes = ['diamond', 'hex', 'triangle', 'round', 'obsidian'];

    for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
            const shape = shapes[Math.floor(Math.random() * shapes.length)];

            let gem;
            if (shape === 'obsidian') {
                gem = new pc.Entity(`obsidian_shard`);
                gem.addComponent('script');
                gem.script.create('obsidianShard');
                // Set some attributes for variety
                gem.script.obsidianShard.seed = Math.floor(Math.random() * 100000);
                gem.script.obsidianShard.size = 0.25;
                gem.script.obsidianShard.thickness = 0.05;
            } else {
                gem = gen.createGem({
                    shape,
                    size: 0.25,
                    thickness: 0.05,
                    color: new pc.Color(Math.random(), Math.random(), Math.random()),
                    metalness: 0.0,
                    gloss: 0.4
                });
            }

            gem.setLocalPosition(
                (x - (this.cols - 1) / 2) * this.spacing,
                (y - (this.rows - 1) / 2) * this.spacing,
                0
            );

            this.app.root.addChild(gem);
        }
    }
};