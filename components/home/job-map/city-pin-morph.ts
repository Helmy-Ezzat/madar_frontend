type Point = { x: number; y: number };
type Pose = { t: number; x: number; y: number; w: number; h: number; r: number; tail: number; white: number };
const enterTime = 680;
const exitTime = 380;
const exitFadeTime = 70;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// The bottom edge opens into a tapered tail. It is the same closed path from seed to panel.
function contour({ x, y, w, h, r, tail }: Pose, pin: Point) {
    const l = x - w / 2, b = y + h / 2, rt = x + w / 2, top = y - h / 2;
    r = Math.min(r, w / 2, h / 2);
    const depth = Math.max(0, pin.y - b) * tail;
    const bottomRadius = r * (1 - .32 * Math.min(1, depth / 13));
    const root = clamp(x + (pin.x - x) * .34, l + bottomRadius, rt - bottomRadius);
    const anchorX = mix(root, pin.x, tail);
    const shoulder = Math.min(w * .25, 27) * Math.min(1, depth / 14);
    const tip = Math.min(3.7, depth * .15);
    const joinR = Math.min(root + shoulder, rt - bottomRadius), joinL = Math.max(root - shoulder, l + bottomRadius);
    const bendX = mix(root, anchorX, .4) + Math.min(18, depth * .25);
    return `M ${l + r} ${top} H ${rt - r} Q ${rt} ${top} ${rt} ${top + r} V ${b - bottomRadius} Q ${rt} ${b} ${rt - bottomRadius} ${b}
        H ${joinR} C ${bendX + shoulder} ${b} ${bendX + tip} ${b + depth * .83} ${anchorX + tip} ${b + depth}
        Q ${anchorX} ${b + depth + tip} ${anchorX - tip} ${b + depth}
        C ${bendX - tip} ${b + depth * .81} ${bendX - shoulder} ${b} ${joinL} ${b}
        H ${l + bottomRadius} Q ${l} ${b} ${l} ${b - bottomRadius} V ${top + r} Q ${l} ${top} ${l + r} ${top} Z`;
}

export function morphCityPin(path: SVGPathElement, panel: HTMLElement, marker: HTMLButtonElement, pin: Point, seed: number) {
    const markerOpacity = marker.style.opacity;
    const panelOpacity = panel.style.opacity;
    const panelZ = panel.style.zIndex;
    let progress = 0;
    let frame = 0;
    let closing = false;
    let fade: Animation | undefined;
    const computedPanel = getComputedStyle(panel);
    const radius = Number.parseFloat(computedPanel.borderTopLeftRadius) || 16;
    const surface = computedPanel.backgroundColor;
    let bounds = panel.getBoundingClientRect();
    const resize = new ResizeObserver(() => { bounds = panel.getBoundingClientRect(); });
    const started = performance.now();
    const side = pin.x < bounds.left + bounds.width / 2 ? -1 : 1;
    resize.observe(panel);
    marker.style.opacity = '0';
    panel.style.opacity = '0';

    function step(progress: number) {
        const { left, top, width: w, height: h } = bounds;
        const x = left + w / 2, y = top + h / 2;
        const arc = Math.min(89, Math.max(40, pin.y - 40));
        const poses: Pose[] = [
            { t: 0, x: pin.x, y: pin.y, w: seed, h: seed, r: seed / 2, tail: 1, white: 0 },
            { t: .16, x: pin.x + 5 * side, y: pin.y - arc * .57, w: seed * .69, h: seed * 1.46, r: seed * .57, tail: 1, white: 0 },
            { t: .38, x: mix(pin.x, x, .38) + 22 * side, y: Math.min(y, pin.y) - arc * .81, w: Math.max(seed * 1.25, w * .28), h: Math.max(seed * 2.5, h * .24), r: w * .19, tail: 1, white: .05 },
            { t: .62, x: mix(pin.x, x, .83) - 6 * side, y: mix(Math.min(y, pin.y) - arc * .73, y, .66), w: w * .78, h: h * .76, r: 34, tail: 1, white: .22 },
            { t: .81, x, y: y - 3, w: w * 1.018, h: h * 1.01, r: radius + 3, tail: .30, white: .86 },
            { t: 1, x, y, w, h, r: radius, tail: 0, white: 1 },
        ];
        const index = poses.findIndex(p => p.t >= progress);
        const a = poses[Math.max(0, index - 1)], b = poses[Math.max(0, index)];
        const t = a === b ? 0 : (progress - a.t) / (b.t - a.t);
        const p = { t: progress, x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t), r: mix(a.r, b.r, t), tail: mix(a.tail, b.tail, t), white: mix(a.white, b.white, t) };
        path.setAttribute('d', contour(p, pin));
        path.style.fill = `color-mix(in srgb, #104576, ${surface} ${p.white * 100}%)`;
        path.style.strokeOpacity = String((1 - p.white) * .7);
    }
    function next(now: number) {
        progress = clamp((now - started) / enterTime, 0, 1);
        step(progress);
        if (progress < 1) { frame = requestAnimationFrame(next); return; }
        panel.style.opacity = panelOpacity;
        path.style.opacity = '0';
        resize.disconnect();
    }
    step(0);
    frame = requestAnimationFrame(next);

    return {
        reverse(done: () => void) {
            if (closing) return;
            closing = true;
            cancelAnimationFrame(frame);
            const from = progress;
            if (from === 0 || !marker.isConnected) { done(); return; }
            bounds = panel.getBoundingClientRect();
            if (from === 1) {
                const livePin = marker.getBoundingClientRect();
                pin = { x: livePin.left + livePin.width / 2, y: livePin.top + livePin.height / 2 };
            }
            resize.disconnect();
            function retract() {
                panel.style.opacity = '0';
                fade?.cancel();
                const start = performance.now();
                function back(now: number) {
                    const t = clamp((now - start) / (exitTime * from), 0, 1);
                    step(from * (1 - t));
                    if (t < 1) frame = requestAnimationFrame(back);
                    else frame = requestAnimationFrame(done);
                }
                frame = requestAnimationFrame(back);
            }
            step(from);
            path.style.opacity = '1';
            if (from < 1) { retract(); return; }
            // Keep the actual panel above its matching silhouette only while the content fades.
            panel.style.zIndex = '20';
            fade = panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: exitFadeTime, fill: 'forwards' });
            fade.onfinish = retract;
        },
        cleanup() {
            cancelAnimationFrame(frame);
            if (fade) { fade.onfinish = null; fade.cancel(); }
            resize.disconnect();
            marker.style.opacity = markerOpacity;
            panel.style.opacity = panelOpacity;
            panel.style.zIndex = panelZ;
            path.style.opacity = '';
        },
    };
}
