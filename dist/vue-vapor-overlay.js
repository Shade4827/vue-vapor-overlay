import { computed as e, createElementBlock as t, createElementVNode as n, defineComponent as r, mergeDefaults as i, normalizeStyle as a, onMounted as o, onUnmounted as s, openBlock as c, ref as l, watch as u } from "vue";
// src/noise.ts
function d(e) {
	return e * e * e * (e * (e * 6 - 15) + 10);
}
function f(e, t, n) {
	return e + (t - e) * n;
}
function p(e, t) {
	let n = Math.imul(e | 0, 374761393) + Math.imul(t | 0, 668265263);
	return n = Math.imul(n ^ n >>> 13, 1274126177), ((n ^ n >>> 16) >>> 0) / 4294967295;
}
function m(e, t) {
	let n = Math.floor(e), r = Math.floor(t), i = d(e - n), a = d(t - r), o = p(n, r), s = p(n + 1, r), c = p(n, r + 1), l = p(n + 1, r + 1);
	return f(f(o, s, i), f(c, l, i), a);
}
function h(e, t) {
	let n = 0, r = .5, i = 1, a = 0;
	for (let o = 0; o < 4; o += 1) n += r * m(e * i, t * i), a += r, i *= 2, r *= .5;
	return n / a;
}
// src/engine.ts
function g(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function _(e, t, n) {
	let r = g((n - e) / (t - e), 0, 1);
	return r * r * (3 - 2 * r);
}
function v(e) {
	return _(0, .14, e) * (1 - _(.58, 1.08, e));
}
function y(e, t, n) {
	if (e < 2 || t < 2 || n <= 0) return 0;
	let r = e * t / 18e3 * n;
	return Math.max(1, Math.round(g(r, 0, 90)));
}
function b(e, t) {
	let n = e() < .4 ? 0 : 1, r = n === 0;
	return {
		along: t ? e() : e() * .05,
		across: g(e() * 1.2 - .1, -.08, 1.08),
		velocity: (r ? .028 : .055) + e() * (r ? .025 : .05),
		sizeRatio: r ? .42 + e() * .28 : .16 + e() * .16,
		phase: e() * Math.PI * 2,
		swayHz: .06 + e() * .1,
		swayAmp: .45 + e() * .9,
		depth: e(),
		seed: e() * 200,
		alpha: r ? .3 + e() * .14 : .42 + e() * .16,
		aspect: r ? 1.15 + e() * .9 : .75 + e() * .7,
		spin: (e() - .5) * .9,
		layer: n
	};
}
function x(e, t, n) {
	for (; e.length < t;) e.push(b(n, !0));
	e.length > t && (e.length = t);
}
function S(e, t, n, r, i) {
	switch (e) {
		case "up": return {
			x: t,
			y: i - n
		};
		case "down": return {
			x: t,
			y: n
		};
		case "left": return {
			x: r - n,
			y: t
		};
		case "right": return {
			x: n,
			y: t
		};
	}
}
function C(e, t, n, r) {
	let [i, a, o, s] = {
		up: [
			0,
			n,
			0,
			0
		],
		down: [
			0,
			0,
			0,
			n
		],
		left: [
			t,
			0,
			0,
			0
		],
		right: [
			0,
			0,
			t,
			0
		]
	}[r], c = e.createLinearGradient(i, a, o, s);
	c.addColorStop(0, "rgba(0, 0, 0, 1)"), c.addColorStop(.3, "rgba(0, 0, 0, 0.95)"), c.addColorStop(.68, "rgba(0, 0, 0, 0.78)"), c.addColorStop(1, "rgba(0, 0, 0, 0.38)"), e.save(), e.globalAlpha = 1, e.globalCompositeOperation = "destination-in", e.fillStyle = c, e.fillRect(0, 0, t, n), e.restore();
}
function w(e, t, n) {
	let { ctx: r, width: i, height: a } = t;
	if (r.clearRect(0, 0, i, a), e.length === 0 || i <= 0 || a <= 0) return;
	r.imageSmoothingEnabled = !0, r.imageSmoothingQuality = "high";
	let o = Math.min(i, a), s = t.direction === "up" || t.direction === "down", c = s ? a : i, l = s ? i : a;
	for (let s of e) {
		t.frozen || (s.along += s.velocity * t.speed * t.dt, s.along > 1.12 && Object.assign(s, b(n, !1)));
		let e = h(s.seed * .017 + t.time * .03, s.along * 2.2), u = h(s.across * 1.8 + s.seed * .013, s.along * 1.4 + t.time * .05), d = Math.sin(t.time * s.swayHz * Math.PI * 2 + s.phase) * s.swayAmp * t.drift, f = s.across * l + d + (u - .5) * t.drift * 1.4, p = c + o * s.sizeRatio, m = -o * .12 + s.along * p + (e - .5) * t.drift * .45, g = S(t.direction, f, m, i, a), _ = 1 + Math.sin(t.time * .55 + s.phase) * .045, y = .78 + s.along * .62, x = o * s.sizeRatio * y * _, C = s.alpha * v(s.along) * (.6 + s.depth * .5);
		C <= .004 || x < 2 || (r.save(), r.translate(g.x, g.y), r.rotate(s.spin + (u - .5) * .35), r.scale(s.aspect, s.layer === 0 ? .82 : .96), r.globalAlpha = C, r.drawImage(t.sprite, -x / 2, -x / 2, x, x), r.restore());
	}
	C(r, i, a, t.direction);
}
// src/sprite.ts
var T = {
	r: 231,
	g: 238,
	b: 246
};
function E(e) {
	if (typeof document > "u") return T;
	let t = document.createElement("canvas").getContext("2d");
	if (!t) return T;
	t.fillStyle = "#000000", t.fillStyle = e;
	let n = String(t.fillStyle), r = n.match(/^#([0-9a-f]{6})$/i);
	if (r?.[1]) {
		let e = r[1];
		return {
			r: Number.parseInt(e.slice(0, 2), 16),
			g: Number.parseInt(e.slice(2, 4), 16),
			b: Number.parseInt(e.slice(4, 6), 16)
		};
	}
	let i = n.match(/[\d.]+/g);
	return !i || i.length < 3 ? T : {
		r: Number(i[0]),
		g: Number(i[1]),
		b: Number(i[2])
	};
}
function D(e) {
	if (typeof document > "u") return null;
	let t = document.createElement("canvas");
	t.width = 384, t.height = 384;
	let n = t.getContext("2d");
	if (!n) return null;
	let { r, g: i, b: a } = E(e), o = (e, t, o, s) => {
		let c = n.createRadialGradient(e, t, o * .04, e, t, o);
		c.addColorStop(0, `rgba(${r}, ${i}, ${a}, ${s})`), c.addColorStop(.2, `rgba(${r}, ${i}, ${a}, ${s * .82})`), c.addColorStop(.42, `rgba(${r}, ${i}, ${a}, ${s * .4})`), c.addColorStop(.68, `rgba(${r}, ${i}, ${a}, ${s * .12})`), c.addColorStop(1, `rgba(${r}, ${i}, ${a}, 0)`), n.fillStyle = c, n.beginPath(), n.arc(e, t, o, 0, Math.PI * 2), n.fill();
	};
	return o(192, 207.36, 184.32, 1), o(138.24, 384 * .4, 384 * .3, .75), o(253.44, 168.96, 99.84, .55), t;
}
// src/mist.ts
var O = {
	mode: "parent",
	density: 1,
	opacity: .85,
	speed: 1,
	color: "#e7eef6",
	direction: "up",
	drift: 64,
	blur: 2,
	paused: !1,
	zIndex: 1,
	ignoreReducedMotion: !1
};
function k(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function A(e) {
	return {
		mode: e.mode ?? O.mode,
		density: e.density ?? O.density,
		opacity: e.opacity ?? O.opacity,
		speed: e.speed ?? O.speed,
		color: e.color ?? O.color,
		direction: e.direction ?? O.direction,
		drift: e.drift ?? O.drift,
		blur: e.blur ?? O.blur,
		paused: e.paused ?? O.paused,
		zIndex: e.zIndex ?? O.zIndex,
		ignoreReducedMotion: e.ignoreReducedMotion ?? O.ignoreReducedMotion
	};
}
function j(e) {
	let t = A(e), n = t.mode === "viewport", r = k(t.blur, 0, 48), i = {
		pointerEvents: "none",
		position: n ? "fixed" : "absolute",
		inset: "0",
		overflow: "hidden",
		zIndex: t.zIndex,
		opacity: k(t.opacity, 0, 1)
	};
	return n || (i.width = "100%", i.height = "100%"), r > 0 && (i.filter = `blur(${r}px)`), i;
}
function M(e) {
	let t = [], n = null, r = null, i = 0, a = !1, o = 0, s = 0, c = 0, l = 0, u = !1, d = !0, f = !0, p = !1, m = null, h = null, g = null, _ = () => A(e.getSettings());
	function v() {
		return _().paused || u && !_().ignoreReducedMotion;
	}
	function b() {
		return !v() && d && f && c > 1 && l > 1;
	}
	function S(e) {
		n && r === e || (r = e, n = D(e));
	}
	function C(r, i) {
		let a = e.getCanvas(), o = _();
		if (S(o.color), !a || !n || c <= 0 || l <= 0) return;
		let u = a.getContext("2d");
		if (!u) return;
		x(t, y(c, l, k(o.density, 0, 4)), Math.random);
		let d = {
			ctx: u,
			width: c,
			height: l,
			time: s,
			dt: i,
			speed: k(o.speed, 0, 8),
			drift: k(o.drift, 0, 400),
			direction: o.direction,
			sprite: n,
			frozen: r
		};
		w(t, d, Math.random);
	}
	function T() {
		if (typeof window > "u") return;
		let t = e.getRoot(), n = e.getCanvas();
		if (!t || !n) return;
		let r = t.getBoundingClientRect();
		c = r.width, l = r.height;
		let i = Math.min(window.devicePixelRatio || 1, 1.5), a = Math.max(1, Math.round(c * i)), o = Math.max(1, Math.round(l * i));
		(n.width !== a || n.height !== o) && (n.width = a, n.height = o), n.getContext("2d")?.setTransform(i, 0, 0, i, 0, 0), C(v() || !b(), 0), O();
	}
	function E(e) {
		i = window.requestAnimationFrame(E);
		let t = Math.min(.05, Math.max(0, (e - o) / 1e3));
		o = e, v() || (s += t), C(!1, t);
	}
	function O() {
		typeof window < "u" && (b() ? a || (a = !0, o = window.performance.now(), i = window.requestAnimationFrame(E)) : a && (a = !1, window.cancelAnimationFrame(i)));
	}
	function j() {
		u = m?.matches ?? !1, O(), v() && C(!0, 0);
	}
	function M() {
		d = document.visibilityState !== "hidden", O();
	}
	function N(e) {
		f = e.some((e) => e.isIntersecting), O();
	}
	function P() {
		if (p) return;
		let t = e.getRoot();
		t && typeof window < "u" && (p = !0, m = window.matchMedia("(prefers-reduced-motion: reduce)"), u = m.matches, d = document.visibilityState !== "hidden", h = new ResizeObserver(() => {
			T();
		}), h.observe(t), g = new IntersectionObserver(N), g.observe(t), document.addEventListener("visibilitychange", M), m.addEventListener("change", j), T());
	}
	function F() {
		p && typeof window < "u" && (p = !1, a = !1, window.cancelAnimationFrame(i), h?.disconnect(), g?.disconnect(), document.removeEventListener("visibilitychange", M), m?.removeEventListener("change", j), h = null, g = null, m = null);
	}
	function I() {
		p && (a || C(v(), 0), O());
	}
	return {
		start: P,
		stop: F,
		sync: I
	};
}
// src/VaporOverlay.vue
var N = /* @__PURE__ */ r({
	name: "VaporOverlay",
	__name: "VaporOverlay",
	props: /*@__PURE__*/ i({
		mode: {},
		density: {},
		opacity: {},
		speed: {},
		color: {},
		direction: {},
		drift: {},
		blur: {},
		paused: { type: Boolean },
		zIndex: {},
		ignoreReducedMotion: { type: Boolean }
	}, O),
	setup(r) {
		let i = r, d = l(null), f = l(null), p = e(() => j(i)), m = M({
			getRoot: () => d.value,
			getCanvas: () => f.value,
			getSettings: () => i
		});
		return u(() => [
			i.density,
			i.speed,
			i.color,
			i.direction,
			i.drift,
			i.paused,
			i.ignoreReducedMotion,
			i.mode
		], () => {
			m.sync();
		}), o(() => {
			m.start();
		}), s(() => {
			m.stop();
		}), (e, r) => (c(), t("div", {
			ref_key: "rootEl",
			ref: d,
			"data-vapor-overlay": "",
			"aria-hidden": "true",
			style: a(p.value)
		}, [n("canvas", {
			ref_key: "canvasEl",
			ref: f,
			"aria-hidden": "true",
			style: {
				display: "block",
				width: "100%",
				height: "100%",
				"pointer-events": "none"
			}
		}, null, 512)], 4));
	}
}), P = N;
export { N as VaporOverlay, P as default };

//# sourceMappingURL=vue-vapor-overlay.js.map