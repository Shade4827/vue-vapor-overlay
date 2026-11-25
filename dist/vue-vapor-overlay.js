import { computed as e, createElementBlock as t, createElementVNode as n, defineComponent as r, normalizeStyle as i, onMounted as a, onUnmounted as o, openBlock as s, ref as c, watch as l } from "vue";
// src/noise.ts
function u(e) {
	return e * e * e * (e * (e * 6 - 15) + 10);
}
function d(e, t, n) {
	return e + (t - e) * n;
}
function f(e, t) {
	let n = Math.imul(e | 0, 374761393) + Math.imul(t | 0, 668265263);
	return n = Math.imul(n ^ n >>> 13, 1274126177), ((n ^ n >>> 16) >>> 0) / 4294967295;
}
function p(e, t) {
	let n = Math.floor(e), r = Math.floor(t), i = u(e - n), a = u(t - r), o = f(n, r), s = f(n + 1, r), c = f(n, r + 1), l = f(n + 1, r + 1);
	return d(d(o, s, i), d(c, l, i), a);
}
function m(e, t) {
	let n = 0, r = .5, i = 1, a = 0;
	for (let o = 0; o < 4; o += 1) n += r * p(e * i, t * i), a += r, i *= 2, r *= .5;
	return n / a;
}
// src/engine.ts
function h(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function g(e, t, n) {
	let r = h((n - e) / (t - e), 0, 1);
	return r * r * (3 - 2 * r);
}
function _(e) {
	return g(0, .14, e) * (1 - g(.58, 1.08, e));
}
function v(e, t, n) {
	if (e < 2 || t < 2 || n <= 0) return 0;
	let r = e * t / 18e3 * n;
	return Math.max(1, Math.round(h(r, 0, 90)));
}
function y(e, t) {
	let n = e() < .4 ? 0 : 1, r = n === 0;
	return {
		along: t ? e() : e() * .05,
		across: h(e() * 1.2 - .1, -.08, 1.08),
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
function b(e, t, n) {
	for (; e.length < t;) e.push(y(n, !0));
	e.length > t && (e.length = t);
}
function x(e, t, n, r, i) {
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
function S(e, t, n, r) {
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
function C(e, t, n) {
	let { ctx: r, width: i, height: a } = t;
	if (r.clearRect(0, 0, i, a), e.length === 0 || i <= 0 || a <= 0) return;
	r.imageSmoothingEnabled = !0, r.imageSmoothingQuality = "high";
	let o = Math.min(i, a), s = t.direction === "up" || t.direction === "down", c = s ? a : i, l = s ? i : a;
	for (let s of e) {
		t.frozen || (s.along += s.velocity * t.speed * t.dt, s.along > 1.12 && Object.assign(s, y(n, !1)));
		let e = m(s.seed * .017 + t.time * .03, s.along * 2.2), u = m(s.across * 1.8 + s.seed * .013, s.along * 1.4 + t.time * .05), d = Math.sin(t.time * s.swayHz * Math.PI * 2 + s.phase) * s.swayAmp * t.drift, f = s.across * l + d + (u - .5) * t.drift * 1.4, p = c + o * s.sizeRatio, h = -o * .12 + s.along * p + (e - .5) * t.drift * .45, g = x(t.direction, f, h, i, a), v = 1 + Math.sin(t.time * .55 + s.phase) * .045, b = .78 + s.along * .62, S = o * s.sizeRatio * b * v, C = s.alpha * _(s.along) * (.6 + s.depth * .5);
		C <= .004 || S < 2 || (r.save(), r.translate(g.x, g.y), r.rotate(s.spin + (u - .5) * .35), r.scale(s.aspect, s.layer === 0 ? .82 : .96), r.globalAlpha = C, r.drawImage(t.sprite, -S / 2, -S / 2, S, S), r.restore());
	}
	S(r, i, a, t.direction);
}
// src/sprite.ts
var w = {
	r: 231,
	g: 238,
	b: 246
};
function T(e) {
	if (typeof document > "u") return w;
	let t = document.createElement("canvas").getContext("2d");
	if (!t) return w;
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
	return !i || i.length < 3 ? w : {
		r: Number(i[0]),
		g: Number(i[1]),
		b: Number(i[2])
	};
}
function E(e) {
	if (typeof document > "u") return null;
	let t = document.createElement("canvas");
	t.width = 384, t.height = 384;
	let n = t.getContext("2d");
	if (!n) return null;
	let { r, g: i, b: a } = T(e), o = (e, t, o, s) => {
		let c = n.createRadialGradient(e, t, o * .04, e, t, o);
		c.addColorStop(0, `rgba(${r}, ${i}, ${a}, ${s})`), c.addColorStop(.2, `rgba(${r}, ${i}, ${a}, ${s * .82})`), c.addColorStop(.42, `rgba(${r}, ${i}, ${a}, ${s * .4})`), c.addColorStop(.68, `rgba(${r}, ${i}, ${a}, ${s * .12})`), c.addColorStop(1, `rgba(${r}, ${i}, ${a}, 0)`), n.fillStyle = c, n.beginPath(), n.arc(e, t, o, 0, Math.PI * 2), n.fill();
	};
	return o(192, 207.36, 184.32, 1), o(138.24, 384 * .4, 384 * .3, .75), o(253.44, 168.96, 99.84, .55), t;
}
// src/VaporOverlay.vue
var D = /* @__PURE__ */ r({
	name: "VaporOverlay",
	__name: "VaporOverlay",
	props: {
		mode: { default: "parent" },
		density: { default: 1 },
		opacity: { default: .85 },
		speed: { default: 1 },
		color: { default: "#e7eef6" },
		direction: { default: "up" },
		drift: { default: 64 },
		blur: { default: 2 },
		paused: {
			type: Boolean,
			default: !1
		},
		zIndex: { default: 1 },
		ignoreReducedMotion: {
			type: Boolean,
			default: !1
		}
	},
	setup(r) {
		let u = r, d = c(null), f = c(null), p = e(() => {
			let e = u.mode === "viewport", t = A(u.blur, 0, 48);
			return {
				pointerEvents: "none",
				position: e ? "fixed" : "absolute",
				inset: "0",
				width: e ? void 0 : "100%",
				height: e ? void 0 : "100%",
				overflow: "hidden",
				zIndex: u.zIndex,
				opacity: A(u.opacity, 0, 1),
				filter: t > 0 ? `blur(${t}px)` : void 0
			};
		}), m = [], h = null, g = 0, _ = !1, y = 0, x = 0, S = 0, w = 0, T = !1, D = !0, O = !0, k = () => {};
		function A(e, t, n) {
			return Math.min(n, Math.max(t, e));
		}
		function j() {
			return u.paused || T && !u.ignoreReducedMotion;
		}
		function M() {
			return !j() && D && O && S > 1 && w > 1;
		}
		function N(e, t) {
			let n = f.value;
			if (!n || !h || S <= 0 || w <= 0) return;
			let r = n.getContext("2d");
			if (!r) return;
			b(m, v(S, w, A(u.density, 0, 4)), Math.random);
			let i = {
				ctx: r,
				width: S,
				height: w,
				time: x,
				dt: t,
				speed: A(u.speed, 0, 8),
				drift: A(u.drift, 0, 400),
				direction: u.direction,
				sprite: h,
				frozen: e
			};
			C(m, i, Math.random);
		}
		function P() {
			if (typeof window > "u") return;
			let e = d.value, t = f.value;
			if (!e || !t) return;
			let n = e.getBoundingClientRect();
			S = n.width, w = n.height;
			let r = Math.min(window.devicePixelRatio || 1, 1.5), i = Math.max(1, Math.round(S * r)), a = Math.max(1, Math.round(w * r));
			(t.width !== i || t.height !== a) && (t.width = i, t.height = a), t.getContext("2d")?.setTransform(r, 0, 0, r, 0, 0), N(j() || !M(), 0), I();
		}
		function F(e) {
			g = window.requestAnimationFrame(F);
			let t = Math.min(.05, Math.max(0, (e - y) / 1e3));
			y = e, j() || (x += t), N(!1, t);
		}
		function I() {
			typeof window < "u" && (M() ? _ || (_ = !0, y = window.performance.now(), g = window.requestAnimationFrame(F)) : _ && (_ = !1, window.cancelAnimationFrame(g)));
		}
		function L() {
			h = E(u.color);
		}
		return l(() => u.color, () => {
			L(), _ || N(!0, 0);
		}), l(() => [
			u.density,
			u.speed,
			u.drift,
			u.direction,
			u.paused,
			u.ignoreReducedMotion,
			u.mode
		], () => {
			_ || N(j(), 0), I();
		}), a(() => {
			let e = d.value;
			if (!e || typeof window > "u") return;
			L();
			let t = window.matchMedia("(prefers-reduced-motion: reduce)");
			T = t.matches, D = document.visibilityState !== "hidden";
			let n = () => {
				T = t.matches, I(), j() && N(!0, 0);
			}, r = () => {
				D = document.visibilityState !== "hidden", I();
			}, i = (e) => {
				O = e.some((e) => e.isIntersecting), I();
			}, a = new ResizeObserver(() => {
				P();
			});
			a.observe(e);
			let o = new IntersectionObserver(i);
			o.observe(e), document.addEventListener("visibilitychange", r), t.addEventListener("change", n), P(), k = () => {
				_ = !1, window.cancelAnimationFrame(g), a.disconnect(), o.disconnect(), document.removeEventListener("visibilitychange", r), t.removeEventListener("change", n);
			};
		}), o(() => {
			k();
		}), (e, r) => (s(), t("div", {
			ref_key: "rootEl",
			ref: d,
			"data-vapor-overlay": "",
			"aria-hidden": "true",
			style: i(p.value)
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
}), O = D;
export { D as VaporOverlay, O as default };

//# sourceMappingURL=vue-vapor-overlay.js.map