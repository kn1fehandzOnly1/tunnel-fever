import * as pc from 'playcanvas';

/**
 * GemGenerator
 * Creates a simple 2D gem mesh (flat) with optional bevel-like shading via vertex normals.
 *
 * Usage:
 *  - Add this script to an entity.
 *  - Call this.createGem({ shape: 'diamond', size: 0.45, color: new pc.Color(0.2, 0.8, 1) })
 *  - Or set attributes and auto-generate on initialize.
 */
var GemGenerator = pc.createScript('gemGenerator');

GemGenerator.attributes.add('shape', {
    type: 'string',
    default: 'diamond',
    enum: [
        { 'Diamond': 'diamond' },
        { 'Hex': 'hex' },
        { 'Triangle': 'triangle' },
        { 'Round': 'round' }
    ]
});

GemGenerator.attributes.add('size', {
    type: 'number',
    default: 0.5,
    min: 0.05,
    max: 5
});

GemGenerator.attributes.add('thickness', {
    type: 'number',
    default: 0.06,
    min: 0.0,
    max: 2
});

GemGenerator.attributes.add('color', { type: 'rgb', default: [0.2, 0.9, 1.0] });

GemGenerator.attributes.add('metalness', { type: 'number', default: 0.0, min: 0, max: 1 });
GemGenerator.attributes.add('gloss', { type: 'number', default: 0.75, min: 0, max: 1 });

GemGenerator.attributes.add('autoGenerate', { type: 'boolean', default: true });

GemGenerator.prototype.initialize = function () {
    if (this.autoGenerate) {
        this.generateOnThisEntity();
    }
};

GemGenerator.prototype.generateOnThisEntity = function () {
    // Clean old model component if present
    if (this.entity.model) this.entity.removeComponent('model');
    if (this.entity.render) this.entity.removeComponent('render');

    const col = new pc.Color(this.color[0], this.color[1], this.color[2]);

    const mesh = this._buildGemMesh({
        shape: this.shape,
        size: this.size,
        thickness: this.thickness
    });

    const mat = this._makeGemMaterial(col, this.metalness, this.gloss);

    // Prefer render component on newer PlayCanvas versions; model works too.
    this.entity.addComponent('render', {
        type: 'asset' // we'll override the mesh instance below
    });

    const node = new pc.GraphNode();
    const mi = new pc.MeshInstance(mesh, mat, node);

    // Ensure it renders
    this.entity.render.meshInstances = [mi];
    this.entity.render.castShadows = false;
    this.entity.render.receiveShadows = false;
};

GemGenerator.prototype.createGem = function (opts) {
    const shape = opts?.shape ?? 'diamond';
    const size = opts?.size ?? 0.5;
    const thickness = opts?.thickness ?? 0.06;
    const color = opts?.color ?? new pc.Color(0.2, 0.9, 1.0);
    const metalness = opts?.metalness ?? 0.0;
    const gloss = opts?.gloss ?? 0.75;

    const e = new pc.Entity(`gem_${shape}`);
    const mesh = this._buildGemMesh({ shape, size, thickness });
    let color = opts?.color ?? new pc.Color(0.2, 0.9, 1.0);
    let metalness = opts?.metalness ?? 0.0;
    let gloss = opts?.gloss ?? 0.75;

    if (shape === 'obsidian') {
        color = new pc.Color(0.1, 0.1, 0.1); // Dark gray/black
        metalness = 1.0;
        gloss = 0.1;
    }

    const mat = this._makeGemMaterial(color, metalness, gloss);

    e.addComponent('model');
    const mi = new pc.MeshInstance(mesh, mat);
    e.model.meshInstances = [mi];

    return e;
};

GemGenerator.prototype._makeGemMaterial = function (color, metalness, gloss) {
    const mat = new pc.StandardMaterial();
    mat.diffuse = color.clone();
    // A little emissive helps gems pop in 2D scenes
    mat.emissive = color.clone().mulScalar(0.5);

    // "Gloss" maps to shininess-like behavior; higher = sharper highlights
    mat.gloss = gloss;
    mat.metalness = metalness;

    // Slight specular tint
    mat.specular = new pc.Color(0.9, 0.9, 0.9);

    mat.update();
    return mat;
};

GemGenerator.prototype._buildGemMesh = function ({ shape, size, thickness }) {
    // Build a flat polygon (top) and extrude it slightly (optional thickness)
    const top2D = this._shapePoints(shape, size);

    if (thickness <= 0.0001) {
        return this._buildFlatPolygonMesh(top2D);
    }
    return this._buildExtrudedMesh(top2D, thickness);
};

GemGenerator.prototype._shapePoints = function (shape, size) {
    // Returns a CCW list of points [ {x,y}, ... ]
    switch (shape) {
        case 'triangle':
            return [
                { x: 0, y: size },
                { x: -0.866 * size, y: -0.5 * size },
                { x: 0.866 * size, y: -0.5 * size }
            ];
        case 'hex': {
            const pts = [];
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI * 2 * i) / 6;
                pts.push({ x: Math.cos(a) * size, y: Math.sin(a) * size });
            }
            return pts;
        }
        case 'round': {
            // "Round" is a low-poly circle
            const segments = 16;
            const pts = [];
            for (let i = 0; i < segments; i++) {
                const a = (Math.PI * 2 * i) / segments;
                pts.push({ x: Math.cos(a) * size, y: Math.sin(a) * size });
            }
            return pts;
        }
        case 'obsidian':
        default:
            return [
                { x: 0, y: size },
                { x: size * 0.75, y: 0 },
                { x: 0, y: -size },
                { x: -size * 0.75, y: 0 }
            ];
    }
};

GemGenerator.prototype._buildFlatPolygonMesh = function (pts) {
    // Triangulate as a fan from vertex 0 (works for convex shapes)
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    // Compute bounds for UV mapping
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

GemGenerator.prototype._buildExtrudedMesh = function (pts, thickness) {
    // Extrude a convex polygon: top face + bottom face + side faces
    const half = thickness * 0.5;

    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    // Bounds for top/bottom UV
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

    // Top face indices (fan)
    for (let i = 1; i < pts.length - 1; i++) {
        indices.push(topStart + 0, topStart + i, topStart + i + 1);
    }
    // Bottom face indices (reverse winding)
    for (let i = 1; i < pts.length - 1; i++) {
        indices.push(botStart + 0, botStart + i + 1, botStart + i);
    }

    // Side faces
    // We create 4 verts per edge (topA, topB, botB, botA) so each edge can have its own normal
    const sideStart = positions.length / 3;

    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];

        // Edge direction and outward normal in XY
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        // outward normal for CCW polygon is (ey, -ex) normalized
        let nx = ey, ny = -ex;
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;

        const v0 = { x: a.x, y: a.y, z: half };
        const v1 = { x: b.x, y: b.y, z: half };
        const v2 = { x: b.x, y: b.y, z: -half };
        const v3 = { x: a.x, y: a.y, z: -half };

        const verts = [v0, v1, v2, v3];
        for (const v of verts) {
            positions.push(v.x, v.y, v.z);
            normals.push(nx, ny, 0);
            // simple UVs around perimeter
            uvs.push((v.x - minX) * invW, (v.y - minY) * invH);
        }

        const base = sideStart + i * 4;
        // two triangles: (0,1,2) and (0,2,3)
        indices.push(base + 0, base + 1, base + 2);
        indices.push(base + 0, base + 2, base + 3);
    }

    return this._meshFromData(positions, normals, uvs, indices);
};

GemGenerator.prototype._meshFromData = function (positions, normals, uvs, indices) {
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