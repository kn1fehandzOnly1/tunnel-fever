import * as pc from 'playcanvas';

/**
 * ObsidianShard
 * Procedurally generates a jagged obsidian-like shard mesh (2.5D) for match-3 tiles or pickups.
 *
 * Add this script to an Entity and set attributes, or call generate() manually.
 */
var ObsidianShard = pc.createScript('obsidianShard');

ObsidianShard.attributes.add('seed', { type: 'number', default: 12345 });
ObsidianShard.attributes.add('size', { type: 'number', default: 0.55, min: 0.05, max: 5 });
ObsidianShard.attributes.add('thickness', { type: 'number', default: 0.10, min: 0.0, max: 2 });

ObsidianShard.attributes.add('spikes', {
    type: 'number',
    default: 9,
    min: 5,
    max: 24,
    description: 'Number of outline points (more = more complex shard)'
});

ObsidianShard.attributes.add('jaggedness', {
    type: 'number',
    default: 0.35,
    min: 0.0,
    max: 0.95,
    description: 'How uneven the outline radii are'
});

ObsidianShard.attributes.add('elongation', {
    type: 'number',
    default: 1.65,
    min: 1.0,
    max: 3.0,
    description: 'Stretch in one axis to feel shard-like'
});

ObsidianShard.attributes.add('twist', {
    type: 'number',
    default: 0.18,
    min: 0.0,
    max: 0.8,
    description: 'Rotational distortion along outline'
});

ObsidianShard.attributes.add('gloss', { type: 'number', default: 0.88, min: 0, max: 1 });
ObsidianShard.attributes.add('metalness', { type: 'number', default: 0.15, min: 0, max: 1 });

ObsidianShard.attributes.add('autoGenerate', { type: 'boolean', default: true });

ObsidianShard.prototype.initialize = function () {
    if (this.autoGenerate) this.generate();
};

/**
 * Call this to regenerate the shard (e.g. reroll seed).
 */
ObsidianShard.prototype.generate = function () {
    // Remove previous render/model components if re-generating
    if (this.entity.render) this.entity.removeComponent('render');
    if (this.entity.model) this.entity.removeComponent('model');

    // Outline points (CCW)
    const pts = this._makeShardOutline({
        seed: this.seed,
        spikes: this.spikes,
        size: this.size,
        jaggedness: this.jaggedness,
        elongation: this.elongation,
        twist: this.twist
    });

    const mesh = (this.thickness <= 0.0001)
        ? this._buildFlatPolygonMesh(pts)
        : this._buildExtrudedMesh(pts, this.thickness);

    const mat = this._makeObsidianMaterial(this.gloss, this.metalness);

    this.entity.addComponent('render', { type: 'asset' });
    const node = new pc.GraphNode();
    const mi = new pc.MeshInstance(mesh, mat, node);
    this.entity.render.meshInstances = [mi];
    this.entity.render.castShadows = false;
    this.entity.render.receiveShadows = false;
};

ObsidianShard.prototype._makeObsidianMaterial = function (gloss, metalness) {
    const mat = new pc.StandardMaterial();

    // Obsidian base: near-black with slight purple tint
    mat.diffuse = new pc.Color(0.03, 0.02, 0.04);

    // Subtle colored shine
    mat.specular = new pc.Color(0.65, 0.55, 0.85);

    // Small emissive lift so it reads on dark backgrounds
    mat.emissive = new pc.Color(0.02, 0.01, 0.03);

    mat.gloss = gloss;
    mat.metalness = metalness;

    mat.update();
    return mat;
};

/**
 * Seeded RNG (Mulberry32)
 */
ObsidianShard.prototype._rng = function (seed) {
    let t = seed >>> 0;
    return function () {
        t += 0x6D2B79F5;
        let x = Math.imul(t ^ (t >>> 15), 1 | t);
        x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
};

/**
 * Create a jagged "shard" outline, roughly convex, stretched, and slightly twisted.
 * Returns CCW points: [{x,y}, ...]
 */
ObsidianShard.prototype._makeShardOutline = function (opts) {
    const rng = this._rng(opts.seed);

    // Start with uneven radii around a circle, then enforce mild convexity by sorting angles.
    const spikes = Math.max(5, Math.min(24, Math.floor(opts.spikes)));
    const size = opts.size;
    const jag = opts.jaggedness;
    const elong = opts.elongation;
    const twist = opts.twist;

    // Make angles mostly evenly spaced but with jitter
    const angles = [];
    for (let i = 0; i < spikes; i++) {
        const base = (Math.PI * 2 * i) / spikes;
        const jitter = (rng() - 0.5) * (Math.PI * 2 / spikes) * 0.65;
        angles.push(base + jitter);
    }
    angles.sort((a, b) => a - b);

    const pts = [];
    // pick a dominant axis direction for shard "point"
    const axisAngle = rng() * Math.PI * 2;
    const ax = Math.cos(axisAngle), ay = Math.sin(axisAngle);

    for (let i = 0; i < spikes; i++) {
        const a = angles[i];

        // Base radius with jagged noise
        const noise = (rng() * 2 - 1); // [-1,1]
        const r = size * (1.0 + noise * jag);

        // Emphasize a "tip" region: points near axisAngle get longer
        const dot = Math.cos(a) * ax + Math.sin(a) * ay; // [-1,1]
        const tipBoost = Math.max(0, dot); // [0,1]
        const r2 = r * (1.0 + tipBoost * 0.55);

        // Apply twist: slightly rotate points outward as angle increases
        const twistA = a + (i / (spikes - 1) - 0.5) * twist;

        // Convert to xy
        let x = Math.cos(twistA) * r2;
        let y = Math.sin(twistA) * r2;

        // Elongate along the dominant axis to feel shard-like
        // Project onto axis and perpendicular; stretch axis component.
        const proj = x * ax + y * ay;
        const px = proj * ax;
        const py = proj * ay;
        const ox = x - px;
        const oy = y - py;

        x = px * elong + ox;
        y = py * elong + oy;

        pts.push({ x, y });
    }

    return pts;
};

ObsidianShard.prototype._buildFlatPolygonMesh = function (pts) {
    // Convex fan triangulation (works for our generated outline)
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const invW = 1 / Math.max(0.0001, (maxX - minX));
    const invH = 1 / Math.max(0.0001, (maxY - minY));

    for (const p of pts) {
        positions.push(p.x, p.y, 0);
        normals.push(0, 0, 1);
        uvs.push((p.x - minX) * invW, (p.y - minY) * invH);
    }

    for (let i = 1; i < pts.length - 1; i++) {
        indices.push(0, i, i + 1);
    }

    return this._meshFromData(positions, normals, uvs, indices);
};

ObsidianShard.prototype._buildExtrudedMesh = function (pts, thickness) {
    const half = thickness * 0.5;

    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const invW = 1 / Math.max(0.0001, (maxX - minX));
    const invH = 1 / Math.max(0.0001, (maxY - minY));

    const topStart = 0;
    for (const p of pts) {
        positions.push(p.x, p.y, half);
        normals.push(0, 0, 1);
        uvs.push((p.x - minX) * invW, (p.y - minY) * invH);
    }

    const botStart = positions.length / 3;
    for (const p of pts) {
        positions.push(p.x, p.y, -half);
        normals.push(0, 0, -1);
        uvs.push((p.x - minX) * invW, (p.y - minY) * invH);
    }

    // Top
    for (let i = 1; i < pts.length - 1; i++) {
        indices.push(topStart + 0, topStart + i, topStart + i + 1);
    }
    // Bottom (reverse)
    for (let i = 1; i < pts.length - 1; i++) {
        indices.push(botStart + 0, botStart + i + 1, botStart + i);
    }

    // Sides: 4 verts per edge so each edge has crisp normal (sharp crystal look)
    const sideStart = positions.length / 3;

    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];

        const ex = b.x - a.x;
        const ey = b.y - a.y;

        // outward normal for CCW polygon: (ey, -ex)
        let nx = ey, ny = -ex;
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;

        // Add a tiny z component so highlights rake across edges
        const nz = 0.15;

        const v0 = { x: a.x, y: a.y, z: half };
        const v1 = { x: b.x, y: b.y, z: half };
        const v2 = { x: b.x, y: b.y, z: -half };
        const v3 = { x: a.x, y: a.y, z: -half };

        const verts = [v0, v1, v2, v3];
        for (const v of verts) {
            positions.push(v.x, v.y, v.z);
            normals.push(nx, ny, nz);
            uvs.push((v.x - minX) * invW, (v.y - minY) * invH);
        }

        const base = sideStart + i * 4;
        indices.push(base + 0, base + 1, base + 2);
        indices.push(base + 0, base + 2, base + 3);
    }

    return this._meshFromData(positions, normals, uvs, indices);
};

ObsidianShard.prototype._meshFromData = function (positions, normals, uvs, indices) {
    const device = this.app.graphicsDevice;

    const vertexFormat = new pc.VertexFormat(device, [
        { semantic: pc.SEMANTIC_POSITION, components: 3, type: pc.TYPE_FLOAT32 },
        { semantic: pc.SEMANTIC_NORMAL, components: 3, type: pc.TYPE_FLOAT32 },
        { semantic: pc.SEMANTIC_TEXCOORD0, components: 2, type: pc.TYPE_FLOAT32 }
    ]);

    const vertexCount = positions.length / 3;
    const vb = new pc.VertexBuffer(device, vertexFormat, vertexCount, pc.BUFFER_STATIC);

    const it = new pc.VertexIterator(vb);
    for (let i = 0; i < vertexCount; i++) {
        it.element[pc.SEMANTIC_POSITION].set(
            positions[i * 3 + 0],
            positions[i * 3 + 1],
            positions[i * 3 + 2]
        );
        it.element[pc.SEMANTIC_NORMAL].set(
            normals[i * 3 + 0],
            normals[i * 3 + 1],
            normals[i * 3 + 2]
        );
        it.element[pc.SEMANTIC_TEXCOORD0].set(
            uvs[i * 2 + 0],
            uvs[i * 2 + 1]
        );
        it.next();
    }
    it.end();

    const ib = new pc.IndexBuffer(device, pc.INDEXFORMAT_UINT16, indices.length, pc.BUFFER_STATIC);
    const dst = new Uint16Array(ib.lock());
    dst.set(indices);
    ib.unlock();

    const mesh = new pc.Mesh(device);
    mesh.vertexBuffer = vb;
    mesh.indexBuffer[0] = ib;
    mesh.primitive[0].type = pc.PRIMITIVE_TRIANGLES;
    mesh.primitive[0].base = 0;
    mesh.primitive[0].count = indices.length;
    mesh.primitive[0].indexed = true;

    mesh.aabb.compute(positions);
    return mesh;
};