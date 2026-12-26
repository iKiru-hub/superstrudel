import { Box3, Vector2, Vector3 } from 'three';
import type { Camera } from 'three';
import type { Graph } from './graphing.js';
import { functionDependencies } from './function-nodes.js';
import { palette } from './themes.js';

type ScreenStep = { center: Vector2; half: Vector2; cycles: number; muted: boolean; visible: boolean };

export class ConnectionOverlay {
    private readonly canvas = document.createElement('canvas');
    private readonly context = this.canvas.getContext('2d')!;
    private readonly box = new Box3();
    private readonly point = new Vector3();

    constructor() {
        this.canvas.className = 'connection-overlay';
        this.canvas.setAttribute('aria-hidden', 'true');
        this.canvas.hidden = true;
        document.body.append(this.canvas);
    }

    private project(box: Box3, camera: Camera, width: number, height: number, cycles: number, muted: boolean): ScreenStep {
        const low = new Vector2(Infinity, Infinity);
        const high = new Vector2(-Infinity, -Infinity);
        for (const x of [box.min.x, box.max.x]) {
            for (const y of [box.min.y, box.max.y]) {
                for (const z of [box.min.z, box.max.z]) {
                    const point = this.point.set(x, y, z).project(camera);
                    const projected = new Vector2((point.x + 1) * width / 2, (1 - point.y) * height / 2);
                    low.min(projected);
                    high.max(projected);
                }
            }
        }
        const depth = box.getCenter(this.point).project(camera).z;
        return { center: low.clone().lerp(high, .5), half: high.sub(low).multiplyScalar(.5),
            cycles, muted, visible: depth >= -1 && depth <= 1 };
    }

    public draw(graph: Graph, camera: Camera, active?: ReadonlySet<string>, pending?: string,
                yank?: { id: string; opacity: number }) {
        const dependencies = functionDependencies(graph.nodes);
        this.canvas.hidden = !dependencies.length && !graph.sequenceEdges.length && !active?.size && !pending && !yank;
        if (this.canvas.hidden) return;
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pixelsWide = Math.round(width * dpr);
        const pixelsHigh = Math.round(height * dpr);
        if (this.canvas.width !== pixelsWide || this.canvas.height !== pixelsHigh) {
            this.canvas.width = pixelsWide;
            this.canvas.height = pixelsHigh;
        }
        const ctx = this.context;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        const sequenceIds = new Set(graph.sequenceEdges.flatMap(edge => [edge.from, edge.to]));
        for (const id of active ?? []) sequenceIds.add(id);
        if (pending) sequenceIds.add(pending);
        const endpoints = new Set(sequenceIds);
        if (yank) endpoints.add(yank.id);
        for (const { from, to } of dependencies) {
            endpoints.add(from);
            endpoints.add(to);
        }
        const steps = new Map<string, ScreenStep>();
        for (const container of graph.containers) {
            if (endpoints.has(container.id) && container.body.visible && !container.bounds.isEmpty()) {
                steps.set(container.id, this.project(container.bounds, camera, width, height, container.cycles, container.muted));
            }
        }
        for (const node of graph.nodes) {
            if (endpoints.has(node.id) && node.activeBody.visible) {
                steps.set(node.id, this.project(node.getBounds(this.box, camera), camera, width, height, node.cycles, node.muted));
            }
        }
        for (const { from, to } of dependencies) {
            const source = steps.get(from);
            const target = steps.get(to);
            if (source?.visible && target?.visible) this.arrow(source, target, 'function');
        }
        for (const { from, to } of graph.sequenceEdges) {
            const source = steps.get(from);
            const target = steps.get(to);
            if (source?.visible && target?.visible) this.arrow(source, target, 'sequence');
        }

        const copied = yank && steps.get(yank.id);
        if (yank && copied?.visible) {
            const { center, half } = copied;
            ctx.save();
            ctx.globalAlpha = yank.opacity;
            ctx.strokeStyle = palette.keyword;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(center.x - half.x - 6, center.y - half.y - 6, half.x * 2 + 12, half.y * 2 + 12, 8);
            ctx.stroke();
            ctx.restore();
        }

        ctx.font = '11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const [id, { center, half, visible, cycles, muted }] of steps) {
            if (!visible || !sequenceIds.has(id)) continue;
            const playing = active?.has(id);
            const linking = pending === id;
            if (playing || linking) {
                const gap = playing && linking ? 7 : 3;
                ctx.lineWidth = playing ? 2 : 1.5;
                ctx.strokeStyle = playing ? palette.accent : palette.keyword;
                if (linking && !playing) ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.roundRect(center.x - half.x - gap, center.y - half.y - gap,
                    (half.x + gap) * 2, (half.y + gap) * 2, 6);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            const label = linking ? 'Link from here' : `${playing ? '▶ ' : ''}${cycles}c${muted ? ' · muted' : ''}`;
            const y = center.y + half.y + 13;
            const width = ctx.measureText(label).width + 12;
            ctx.fillStyle = playing ? palette.highlight : palette.canvas;
            ctx.strokeStyle = playing ? palette.accent : linking ? palette.keyword : muted ? palette.muted : palette.accent;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(center.x - width / 2, y - 9, width, 18, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = playing ? palette.onHighlight : ctx.strokeStyle;
            ctx.fillText(label, center.x, y + 1);
        }
    }

    private arrow(from: ScreenStep, to: ScreenStep, kind: 'function' | 'sequence') {
        const ctx = this.context;
        const delta = to.center.clone().sub(from.center);
        const unit = delta.clone().normalize();
        const distanceToEdge = (step: ScreenStep) =>
            Math.min((step.half.x + 4) / Math.abs(unit.x), (step.half.y + 4) / Math.abs(unit.y));
        const start = from.center.clone();
        const end = to.center.clone();
        let control: Vector2 | undefined;
        if (delta.length() > distanceToEdge(from) + distanceToEdge(to) + 10) {
            start.addScaledVector(unit, distanceToEdge(from));
            end.addScaledVector(unit, -distanceToEdge(to));
        } else {
            // Route around crowded outlines and preserve direction when cards touch.
            start.y -= from.half.y + 4;
            end.y -= to.half.y + 4;
            control = start.clone().lerp(end, .5);
            control.y = Math.min(start.y, end.y) - 42;
            if (Math.abs(start.x - end.x) < 14) control.x += 38;
        }
        ctx.strokeStyle = ctx.fillStyle = kind === 'function' ? palette.keyword : to.muted ? palette.muted : palette.accent;
        ctx.lineWidth = kind === 'function' ? 1.5 : 2;
        ctx.setLineDash(kind === 'function' ? [] : [6, 5]);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        if (control) ctx.quadraticCurveTo(control.x, control.y, end.x, end.y);
        else ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const tip = end.clone().sub(control ?? start).normalize();
        const base = end.clone().addScaledVector(tip, -9);
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(base.x - tip.y * 5, base.y + tip.x * 5);
        ctx.lineTo(base.x + tip.y * 5, base.y - tip.x * 5);
        ctx.fill();
    }
}
