// src/io/types.ts
var e = class extends Error {
	constructor(e) {
		super(e), this.name = "StructureParseError";
	}
}, t = (e, t, n) => e.substring(t - 1, n);
function n(n, r = "structure") {
	let i = [], a = [], o = [], s = "", c = "", l = 0, u = !0, d = n.split(/\r?\n/);
	for (let n = 0; n < d.length; n++) {
		let r = d[n], o = r.substring(0, 6);
		if (o === "MODEL ") l++, u = l === 1;
		else if (o === "ENDMDL") l >= 1 && (u = !1);
		else if (o === "HEADER") s = t(r, 63, 66).trim();
		else if (o === "TITLE ") c += (c ? " " : "") + t(r, 11, 80).trim();
		else if (o === "HELIX ") a.push({
			type: "H",
			start: {
				chainId: t(r, 20, 20).trim(),
				resSeq: parseInt(t(r, 22, 25), 10),
				iCode: t(r, 26, 26).trim()
			},
			end: {
				chainId: t(r, 32, 32).trim(),
				resSeq: parseInt(t(r, 34, 37), 10),
				iCode: t(r, 38, 38).trim()
			}
		});
		else if (o === "SHEET ") a.push({
			type: "E",
			start: {
				chainId: t(r, 22, 22).trim(),
				resSeq: parseInt(t(r, 23, 26), 10),
				iCode: t(r, 27, 27).trim()
			},
			end: {
				chainId: t(r, 33, 33).trim(),
				resSeq: parseInt(t(r, 34, 37), 10),
				iCode: t(r, 38, 38).trim()
			}
		});
		else if ((o === "ATOM  " || o === "HETATM") && u) {
			if (r.length < 54) throw new e(`PDB line ${n + 1}: ATOM record too short`);
			let a = parseFloat(t(r, 31, 38)), s = parseFloat(t(r, 39, 46)), c = parseFloat(t(r, 47, 54)), l = parseInt(t(r, 23, 26), 10);
			if (!Number.isFinite(a) || !Number.isFinite(s) || !Number.isFinite(c) || !Number.isFinite(l)) throw new e(`PDB line ${n + 1}: invalid coordinates or residue number`);
			let u = t(r, 13, 16).trim(), d = t(r, 77, 78).trim();
			d || (d = u.replace(/[^A-Za-z]/g, "").charAt(0)), i.push({
				record: o === "ATOM  " ? "ATOM" : "HETATM",
				name: u,
				altLoc: t(r, 17, 17).trim(),
				resName: t(r, 18, 20).trim(),
				chainId: t(r, 22, 22).trim(),
				resSeq: l,
				iCode: t(r, 27, 27).trim(),
				x: a,
				y: s,
				z: c,
				occupancy: parseFloat(t(r, 55, 60)) || 1,
				bFactor: parseFloat(t(r, 61, 66)) || 0,
				element: d.toUpperCase()
			});
		}
	}
	if (l > 1 && o.push(`File contains ${l} models; only MODEL 1 is used.`), i.length === 0) throw new e("No ATOM/HETATM records found in PDB file.");
	return {
		id: s || r,
		title: c,
		format: "pdb",
		atoms: i,
		ssRanges: a,
		notes: o
	};
}
// src/io/mmcif.ts
function r(e) {
	let t = [], n = e.split(/\r?\n/);
	for (let e = 0; e < n.length; e++) {
		let r = n[e];
		if (r.startsWith(";")) {
			let i = [r.substring(1)];
			for (e++; e < n.length && !n[e].startsWith(";");) i.push(n[e++]);
			t.push("\0" + i.join("\n").trim());
			continue;
		}
		let i = 0, a = r.length;
		for (; i < a;) {
			let e = r[i];
			if (e === " " || e === "	") {
				i++;
				continue;
			}
			if (e === "#") break;
			if (e === "'" || e === "\"") {
				let n = i + 1;
				for (; n < a && (r[n] !== e || n + 1 !== a && r[n + 1] !== " " && r[n + 1] !== "	");) n++;
				t.push("\0" + r.substring(i + 1, n)), i = n + 1;
				continue;
			}
			let n = i;
			for (; n < a && r[n] !== " " && r[n] !== "	";) n++;
			t.push(r.substring(i, n)), i = n;
		}
	}
	return t;
}
var i = (e) => e.charCodeAt(0) === 0 ? e.substring(1) : e === "?" || e === "." ? null : e;
function a(t, n) {
	let a = r(t), o = /* @__PURE__ */ new Map(), s = 0, c = 0;
	for (; s < a.length;) {
		let t = a[s];
		if (t.startsWith("data_")) {
			if (++c > 1) break;
			s++;
		} else if (t === "loop_") {
			s++;
			let t = [], r = "";
			for (; s < a.length && a[s].startsWith("_");) {
				let [e, n] = a[s].substring(1).split(".");
				r = e, t.push(n), s++;
			}
			let c = [], l = n.has(r);
			for (; s < a.length;) {
				let e = a[s];
				if (e.charCodeAt(0) !== 0 && (e.startsWith("_") || e === "loop_" || e.startsWith("data_"))) break;
				(c.length === 0 || c[c.length - 1].length === t.length) && c.push([]), c[c.length - 1].push(l ? i(e) : null), s++;
			}
			if (l) {
				if (c.length && c[c.length - 1].length !== t.length) throw new e(`mmCIF loop _${r}: value count does not match field count`);
				o.set(r, {
					fields: t,
					rows: c
				});
			}
		} else if (t.startsWith("_")) {
			let [e, r] = t.substring(1).split("."), c = s + 1 < a.length ? i(a[s + 1]) : null;
			if (n.has(e)) {
				let t = o.get(e);
				t || o.set(e, t = {
					fields: [],
					rows: [[]]
				}), t.fields.push(r), t.rows[0].push(c);
			}
			s += 2;
		} else s++;
	}
	return o;
}
function o(e) {
	let t = new Map(e.fields.map((e, t) => [e, t]));
	return (e, ...n) => {
		for (let r of n) {
			let n = t.get(r);
			if (n !== void 0 && e[n] !== null) return e[n];
		}
		return null;
	};
}
function s(t, n = "structure") {
	let r = a(t, /* @__PURE__ */ new Set([
		"atom_site",
		"struct_conf",
		"struct_sheet_range",
		"struct",
		"entry"
	])), i = r.get("atom_site");
	if (!i || i.rows.length === 0) throw new e("mmCIF file has no _atom_site records.");
	let s = o(i), c = [], l = [], u = null, d = /* @__PURE__ */ new Set();
	for (let t of i.rows) {
		let n = s(t, "pdbx_PDB_model_num") ?? "1";
		if (d.add(n), u === null && (u = n), n !== u) continue;
		let r = parseFloat(s(t, "Cartn_x") ?? ""), i = parseFloat(s(t, "Cartn_y") ?? ""), a = parseFloat(s(t, "Cartn_z") ?? ""), o = s(t, "auth_seq_id", "label_seq_id"), c = o === null ? NaN : parseInt(o, 10);
		if (!Number.isFinite(r) || !Number.isFinite(i) || !Number.isFinite(a)) throw new e("mmCIF _atom_site contains invalid coordinates.");
		let f = s(t, "auth_atom_id", "label_atom_id") ?? "";
		l.push({
			record: s(t, "group_PDB") === "HETATM" ? "HETATM" : "ATOM",
			name: f,
			altLoc: s(t, "label_alt_id") ?? "",
			resName: s(t, "auth_comp_id", "label_comp_id") ?? "UNK",
			chainId: s(t, "auth_asym_id", "label_asym_id") ?? "",
			resSeq: Number.isFinite(c) ? c : 0,
			iCode: s(t, "pdbx_PDB_ins_code") ?? "",
			x: r,
			y: i,
			z: a,
			occupancy: parseFloat(s(t, "occupancy") ?? "1") || 1,
			bFactor: parseFloat(s(t, "B_iso_or_equiv") ?? "0") || 0,
			element: (s(t, "type_symbol") ?? f.charAt(0)).toUpperCase()
		});
	}
	d.size > 1 && c.push(`File contains ${d.size} models; only model ${u} is used.`);
	let f = [], p = r.get("struct_conf");
	if (p) {
		let e = o(p);
		for (let t of p.rows) (e(t, "conf_type_id") ?? "").startsWith("HELX") && f.push({
			type: "H",
			start: {
				chainId: e(t, "beg_auth_asym_id", "beg_label_asym_id") ?? "",
				resSeq: parseInt(e(t, "beg_auth_seq_id", "beg_label_seq_id") ?? "0", 10),
				iCode: e(t, "pdbx_beg_PDB_ins_code") ?? ""
			},
			end: {
				chainId: e(t, "end_auth_asym_id", "end_label_asym_id") ?? "",
				resSeq: parseInt(e(t, "end_auth_seq_id", "end_label_seq_id") ?? "0", 10),
				iCode: e(t, "pdbx_end_PDB_ins_code") ?? ""
			}
		});
	}
	let m = r.get("struct_sheet_range");
	if (m) {
		let e = o(m);
		for (let t of m.rows) f.push({
			type: "E",
			start: {
				chainId: e(t, "beg_auth_asym_id", "beg_label_asym_id") ?? "",
				resSeq: parseInt(e(t, "beg_auth_seq_id", "beg_label_seq_id") ?? "0", 10),
				iCode: e(t, "pdbx_beg_PDB_ins_code") ?? ""
			},
			end: {
				chainId: e(t, "end_auth_asym_id", "end_label_asym_id") ?? "",
				resSeq: parseInt(e(t, "end_auth_seq_id", "end_label_seq_id") ?? "0", 10),
				iCode: e(t, "pdbx_end_PDB_ins_code") ?? ""
			}
		});
	}
	let h = r.get("entry"), g = r.get("struct");
	return {
		id: h && o(h)(h.rows[0], "id") || n,
		title: g && o(g)(g.rows[0], "title") || "",
		format: "mmcif",
		atoms: l,
		ssRanges: f,
		notes: c
	};
}
// src/model/ss.ts
var c = (e, t) => [
	e[3 * t],
	e[3 * t + 1],
	e[3 * t + 2]
], l = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]);
function u(e, t, n, r, i, a) {
	let o = [];
	return i !== "computed" && r.length > 0 ? {
		ss: d(e, t, r, o),
		source: "file",
		notes: o
	} : (i === "file" && o.push("No secondary-structure records in file; falling back to computed assignment."), a ? (o.push("Secondary structure computed from CA geometry only (approximate)."), {
		ss: p(e, t, n),
		source: "computed-ca",
		notes: o
	}) : (o.push("Secondary structure computed from backbone hydrogen bonds (DSSP-like, H and E only)."), {
		ss: f(e, t, n),
		source: "computed-dssp",
		notes: o
	}));
}
function d(e, t, n, r) {
	let i = e.map(() => "C"), a = (e, t, n) => `${e}|${t}|${n}`, o = /* @__PURE__ */ new Map();
	e.forEach((e, t) => {
		let n = a(e.chainId, e.resSeq, e.iCode);
		o.has(n) || o.set(n, t);
	});
	let s = 0;
	for (let e of ["E", "H"]) for (let r of n) {
		if (r.type !== e) continue;
		let n = o.get(a(r.start.chainId, r.start.resSeq, r.start.iCode)), c = o.get(a(r.end.chainId, r.end.resSeq, r.end.iCode));
		if (n === void 0 || c === void 0 || c < n || t[n] !== t[c]) s++;
		else for (let t = n; t <= c; t++) i[t] = e;
	}
	return s && r.push(`${s} secondary-structure record(s) referenced residues not present; ignored.`), i;
}
function f(e, t, n) {
	let r = e.length, i = Array(r).fill("C"), a = e.map((e) => e.n >= 0 && e.ca >= 0 && e.c >= 0 && e.o >= 0), o = Array(r).fill(!1);
	for (let i = 0; i + 1 < r; i++) a[i] && a[i + 1] && t[i] === t[i + 1] && (o[i] = l(c(n, e[i].c), c(n, e[i + 1].n)) < 2.5);
	let s = e.map((t, r) => {
		if (!a[r] || r === 0 || !o[r - 1] || t.name === "PRO") return null;
		let i = c(n, t.n), s = c(n, e[r - 1].c), l = c(n, e[r - 1].o), u = [
			s[0] - l[0],
			s[1] - l[1],
			s[2] - l[2]
		], d = Math.hypot(...u) || 1;
		return [
			i[0] + u[0] / d,
			i[1] + u[1] / d,
			i[2] + u[2] / d
		];
	}), u = /* @__PURE__ */ new Map(), d = e.map((e) => c(n, e.ca)), f = (e) => `${Math.floor(e[0] / 9)},${Math.floor(e[1] / 9)},${Math.floor(e[2] / 9)}`;
	d.forEach((e, t) => {
		let n = f(e);
		(u.get(n) ?? u.set(n, []).get(n)).push(t);
	});
	let p = d.map(() => []);
	d.forEach((e, t) => {
		let n = Math.floor(e[0] / 9), r = Math.floor(e[1] / 9), i = Math.floor(e[2] / 9);
		for (let a = -1; a <= 1; a++) for (let o = -1; o <= 1; o++) for (let s = -1; s <= 1; s++) {
			let c = u.get(`${n + a},${r + o},${i + s}`);
			if (c) for (let n of c) n !== t && l(e, d[n]) < 9 && p[t].push(n);
		}
	});
	let m = /* @__PURE__ */ new Set();
	for (let t = 0; t < r; t++) {
		if (!a[t]) continue;
		let i = c(n, e[t].o), o = c(n, e[t].c);
		for (let a of p[t]) {
			let u = s[a];
			if (!u || Math.abs(t - a) < 2) continue;
			let d = c(n, e[a].n);
			27.888 * (1 / l(i, d) + 1 / l(o, u) - 1 / l(i, u) - 1 / l(o, d)) < -.5 && m.add(t * r + a);
		}
	}
	let h = (e, t) => e >= 0 && t >= 0 && e < r && t < r && m.has(e * r + t), g = (e, t) => {
		for (let n = e; n < t; n++) if (!o[n]) return !1;
		return !0;
	};
	for (let e = 1; e + 4 < r; e++) if (h(e - 1, e + 3) && h(e, e + 4) && g(e - 1, e + 4)) for (let t = e; t <= e + 3; t++) i[t] = "H";
	let _ = /* @__PURE__ */ new Map(), v = (e, t, n) => {
		(_.get(e) ?? _.set(e, /* @__PURE__ */ new Set()).get(e)).add(`${n}${t}`);
	};
	for (let e = 1; e + 1 < r; e++) if (g(e - 1, e + 1)) for (let t of p[e]) {
		if (t <= e + 2 || t + 1 >= r || !g(t - 1, t + 1)) continue;
		let n = h(e - 1, t) && h(t, e + 1) || h(t - 1, e) && h(e, t + 1), i = h(e, t) && h(t, e) || h(e - 1, t + 1) && h(t - 1, e + 1);
		n && (v(e, t, "p"), v(t, e, "p")), i && (v(e, t, "a"), v(t, e, "a"));
	}
	for (let [e, t] of _) for (let n of t) {
		let t = n[0], r = parseInt(n.substring(1), 10), a = t === "p" ? [`p${r + 1}`, `p${r - 1}`] : [`a${r - 1}`, `a${r + 1}`], o = _.get(e - 1), s = _.get(e + 1);
		(o && o.has(a[1]) || s && s.has(a[0])) && i[e] !== "H" && (i[e] = "E");
	}
	for (let e = 1; e + 1 < r; e++) i[e] === "C" && i[e - 1] === "E" && i[e + 1] === "E" && g(e - 1, e + 1) && (i[e] = "E");
	return i;
}
function p(e, t, n) {
	let r = e.length, i = e.map((e) => c(n, e.ca)), a = Array(r).fill("C"), o = (e, n) => n < r && t[e] === t[n] && (n === e || l(i[n - 1], i[n]) < 4.3), s = (e, t) => {
		for (let n = e; n <= t; n++) if (!o(e, n)) return !1;
		return !0;
	}, u = (e, t, n, r) => {
		let i = m(t, e), a = m(n, t), o = m(r, n), s = g(i, a), c = g(a, o);
		return Math.atan2(Math.hypot(...a) * h(i, c), h(s, c)) * 180 / Math.PI;
	}, d = Array(r).fill(!1);
	for (let e = 0; e + 4 < r; e++) {
		if (!s(e, e + 4)) continue;
		let t = l(i[e], i[e + 3]), n = l(i[e], i[e + 4]), r = u(i[e], i[e + 1], i[e + 2], i[e + 3]);
		d[e] = t > 4.2 && t < 5.9 && n > 5.3 && n < 7 && r > 25 && r < 85;
	}
	for (let e = 0; e + 1 < r; e++) if (d[e] && d[e + 1]) for (let t = e; t <= e + 4; t++) a[t] = "H";
	let f = i.map((e, t) => t >= 1 && t + 1 < r && s(t - 1, t + 1) && l(i[t - 1], i[t + 1]) > 6);
	for (let e = 0; e < r; e++) if (f[e] && a[e] !== "H") {
		for (let t = 0; t < r; t++) if (!(Math.abs(e - t) < 3 || !f[t]) && l(i[e], i[t]) < 5.5) {
			a[e] = "E";
			break;
		}
	}
	for (let e = 0; e < r; e++) a[e] === "E" && a[e - 1] !== "E" && a[e + 1] !== "E" && (a[e] = "C");
	return a;
}
var m = (e, t) => [
	e[0] - t[0],
	e[1] - t[1],
	e[2] - t[2]
], h = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], g = (e, t) => [
	e[1] * t[2] - e[2] * t[1],
	e[2] * t[0] - e[0] * t[2],
	e[0] * t[1] - e[1] * t[0]
], _ = new Set("ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL SEC PYL MSE ASX GLX UNK HYP MLY SEP TPO PTR CSO CME KCX LLP".split(" ")), v = new Set("A C G U T I N DA DC DG DT DU DI DN".split(" "));
function y(t, n = {}) {
	let r = [...t.notes], i = /* @__PURE__ */ new Map(), a = [], o = 0;
	t.atoms.forEach((e, t) => {
		if (!e.altLoc) return a.push(t);
		let n = `${e.chainId}|${e.resSeq}|${e.iCode}`, r = i.get(n);
		r === void 0 ? (i.set(n, e.altLoc), a.push(t)) : r === e.altLoc ? a.push(t) : o++;
	}), o && r.push(`Alternate locations: kept the first altLoc per residue, ignored ${o} atoms.`);
	let s = new Float64Array(a.length * 3), c = [], l = [], d = [];
	a.forEach((e, n) => {
		let r = t.atoms[e];
		s[3 * n] = r.x, s[3 * n + 1] = r.y, s[3 * n + 2] = r.z, c.push(r.name), l.push(r.element), d.push(r.altLoc);
	});
	let f = [], p = null;
	a.forEach((e, n) => {
		let r = t.atoms[e];
		if (p && p.chainId === r.chainId && p.resSeq === r.resSeq && p.iCode === r.iCode && p.name === r.resName || (p = {
			chainId: r.chainId,
			resSeq: r.resSeq,
			iCode: r.iCode,
			name: r.resName,
			n: -1,
			ca: -1,
			c: -1,
			o: -1,
			atom: r.record === "ATOM",
			first: n,
			last: n,
			p: -1,
			o5: -1,
			c4: -1,
			c1: -1
		}, f.push(p)), p.last = n, r.name === "N" && p.n < 0) p.n = n;
		else if (r.name === "CA" && p.ca < 0 && r.element !== "CA") p.ca = n;
		else if (r.name === "C" && p.c < 0) p.c = n;
		else if ((r.name === "O" || r.name === "OT1") && p.o < 0) p.o = n;
		else if (r.name === "P" && p.p < 0) p.p = n;
		else {
			let e = r.name.replace("*", "'");
			e === "O5'" && p.o5 < 0 ? p.o5 = n : e === "C4'" && p.c4 < 0 ? p.c4 = n : e === "C1'" && p.c1 < 0 && (p.c1 = n);
		}
	});
	let m = (e, t) => Math.hypot(s[3 * e] - s[3 * t], s[3 * e + 1] - s[3 * t + 1], s[3 * e + 2] - s[3 * t + 2]);
	for (let e of f) if (e.ca >= 0 && (_.has(e.name) || e.atom && e.n >= 0 && e.c >= 0)) e.kind = "protein";
	else if (e.ca < 0 && (v.has(e.name) || e.c1 >= 0 && e.c4 >= 0)) {
		let t = e.p >= 0 ? e.p : e.o5 >= 0 ? e.o5 : e.c4;
		t >= 0 && (e.kind = "nucleic", e.ca = t);
	}
	let h = f.filter((e) => e.kind === "nucleic");
	h.forEach((e, t) => {
		let n = (t) => !!t && t.chainId === e.chainId && m(e.ca, t.ca) < 8.5;
		!n(h[t - 1]) && !n(h[t + 1]) && (e.kind = void 0);
	});
	let g = f.filter((e) => e.kind !== void 0);
	if (g.length === 0) throw new e("No protein or nucleic acid residues found.");
	let y = [], b = [];
	g.forEach((e, t) => {
		let n = y[y.length - 1];
		n && n.id === e.chainId && g[t - 1].chainId === e.chainId && g[t - 1].kind === e.kind || (n && (n.residueEnd = t), y.push({
			index: y.length,
			id: e.chainId,
			residueStart: t,
			residueEnd: g.length
		})), b.push(y.length - 1);
	});
	let x = g.map((e, t) => e.kind === "protein" ? t : -1).filter((e) => e >= 0), S = x.filter((e) => g[e].n >= 0 && g[e].c >= 0 && g[e].o >= 0).length, C = x.length > 0 && S < x.length * .5, w = g.length - x.length;
	w && r.push(`${w} nucleotide(s): the backbone is drawn through the phosphorus atoms, each base as a slab from the backbone to its N1 (purine) or N3 (pyrimidine) atom.`), C && r.push("CA-only (or mostly CA-only) structure: ribbon orientation and secondary structure are inferred from CA geometry.");
	let T = n.ss ?? "auto", E = g.map(() => "C"), D = "none";
	if (x.length) {
		let e = u(x.map((e) => g[e]), x.map((e) => b[e]), s, t.ssRanges, T, C);
		x.forEach((t, n) => E[t] = e.ss[n]), D = e.source, r.push(...e.notes);
	}
	let O = g.map((e, t) => Object.freeze({
		index: t,
		chainIndex: b[t],
		chainId: e.chainId,
		resSeq: e.resSeq,
		iCode: e.iCode,
		name: e.name,
		kind: e.kind,
		n: e.n,
		ca: e.ca,
		c: e.c,
		o: e.o,
		atomStart: e.first,
		atomEnd: e.last + 1,
		ss: E[t]
	}));
	return Object.freeze({
		id: t.id,
		title: t.title,
		format: t.format,
		coords: s,
		atomNames: Object.freeze(c),
		atomElements: Object.freeze(l),
		atomAltLocs: Object.freeze(d),
		residues: Object.freeze(O),
		chains: Object.freeze(y.map((e) => Object.freeze(e))),
		ssSource: D,
		caOnly: C,
		notes: Object.freeze(r)
	});
}
// src/io/load.ts
function b(t, n = "") {
	let r = n.toLowerCase();
	if (r.endsWith(".cif") || r.endsWith(".mmcif")) return "mmcif";
	if (r.endsWith(".pdb") || r.endsWith(".ent")) return "pdb";
	let i = t.slice(0, 4e3);
	if (/^data_/m.test(i) || /^_atom_site\./m.test(t.slice(0, 2e5))) return "mmcif";
	if (/^(ATOM  |HETATM|HEADER|MODEL )/m.test(i)) return "pdb";
	throw new e("Unrecognised file: expected PDB (.pdb) or mmCIF (.cif/.mmcif) text.");
}
function x(t, r = "") {
	if (!t || !t.trim()) throw new e("File is empty.");
	let i = r.replace(/^.*[\\/]/, "").replace(/\.(pdb|ent|cif|mmcif)$/i, "") || "structure";
	return b(t, r) === "mmcif" ? s(t, i) : n(t, i);
}
function S(e, t = "", n = {}) {
	return y(x(e, t), n);
}
// src/art/types.ts
var C = {
	color: [
		.12,
		.1,
		.09
	],
	color2: [
		.12,
		.1,
		.09
	],
	width: 1.1,
	widthVar: 0,
	breaks: 0,
	double: 0,
	wobble: 0,
	crease: 0,
	misregister: [0, 0],
	pooling: 0,
	opacity: 1,
	softness: .6,
	frequency: 1,
	dissolve: 0,
	dissolveWidth: 0
}, w = [
	{
		id: "normal",
		label: "Scientific",
		technique: "Ribbon drawing after Jane Richardson: spiral-ribbon helices, flat β-arrows and rope loops, pen outline and soft pastel colour by secondary structure.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 2.5,
			helixThickness: .3,
			strandWidth: 2.2,
			strandThickness: .55,
			arrowWidth: 3.7,
			coilRadius: .3,
			flatness: 14
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  // pastel sticks: the helix ribbon has a brown outer face and a golden inner face, strands are green, ropes grey-buff\n  vec3 helixOut = vec3(0.60, 0.44, 0.33);\n  vec3 helixIn  = vec3(0.95, 0.74, 0.42);\n  vec3 strand   = vec3(0.52, 0.80, 0.68);\n  vec3 coil     = vec3(0.74, 0.67, 0.60);\n  vec3 helix = mix(helixIn, helixOut, sstep(-0.4, 0.4, s.faceY));\n  // where a strand meets a loop the interpolated code passes through the helix value: only a constant code is a helix\n  float still = 1.0 - step(0.0005, fwidth(vSurf.w));\n  float isHelix = still * step(0.5, s.ss) * step(s.ss, 1.5);\n  vec3 base = mix(mix(coil, strand, step(1.0, vSurf.w)), helix, isHelix);\n  float L = halfLambert(s.n);\n  // soft drawn shading: a broad half-tone and a deeper tone on faces turned away, no gloss\n  vec3 c = base * mix(0.70, 1.0, sstep(0.25, 0.75, L));\n  c = mix(c, base * base * 0.85, 0.45 * (1.0 - sstep(0.05, 0.4, L)));\n  // pastel on paper: strokes laid along the ribbon, with the tooth of the paper showing through on lit faces\n  float X = s.phys.x, Y = s.phys.y;\n  float stroke = fbm2(vec2(X * 0.45, Y * 3.2) + s.seed);\n  float tooth = vnoise2(vec2(X, Y) * 7.0 + s.seed * 3.1);\n  float bare = sstep(0.52, 0.86, 0.6 * stroke + 0.4 * tooth) * (0.14 + 0.36 * sstep(0.45, 0.95, L));\n  c = mix(c, vec3(1.0), bare);\n  c *= 0.96 + 0.08 * stroke;\n  return lin(c);\n}",
		ink: {
			...C,
			width: 1.25,
			widthVar: .3,
			wobble: .35,
			crease: .7,
			softness: .45,
			frequency: 1.4,
			color: [
				.13,
				.11,
				.1
			],
			color2: [
				.13,
				.11,
				.1
			]
		}
	},
	{
		id: "schiele",
		label: "Schiele",
		technique: "Wiry, sketchy multi-stroke sepia contours over translucent watercolour: pale yellow-ochre helices turning to burnt sienna and brown at each twist, streaky sage strands, paper showing through, darker wet edges.",
		mesh: "splatter",
		splatter: {
			seed: 0,
			skeins: !1,
			flicks: !1,
			drops: 0,
			sketch: {
				passes: 2,
				overshoot: 3.2,
				jitter: .26,
				radius: .035
			}
		},
		ribbon: {
			helixWidth: 2.7,
			helixThickness: .16,
			strandWidth: 2.7,
			strandThickness: .22,
			arrowWidth: 4.1,
			coilWidth: .95,
			coilThickness: .2,
			coilFlatness: 8,
			flatness: 12
		},
		art: {
			note: "gaunt and angular: the figure is drawn tall and thin; each helix is one long bony limb swelling at its knuckles, loops are wiry and break at sharp elbows, strands are splayed fingers ending in points.",
			stretch: 1.4,
			ribbon: {
				smooth: { helix: 8 },
				exaggerate: .45,
				path: "polyline",
				sharp: !0,
				outline: {
					helix: {
						kind: "scallop",
						lobes: 2,
						amount: .38
					},
					strand: { kind: "taper" },
					coil: {
						kind: "petal",
						amount: .6,
						min: .22
					}
				},
				helixWidth: 3,
				strandWidth: 3.3,
				coilWidth: .7
			}
		},
		surfaceGLSL: "\nvec3 ramp4(float v, vec3 a, vec3 b, vec3 c, vec3 d){\n  vec3 r = mix(a, b, sstep(0.0, 0.33, v));\n  r = mix(r, c, sstep(0.3, 0.6, v));\n  return mix(r, d, sstep(0.78, 1.0, v));\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  float L = halfLambert(s.n);\n  float graze = 1.0 - abs(dot(s.n, s.v));\n  vec3 paper = vec3(0.985, 0.97, 0.94);\n  vec3 sepia = vec3(0.24, 0.15, 0.10);\n  if (s.ss > 2.5) return lin(sepia);                                // sketch construction lines\n  if (abs(s.faceY) < 0.45) return lin(mix(sepia, vec3(0.55, 0.36, 0.22), 0.4));                      // ribbon edge = drawn line\n  // watercolour coverage: uneven, leaves paper showing; darker pigment collects at the wash edge\n  float patch_ = fbm2(vec2(X * 0.16, Y * 0.9) + s.seed * 1.7);\n  float cover = sstep(0.46, 0.70, patch_);\n  float wetEdge = 1.0 - sstep(0.0, 0.09, abs(patch_ - 0.36));\n  float streak = fbm2(vec2(X * 0.22, Y * 2.2) + s.seed) - 0.5;   // broad, uneven brush passes   // brush streaks along the ribbon\n  vec3 pig;\n  float v;\n  if (s.ss > 1.5) {\n    // strands: translucent sage with darker green streaks\n    v = clamp(0.3 + 0.4 * (1.0 - L) + 0.3 * graze + streak * 0.7, 0.0, 1.0);\n    pig = ramp4(v, vec3(0.74, 0.78, 0.60), vec3(0.60, 0.67, 0.47), vec3(0.47, 0.54, 0.33), vec3(0.37, 0.42, 0.24));\n  } else {\n    // helices and loops: pale yellow-ochre on the lit face, orange, then burnt sienna to brown at each twist\n    v = clamp(-0.2 + 1.35 * pow(graze, 1.1) + 0.35 * (1.0 - L) + (s.faceY < 0.0 ? 0.35 : 0.0) + streak * 0.3, 0.0, 1.0);\n    pig = ramp4(pow(v, 0.85), vec3(0.93, 0.80, 0.42), vec3(0.90, 0.60, 0.20), vec3(0.75, 0.42, 0.16), vec3(0.35, 0.19, 0.09));\n    // terracotta / brick-red accents in irregular touches, as in his figures\n    float touch = sstep(0.60, 0.74, fbm2(vec2(X * 0.09, Y * 0.6) + s.seed * 5.3 + s.chain));\n    pig = mix(pig, vec3(0.74, 0.27, 0.16), touch * 0.75);\n    // cold, bruised passages: grey-green and dull violet, sparse\n    float bruise = sstep(0.64, 0.76, fbm2(vec2(X * 0.07, Y * 0.5) + s.seed * 8.1 + s.chain * 2.0));\n    pig = mix(pig, mix(vec3(0.46, 0.50, 0.40), vec3(0.50, 0.40, 0.48), step(0.5, hash11(floor(X / 20.0) + s.seed))), bruise * 0.7 * (1.0 - touch));   // wider orange-sienna band   // yellow-ochre, burnt sienna, dark brown\n  }\n  // translucent: paper glows through the wash; dark (turning) passages are more saturated and opaque\n  float alpha = mix(0.04, 0.85, cover) * mix(0.45, 1.0, v);   // ~35% paper showing\n  alpha = max(alpha, sstep(0.6, 0.9, v) * 0.9);   // dark turns stay saturated   // lit faces mostly paper\n  float gap = sstep(0.62, 0.7, fbm2(vec2(X * 0.3, Y * 2.8) + s.seed * 3.1));   // white paper streaks inside the ribbon\n  alpha *= 1.0 - gap * sstep(0.7, 0.4, v);\n  vec3 c = mix(paper, pig, alpha);\n  c = mix(c, pig * 0.8, wetEdge * 0.85);\n  c *= 1.0 - 0.28 * sstep(0.78, 1.0, abs(s.across)) * sstep(0.05, 0.3, alpha);   // pigment pools along the ribbon edge                  // wet-edge pigment line\n  // a few fine sepia hatch strokes in the darkest turns\n  float hl = abs(fract(X * 1.6 + Y * 0.5 + vnoise1(X * 0.4 + s.seed) * 0.8) - 0.5);\n  c = mix(c, sepia, (1.0 - sstep(0.02, 0.05, hl)) * sstep(0.75, 0.95, v) * 0.5);\n  return lin(c);\n}",
		ink: {
			...C,
			color: [
				.2,
				.13,
				.09
			],
			color2: [
				.33,
				.18,
				.1
			],
			width: .4,
			widthVar: .6,
			breaks: .12,
			double: .95,
			wobble: 2.2,
			misregister: [1.4, -1],
			pooling: .1,
			softness: .3,
			frequency: 2.4
		}
	},
	{
		id: "picasso",
		label: "Picasso",
		technique: "Broad planar shards across flat ribbons, flat tones lit from per-shard viewpoints (fixed to the protein), ochre/vermilion/teal/cream with cobalt counterpoints, brushed texture, heavy black contours.",
		mesh: "faceted",
		deformable: !0,
		deformLabel: "Viewpoints",
		deformHint: "Off at 0. Move the slider to turn each helix and strand as if drawn from a different position.",
		ribbon: {
			samplesPerResidue: 2,
			profileSegments: 4,
			cornerProfile: !0,
			flatness: 20,
			helixWidth: 3.3,
			helixThickness: .34,
			strandWidth: 2.8,
			strandThickness: .34,
			arrowWidth: 4.4,
			coilWidth: 1.25,
			coilThickness: .3,
			coilFlatness: 20
		},
		art: {
			note: "the object broken into flat planes laid on the picture surface: helices are broad angular slabs, strands flat pointed shards, loops straight bands with sharp knees, each piece tilted to its own viewpoint (Viewpoints on).",
			deform: .85,
			ribbon: {
				smooth: {
					helix: 8,
					strand: 1
				},
				path: "polyline",
				sharp: !0,
				face: "all",
				blockEnds: !0,
				outline: { strand: { kind: "taper" } },
				helixWidth: 6,
				helixThickness: 1.6,
				strandWidth: 5.6,
				strandThickness: .7,
				coilWidth: 2.2,
				coilThickness: .7
			}
		},
		surfaceGLSL: "\nvec3 pal(int i, vec3 a, vec3 b, vec3 c, vec3 d){ return i == 0 ? a : (i == 1 ? b : (i == 2 ? c : d)); }\nvec3 shadeSurface(Surface s){\n  // broad cubist planes: each 1.5-residue chunk of each ribbon face is split diagonally into two flat planes\n  float pl = s.ss > 0.5 && s.ss < 1.5 ? 3.0 : 1.5;   // helices hold each tone over larger planes\n  float ch = floor(s.t / pl);\n  float fu = fract(s.t / pl);\n  float half_ = step(0.0, s.across + (fu - 0.5) * 2.2);\n  float plane = ch * 4.0 + (s.faceY > 0.0 ? 0.0 : 2.0) + half_ + s.chain * 1000.0;\n  float h1 = hash11(plane * 1.137 + s.seed);\n  float h2 = hash11(plane * 7.31 + s.seed * 3.1 + 11.0);\n  // thin side faces take the darkest tone (single outline from the ink pass)\n  if (abs(s.faceY) < 0.5) return lin(s.ss > 1.5 ? vec3(0.08, 0.15, 0.40) : (s.ss > 0.5 ? vec3(0.45, 0.10, 0.07) : vec3(0.55, 0.38, 0.20)));\n  // one flat tone per shard, by the light it catches; the light direction is jittered per plane (each plane is\n  // seen from its own viewpoint) and fixed to the protein, so tones run light-mid-dark around a helix turn\n  // and never pop while rotating\n  vec3 fz = cross(uFrameX, uFrameY);\n  vec3 L = normalize(-0.62 * uFrameX + 0.72 * uFrameY + 0.30 * fz + 0.55 * (vec3(h1, h2, hash11(plane * 3.3 + s.seed + 5.0)) - 0.5));\n  float tone = clamp(0.48 + 0.62 * dot(s.on, L) + (h2 - 0.5) * 0.30, 0.0, 0.999);\n  int idx = int(floor(tone * 4.0));\n  vec3 c;\n  float cc = float(idx);   // colour class, for the creases\n  float acc = hash11(plane * 5.17 + s.seed + 3.0);\n  if (s.ss > 1.5) {\n    // strands: cobalt-blue arrows with navy and lighter blue planes, rare yellow counterpoint\n    c = pal(idx, vec3(0.10, 0.18, 0.42), vec3(0.18, 0.36, 0.68), vec3(0.30, 0.51, 0.80), vec3(0.59, 0.74, 0.90));\n    if (acc > 0.92) { c = vec3(0.95, 0.76, 0.18); cc = 4.0; }\n  } else if (s.ss > 0.5) {\n    // helices: red, orange and yellow planes with a deep red-brown, occasional cobalt\n    c = pal(idx, vec3(0.40, 0.18, 0.10), vec3(0.76, 0.29, 0.20), vec3(0.90, 0.55, 0.19), vec3(0.95, 0.79, 0.34));\n    if (acc > 0.7 && acc <= 0.85) { c = vec3(0.72, 0.41, 0.18); cc = 4.0; }   // ochre earth anchor\n    if (acc > 0.97) { c = vec3(0.10, 0.18, 0.42); cc = 5.0; }                 // rare navy facet, as in panel C\n  } else {\n    // loops: ochre, tan and cream bands with red and blue accents\n    c = pal(idx, vec3(0.55, 0.38, 0.20), vec3(0.82, 0.62, 0.32), vec3(0.93, 0.82, 0.58), vec3(0.98, 0.94, 0.82));\n    if (acc > 0.55) { c = acc > 0.78 ? vec3(0.80, 0.20, 0.12) : vec3(0.12, 0.33, 0.68); cc = acc > 0.78 ? 4.0 : 5.0; }   // loops carry the red/blue accents\n  }\n  // black creases wherever the tone changes\n  gCreaseId = cc + 8.0 * s.ss + 32.0 * step(0.0, s.faceY);\n  c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(1.06, 1.0, 0.9), 0.07);   // a little softer than panel C (owner-tuned)\n  c = lin(c);\n  // brushed paint inside each shard: streaks along a per-shard direction + canvas tooth\n  float ang = h1 * 3.14159;\n  vec2 q = vec2(s.phys.x, s.phys.y * 2.0 + s.phys.w);\n  vec2 r = vec2(cos(ang) * q.x + sin(ang) * q.y, -sin(ang) * q.x + cos(ang) * q.y);\n  float brush = fbm2(vec2(r.x * 0.5, r.y * 7.0) + h2 * 40.0);\n  float tooth = vnoise2(q * 9.0 + s.seed);\n  c *= 0.98 + 0.04 * brush;   // flat, untextured planes\n  return c;\n}",
		ink: {
			...C,
			color: [
				.02,
				.02,
				.02
			],
			color2: [
				.02,
				.02,
				.02
			],
			width: 2.5,
			widthVar: .3,
			breaks: 0,
			crease: 1.3,
			creaseAll: !0,
			softness: .4,
			frequency: .6
		}
	},
	{
		id: "klimt",
		label: "Klimt",
		technique: "Hammered gold leaf with crackle seams; crimson, cobalt, black and cream jewel mosaics; dark and crimson helix panels with big gold spirals and ringed roundels; green strands densely covered in gold vines, spirals, leaves and white flowers; loops set with rows of jewel squares.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3.1,
			helixThickness: .3,
			strandWidth: 2.7,
			strandThickness: .3,
			arrowWidth: 4.1,
			coilWidth: 1.15,
			coilThickness: .3,
			coilFlatness: 8,
			flatness: 10
		},
		art: {
			note: "ornament over anatomy: helices are tall flat gold rectangles laid towards the viewer, like the robes and panels in his portraits; strands are straight flowered bands; every loop winds into a spiral, as in the Tree of Life.",
			stretch: 1.18,
			fit: .3,
			ribbon: {
				smooth: {
					helix: 8,
					strand: 6,
					coil: 4
				},
				face: "all",
				path: "polyline",
				blockEnds: !0,
				curl: {
					radius: 3.6,
					turns: 1.5
				},
				helixWidth: 8,
				strandWidth: 4.2,
				coilWidth: .9
			}
		},
		surfaceGLSL: "\n// hammered gold leaf: irregular leaf cells (voronoi) with dark seams and per-cell tone\nvec3 leafCell(vec2 p){\n  vec2 i = floor(p), f = fract(p);\n  float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0);\n  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {\n    vec2 o = vec2(float(x), float(y));\n    vec2 r = o + hash22(i + o) * 0.85 - f;\n    float d = dot(r, r);\n    if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d;\n  }\n  return vec3(hash12(id), sqrt(d2) - sqrt(d1), 0.0);   // (cell tone, distance to seam)\n}\nvec3 gold(Surface s, float tint){\n  float lam = lambert(s.n);\n  vec3 r = reflect(-s.v, s.n);\n  float env = 0.5 + 0.5 * r.y;\n  vec3 deep = lin(vec3(0.68, 0.45, 0.08)), mid = lin(vec3(0.85, 0.60, 0.12)), hi = lin(vec3(0.98, 0.80, 0.34));   // orange gold\n  vec3 g = mix(deep, mid, sstep(0.0, 0.45, lam * 0.7 + env * 0.3));\n  g = mix(g, hi, sstep(0.55, 0.9, lam * 0.6 + env * 0.4));\n  vec3 lc = leafCell(s.phys.xy * vec2(2.4, 2.8));\n  g *= 0.86 + 0.26 * lc.x;                                         // each leaf fragment its own tone\n  g = mix(g, deep * 0.75, (1.0 - sstep(0.02, 0.09, lc.y)) * 0.6);   // stronger crackle seams   // crackle seams\n  g += lin(vec3(1.0, 0.95, 0.75)) * blinn(s.n, s.v, 60.0) * 0.25;\n  return g * tint;\n}\nvec3 enamel(Surface s, vec3 base){\n  return lin(base) * (0.6 + 0.5 * lambert(s.n)) + vec3(0.5) * blinn(s.n, s.v, 90.0) * 0.25;\n}\nfloat spiral(vec2 q, float turns){\n  float r = length(q), a = atan(q.y, q.x) / 6.2831853;\n  return abs(fract(r * turns - a) - 0.5);\n}\nvec3 jewel(float k){\n  return k < 0.22 ? vec3(0.58, 0.10, 0.10) : (k < 0.4 ? vec3(0.12, 0.20, 0.52) : (k < 0.58 ? vec3(0.05, 0.04, 0.03) : (k < 0.8 ? vec3(0.95, 0.91, 0.80) : (k < 0.9 ? vec3(0.12, 0.38, 0.24) : vec3(-1.0)))));\n}\n// rectangle mosaic of jewel tiles set into gold\nvec3 mosaic(Surface s, vec2 p, vec2 cell, float seed){\n  vec2 g = p / cell, gi = floor(g), f = fract(g);\n  float k = hash12(gi + seed);\n  float inside = step(0.1, f.x) * step(f.x, 0.9) * step(0.12, f.y) * step(f.y, 0.88);\n  vec3 t = jewel(k);\n  if (inside < 0.5 || t.x < 0.0) return gold(s, 1.0);\n  return enamel(s, t);\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  float rim = abs(s.across);\n  if (abs(s.faceY) < 0.45) return gold(s, 0.6);                       // gilded edges\n  vec3 c;\n  if (s.ss > 1.5) {\n    // --- strands: green enamel with gold vines, leaves, white flowers, gold dots; some gold mosaic stripes ---\n    c = enamel(s, vec3(0.10, 0.33, 0.22));\n    float block = hash11(floor(X / 6.0) * 3.7 + s.seed + s.chain * 5.0);\n    if (block > 0.82 && s.arrow < 0.5) {\n      c = mosaic(s, vec2(X, Y + 3.0), vec2(0.42, 0.36), 11.0 + s.seed);\n    } else {\n      // a gold vine snaking along the strand\n      float vy = 0.55 * sin(X * 0.9 + s.seed);\n      if (abs(Y - vy) < 0.07) c = gold(s, 1.0);\n      // spiral tendrils budding off the vine\n      float cell = 0.85;\n      float side = Y > vy ? 1.0 : -1.0;   // ornaments bud on both sides of the vine\n      float id = floor(X / cell) * 2.0 + (side > 0.0 ? 1.0 : 0.0);\n      vec2 q = vec2((fract(X / cell) - 0.5) * cell, Y - vy - side * 0.62);\n      float h = hash11(id * 4.1 + s.seed);\n      if (h < 0.28) {\n        // white five-petal flower with gold heart\n        float a = atan(q.y, q.x), r = length(q) / 0.58;\n        if (r < 0.62 + 0.38 * cos(5.0 * a)) c = enamel(s, vec3(0.98, 0.96, 0.90));\n        if (r < 0.3) c = gold(s, 1.1);\n      } else if (h < 0.78) {\n        if (spiral(q * (h < 0.53 ? 1.0 : -1.0), 2.6) < 0.14 && length(q) < 0.5) c = gold(s, 1.0);\n      } else {\n        // leaf: pointed ellipse\n        vec2 lq = vec2(q.x * 0.8 + q.y * 0.6, -q.x * 0.6 + q.y * 0.8);\n        if ((lq.x * lq.x) / 0.12 + (lq.y * lq.y) / 0.025 < 1.0) c = gold(s, 1.0);\n      }\n      // scattered gold dots\n      vec2 dg = fract(vec2(X, Y) * 1.6) - 0.5;\n      if (length(dg) < 0.1 && hash12(floor(vec2(X, Y) * 1.6)) > 0.35) c = gold(s, 1.1);\n    }\n    if (rim > 0.82) c = gold(s, 1.0);\n  } else if (s.ss > 0.5) {\n    // --- helices: alternate gold-leaf faces and jewel panels carrying gold spirals or ringed roundels ---\n    c = gold(s, 1.0);\n    float cell = 3.0;\n    float id = floor(X / cell) + (s.faceY > 0.0 ? 0.0 : 101.0);\n    vec2 q = vec2((fract(X / cell) - 0.5) * cell, Y);\n    float h = hash11(id * 1.71 + s.seed * 2.3 + s.chain * 9.1);\n    float r = length(q);\n    if (h < 0.22) {\n      // dark panel (black-brown, crimson or cobalt) with a big gold spiral filling the ribbon\n      float k = hash11(id * 3.3 + 1.0);\n      c = enamel(s, k < 0.45 ? vec3(0.13, 0.08, 0.05) : (k < 0.75 ? vec3(0.50, 0.08, 0.08) : vec3(0.11, 0.18, 0.46)));\n      if (spiral(q, 2.2) < 0.12 && r < 1.25) c = gold(s, 1.05);\n    } else if (h < 0.38) {\n      // crimson roundel with gold rings and a blue heart\n      if (r < 1.25) c = enamel(s, vec3(0.62, 0.10, 0.10));\n      if (abs(r - 0.95) < 0.09 || abs(r - 0.55) < 0.08) c = gold(s, 1.05);\n      if (r < 0.45) c = enamel(s, vec3(0.12, 0.23, 0.60));   // ~30% of the roundel\n      if (r < 0.1) c = gold(s, 1.1);\n    } else if (h < 0.6) {\n      // jewel rectangle mosaic\n      c = mosaic(s, vec2(X, Y + 3.0), vec2(0.55, 0.48), id + s.seed);\n    }\n    if (rim > 0.9) c = gold(s, 0.85);\n  } else {\n    // --- loops: gold ribbons with a centred row of small jewel squares ---\n    c = gold(s, 1.0);\n    if (rim < 0.55) {\n      float g = X / 0.42;\n      float k = hash11(floor(g) + s.seed * 3.0);\n      vec3 t = jewel(k);\n      float f = fract(g);\n      float j = (hash11(floor(g) * 2.7 + 5.0) - 0.5) * 0.25;   // hand-set: ±25% size and placement\n      if (t.x >= 0.0 && f > 0.12 + j && f < 0.88 - j * 0.5 && abs(s.across) < 0.45 + j && hash11(floor(g) * 1.9) > 0.35) c = enamel(s, t);\n    }\n  }\n  return c;\n}",
		ink: {
			...C,
			color: [
				.16,
				.09,
				.02
			],
			color2: [
				.06,
				.04,
				.02
			],
			width: 1.15,
			widthVar: .1,
			softness: .45
		}
	},
	{
		id: "vangogh",
		label: "Van Gogh",
		technique: "Long thick impasto strokes in swaying rows along the chain, turning into vortices in places; each stroke its own colour with dark gaps and raised ridges; wheat-yellow and orange helices with blue in their shadows, night-blue strands; dashed blue contour.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3,
			helixThickness: .36,
			strandWidth: 2.7,
			strandThickness: .38,
			arrowWidth: 4.1,
			coilWidth: 1.2,
			coilThickness: .34,
			coilFlatness: 6,
			flatness: 8
		},
		art: {
			note: "nothing stands still: the whole chain sways, loops turn into vortices, strands rise like cypress flames, and the paint is laid on in thick ropes.",
			ribbon: {
				exaggerate: .6,
				smooth: {
					coil: 3,
					strand: 1
				},
				wave: {
					amp: 1.6,
					period: 7
				},
				curl: {
					radius: 4,
					turns: 1
				},
				outline: { strand: {
					kind: "flame",
					lobes: 4
				} },
				helixWidth: 3.4,
				helixThickness: 1.7,
				strandWidth: 6,
				strandThickness: 1.2,
				coilWidth: 2.1,
				coilThickness: 1.1,
				flatness: 2.8,
				coilFlatness: 2.6
			}
		},
		surfaceGLSL: "\nvec3 pickN(float k, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e, vec3 f){\n  // branch-free selection (nested ternaries over vec3 are mis-compiled by some macOS GL drivers)\n  vec3 r = a;\n  r = mix(r, b, step(1.0, k));\n  r = mix(r, c, step(2.0, k));\n  r = mix(r, d, step(3.0, k));\n  r = mix(r, e, step(4.0, k));\n  return mix(r, f, step(5.0, k));\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  // stars first: the strokes around a star swirl around it\n  float sc = 9.0;\n  float sid = floor(X / sc);\n  float hasStar = step(0.55, hash11(sid * 4.7 + s.chain * 13.0 + s.seed));   // a vortex of strokes on about half the stretches\n  float cx = (sid + 0.5 + (hash11(sid * 2.3 + s.seed) - 0.5) * 0.4) * sc;\n  float rs = length(vec2(X - cx, Y));\n  float swirl = hasStar * (1.0 - step(3.4, rs));\n  float sx = mix(X, atan(Y, X - cx) * max(rs, 0.6) + cx, swirl);     // along the stroke: around the star\n  float sy = mix(Y, rs + 0.4 * sin(atan(Y, X - cx) * 2.0), swirl);   // across the strokes: outwards, slightly spiralled\n  // long swirling stroke lanes along the ribbon\n  float Yw = sy + (1.0 - swirl) * (0.42 * sin(mod(X * 0.42 + s.seed, 6.2831853)) + 0.14 * sin(mod(X * 1.3 + s.chain, 6.2831853)));\n  float lane = floor(Yw / 0.38);\n  float lx = sx / 2.3 + hash11(lane * 1.7 + s.seed) * 7.0;\n  float cell = floor(lx);\n  float id = hash11(lane * 3.3 + cell * 0.71 + s.seed);\n  // tapered, lens-shaped strokes of random length and offset\n  float len = 0.75 + 0.6 * hash11(cell * 5.1 + lane * 2.3 + s.seed);\n  float st = (hash11(cell * 2.9 + lane + 11.0) - 0.5) * 0.4;\n  float u = (fract(lx) - 0.5 - st) / (len * 1.15) + 0.5;\n  float vy = fract(Yw / 0.38) - 0.5 + (hash11(cell * 7.7 + lane) - 0.5) * 0.25;\n  float halfW = 0.6 * sqrt(max(0.0, sin(3.14159 * clamp(u, 0.0, 1.0))));\n  float rag = (vnoise2(vec2(u * 6.0, id * 13.0)) - 0.5) * 0.12;\n  float inU = step(0.0, u) * step(u, 1.0);\n  float dash = inU * sstep(halfW + rag, halfW + rag - 0.06, abs(vy));\n  float lit = halfLambert(s.n);\n  float graze = 1.0 - abs(dot(s.n, s.v));\n  // each stroke is ONE unblended colour, chosen by light with a random step\n  float tone = clamp(lit * 1.25 - 0.1 - 0.4 * graze * graze + 0.30 * swirl * (1.0 - rs / 3.4), 0.0, 0.999);\n  float k = clamp(floor(tone * 6.0 + (id - 0.5) * 2.2), 0.0, 5.0);\n  vec3 c, gap;\n  if (s.ss > 1.5) {\n    // strands: night sky blues with cream-white swirl strokes\n    c = pickN(k, vec3(0.09, 0.16, 0.46), vec3(0.18, 0.33, 0.70), vec3(0.34, 0.54, 0.84), vec3(0.55, 0.72, 0.90), vec3(0.80, 0.88, 0.90), vec3(0.96, 0.94, 0.80));\n    c = mix(c, vec3(0.34, 0.62, 0.62), step(0.88, id));   // teal accent\n    c = mix(c, vec3(0.95, 0.72, 0.18), step(id, 0.06) * step(2.5, k));   // a few yellow strokes in the lights\n    gap = vec3(0.08, 0.13, 0.34);\n  } else if (s.ss > 0.5) {\n    // helices: wheat and sun - red-brown shadows through orange to chrome yellow and pale straw, with strokes of the\n    // strands' blue laid into the shadows (complementary contrast inside one form)\n    c = pickN(k, vec3(0.42, 0.16, 0.10), vec3(0.72, 0.30, 0.10), vec3(0.90, 0.50, 0.10), vec3(0.96, 0.68, 0.14), vec3(0.98, 0.82, 0.26), vec3(0.98, 0.92, 0.60));\n    c = mix(c, vec3(0.16, 0.30, 0.66), step(0.80, id) * step(k, 2.5));   // blue strokes in the shadows\n    c = mix(c, vec3(0.36, 0.52, 0.22), step(id, 0.07));                   // rare olive green\n    gap = vec3(0.30, 0.14, 0.10);\n  } else {\n    // loops: cypress darks and night blues\n    c = pickN(k, vec3(0.10, 0.12, 0.20), vec3(0.18, 0.24, 0.22), vec3(0.14, 0.24, 0.52), vec3(0.24, 0.38, 0.68), vec3(0.40, 0.55, 0.78), vec3(0.62, 0.72, 0.84));\n    gap = vec3(0.14, 0.18, 0.30);\n  }\n  // impasto: each stroke is a raised ridge of oil paint with bristle grooves running along it\n  float across = clamp(vy / max(halfW, 1e-3), -1.0, 1.0);\n  float drag = vnoise2(vec2(u * 3.0, vy * 9.0) + id * 17.0) - 0.5;\n  float bristle = sin(vy * 26.0 + id * 31.0 + drag * 3.0) * 0.6 + sin(vy * 61.0 + id * 11.0) * 0.3;\n  float slopeA = -across * 0.7 + bristle * 0.9 + drag * 0.6;\n  float slopeU = (step(u, 0.25) - step(0.8, u)) * 0.6;          // loaded start, dragged end\n  vec3 npr = s.n + (s.bin * slopeA + s.tangent * slopeU) * dash * 1.3;\n  vec3 np = npr / max(length(npr), 1e-4);\n  float relief = 0.88 + 0.3 * (dot(np, normalize(KEY)) - dot(s.n, normalize(KEY)));\n  c *= mix(1.0, relief, dash);\n  c *= 1.0 - 0.14 * max(-bristle, 0.0) * dash;\n  // stars: occasional round yellow bursts with an orange core and a pale halo (the only yellow in the picture)\n  float sr = rs / (0.75 + 0.4 * hash11(sid * 6.1));\n  float inStar = hasStar * (1.0 - step(1.25, sr));\n  vec3 star = mix(vec3(0.94, 0.52, 0.10), vec3(0.98, 0.80, 0.20), sstep(0.2, 0.45, sr));\n  star = mix(star, vec3(0.99, 0.92, 0.62), sstep(0.6, 0.8, sr));\n  star = mix(star, vec3(0.85, 0.90, 0.78), sstep(0.95, 1.1, sr));\n  float ring = 0.85 + 0.15 * sin(sr * 18.0);\n  // (no star discs: the vortices are made of strokes alone, lighter towards their centre)\n  vec3 lc = lin(mix(gap, c, dash));\n  // wet oil sheen on the ridge tops\n  lc += vec3(1.0, 0.97, 0.9) * pow(max(dot(np, normalize(normalize(KEY) + s.v)), 0.0), 22.0) * 0.5 * dash * sstep(-0.1, 0.3, bristle);\n  return clamp(lc, 0.0, 4.0);\n}",
		ink: {
			...C,
			color: [
				.05,
				.07,
				.18
			],
			color2: [
				.05,
				.07,
				.18
			],
			width: .9,
			widthVar: .6,
			breaks: .22,
			softness: .45,
			frequency: 3
		}
	},
	{
		id: "dali",
		label: "Dalí",
		technique: "Polished liquid-gold and sky-blue enamel with soft edges; optional, clearly-labelled melting of the display mesh (sag + drips).",
		mesh: "melted",
		deformable: !0,
		deformHint: "Off at 0. Move the slider to melt the ribbons: sag and drips are where this style comes alive.",
		ribbon: {
			helixWidth: 2.9,
			helixThickness: .28,
			strandWidth: 2.7,
			strandThickness: .28,
			arrowWidth: 4,
			coilWidth: 1.1,
			coilThickness: .32,
			coilFlatness: 6,
			flatness: 8
		},
		art: {
			note: "the soft watches: each helix becomes a limp disc that sags into a hanging oval and drips, strung on thin round stilts between soft sky-painted strands, the whole figure drawn out tall (Melt on).",
			stretch: 1.4,
			deform: .8,
			ribbon: {
				smooth: {
					helix: 8,
					strand: 1,
					coil: 5
				},
				face: "helix",
				outline: { helix: {
					kind: "disc",
					max: 11
				} },
				helixThickness: .45,
				strandWidth: 2.6,
				arrowWidth: 3.8,
				coilWidth: .42,
				coilThickness: .42,
				coilFlatness: 2
			}
		},
		surfaceGLSL: "\nvec3 ramp3(float w, vec3 dk, vec3 md, vec3 lt){\n  vec3 c = mix(dk, md, sstep(0.05, 0.5, w));\n  return mix(c, lt, sstep(0.55, 0.95, w));\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  float wrap = clamp((dot(s.n, normalize(KEY)) + 0.4) / 1.4, 0.0, 1.0);\n  float graze = 1.0 - abs(dot(s.n, s.v));\n  vec3 c;\n  if (s.ss > 1.5 && s.ss < 2.5) {\n    // beta sheets: smooth ivory / cream satin with faint blue-grey streaks along the strand\n    // beta sheets: a Dalí sky painted on the strand - pale teal-blue deepening along it, with soft cream clouds\n    float sky = sstep(0.2, 0.8, vnoise1(X * 0.05 + s.chain * 2.0 + s.seed));\n    vec3 skyLo = mix(lin(vec3(0.42, 0.60, 0.66)), lin(vec3(0.24, 0.44, 0.58)), sky);\n    vec3 skyHi = mix(lin(vec3(0.78, 0.88, 0.86)), lin(vec3(0.56, 0.74, 0.80)), sky);\n    c = ramp3(wrap, skyLo * 0.75, skyLo, skyHi);\n    float cloud = sstep(0.52, 0.74, fbm2(vec2(X * 0.10, Y * 0.55) + s.seed * 2.3));\n    c = mix(c, lin(vec3(0.97, 0.93, 0.82)) * (0.72 + 0.28 * wrap), cloud * 0.85);\n  } else {\n    // helices / loops / drips: molten gold flowing into slate blue along the chain\n    vec3 gold = ramp3(wrap, lin(vec3(0.55, 0.33, 0.06)), lin(vec3(0.88, 0.60, 0.16)), lin(vec3(0.98, 0.83, 0.44)));\n    vec3 slate = ramp3(wrap, lin(vec3(0.17, 0.24, 0.33)), lin(vec3(0.33, 0.45, 0.57)), lin(vec3(0.62, 0.70, 0.78)));\n    float b = sstep(0.42, 0.78, vnoise1(X * 0.07 + s.chain * 3.0 + s.seed));   // blue reaches most helices, long gradients\n    b *= 1.0 - sstep(0.6, 1.0, abs(s.across)) * 0.3;\n    // blend in perceptual space so the transition stays clean (no muddy mauve)\n    c = lin(mix(pow(gold, vec3(1.0 / 2.2)), pow(slate, vec3(1.0 / 2.2)), s.ss > 2.5 ? 0.0 : b));\n  }\n  c = mix(c, c * 0.55, graze * graze * 0.4);\n  // liquid surface: long soft bands of reflected light and shadow slide along the ribbon, as on poured metal\n  float flow = fbm2(vec2(X * 0.045 + s.seed, Y * 0.9 + 0.6 * sin(X * 0.11)));\n  c *= 0.80 + 0.42 * sstep(0.30, 0.72, flow);\n  c += lin(vec3(1.0, 0.95, 0.80)) * 0.20 * sstep(0.70, 0.86, flow) * wrap;\n  // satin sheen + a small crisp highlight\n  c += lin(vec3(1.0, 0.96, 0.86)) * (blinn(s.n, s.v, 18.0) * 0.18 + step(0.94, max(dot(s.n, normalize(normalize(KEY) + s.v)), 0.0)) * 0.6);\n  // faint oil-glaze brushwork along the ribbon\n  c *= 0.97 + 0.05 * vnoise2(vec2(X * 0.5, Y * 3.0) + s.seed);\n  return c;\n}",
		ink: {
			...C,
			color: [
				.3,
				.2,
				.12
			],
			color2: [
				.22,
				.28,
				.3
			],
			width: 1,
			widthVar: .2,
			opacity: .8,
			softness: .4,
			pooling: .08
		}
	},
	{
		id: "monet",
		label: "Monet",
		technique: "Broken colour: small separate dabs of teal, ochre, rose and lilac in ribbon coordinates, paper between them, warm lights and cool shadows, no contour, silhouette breaking into flecks.",
		mesh: "splatter",
		splatter: {
			seed: 0,
			skeins: !1,
			flicks: !1,
			drops: 9,
			dropReach: 6,
			dropSize: .45
		},
		ribbon: {
			helixWidth: 3,
			helixThickness: .3,
			strandWidth: 2.7,
			strandThickness: .32,
			arrowWidth: 4,
			coilWidth: 1.3,
			coilThickness: .4,
			coilFlatness: 4,
			flatness: 8
		},
		art: {
			note: "water lilies: helices float as round pads of broken colour, strands are long reflections, loops soft drifting stems.",
			fit: .3,
			ribbon: {
				smooth: {
					helix: 10,
					strand: 4,
					coil: 5
				},
				face: "all",
				outline: {
					helix: {
						kind: "disc",
						max: 10
					},
					strand: {
						kind: "petal",
						amount: .5
					},
					coil: {
						kind: "petal",
						amount: .5,
						min: .2
					}
				},
				helixThickness: .22,
				strandWidth: 4.4,
				strandThickness: .22,
				coilWidth: .9,
				coilThickness: .3,
				coilFlatness: 2,
				flatness: 2
			}
		},
		surfaceGLSL: "\nvec3 dabColor(float k, bool warm, float ss){\n  // each structure has its own key: strands deep cerulean/teal, helices saturated gold with rose and teal, loops mixed\n  if (ss > 1.5 && ss < 2.5) {\n    if (warm) return k < 0.35 ? vec3(0.36, 0.66, 0.82) : (k < 0.6 ? vec3(0.55, 0.80, 0.84) : (k < 0.8 ? vec3(0.20, 0.52, 0.70) : (k < 0.92 ? vec3(0.95, 0.78, 0.36) : vec3(0.92, 0.66, 0.66))));\n    return k < 0.4 ? vec3(0.10, 0.38, 0.58) : (k < 0.7 ? vec3(0.15, 0.50, 0.62) : (k < 0.88 ? vec3(0.26, 0.34, 0.62) : vec3(0.36, 0.62, 0.52)));\n  }\n  if (ss > 0.5 && ss < 1.5) {\n    if (warm) return k < 0.3 ? vec3(0.95, 0.72, 0.20) : (k < 0.48 ? vec3(0.98, 0.84, 0.46) : (k < 0.7 ? vec3(0.93, 0.60, 0.56) : (k < 0.88 ? vec3(0.38, 0.70, 0.74) : vec3(0.92, 0.52, 0.22))));\n    return k < 0.35 ? vec3(0.20, 0.50, 0.62) : (k < 0.6 ? vec3(0.78, 0.46, 0.44) : (k < 0.8 ? vec3(0.40, 0.38, 0.64) : vec3(0.82, 0.58, 0.18)));\n  }\n  if (warm) return k < 0.3 ? vec3(0.95, 0.76, 0.34) : (k < 0.55 ? vec3(0.50, 0.75, 0.80) : (k < 0.78 ? vec3(0.93, 0.66, 0.62) : vec3(0.98, 0.88, 0.62)));\n  return k < 0.4 ? vec3(0.18, 0.48, 0.62) : (k < 0.7 ? vec3(0.42, 0.42, 0.66) : vec3(0.36, 0.60, 0.50));\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  if (s.ss > 2.5) return mix(vec3(1.0), lin(dabColor(fract((s.ss - 3.0) * 0.27 + s.res * 0.013), s.res > 0.0 && fract(s.res * 0.31) > 0.6, 2.0)), 0.75);\n  float LS = 1.1, WS = 0.36;\n  vec2 p = vec2(X / LS, Y / WS);\n  vec2 base = floor(p);\n  float best = -1.0; vec2 bestId = vec2(0.0); float bestE = 2.0;\n  float best2 = -1.0; vec2 id2 = vec2(0.0); float e2 = 2.0;\n  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {\n    vec2 id = base + vec2(float(i), float(j));\n    vec2 rnd = hash22(id + s.seed);\n    vec2 d = (p - id - 0.5 - (rnd - 0.5) * 0.7) * vec2(LS, WS);\n    float ang = hash12(id + 9.0) < 0.12 ? 1.2 + (hash12(id + 4.0) - 0.5) * 0.8 : (hash12(id + 4.0) - 0.5) * 0.6;   // ~30% cross the axis   // strokes follow the ribbon direction\n    vec2 r = vec2(cos(ang) * d.x + sin(ang) * d.y, -sin(ang) * d.x + cos(ang) * d.y);\n    float sz = 0.3 + 0.75 * hash12(id * 2.9 + 1.0);   // capped length   // uneven sizes: some overlap heavily, some leave gaps\n    float taper = 1.0 - 0.35 * clamp(r.x / sqrt(0.42 * sz) * 0.5 + 0.5, 0.0, 1.0);   // loaded end -> dragged tapered end\n    float e = (r.x * r.x) / (0.95 * sz) + (r.y * r.y) / (0.055 * sz * taper * taper);   // long streaky strokes   // short comma strokes ~0.4x ribbon width   // ~2.6:1 elongated stroke\n    if (e < 1.0) { float pri = hash12(id * 3.7);\n      if (pri > best) { best2 = best; id2 = bestId; e2 = bestE; best = pri; bestId = id; bestE = e; }\n      else if (pri > best2) { best2 = pri; id2 = id; e2 = e; } }\n  }\n  float L = halfLambert(s.n);\n  if (abs(s.faceY) < 0.5) L = max(L, 0.5);   // thin side faces sit in the mixed band, never a solid shadow slab\n  bool warm = L + (hash12(bestId * 1.3 + s.seed) - 0.5) * 0.22 > 0.57;   // wide mixed band where light meets shade\n  vec3 paper = vec3(1.0);\n  if (best < 0.0) return lin(dabColor(hash12(floor(p * 1.6) + 7.0), warm, s.ss));\n  vec3 c = lin(dabColor(hash12(bestId * 2.1 + s.seed), warm, s.ss));\n  vec3 under = lin(dabColor(hash12(floor(p * 0.5) + 7.0), warm, s.ss));\n  // feathered oil dab: soft rim, bristle streaks inside, colour of the layer beneath bleeding through\n  float bristle = vnoise2(vec2(X * 1.5, Y * 22.0) + bestId * 3.0);\n  float a = sstep(1.0, 0.45, bestE) * (0.6 + 0.4 * bristle);\n  vec3 ground = lin(dabColor(hash12(floor(p * 1.6) + 7.0), warm, s.ss));   // fine broken underlayer, never a solid patch\n  if (best2 >= 0.0) ground = mix(ground, lin(dabColor(hash12(id2 * 2.1 + s.seed), warm, s.ss)), sstep(1.0, 0.7, e2));   // stroke beneath, no seam\n  // soft, rounded top dab over the dab beneath (no hard facet edges)\n  c *= 0.9 + 0.2 * bristle;\n  vec3 col = mix(ground, c, sstep(1.0, 0.6, bestE));   // feathered, overlapping strokes\n  // light builds the picture: where the light falls the paint is thin, pale and warm and the paper glows through;\n  // in the shade the dabs stay dense, cool and saturated (blue-violet), so form comes from temperature and density\n  float air = sstep(0.42, 0.78, fbm2(vec2(X * 0.16, Y * 0.5) + s.seed + s.chain * 3.0));\n  float sun = sstep(0.42, 0.80, L);\n  vec3 shade = mix(col, col * vec3(0.72, 0.78, 1.05) + vec3(0.02, 0.02, 0.08), 0.55);\n  col = mix(shade, mix(col, vec3(1.0, 0.93, 0.74), 0.30), sun);\n  float thin = 0.05 + 0.42 * sun + 0.24 * air * (0.4 + 0.6 * sun) + 0.20 * sstep(0.5, 1.0, bestE) * (1.0 - bristle);\n  return mix(col, vec3(1.0), clamp(thin, 0.0, 0.82));\n}",
		ink: {
			...C,
			opacity: 0,
			width: 0,
			dissolve: .8,
			dissolveWidth: 5
		}
	},
	{
		id: "hokusai",
		label: "Hokusai",
		technique: "Woodblock print: cream paper ribbons with Prussian-blue undersides, bokashi-graded strands, carved line texture, crisp indigo key-block outline.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3,
			helixThickness: .24,
			strandWidth: 2.7,
			strandThickness: .26,
			arrowWidth: 4.1,
			coilWidth: 1,
			coilThickness: .24,
			coilFlatness: 8,
			flatness: 12
		},
		art: {
			note: "the wave: helices rear up as tapering crests fringed with foam fingers, strands are long swelling brush strokes, loops curl over like the lip of the wave, and everything lies flat in the picture plane, as in a print.",
			ribbon: {
				smooth: {
					helix: 8,
					strand: 3,
					coil: 5
				},
				face: "all",
				wave: {
					amp: 2.4,
					period: 12
				},
				curl: {
					radius: 4.5,
					turns: 1.5
				},
				outline: {
					helix: {
						kind: "flame",
						lobes: 8
					},
					strand: {
						kind: "brush",
						amount: .7
					}
				},
				helixWidth: 4.4,
				strandWidth: 4.2,
				coilWidth: 1
			}
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  vec3 paper = lin(vec3(0.96, 0.92, 0.82));\n  vec3 paperShade = lin(vec3(0.86, 0.80, 0.68));\n  vec3 indigo = lin(vec3(0.07, 0.13, 0.32));\n  vec3 prussian = lin(vec3(0.13, 0.33, 0.56));\n  vec3 pale = lin(vec3(0.55, 0.70, 0.82));\n  if (abs(s.faceY) < 0.45) return lin(vec3(0.12, 0.25, 0.45));\n  float L = halfLambert(s.n);\n  vec3 deep = lin(vec3(0.12, 0.25, 0.45)), mid = lin(vec3(0.29, 0.45, 0.66));\n  vec3 c;\n  // carved lines: the block cutter's parallel strokes, following the ribbon in long gentle curves\n  float carve = abs(fract(Y * 2.6 + 0.35 * sin(X * 0.22 + s.seed)) - 0.5);\n  float line = 1.0 - sstep(0.06, 0.13, carve);\n  // wave crests: rows of scallops (seigaiha) with pale foam edges, printed on the blue blocks\n  float row = floor(X / 2.2);\n  vec2 sp = vec2(fract(X / 2.2) - 0.5, fract(Y / 2.2 + 0.5 * mod(row, 2.0)) - 0.5) * 2.2;\n  float sr = length(sp - vec2(-1.1, 0.0));\n  float foam = 1.0 - sstep(0.07, 0.16, abs(fract(sr * 1.55) - 0.5));\n  if (s.ss > 1.5) {\n    // strands: Prussian blue with bokashi (wiped gradation) from deep at the tail to pale at the arrow, and wave scallops\n    float bok = sstep(0.0, 1.0, fract(X / 26.0 + hash11(s.chain + s.seed)));\n    c = mix(deep, mid, 0.25 + 0.75 * bok * step(0.5, L) + 0.2 * (1.0 - step(0.5, L)));\n    c = mix(c, pale, foam * 0.75);\n    c = mix(c, indigo, sstep(0.60, 0.90, abs(s.across)) * 0.8);   // straight bokashi along the edge\n  } else if (s.ss > 0.5) {\n    // helices: paper face with fine indigo carved lines in the shaded turns, blue underside with foam scallops\n    vec3 face = mix(paper, paperShade, step(L, 0.42));\n    face = mix(face, prussian, line * step(L, 0.52) * 0.85);\n    vec3 under = mix(mix(deep, mid, step(0.45, L)), pale, foam * 0.7);\n    c = s.faceY >= 0.0 ? face : under;\n  } else {\n    c = L < 0.42 ? mix(paperShade, prussian, line * 0.6) : paper;\n  }\n  // printed from wood: the block's grain shows in the colour, and the ink sits unevenly on the paper\n  float grain = fbm2(vec2(X * 0.10 + s.seed, Y * 4.5));\n  float blue = step(c.b, 0.6) * step(c.r, 0.5);\n  c = mix(c, c * (0.80 + 0.40 * grain), 0.75 * blue);\n  c = mix(c, paper, blue * 0.28 * sstep(0.62, 0.80, vnoise2(vec2(X * 0.9, Y * 3.0) + s.seed * 3.0)));\n  return c;\n}",
		ink: {
			...C,
			color: [
				.1,
				.11,
				.14
			],
			color2: [
				.1,
				.11,
				.14
			],
			width: 3.2,
			widthVar: .25,
			softness: .35,
			frequency: .8,
			misregister: [1.3, -.9]
		}
	},
	{
		id: "okeeffe",
		label: "O'Keeffe",
		technique: "Silky petal gradients: white to shell pink, rose and crimson at the turns; lavender-to-white strands; faint veining; soft rose-brown edges.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 4.9,
			helixThickness: .22,
			strandWidth: 4.3,
			strandThickness: .24,
			arrowWidth: 5.6,
			coilWidth: 2.3,
			coilThickness: .24,
			coilFlatness: 6,
			flatness: 10
		},
		art: {
			note: "the flower seen from very close: each helix and strand is one great petal, swelling from its base and closing to a point.",
			fit: .33,
			ribbon: {
				smooth: {
					helix: 8,
					strand: 4,
					coil: 6
				},
				face: "all",
				outline: {
					helix: {
						kind: "petal",
						amount: .85
					},
					strand: {
						kind: "petal",
						amount: .9
					},
					coil: {
						kind: "petal",
						amount: .5,
						min: .3
					}
				},
				helixWidth: 7.4,
				strandWidth: 5,
				coilWidth: 1.8
			}
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  float wrap = clamp((dot(s.n, normalize(KEY)) + 0.65) / 1.65, 0.0, 1.0);   // wide, soft value transitions\n  float graze = 1.0 - abs(dot(s.n, s.v));\n  float v = clamp(0.95 * (1.0 - wrap) + 0.1 * graze - 0.02, 0.0, 1.0);\n  // slow colour drift along the chain so petals differ (pink <-> coral <-> magenta)\n  float piece = step(0.5, s.run.y);   // art mode: one petal per helix / strand / loop\n  float drift = mix(vnoise1(X * 0.04 + s.seed), hash11(s.run.y * 1.7 + s.seed), piece);\n  vec3 c;\n  if (s.ss > 1.5) {\n    vec3 a = vec3(0.88, 0.89, 0.92), b = vec3(0.74, 0.76, 0.84), d = vec3(0.60, 0.63, 0.74), e = vec3(0.48, 0.51, 0.63);\n    c = mix(a, b, sstep(0.0, 0.4, v));\n    c = mix(c, d, sstep(0.4, 0.75, v));\n    c = mix(c, e, sstep(0.75, 1.0, v));\n  } else {\n    vec3 a = vec3(0.98, 0.95, 0.89);\n    vec3 b = mix(vec3(0.95, 0.78, 0.72), vec3(0.94, 0.74, 0.66), drift);\n    vec3 d = mix(vec3(0.80, 0.38, 0.38), vec3(0.76, 0.30, 0.34), drift);\n    vec3 e = vec3(0.74, 0.33, 0.31);\n    c = mix(a, b, sstep(0.0, 0.35, v));\n    c = mix(c, d, sstep(0.35, 0.7, v));\n    c = mix(c, e, sstep(0.72, 1.0, v));\n  }\n  // petals: the band is a row of overlapping petals, each with a deep throat where it emerges from under the\n  // previous one, a midrib, veins that fan out towards a pale, thin edge\n  float pl = s.ss > 1.5 ? 16.0 : 12.0;\n  float pu = mix(fract(X / pl + hash11(s.chain * 3.1 + s.seed)), s.run.x, piece);\n  float ac = abs(s.across);\n  float tip = sstep(0.55, 1.0, pu);\n  float throat = (1.0 - sstep(0.0, 0.38, pu)) * (1.0 - 0.6 * ac);\n  float edge = sstep(0.55, 1.0, ac) * (0.5 + 0.5 * pu);\n  float deepen = 0.62 * throat - 0.30 * edge - 0.16 * tip;\n  vec3 deep = s.ss > 1.5 ? vec3(0.36, 0.38, 0.56) : mix(vec3(0.62, 0.16, 0.24), vec3(0.50, 0.12, 0.30), drift);\n  c = mix(c, deep, clamp(deepen, 0.0, 1.0));\n  c = mix(c, vec3(0.99, 0.95, 0.92), clamp(-deepen * 1.6, 0.0, 1.0));\n  // the lip of the petal lying on top casts a soft shadow on the next one\n  c *= 1.0 - 0.30 * (1.0 - sstep(0.0, 0.06, pu));\n  // midrib and fanning veins, faint\n  float fan = Y * (2.4 - 1.0 * pu) + 0.25 * sin(X * 0.35 + s.seed);\n  float vein = 1.0 - sstep(0.03, 0.10, abs(fract(fan) - 0.5));\n  float rib = 1.0 - sstep(0.02, 0.10, abs(s.across));\n  c = mix(c, c * vec3(0.90, 0.80, 0.84), (0.30 * vein + 0.35 * rib) * (1.0 - 0.6 * ac));\n  if (s.ss < 0.5) c = mix(c, vec3(0.99, 0.95, 0.92), 0.45 * (1.0 - v));\n  // satin sheen\n  c = min(c, vec3(0.973, 0.91, 0.88));   // matte: nothing brighter than #F8E8E0\n  return lin(c);\n}",
		ink: {
			...C,
			opacity: 0,
			width: 0,
			dissolve: .35,
			dissolveWidth: 1.8
		}
	},
	{
		id: "warhol",
		label: "Warhol",
		technique: "Silkscreen: flat neon magenta/yellow/cyan/violet blocks per helix half-turn, streaky squeegee boundaries, flat violet shadow plate with halftone dots, off-register plates.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3,
			helixThickness: .3,
			strandWidth: 2.7,
			strandThickness: .3,
			arrowWidth: 4,
			coilWidth: 1.25,
			coilThickness: .35,
			coilFlatness: 6,
			flatness: 10
		},
		art: {
			note: "products off the shelf, screened flat: every helix is a bottle (a full straight body, a shoulder, then a neck that points the way the chain runs), every strand a banana-like pod with pointed ends, loops the thin line between them; a big protein becomes a crowd of the same bottle repeated.",
			ribbon: {
				smooth: {
					helix: 8,
					strand: 4,
					coil: 6
				},
				path: "polyline",
				face: "all",
				helixWidth: 6.6,
				strandWidth: 4.8,
				coilWidth: 1.5,
				flatness: 14,
				outline: {
					helix: {
						kind: "brush",
						amount: .35
					},
					strand: {
						kind: "petal",
						amount: .4
					}
				}
			}
		},
		surfaceGLSL: "\nvec3 pop(int i){\n  return i == 0 ? vec3(1.0, 0.10, 0.62) : (i == 1 ? vec3(1.0, 0.90, 0.05) : (i == 2 ? vec3(0.05, 0.75, 0.95) : (i == 3 ? vec3(0.10, 0.85, 0.75) : vec3(1.0, 0.45, 0.10))));\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  // squeegee-dragged block boundaries: the cut position wobbles across the ribbon\n  float drag = 0.0;\n  // one flat ink per element (approximate element id from arc length), cyan / magenta / yellow\n  float el = floor(X / 24.0) + s.chain * 31.0;   // large flat colour zones\n  int i = int(mod(floor(hash11(el + s.seed) * 3.0) + (s.ss > 1.5 ? 2.0 : 0.0), 3.0));\n  vec3 c = i == 0 ? vec3(0.93, 0.0, 0.55) : (i == 1 ? vec3(1.0, 0.90, 0.0) : vec3(0.0, 0.68, 0.94));\n  // flat shadow plate (violet) where the ribbon faces away, filled with halftone dots\n  float L = lambert(s.n);\n  float graze = 1.0 - abs(dot(s.n, s.v));\n  float shadow = sstep(0.16, 0.08, L * (1.0 - graze * 0.5));\n  vec2 g = fract(vec2(X, Y) * 2.2) - 0.5;\n  float dotR = mix(0.15, 0.45, shadow);\n  float dots = step(length(g), dotR);\n  vec3 plate = (c.r > 0.9 && c.g > 0.8) ? pop(0) : c * 0.6;   // yellow's shadow is a flat pink plate, never a murky mix\n  c = mix(c, vec3(0.02), dots * sstep(0.7, 0.9, 1.0 - L) * 0.0);   // flat inks only\n  return lin(c);\n}",
		ink: {
			...C,
			color: [
				.02,
				.02,
				.02
			],
			color2: [
				.02,
				.02,
				.02
			],
			width: 1.8,
			widthVar: .3,
			breaks: 0,
			wobble: 1.6,
			misregister: [9, 7],
			softness: .4,
			frequency: .8
		}
	},
	{
		id: "pollock",
		label: "Pollock",
		technique: "Bold chrome-yellow/orange poured ribbon mottled with navy and red; looping navy and red skeins, flung lines ending in round blobs, fine round spatter around the fold.",
		mesh: "splatter",
		splatter: {
			seed: 0,
			layers: 5,
			drops: 9,
			dropReach: 10,
			dropSize: .45,
			flickReach: 34,
			density: 1.3,
			flickDots: !0
		},
		ribbon: {
			helixWidth: 1.8,
			helixThickness: .45,
			strandWidth: 1.7,
			strandThickness: .5,
			arrowWidth: 3.2,
			coilWidth: 1,
			coilThickness: .5,
			coilFlatness: 4,
			flatness: 5
		},
		art: {
			note: "one poured line: helices are looping lariats of paint that swell and thin, strands are loaded pours running out to a trickle, loops are fast thin thrown arcs. Display mesh only.",
			ribbon: {
				helixWidth: 1.2,
				helixThickness: .9,
				flatness: 2,
				strandWidth: 3.4,
				strandThickness: .9,
				coilWidth: .5,
				coilThickness: .5,
				coilFlatness: 2,
				smooth: {
					helix: 0,
					strand: 3,
					coil: 4
				},
				exaggerate: .5,
				curl: {
					radius: 5,
					turns: 1
				},
				outline: {
					helix: {
						kind: "scallop",
						lobes: 4,
						amount: .5
					},
					strand: {
						kind: "brush",
						amount: 1.1
					}
				}
			}
		},
		surfaceGLSL: "\nvec3 paint(float layer){\n  // navy, chrome yellow, red-orange, orange, navy-black\n  return layer < 0.5 ? vec3(0.08, 0.13, 0.30) : (layer < 1.5 ? vec3(0.97, 0.74, 0.05) : (layer < 2.5 ? vec3(0.89, 0.27, 0.10) : (layer < 3.5 ? vec3(0.97, 0.80, 0.12) : vec3(0.06, 0.08, 0.18))));\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  vec3 c;\n  if (s.ss > 2.5) {\n    c = paint(s.ss - 3.0);\n    return lin(c);                                   // skeins, flung lines and spatter: flat enamel\n  }\n  // the poured ribbon: chrome yellow with orange streaks along the pour\n  // flat poured enamel: chrome yellow, with irregular orange pools (no lengthwise airbrush streaks)\n  float bleed = (vnoise2(vec2(X * 6.0, Y * 6.0) + s.seed) - 0.5) * 0.05;   // ragged pool edges\n  float pool = fbm2(vec2(X * 0.45, Y * 0.9) + s.seed) + bleed;\n  c = vec3(0.97, 0.80, 0.12);   // chrome yellow leads\n  if (pool > 0.74) c = vec3(0.95, 0.60, 0.12);\n  // navy and red paint pooled on the ribbon in irregular patches\n  float navy = fbm2(vec2(X * 0.42, Y * 1.0) + s.seed * 3.0 + s.chain * 7.0);\n  float red = fbm2(vec2(X * 0.45, Y * 1.4) + s.seed * 5.0 + 40.0);\n  navy += bleed;\n  if (navy > 0.57) c = vec3(0.11, 0.16, 0.29);\n  else if (red > 0.62) c = vec3(0.85, 0.26, 0.12);\n  // fine flicked dots on the ribbon\n  vec2 g = vec2(X, Y) * 2.2;\n  vec2 gi = floor(g);\n  vec2 o = hash22(gi + s.seed) - 0.5;\n  if (length(fract(g) - 0.5 - o * 0.5) < 0.1 * hash12(gi * 1.7)) c = paint(hash12(gi) > 0.5 ? 0.0 : 2.0);\n  // enamel has some body: gentle light, a wet sheen on top\n  return lin(c);   // flat enamel, no modelling\n}",
		ink: {
			...C,
			color: [
				.06,
				.08,
				.18
			],
			color2: [
				.06,
				.08,
				.18
			],
			width: .7,
			widthVar: .6,
			breaks: .35,
			opacity: .8,
			softness: .4,
			frequency: 2
		}
	},
	{
		id: "kandinsky",
		label: "Kandinsky",
		technique: "Bands cut diagonally into translucent red/yellow/blue/cream/black fields, concentric circles and fine black lines laid on the ribbons; warm helices, cool strands.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3,
			helixThickness: .24,
			strandWidth: 2.8,
			strandThickness: .26,
			arrowWidth: 4.1,
			coilWidth: 1.1,
			coilThickness: .24,
			coilFlatness: 8,
			flatness: 12
		},
		art: {
			note: "point, line and plane: helices are circles, strands triangles, loops straight lines meeting at sharp angles.",
			fit: .33,
			ribbon: {
				smooth: {
					helix: 8,
					strand: 4
				},
				path: "polyline",
				sharp: !0,
				face: "all",
				outline: {
					helix: {
						kind: "disc",
						max: 10.5
					},
					strand: { kind: "taper" }
				},
				helixThickness: .4,
				strandWidth: 4.6,
				coilWidth: .45,
				coilThickness: .4
			}
		},
		surfaceGLSL: "\nvec3 kcol(float h, bool warm){\n  if (warm) return h < 0.34 ? vec3(0.86, 0.22, 0.12) : (h < 0.6 ? vec3(0.96, 0.58, 0.12) : (h < 0.82 ? vec3(0.98, 0.82, 0.25) : vec3(0.96, 0.92, 0.80)));\n  return h < 0.5 ? vec3(0.12, 0.36, 0.70) : (h < 0.65 ? vec3(0.96, 0.92, 0.80) : (h < 0.8 ? vec3(0.22, 0.48, 0.62) : vec3(0.98, 0.80, 0.22)));\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  // diagonal section boundaries\n  float slant = (hash11(floor(X / 4.0) + s.seed) - 0.5) * 0.8;\n  float secLen = 4.0 + 8.0 * hash11(floor(X / 7.0) * 1.3 + s.seed);\n  float sec = floor((X + Y * slant) / secLen);\n  bool warm = s.ss < 1.5;\n  // each element keeps its own flat hue: red helices, blue sheets, yellow loops\n  float elk = hash11(floor(X / 30.0) + s.chain * 17.0 + s.seed);\n  vec3 c = s.ss > 1.5 ? vec3(0.12, 0.31, 0.61) : (s.ss > 0.5 ? (elk < 0.5 ? vec3(0.84, 0.16, 0.16) : (elk < 0.8 ? vec3(0.12, 0.31, 0.61) : vec3(0.95, 0.76, 0.19))) : vec3(0.95, 0.76, 0.19));\n  float acc = hash11(sec * 2.31 + s.seed + s.chain * 3.0);\n  if (acc > 0.94 && fract((X + Y * slant) / secLen) < 0.12) c = vec3(0.96, 0.52, 0.12);                // rare orange accent\n  else if (acc > 0.86 && fract((X + Y * slant) / secLen) < 0.08) c = vec3(0.07);   // thin black band across the ribbon\n  // concentric circles on some sections (Kandinsky's \"several circles\")\n  // concentric rings (Kandinsky's \"Several Circles\") centred on the band\n  float ringId = floor(X / 17.0);\n  float rc = (ringId + 0.5) * 17.0 + (hash11(ringId + s.seed) - 0.5) * 7.0;\n  if (s.ss > 0.5 && hash11(ringId * 2.7 + s.chain + s.seed) > 0.35) {\n    vec2 q = vec2(X - rc, Y);\n    float r = length(q) * 0.62;   // large targets, wider than the band: seen as arcs crossing it\n    if (r < 3.0) {\n      c = r < 0.75 ? vec3(0.98, 0.80, 0.18) : (r < 1.5 ? vec3(0.86, 0.20, 0.12) : (r < 2.25 ? vec3(0.12, 0.34, 0.68) : vec3(0.96, 0.92, 0.80)));\n      for (int k = 1; k <= 4; k++) if (abs(r - float(k) * 0.75) < 0.07) c = vec3(0.06, 0.06, 0.08);\n    }\n  }\n  // a few long straight black lines along the band\n  if (abs(Y - (hash11(floor(X / 18.0) * 3.3) - 0.5) * 1.6) < 0.07 && hash11(floor(X / 18.0) * 5.9) > 0.45) c = vec3(0.05);\n  // triangles and checker strips: small black-and-cream geometric passages on the loops and strands\n  float gid = floor(X / 11.0);\n  float gh = hash11(gid * 4.1 + s.chain * 2.0 + s.seed);\n  float gu = fract(X / 11.0) * 11.0;\n  if (s.ss < 0.5 || s.ss > 1.5) {\n    if (gh > 0.72 && gu < 3.2) { float chk = mod(floor(gu / 0.8) + floor((Y + 4.0) / 0.8), 2.0); c = chk > 0.5 ? vec3(0.06) : vec3(0.96, 0.92, 0.80); }\n    else if (gh < 0.22 && gu < 3.0 && abs(Y) < (3.0 - gu) * 0.45) c = vec3(0.86, 0.20, 0.12);   // a red wedge pointing along the chain\n  }\n  return lin(c);\n}",
		ink: {
			...C,
			color: [
				.07,
				.07,
				.07
			],
			color2: [
				.07,
				.07,
				.07
			],
			width: 1.5,
			widthVar: 0,
			breaks: 0,
			softness: .35,
			frequency: 1
		}
	},
	{
		id: "matisse",
		label: "Matisse",
		technique: "Flat gouache cut-outs: cobalt helices and strands (light front, deep back), loops cut from orange, emerald, yellow, magenta and black sheets, brushy gouache texture, white gaps where pieces cross, scissor-cut edges, no outline.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3.7,
			helixThickness: .2,
			strandWidth: 3.3,
			strandThickness: .2,
			arrowWidth: 4.8,
			coilWidth: 2.2,
			coilThickness: .2,
			coilFlatness: 12,
			flatness: 16
		},
		art: {
			note: "drawing with scissors: every piece is a lobed leaf or seaweed shape cut from painted paper and laid flat.",
			fit: .33,
			ribbon: {
				gap: 1.6,
				smooth: {
					helix: 8,
					strand: 4,
					coil: 6
				},
				face: "all",
				outline: {
					helix: {
						kind: "scallop",
						amount: .55,
						lobes: 3
					},
					strand: {
						kind: "scallop",
						amount: .3,
						lobes: 2
					},
					coil: {
						kind: "scallop",
						amount: 1.15,
						lobes: 2
					}
				},
				helixWidth: 4.6,
				strandWidth: 3.6,
				coilWidth: 1.7
			}
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  // each cut piece (~one secondary-structure element) was painted on its own sheet: cerulean to cobalt\n  vec3 front = vec3(0.13, 0.38, 0.76);\n  vec3 back = vec3(0.05, 0.17, 0.48);\n  vec3 c = s.faceY >= -0.5 ? front : back;   // thin side faces take the front sheet colour\n  // loops are separate cut pieces from other painted sheets: orange, emerald, yellow, magenta, black\n  // (art mode: one sheet colour per cut piece)\n  float piece = mix(floor(X / 14.0 + hash11(s.chain * 2.7 + s.seed) * 5.0), s.run.y, step(0.5, s.run.y));\n  float ph = hash11(piece * 3.7 + s.chain * 1.9 + s.seed);\n  vec3 sheet = ph < 0.30 ? vec3(0.93, 0.45, 0.12) : (ph < 0.52 ? vec3(0.10, 0.52, 0.36) : (ph < 0.72 ? vec3(0.97, 0.78, 0.16) : (ph < 0.90 ? vec3(0.82, 0.16, 0.42) : vec3(0.08, 0.08, 0.10))));\n  if (s.ss < 0.5) c = s.faceY >= -0.5 ? sheet : sheet * 0.72;\n  // gouache: streaky, slightly uneven coverage, brushed along the sheet\n  float brush = fbm2(vec2(X * 0.5 + s.seed, Y * 5.0));\n  float patch_ = fbm2(vec2(X * 0.15, Y * 0.8) + s.seed * 3.0);\n  c *= 0.95 + 0.07 * brush + 0.04 * (patch_ - 0.5);   // faint gouache unevenness only\n  return lin(c);\n}",
		ink: {
			...C,
			color: [
				1,
				1,
				1
			],
			color2: [
				1,
				1,
				1
			],
			width: 1.7,
			opacity: 1,
			widthVar: .25,
			wobble: .5,
			breaks: 0,
			dissolve: .08,
			dissolveWidth: 1.2,
			softness: .4,
			frequency: 2
		}
	},
	{
		id: "mondrian",
		label: "Mondrian",
		technique: "One straight black grid across the whole protein, fixed to it: white fields with sparse pure red, blue and yellow rectangles; flat unshaded colour; heavy black contour.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3.1,
			helixThickness: .3,
			strandWidth: 2.8,
			strandThickness: .3,
			arrowWidth: 4.2,
			coilWidth: 1.3,
			coilThickness: .3,
			coilFlatness: 12,
			flatness: 16
		},
		art: {
			note: "only horizontals and verticals: helices are wide rectangular planes, strands narrower bars, each along one of two directions; loops are thin lines that join them at right angles.",
			ribbon: {
				smooth: {
					helix: 8,
					strand: 5,
					coil: 2
				},
				path: "manhattan",
				sharp: !0,
				face: "all",
				blockEnds: !0,
				helixWidth: 5,
				helixThickness: .5,
				strandWidth: 2.3,
				strandThickness: .5,
				coilWidth: .4,
				coilThickness: .4,
				flatness: 24,
				coilFlatness: 24
			}
		},
		surfaceGLSL: "\n// position of the grid line that opens the field containing x, on an irregular grid (lines only at some units)\nfloat fieldStart(float x, float unit, float salt){\n  float k = floor(x / unit);\n  for (int i = 0; i < 12; i++) { if (hash11(k * 1.37 + salt) < 0.62) break; k -= 1.0; }\n  return k;\n}\nvec3 shadeSurface(Surface s){\n  // one composition for the whole protein: an irregular grid of straight black lines on the protein's own\n  // principal plane (exactly horizontal and vertical at the default view); the ribbons are windows onto it\n  vec3 black = vec3(0.04);\n  float unit = 4.6, barW = 0.62;\n  vec2 p = s.canvas;\n  float sx = fieldStart(p.x, unit, s.seed + 3.0), sy = fieldStart(p.y, unit, s.seed + 71.0);\n  float kx = floor(p.x / unit), ky = floor(p.y / unit);\n  float onX = step(fract(p.x / unit) * unit, barW) * step(hash11(kx * 1.37 + s.seed + 3.0), 0.62);\n  float onY = step(fract(p.y / unit) * unit, barW) * step(hash11(ky * 1.37 + s.seed + 71.0), 0.62);\n  float h = hash12(vec2(sx, sy) * 1.31 + s.seed * 1.7);\n  vec3 c = h < 0.50 ? vec3(0.97, 0.965, 0.94) : (h < 0.70 ? vec3(0.84, 0.17, 0.12) : (h < 0.84 ? vec3(0.11, 0.31, 0.61) : (h < 0.96 ? vec3(0.96, 0.82, 0.25) : black)));\n  if (onX + onY > 0.5) c = black;\n  return lin(c);\n}",
		ink: {
			...C,
			color: [
				.03,
				.03,
				.03
			],
			color2: [
				.03,
				.03,
				.03
			],
			width: 2.4,
			widthVar: 0,
			softness: .3,
			crease: 0
		}
	},
	{
		id: "sumie",
		label: "Sumi-e",
		technique: "Black ink brush strokes along the chain: wet black where the brush is loaded, dry-brush grey with white bristle streaks as it runs dry, broken paper edges, no outline.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 3.1,
			helixThickness: .24,
			strandWidth: 2.8,
			strandThickness: .26,
			arrowWidth: 4,
			coilWidth: 1.3,
			coilThickness: .3,
			coilFlatness: 6,
			flatness: 10
		},
		art: {
			note: "ink bamboo: each helix is one culm segment laid down in a single straight pull, each strand a leaf pressed down and lifted to a point, each loop a thin twig with one knee; the paper between them is left empty.",
			ribbon: {
				path: "polyline",
				sharp: !0,
				gap: 1.8,
				smooth: {
					helix: 8,
					strand: 3,
					coil: 2
				},
				face: "all",
				outline: {
					helix: {
						kind: "brush",
						amount: .3
					},
					strand: {
						kind: "brush",
						amount: 1.1
					},
					coil: {
						kind: "brush",
						amount: .9,
						min: .12
					}
				},
				helixWidth: 2.6,
				strandWidth: 3.4,
				coilWidth: .6,
				coilThickness: .25
			}
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  float off = hash11(s.chain + s.seed) * 3.0;\n  float piece = step(0.5, s.run.y);   // art mode: every helix / strand / loop is one stroke, loaded once\n  float id = mix(floor(X / 22.0 + off), s.run.y, piece);\n  float u = mix(fract(X / 22.0 + off), s.run.x, piece);                       // 0 = brush lands, 1 = brush lifts\n  float hh = hash11(id * 0.618 + s.chain * 1.37 + floor(s.seed));\n  // every stretch of ribbon is one brush stroke: loaded (black) or diluted (grey), running dry along its length\n  float full = step(s.ss > 1.5 ? 0.22 : 0.42, hh);\n  // economy: a few strokes carry the ink, the rest are a pale wash the eye completes\n  float faint = step(hash11(id * 2.9 + s.chain * 0.7 + 9.0), s.ss > 1.5 ? 0.30 : 0.55) * (1.0 - full);\n  float load = mix(mix(0.62, 0.16, faint), 1.0, full) * (s.faceY < 0.0 ? 0.85 : 1.0);   // the far side of a ribbon is painted thinner\n  float wet = load * (1.0 - 0.32 * sstep(0.3, 1.0, u));\n  // bristles: fine streaks along the stroke; each bristle runs out of ink at its own point\n  float by = Y * (2.6 + 1.6 * hash11(id * 7.7 + 1.0)) + vnoise1(X * 0.07 + id) * 1.6;   // coarse or fine brush per stroke\n  float bid = floor(by);\n  float bh = hash11(bid * 1.7 + id * 3.1 + 0.5);\n  float dryAt = 0.38 + 0.80 * bh;                                     // a third of the bristles never run dry\n  float dry = sstep(dryAt - 0.10, dryAt + 0.14, u + 0.22 * (vnoise1(X * 0.45 + bid * 7.0) - 0.5));\n  float gapW = 0.10 + 0.32 * hash11(bid * 5.3 + id) * hash11(bid * 2.9 + id + 4.0);                  // width of the white streak a dry bristle leaves\n  float white = dry * (1.0 - sstep(gapW - 0.08, gapW + 0.08, abs(fract(by) - 0.5)));\n  // flying white: broken, skipping ink where the brush moves fast, and along the stroke's edges\n  float a = abs(s.across);\n  float skip = sstep(0.52, 0.68, vnoise2(vec2(X * 0.30, by * 0.9) + id * 3.0));\n  white = max(white, skip * max(sstep(0.35, 1.0, u), sstep(0.62, 0.98, a)));\n  // the landing of the brush: a wet, slightly pooled head; wet strokes pool at their edges\n  float head = 1.0 - sstep(0.0, 0.10, u);\n  float pool = sstep(0.72, 1.0, a) * (1.0 - sstep(0.1, 0.5, u));\n  float tone = wet * (1.0 - 0.92 * white) + 0.12 * head + 0.10 * pool;\n  tone += (vnoise2(vec2(X * 0.5, Y * 2.5) + id) - 0.5) * 0.10;         // paper tooth and uneven dilution\n  tone *= 0.90 + 0.20 * fbm2(vec2(X * 0.04, Y * 0.2) + id);\n  return lin(mix(vec3(1.0), vec3(0.04, 0.04, 0.05), clamp(tone, 0.0, 1.0)));\n}",
		ink: {
			...C,
			color: [
				.05,
				.05,
				.06
			],
			color2: [
				.25,
				.25,
				.27
			],
			width: 0,
			widthVar: 0,
			breaks: 0,
			opacity: 0,
			softness: .6,
			frequency: 1.2,
			dissolve: 0,
			dissolveWidth: 0
		}
	},
	{
		id: "davinci",
		label: "da Vinci",
		technique: "Sepia pen study: form-following parallel hatching with cross-hatching in the shadows, pale bistre wash, lit faces left as paper, thin searching doubled contour.",
		mesh: "splatter",
		splatter: {
			seed: 0,
			skeins: !1,
			flicks: !1,
			drops: 0,
			sketch: {
				passes: 3,
				overshoot: 2.8,
				jitter: .22,
				radius: .045
			}
		},
		ribbon: {
			helixWidth: 3,
			helixThickness: .22,
			strandWidth: 2.7,
			strandThickness: .24,
			arrowWidth: 4,
			coilWidth: 1.05,
			coilThickness: .24,
			coilFlatness: 8,
			flatness: 12
		},
		art: {
			note: "a study of the mechanism: each helix drawn as a true screw, its blade winding around the axis like the aerial screw; strands as sawn planks, loops as straight rods with knee joints.",
			ribbon: {
				smooth: {
					helix: 0,
					strand: 4
				},
				path: "polyline",
				blockEnds: !0,
				samplesPerResidue: 12,
				helixWidth: .7,
				helixThickness: 3.4,
				flatness: 12,
				strandWidth: 3.4,
				strandThickness: .8,
				coilWidth: .9,
				coilThickness: .9
			}
		},
		surfaceGLSL: "\nfloat hatch(vec2 p, float angle, float spacing, float width, float seed){\n  // hand-drawn hatching: per-patch angle drift, uneven spacing, strokes of varying length with pen lifts\n  vec2 patch_ = floor(p / vec2(1.6, 0.9));\n  float a = angle + (hash12(patch_ + seed) - 0.5) * 0.35;\n  float u = cos(a) * p.x + sin(a) * p.y;\n  float w = -sin(a) * p.x + cos(a) * p.y;\n  float k = floor(u / spacing);\n  float jit = (hash11(k * 1.37 + seed) - 0.5) * 0.45;                  // uneven line spacing\n  float f = fract(u / spacing + jit + 0.08 * sin(mod(w * 1.3 + k, 6.2831853)));\n  float l = abs(f - 0.5) * spacing;\n  float wid = width * (0.6 + 0.8 * hash11(k * 2.11 + seed));           // pressure per stroke\n  float seg = fract(w / (1.4 + 1.6 * hash11(k * 3.7 + seed)) + hash11(k * 5.3));\n  float lift = step(0.05 + 0.08 * hash11(k * 9.1 + seed), seg);         // gaps where the pen lifts\n  return (1.0 - sstep(wid * 0.5, wid * 0.5 + 0.015, l)) * lift;\n}\nvec3 shadeSurface(Surface s){\n  float X = s.phys.x, Y = s.phys.y;\n  vec3 sepiaInk = vec3(0.17, 0.09, 0.04);   // dark iron-gall ink\n  if (s.ss > 2.5) return lin(sepiaInk);                             // sketch construction lines\n  float L = halfLambert(s.n);\n  float graze = 1.0 - abs(dot(s.n, s.v));\n  float shade = clamp(1.0 - L + 0.55 * graze * graze + step(s.faceY, 0.0) * 0.15, 0.0, 1.2);\n  // warm toned paper-and-wash: light ochre on the lit face, bistre/sepia wash in shade\n  vec3 lt = vec3(0.95, 0.89, 0.74), md = vec3(0.78, 0.60, 0.38), dk = vec3(0.45, 0.29, 0.14);\n  vec3 c = mix(lt, md, sstep(0.25, 0.65, shade));\n  c = mix(c, dk, sstep(0.7, 1.05, shade));\n  c *= 0.95 + 0.1 * fbm2(vec2(X * 0.25, Y * 1.4) + s.seed);          // uneven wash\n  vec2 p = vec2(X, Y);\n  // fine, dense parallel hatching (left-handed diagonal) building up with shade, cross-hatch only in the deepest shadow\n  // hatching follows the form: strokes run across the ribbon, curving with it, and cover most of the surface\n  float h1 = hatch(p, 1.35, 0.18, 0.065, s.seed) * sstep(0.12, 0.35, shade);\n  float h3 = hatch(p, 0.9, 0.15, 0.05, s.seed + 7.0) * sstep(0.55, 0.75, shade);\n  float h2 = hatch(p, -0.6, 0.2, 0.055, s.seed + 3.0) * sstep(0.78, 0.98, shade);\n  float ink = max(max(h1 * 0.85, h3), h2 * 0.9);\n  ink *= 0.75 + 0.25 * vnoise1(X * 0.5 + Y + s.seed);               // pen pressure varies\n  c = mix(c, sepiaInk, ink * 0.92);\n  return lin(c);\n}",
		ink: {
			...C,
			color: [
				.14,
				.08,
				.04
			],
			color2: [
				.24,
				.14,
				.06
			],
			width: 1.15,
			widthVar: .55,
			breaks: .08,
			double: .85,
			wobble: 1.4,
			softness: .28,
			frequency: 2
		}
	},
	{
		id: "glass",
		label: "Glass",
		technique: "Tinted glass: rectangular bars with dark cut ends and thin rods; colour deepens with glass thickness and shifts with viewing angle; refracted see-through layers, bevel lines and sharp highlights. Strand direction is not marked.",
		mesh: "smooth",
		ribbon: {
			helixWidth: 2.7,
			helixThickness: .85,
			strandWidth: 3,
			strandThickness: .85,
			coilRadius: .28,
			flatness: 9,
			profileSegments: 28,
			blockEnds: !0
		},
		glass: {
			colors: [[
				.95,
				.36,
				.74
			], [
				.47,
				.38,
				.95
			]],
			density: .62,
			refraction: 17
		},
		art: {
			note: "glass cane: each helix is one thick solid rod as wide as the helix itself, cut clean at both ends; strands and loops stay as they are.",
			ribbon: {
				smooth: { helix: 8 },
				helixWidth: 4.6,
				helixThickness: 4.6,
				helixFlatness: 2
			}
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  // Tint = colour light keeps per ångström of glass. Bars take colour A and shift towards B where the\n  // surface turns away from the viewer (dichroic glass) and on their narrow side faces; loops run B with\n  // slow drifts of A along the chain.\n  float body = sstep(0.5, 1.5, s.ss + 0.5);                 // 0 loop, 1 helix / strand\n  float top = sstep(0.45, 0.8, abs(s.faceY));               // 1 on the broad faces\n  float facing = clamp(dot(s.n, s.v), 0.0, 1.0);\n  vec3 a = lin(uColA), b = lin(uColB);\n  float turn = pow(1.0 - facing, 1.4);\n  vec3 bar = mix(a, b, clamp(turn * 0.3 + (1.0 - top) * 0.25, 0.0, 1.0));   // the second colour mostly comes with depth (composite pass)\n  // polished bevel: a bright line along the long edges of the broad faces, a darker seam just inside it\n  float e = abs(s.across);\n  float edge = top * sstep(0.84, 0.93, e);\n  float seam = top * sstep(0.66, 0.76, e) * (1.0 - sstep(0.78, 0.86, e));\n  bar = mix(bar, vec3(1.0), edge * 0.6) * (1.0 - seam * 0.12);\n  vec3 loop = mix(b, a, 0.25 + 0.6 * sstep(0.3, 0.7, vnoise1(s.t * 0.21 + s.seed)));\n  loop = loop * loop * mix(loop, vec3(1.0), 0.3);            // thin rods need denser glass to hold their colour\n  vec3 t = mix(loop, bar, body);\n  // cut ends of the bars: dense, dark glass\n  float cut = step(0.5, s.arrow);\n  return mix(t, a * a * 0.12, cut);\n}",
		ink: {
			...C,
			color: [
				.36,
				.06,
				.36
			],
			color2: [
				.24,
				.1,
				.5
			],
			width: .6,
			opacity: .55,
			softness: .4
		}
	},
	{
		id: "asciifold",
		label: "ASCII Fold",
		technique: "Coloured ASCII text (ramp .,:;-=+*x#%@) chosen per character cell from the ribbon shading, dissolving left to right into a flat-shaded cartoon through a fixed dither. After ascii-fold by Maxim Tsenkov.",
		mesh: "smooth",
		ribbon: { coilRadius: .5 },
		ascii: {
			rows: 64,
			blend: [.225, .775]
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  vec3 helix  = lin(vec3(0.828, 0.227, 0.173));   // #D33A2C\n  vec3 strand = lin(vec3(0.122, 0.388, 0.690));   // #1F63B0\n  vec3 coil   = lin(vec3(0.788, 0.580, 0.063));   // #C99410\n  vec3 base = s.ss > 1.5 ? strand : (s.ss > 0.5 ? helix : coil);\n  float d = abs(dot(s.n, normalize(vec3(-0.35, 0.55, 0.75))));\n  float lit = 0.25 + 0.75 * d;\n  return base * (0.5 + 0.5 * lit) + (vec3(1.0) - base) * 0.28 * d * d * d;\n}",
		ink: {
			...C,
			width: .7,
			color: [
				.25,
				.16,
				.12
			],
			color2: [
				.25,
				.16,
				.12
			],
			opacity: .45
		}
	},
	{
		id: "toon",
		label: "Cartoon",
		technique: "Rubber-hose cartoon: chunky pastel watercolour ribbons, bold brown brush outline, and lively faces (pie-cut eyes, brush brows, open smile) on a few helices and strands, fixed to the ribbon.",
		mesh: "smooth",
		faces: {
			helixHead: .95,
			strandHead: .6,
			span: 1.7,
			arms: !0,
			fist: 3.5
		},
		ribbon: {
			helixWidth: 3.5,
			helixThickness: .5,
			strandWidth: 3.3,
			strandThickness: .5,
			arrowWidth: 5.2,
			coilWidth: 1.35,
			coilThickness: .36,
			coilFlatness: 6,
			flatness: 8
		},
		surfaceGLSL: "\nfloat ell(vec2 p, vec2 c, vec2 r){ return (length((p - c) / r) - 1.0) * min(r.x, r.y); }\nfloat stroke(float d, float w, float aa){ return 1.0 - sstep(w - aa, w + aa, abs(d)); }\nvec2 rot2(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }\n// a brush stroke along x in [-hl, hl]: distance d from its centre line, heavy in the middle, tapering to the ends\nfloat brush(float d, float x, float hl, float w, float aa){\n  float q = clamp(x / hl, -1.0, 1.0);\n  float th = w * (0.22 + 0.78 * (1.0 - q * q));\n  return (1.0 - sstep(th - aa, th + aa, abs(d))) * (1.0 - sstep(hl - aa, hl + aa, abs(x)));\n}\nvec3 shadeSurface(Surface s){\n  vec3 coral = lin(vec3(0.97, 0.64, 0.49)), lavender = lin(vec3(0.76, 0.65, 0.84));\n  vec3 teal = lin(vec3(0.70, 0.87, 0.85)), slate = lin(vec3(0.50, 0.60, 0.79));\n  vec3 butter = lin(vec3(0.99, 0.91, 0.60)), ochre = lin(vec3(0.84, 0.73, 0.42));\n  vec3 loopC = lin(vec3(0.82, 0.73, 0.88));\n  vec3 line = lin(vec3(0.20, 0.12, 0.08));\n  float kind = floor(s.face.w);                            // crisp per-element kind: 0 loop, 1 helix, 2 strand\n  float h = fract(s.face.w);\n  float pick = step(0.5, fract(h * 3.7));                  // each helix is coral or teal\n  float outer = sstep(-0.3, 0.3, s.faceY);\n  float drift = vnoise1(s.t * 0.16 + s.seed);              // slow change of hue along the chain\n  vec3 warm = mix(lavender, mix(coral, lin(vec3(0.98, 0.72, 0.52)), drift), outer);\n  vec3 cool = mix(slate, mix(teal, lin(vec3(0.62, 0.78, 0.88)), drift), outer);\n  vec3 helix = mix(warm, cool, pick);\n  vec3 strand = mix(ochre, butter, sstep(0.3, 0.7, s.faceY));\n  vec3 c = kind > 1.5 ? strand : (kind > 0.5 ? helix : mix(loopC, lavender, drift * 0.6));\n  // watercolour: a loose wash with blooms, pigment gathering at the edges, a lighter middle, paper grain\n  float L = halfLambert(s.n);\n  c *= 0.90 + 0.13 * L;\n  float wash = fbm2(s.canvas * 0.22 + s.seed);\n  c *= 0.80 + 0.40 * wash;\n  float edge = sstep(0.45, 1.0, abs(s.across));\n  c *= 1.0 - 0.20 * edge;\n  c = mix(c, c * 1.06 + vec3(0.03), (1.0 - edge) * sstep(0.45, 0.75, wash));\n  c *= 1.0 + (vnoise2(s.canvas * 4.5 + s.seed * 3.0) - 0.5) * 0.14;\n  c *= 1.0 + (hash12(floor(s.canvas * 14.0)) - 0.5) * 0.05;\n\n  // ---- face, in ribbon coordinates around its anchor (Å), scaled to the face radius ----\n  float R = max(abs(s.face.y), 1e-3);\n  float has = step(0.5, kind) * step(0.3, abs(s.face.y)) * step(0.0, s.faceY * s.face.y) * sstep(0.55, 0.8, abs(s.faceY));\n  float a = s.phys.x - s.face.x, w = s.phys.y;\n  float sg = s.face.z < 0.0 ? -1.0 : 1.0;\n  float alongUp = 1.0 - step(1.5, abs(s.face.z));\n  // on a helix the ribbon curls away quickly along the chain, so faces there are drawn narrower in that direction\n  vec2 p = mix(vec2(a * 1.28, w * sg), vec2(w, a * sg), alongUp) / R;   // (right, up)\n  // every character is a little different: head tilt, where it looks, and whether it laughs\n  float h1 = fract(h * 5.1), h2 = fract(h * 9.7), h3 = fract(h * 13.3);\n  p = rot2(p, (h1 - 0.5) * 0.5);\n  float lx = step(0.5, h2) * 2.0 - 1.0;\n  vec2 look = vec2(lx * 0.8, mix(-0.5, 0.55, step(0.6, h3)));\n  float laugh = step(0.68, fract(h * 11.3));\n  float aa = clamp(0.6 * length(vec2(fwidth(p.x), fwidth(p.y))), 0.004, 0.035);   // capped: lines must not swell on oblique surfaces\n  float e = p.x < 0.0 ? -1.0 : 1.0;\n  // eyes: tall ovals leaning together, big pupils with a pie cut, heavy outline\n  vec2 pe = rot2(p - vec2(e * 0.262, 0.27), -e * 0.12);      // tops lean towards each other\n  float dEye = ell(pe, vec2(0.0), vec2(0.215, 0.39));\n  float open = 1.0 - laugh;\n  float white = (1.0 - sstep(-aa, aa, dEye)) * open;\n  float eyeLine = stroke(dEye, 0.04, aa) * open;\n  vec2 pcn = look * vec2(0.085, 0.13);\n  float dPup = ell(pe, pcn, vec2(0.105, 0.205));\n  vec2 pd = normalize(pe - pcn + vec2(1e-5));\n  float pie = step(0.80, dot(pd, normalize(vec2(-look.x, 0.75)))) * step(0.02, length(pe - pcn));\n  float pupil = (1.0 - sstep(-aa, aa, dPup)) * (1.0 - pie) * white;\n  // laughing: the eyes close into two thick arches that taper at the ends\n  vec2 pa = p - vec2(e * 0.25, 0.30);\n  float arch = brush(pa.y + 3.0 * pa.x * pa.x, pa.x, 0.20, 0.065, aa) * laugh;\n  // brows: short brush strokes high on the forehead, one a little higher than the other\n  vec2 pb = p - vec2(e * 0.27, 0.90 + e * lx * 0.05 + 0.03 * laugh);\n  pb.y += e * pb.x * 0.30;                                   // outer ends drop a little: a friendly arch\n  float brow = brush(pb.y + 3.0 * pb.x * pb.x, pb.x, 0.15, 0.04, aa);\n  // nose: a small rosy bump, outlined underneath\n  vec2 nc = vec2(look.x * 0.08, -0.09);\n  float dN = ell(p, nc, vec2(0.105, 0.085));\n  float noseFill = 1.0 - sstep(-aa, aa, dN);\n  float noseLine = stroke(dN, 0.035, aa) * (1.0 - sstep(nc.y, nc.y + 0.06, p.y));\n  // mouth: a wide smile with creases at its corners, open below it, with a tongue\n  float x = p.x - look.x * 0.05;\n  float ys = -0.36 + 0.62 * x * x;\n  float smile = brush(p.y - ys, x, 0.62, 0.05, aa);\n  float crease = stroke(length(vec2(abs(x) - 0.60, p.y + 0.10)) - 0.085, 0.028, aa) * step(0.60, abs(x)) * step(-0.16, p.y);\n  float dBowl = ell(vec2(x, p.y), vec2(0.02, -0.40), vec2(0.36 + 0.07 * laugh, 0.42 + 0.10 * laugh));\n  float below = 1.0 - sstep(ys - 0.03 - aa, ys - 0.03 + aa, p.y);\n  float mouth = (1.0 - sstep(-aa, aa, dBowl)) * below;\n  float mouthLine = stroke(dBowl, 0.045, aa) * below;\n  vec2 tc = vec2(0.03, -0.70 - 0.07 * laugh);\n  float dT = ell(vec2(x, p.y), tc, vec2(0.21, 0.17));\n  float tongue = mouth * (1.0 - sstep(-aa, aa, dT));\n  float tongueLine = mouth * max(stroke(dT, 0.03, aa), stroke(x - tc.x, 0.014, aa) * tongue * (1.0 - sstep(tc.y - 0.02, tc.y + 0.06, p.y)));\n  float cheek = (1.0 - sstep(0.0, 0.17, length(vec2(abs(x) - 0.56, p.y + 0.02)))) * 0.38;\n  vec3 dark = lin(vec3(0.15, 0.08, 0.06));\n  vec3 f = c;\n  f = mix(f, lin(vec3(0.97, 0.56, 0.52)), cheek);\n  f = mix(f, f * vec3(1.0, 0.86, 0.84), noseFill * 0.8);\n  f = mix(f, lin(vec3(0.99, 0.97, 0.91)), white);\n  f = mix(f, dark, max(eyeLine, pupil));\n  f = mix(f, dark, mouth);\n  f = mix(f, lin(vec3(0.96, 0.60, 0.52)), tongue);\n  f = mix(f, dark, max(max(brow, arch), max(max(noseLine, tongueLine), max(smile, max(crease, mouthLine)))));\n  float inFace = has * (1.0 - step(1.3, length(p)));\n  // ---- arms: flagged short loops are thin hoses with a white gloved fist ----\n  float arm = (1.0 - step(0.5, kind)) * step(0.25, h);\n  float fr = max(abs(s.face.y), 1e-3);\n  float u = (s.phys.x - s.face.x) / fr;\n  float glove = arm * (1.0 - sstep(0.86, 0.92, abs(u)));\n  vec3 g = lin(vec3(0.98, 0.96, 0.90)) * (0.84 + 0.18 * L) * (0.93 + 0.14 * wash);\n  float gaa = clamp(fwidth(u), 0.004, 0.04);\n  float cuff = stroke(abs(u) - 0.62, 0.05, gaa);                                   // rolled cuffs at both wrists\n  float ar = fract(s.around + 0.5) - 0.5;                                          // around the fist, 0 on its top\n  float fingers = max(stroke(ar * 6.283, 0.06, 0.03), max(stroke((ar - 0.11) * 6.283, 0.06, 0.03), stroke((ar + 0.11) * 6.283, 0.06, 0.03)));\n  fingers *= (1.0 - sstep(0.28, 0.36, abs(u)));\n  g = mix(g, dark, max(cuff, fingers) * 0.9);\n  c = mix(c, g, glove);\n  return mix(c, f, inFace);\n}",
		ink: {
			...C,
			color: [
				.2,
				.12,
				.08
			],
			color2: [
				.26,
				.15,
				.09
			],
			width: 3,
			widthVar: .5,
			wobble: .3,
			pooling: .36,
			softness: .55,
			frequency: .55
		}
	},
	{
		id: "surface",
		label: "Surface",
		technique: "Soft molecular surface (Gaussian surface over all heavy atoms, one body per chain) in pale lavender-white, with shaded grooves, violet-blue creases and a thin soft contour.",
		mesh: "surface",
		surface: {
			sigma: 1.75,
			iso: 2.5,
			spacing: 1,
			adaptSmall: !0
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  float near = s.phys.x, far = s.phys.y;                   // how enclosed: 0 open, about 1 in a groove\n  vec3 lit = lin(vec3(0.955, 0.955, 0.985));\n  vec3 mid = lin(vec3(0.85, 0.85, 0.93));\n  vec3 shade = lin(vec3(0.60, 0.60, 0.77));\n  vec3 crease = lin(vec3(0.50, 0.47, 0.90));\n  float L = halfLambert(s.n);\n  float sky = s.n.y * 0.5 + 0.5;\n  float light = clamp(0.55 * L + 0.45 * sky, 0.0, 1.0);\n  vec3 c = mix(shade, mid, sstep(0.18, 0.58, light));\n  c = mix(c, lit, sstep(0.55, 0.9, light));\n  // grooves: broad soft shade from the wide probe, a tighter violet line from the near one\n  float groove = sstep(0.06, 0.6, far);\n  c = mix(c, shade * 0.9, groove * 0.75);\n  c = mix(c, crease, sstep(0.45, 0.9, near) * 0.6);\n  // grazing edges pick up the violet-blue of the material\n  float rim = pow(1.0 - clamp(dot(s.n, s.v), 0.0, 1.0), 2.6);\n  c = mix(c, lin(vec3(0.62, 0.62, 0.93)), rim * 0.62);\n  return c;\n}",
		ink: {
			...C,
			color: [
				.45,
				.43,
				.8
			],
			color2: [
				.52,
				.5,
				.86
			],
			width: .9,
			opacity: .6,
			softness: 1
		}
	},
	{
		id: "frosted",
		label: "Frosted",
		technique: "Bumpy atom-level surface in frosted orange glass: saturated middles, broad pale edges, peach on lit bumps, burnt orange to brown in the recesses, translucent lobes that show the ones behind.",
		mesh: "surface",
		surface: {
			sigma: .66,
			iso: .04,
			spacing: .5,
			maxPoints: 34e5,
			irregular: .8,
			softProbe: !0
		},
		wax: {
			density: .5,
			clear: .72,
			layers: 0,
			frost: .45,
			behind: .3,
			soft: 3
		},
		surfaceGLSL: "\nvec3 shadeSurface(Surface s){\n  float near = s.phys.x, far = s.phys.y, wide = s.phys.z;\n  vec3 umber = lin(vec3(0.66, 0.30, 0.08));\n  vec3 deep = lin(vec3(0.78, 0.34, 0.08));\n  vec3 orange = lin(vec3(0.90, 0.47, 0.16));\n  vec3 apricot = lin(vec3(0.94, 0.60, 0.32));\n  vec3 peach = lin(vec3(0.98, 0.80, 0.64));\n  vec3 frostW = lin(vec3(1.00, 0.93, 0.86));\n  vec3 key = normalize(vec3(-0.55, 0.62, 0.56));\n  float d = dot(s.n, key);\n  // light passes a little way through the body, so the side away from the light stays a glowing orange\n  float wrap = clamp((d + 1.3) / 2.3, 0.0, 1.0);\n  float contact = sstep(0.12, 0.70, near);\n  float recess = sstep(0.08, 0.62, far);\n  float cleft = sstep(0.05, 0.45, wide);\n  float shadow = clamp(0.35 * contact + 0.60 * recess + 0.70 * cleft, 0.0, 1.0);\n  float exposed = 1.0 - sstep(0.05, 0.28, wide);\n  // whole lobes are pale or saturated, not single bumps: broad patches of the body catch the light\n  // (pale towards the upper left of the protein's own frame, with an irregular boundary)\n  float patchy = clamp(0.5 + clamp(dot(s.canvas, vec2(-0.64, 0.77)) / 48.0, -0.32, 0.32) + 0.9 * (fbm2(s.canvas * 0.05 + s.seed * 1.7) - 0.5), 0.0, 1.0);\n  float lit = clamp(wrap * (1.0 - 0.72 * shadow) * (0.62 + 0.38 * exposed) + 0.72 * (patchy - 0.5), 0.0, 1.0);\n  vec3 c = mix(umber, deep, sstep(-0.05, 0.22, lit));\n  c = mix(c, orange, sstep(0.08, 0.46, lit));\n  c = mix(c, apricot, sstep(0.40, 0.68, lit));\n  c = mix(c, peach, sstep(0.64, 0.94, lit) * 0.75);\n  // frosted grain: fine speckle and soft mottling\n  float mott = fbm2(s.canvas * 0.34 + s.on.xy * 1.9 + s.seed);\n  c *= 1.0 + (mott - 0.5) * 0.32;\n  c *= 1.0 + (vnoise2(s.canvas * 6.0 + s.on.xy * 2.5 + s.seed) - 0.5) * 0.20;\n  // frosted shell: a slightly denser ring inside the edge of every bump, then a pale band where\n  // light scatters out through the thin edge\n  float e = 1.0 - clamp(dot(s.n, s.v), 0.0, 1.0);\n  float ring = sstep(0.10, 0.22, e) * (1.0 - sstep(0.26, 0.40, e));\n  c = mix(c, c * vec3(0.95, 0.80, 0.66), ring * 0.40);\n  float rim = sstep(0.28, 0.62, e);\n  // the pale edge is uneven: wide and bright in places, almost gone in others\n  float uneven = 0.45 + 1.0 * vnoise2(s.canvas * 0.6 + s.on.yz * 2.3 + s.seed);\n  vec3 glow = mix(mix(c, sqrt(c), 0.8), mix(peach, frostW, 0.55), 0.25 + 0.75 * (1.0 - shadow) * sstep(0.15, 0.5, lit));\n  c = mix(c, glow, clamp(rim * uneven * (0.55 + 0.45 * lit) * (1.0 - 0.85 * shadow), 0.0, 1.0));\n  // an irregular pale patch where a bump faces the light\n  float top = pow(max(dot(s.n, normalize(key + s.v)), 0.0), 2.0) * sstep(0.30, 0.62, vnoise2(s.canvas * 0.9 + s.on.xz * 2.7 + s.seed * 3.1));\n  c = mix(c, mix(peach, frostW, 0.6), top * (0.15 + 0.35 * exposed) * patchy * (1.0 - shadow));\n  return c;\n}",
		ink: {
			...C,
			color: [
				.75,
				.38,
				.14
			],
			color2: [
				.8,
				.42,
				.16
			],
			width: .6,
			opacity: .1,
			softness: 1.2
		}
	}
], T = () => w;
function E(e) {
	let t = w.find((t) => t.id === e);
	if (!t) throw Error(`Unknown style "${e}". Available: ${w.map((e) => e.id).join(", ")}`);
	return t;
}
// node_modules/three/build/three.core.js
var D, O, k, A, j, M, N, P, F, I = {
	LEFT: 0,
	MIDDLE: 1,
	RIGHT: 2,
	ROTATE: 0,
	DOLLY: 1,
	PAN: 2
}, L = 1e3, ee = 1001, te = 1002, R = 1003, ne = 1004, re = 1005, z = 1006, ie = 1007, ae = 1008, oe = 1009, se = 1010, ce = 1011, le = 1012, ue = 1013, de = 1014, fe = 1015, pe = 1016, me = 1017, he = 1018, ge = 1020, _e = 35902, ve = 35899, ye = 1021, be = 1022, xe = 1023, Se = 1026, Ce = 1027, we = 1028, Te = 1029, Ee = 1030, De = 1031, Oe = 1033, ke = 33776, B = 33777, Ae = 33778, je = 33779, Me = 35840, V = 35841, Ne = 35842, H = 35843, U = 36196, Pe = 37492, Fe = 37496, Ie = 37488, Le = 37489, Re = 37490, ze = 37491, Be = 37808, Ve = 37809, He = 37810, Ue = 37811, We = 37812, Ge = 37813, Ke = 37814, qe = 37815, Je = 37816, Ye = 37817, Xe = 37818, Ze = 37819, Qe = 37820, $e = 37821, et = 36492, tt = 36494, nt = 36495, rt = 36283, it = 36284, at = 36285, ot = 36286, st = 2300, ct = 2301, lt = 2302, ut = 2303, dt = 2400, ft = 2401, pt = 2402, mt = 3200, ht = "srgb", gt = "srgb-linear", _t = "linear", vt = "srgb", yt = 7680, bt = 35044, xt = "300 es", St = 2e3;
function Ct(e) {
	for (let t = e.length - 1; t >= 0; --t) if (e[t] >= 65535) return !0;
	return !1;
}
function wt(e) {
	return ArrayBuffer.isView(e) && !(e instanceof DataView);
}
function Tt(e) {
	return document.createElementNS("http://www.w3.org/1999/xhtml", e);
}
function Et() {
	let e = Tt("canvas");
	return e.style.display = "block", e;
}
var Dt = {};
function Ot(...e) {
	let t = "THREE." + e.shift();
	console.log(t, ...e);
}
function kt(e) {
	let t = e[0];
	if (typeof t == "string" && t.startsWith("TSL:")) {
		let t = e[1];
		t && t.isStackTrace ? e[0] += " " + t.getLocation() : e[1] = "Stack trace not available. Enable \"THREE.Node.captureStackTrace\" to capture stack traces.";
	}
	return e;
}
function W(...e) {
	e = kt(e);
	let t = "THREE." + e.shift();
	{
		let n = e[0];
		n && n.isStackTrace ? console.warn(n.getError(t)) : console.warn(t, ...e);
	}
}
function G(...e) {
	e = kt(e);
	let t = "THREE." + e.shift();
	{
		let n = e[0];
		n && n.isStackTrace ? console.error(n.getError(t)) : console.error(t, ...e);
	}
}
function At(...e) {
	let t = e.join(" ");
	t in Dt || (Dt[t] = !0, W(...e));
}
function jt(e, t, n) {
	return new Promise(function(r, i) {
		function a() {
			switch (e.clientWaitSync(t, e.SYNC_FLUSH_COMMANDS_BIT, 0)) {
				case e.WAIT_FAILED:
					i();
					break;
				case e.TIMEOUT_EXPIRED:
					setTimeout(a, n);
					break;
				default: r();
			}
		}
		setTimeout(a, n);
	});
}
var Mt = {
	0: 0,
	2: 6,
	4: 4,
	3: 5,
	1: 1,
	6: 2,
	7: 7,
	5: 3
}, Nt = class {
	addEventListener(e, t) {
		this._listeners === void 0 && (this._listeners = {});
		let n = this._listeners;
		n[e] === void 0 && (n[e] = []), n[e].indexOf(t) === -1 && n[e].push(t);
	}
	hasEventListener(e, t) {
		let n = this._listeners;
		return n !== void 0 && n[e] !== void 0 && n[e].indexOf(t) !== -1;
	}
	removeEventListener(e, t) {
		let n = this._listeners;
		if (n === void 0) return;
		let r = n[e];
		if (r !== void 0) {
			let e = r.indexOf(t);
			e !== -1 && r.splice(e, 1);
		}
	}
	dispatchEvent(e) {
		let t = this._listeners;
		if (t === void 0) return;
		let n = t[e.type];
		if (n !== void 0) {
			e.target = this;
			let t = n.slice(0);
			for (let n = 0, r = t.length; n < r; n++) t[n].call(this, e);
			e.target = null;
		}
	}
}, Pt = /* @__PURE__ */ "00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff".split("."), Ft = 1234567, It = Math.PI / 180, Lt = 180 / Math.PI;
function Rt() {
	let e = Math.random() * 4294967295 | 0, t = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0, r = Math.random() * 4294967295 | 0;
	return (Pt[e & 255] + Pt[e >> 8 & 255] + Pt[e >> 16 & 255] + Pt[e >> 24 & 255] + "-" + Pt[t & 255] + Pt[t >> 8 & 255] + "-" + Pt[t >> 16 & 15 | 64] + Pt[t >> 24 & 255] + "-" + Pt[n & 63 | 128] + Pt[n >> 8 & 255] + "-" + Pt[n >> 16 & 255] + Pt[n >> 24 & 255] + Pt[r & 255] + Pt[r >> 8 & 255] + Pt[r >> 16 & 255] + Pt[r >> 24 & 255]).toLowerCase();
}
function K(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function zt(e, t) {
	return (e % t + t) % t;
}
function Bt(e, t, n, r, i) {
	return r + (e - t) * (i - r) / (n - t);
}
function Vt(e, t, n) {
	return e === t ? 0 : (n - e) / (t - e);
}
function Ht(e, t, n) {
	return (1 - n) * e + n * t;
}
function Ut(e, t, n, r) {
	return Ht(e, t, 1 - Math.exp(-n * r));
}
function Wt(e, t = 1) {
	return t - Math.abs(zt(e, t * 2) - t);
}
function Gt(e, t, n) {
	return e <= t ? 0 : e >= n ? 1 : (e = (e - t) / (n - t), e * e * (3 - 2 * e));
}
function Kt(e, t, n) {
	return e <= t ? 0 : e >= n ? 1 : (e = (e - t) / (n - t), e * e * e * (e * (e * 6 - 15) + 10));
}
function qt(e, t) {
	return e + Math.floor(Math.random() * (t - e + 1));
}
function Jt(e, t) {
	return e + Math.random() * (t - e);
}
function Yt(e) {
	return e * (.5 - Math.random());
}
function Xt(e) {
	e !== void 0 && (Ft = e);
	let t = Ft += 1831565813;
	return t = Math.imul(t ^ t >>> 15, t | 1), t ^= t + Math.imul(t ^ t >>> 7, t | 61), ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function Zt(e) {
	return e * It;
}
function Qt(e) {
	return e * Lt;
}
function $t(e) {
	return e > 0 && Number.isInteger(e) && 2 ** Math.round(Math.log2(e)) === e;
}
function en(e) {
	return 2 ** Math.ceil(Math.log(e) / Math.LN2);
}
function tn(e) {
	return 2 ** Math.floor(Math.log(e) / Math.LN2);
}
function nn(e, t, n, r, i) {
	let a = Math.cos, o = Math.sin, s = a(n / 2), c = o(n / 2), l = a((t + r) / 2), u = o((t + r) / 2), d = a((t - r) / 2), f = o((t - r) / 2), p = a((r - t) / 2), m = o((r - t) / 2);
	switch (i) {
		case "XYX":
			e.set(s * u, c * d, c * f, s * l);
			break;
		case "YZY":
			e.set(c * f, s * u, c * d, s * l);
			break;
		case "ZXZ":
			e.set(c * d, c * f, s * u, s * l);
			break;
		case "XZX":
			e.set(s * u, c * m, c * p, s * l);
			break;
		case "YXY":
			e.set(c * p, s * u, c * m, s * l);
			break;
		case "ZYZ":
			e.set(c * m, c * p, s * u, s * l);
			break;
		default: W("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: " + i);
	}
}
function rn(e) {
	switch (e.constructor) {
		case Uint32Array: return 4294967295;
		case Uint16Array: return 65535;
		case Uint8Array:
		case Uint8ClampedArray: return 255;
		case Int32Array: return 2147483647;
		case Int16Array: return 32767;
		case Int8Array: return 127;
		default: return;
	}
}
function an(e, t) {
	if (t.constructor === Float32Array) return e;
	let n = rn(t);
	if (n === void 0) throw Error("THREE.MathUtils: Invalid component type.");
	return Math.max(e / n, -1);
}
function on(e, t) {
	if (t.constructor === Float32Array) return e;
	let n = rn(t);
	if (n === void 0) throw Error("THREE.MathUtils: Invalid component type.");
	return Math.round(e * n);
}
var sn = {
	DEG2RAD: It,
	RAD2DEG: Lt,
	generateUUID: Rt,
	clamp: K,
	euclideanModulo: zt,
	mapLinear: Bt,
	inverseLerp: Vt,
	lerp: Ht,
	damp: Ut,
	pingpong: Wt,
	smoothstep: Gt,
	smootherstep: Kt,
	randInt: qt,
	randFloat: Jt,
	randFloatSpread: Yt,
	seededRandom: Xt,
	degToRad: Zt,
	radToDeg: Qt,
	isPowerOfTwo: $t,
	ceilPowerOfTwo: en,
	floorPowerOfTwo: tn,
	setQuaternionFromProperEuler: nn,
	normalize: on,
	denormalize: an
};
N = Symbol.iterator;
var q = class {
	constructor(e = 0, t = 0) {
		this.x = e, this.y = t;
	}
	get width() {
		return this.x;
	}
	set width(e) {
		this.x = e;
	}
	get height() {
		return this.y;
	}
	set height(e) {
		this.y = e;
	}
	set(e, t) {
		return this.x = e, this.y = t, this;
	}
	setScalar(e) {
		return this.x = e, this.y = e, this;
	}
	setX(e) {
		return this.x = e, this;
	}
	setY(e) {
		return this.y = e, this;
	}
	setComponent(e, t) {
		switch (e) {
			case 0:
				this.x = t;
				break;
			case 1:
				this.y = t;
				break;
			default: throw Error("THREE.Vector2: index is out of range: " + e);
		}
		return this;
	}
	getComponent(e) {
		switch (e) {
			case 0: return this.x;
			case 1: return this.y;
			default: throw Error("THREE.Vector2: index is out of range: " + e);
		}
	}
	clone() {
		return new this.constructor(this.x, this.y);
	}
	copy(e) {
		return this.x = e.x, this.y = e.y, this;
	}
	add(e) {
		return this.x += e.x, this.y += e.y, this;
	}
	addScalar(e) {
		return this.x += e, this.y += e, this;
	}
	addVectors(e, t) {
		return this.x = e.x + t.x, this.y = e.y + t.y, this;
	}
	addScaledVector(e, t) {
		return this.x += e.x * t, this.y += e.y * t, this;
	}
	sub(e) {
		return this.x -= e.x, this.y -= e.y, this;
	}
	subScalar(e) {
		return this.x -= e, this.y -= e, this;
	}
	subVectors(e, t) {
		return this.x = e.x - t.x, this.y = e.y - t.y, this;
	}
	multiply(e) {
		return this.x *= e.x, this.y *= e.y, this;
	}
	multiplyScalar(e) {
		return this.x *= e, this.y *= e, this;
	}
	divide(e) {
		return this.x /= e.x, this.y /= e.y, this;
	}
	divideScalar(e) {
		return this.multiplyScalar(1 / e);
	}
	applyMatrix3(e) {
		let t = this.x, n = this.y, r = e.elements;
		return this.x = r[0] * t + r[3] * n + r[6], this.y = r[1] * t + r[4] * n + r[7], this;
	}
	min(e) {
		return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this;
	}
	max(e) {
		return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this;
	}
	clamp(e, t) {
		return this.x = K(this.x, e.x, t.x), this.y = K(this.y, e.y, t.y), this;
	}
	clampScalar(e, t) {
		return this.x = K(this.x, e, t), this.y = K(this.y, e, t), this;
	}
	clampLength(e, t) {
		let n = this.length();
		return this.divideScalar(n || 1).multiplyScalar(K(n, e, t));
	}
	floor() {
		return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this;
	}
	ceil() {
		return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this;
	}
	round() {
		return this.x = Math.round(this.x), this.y = Math.round(this.y), this;
	}
	roundToZero() {
		return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this;
	}
	negate() {
		return this.x = -this.x, this.y = -this.y, this;
	}
	dot(e) {
		return this.x * e.x + this.y * e.y;
	}
	cross(e) {
		return this.x * e.y - this.y * e.x;
	}
	lengthSq() {
		return this.x * this.x + this.y * this.y;
	}
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y);
	}
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y);
	}
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	angle() {
		return Math.atan2(-this.y, -this.x) + Math.PI;
	}
	angleTo(e) {
		let t = Math.sqrt(this.lengthSq() * e.lengthSq());
		if (t === 0) return Math.PI / 2;
		let n = this.dot(e) / t;
		return Math.acos(K(n, -1, 1));
	}
	distanceTo(e) {
		return Math.sqrt(this.distanceToSquared(e));
	}
	distanceToSquared(e) {
		let t = this.x - e.x, n = this.y - e.y;
		return t * t + n * n;
	}
	manhattanDistanceTo(e) {
		return Math.abs(this.x - e.x) + Math.abs(this.y - e.y);
	}
	setLength(e) {
		return this.normalize().multiplyScalar(e);
	}
	lerp(e, t) {
		return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this;
	}
	lerpVectors(e, t, n) {
		return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this;
	}
	equals(e) {
		return e.x === this.x && e.y === this.y;
	}
	fromArray(e, t = 0) {
		return this.x = e[t], this.y = e[t + 1], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.x, e[t + 1] = this.y, e;
	}
	fromBufferAttribute(e, t) {
		return this.x = e.getX(t), this.y = e.getY(t), this;
	}
	rotateAround(e, t) {
		let n = Math.cos(t), r = Math.sin(t), i = this.x - e.x, a = this.y - e.y;
		return this.x = i * n - a * r + e.x, this.y = i * r + a * n + e.y, this;
	}
	random() {
		return this.x = Math.random(), this.y = Math.random(), this;
	}
	*[N]() {
		yield this.x, yield this.y;
	}
};
D = q, D.prototype.isVector2 = !0;
var cn = class {
	constructor(e = 0, t = 0, n = 0, r = 1) {
		this.isQuaternion = !0, this._x = e, this._y = t, this._z = n, this._w = r;
	}
	static slerpFlat(e, t, n, r, i, a, o) {
		let s = n[r + 0], c = n[r + 1], l = n[r + 2], u = n[r + 3], d = i[a + 0], f = i[a + 1], p = i[a + 2], m = i[a + 3];
		if (u !== m || s !== d || c !== f || l !== p) {
			let e = s * d + c * f + l * p + u * m;
			e < 0 && (d = -d, f = -f, p = -p, m = -m, e = -e);
			let t = 1 - o;
			if (e < .9995) {
				let n = Math.acos(e), r = Math.sin(n);
				t = Math.sin(t * n) / r, o = Math.sin(o * n) / r, s = s * t + d * o, c = c * t + f * o, l = l * t + p * o, u = u * t + m * o;
			} else {
				s = s * t + d * o, c = c * t + f * o, l = l * t + p * o, u = u * t + m * o;
				let e = 1 / Math.sqrt(s * s + c * c + l * l + u * u);
				s *= e, c *= e, l *= e, u *= e;
			}
		}
		e[t] = s, e[t + 1] = c, e[t + 2] = l, e[t + 3] = u;
	}
	static multiplyQuaternionsFlat(e, t, n, r, i, a) {
		let o = n[r], s = n[r + 1], c = n[r + 2], l = n[r + 3], u = i[a], d = i[a + 1], f = i[a + 2], p = i[a + 3];
		return e[t] = o * p + l * u + s * f - c * d, e[t + 1] = s * p + l * d + c * u - o * f, e[t + 2] = c * p + l * f + o * d - s * u, e[t + 3] = l * p - o * u - s * d - c * f, e;
	}
	get x() {
		return this._x;
	}
	set x(e) {
		this._x = e, this._onChangeCallback();
	}
	get y() {
		return this._y;
	}
	set y(e) {
		this._y = e, this._onChangeCallback();
	}
	get z() {
		return this._z;
	}
	set z(e) {
		this._z = e, this._onChangeCallback();
	}
	get w() {
		return this._w;
	}
	set w(e) {
		this._w = e, this._onChangeCallback();
	}
	set(e, t, n, r) {
		return this._x = e, this._y = t, this._z = n, this._w = r, this._onChangeCallback(), this;
	}
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._w);
	}
	copy(e) {
		return this._x = e.x, this._y = e.y, this._z = e.z, this._w = e.w, this._onChangeCallback(), this;
	}
	setFromEuler(e, t = !0) {
		let n = e._x, r = e._y, i = e._z, a = e._order, o = Math.cos, s = Math.sin, c = o(n / 2), l = o(r / 2), u = o(i / 2), d = s(n / 2), f = s(r / 2), p = s(i / 2);
		switch (a) {
			case "XYZ":
				this._x = d * l * u + c * f * p, this._y = c * f * u - d * l * p, this._z = c * l * p + d * f * u, this._w = c * l * u - d * f * p;
				break;
			case "YXZ":
				this._x = d * l * u + c * f * p, this._y = c * f * u - d * l * p, this._z = c * l * p - d * f * u, this._w = c * l * u + d * f * p;
				break;
			case "ZXY":
				this._x = d * l * u - c * f * p, this._y = c * f * u + d * l * p, this._z = c * l * p + d * f * u, this._w = c * l * u - d * f * p;
				break;
			case "ZYX":
				this._x = d * l * u - c * f * p, this._y = c * f * u + d * l * p, this._z = c * l * p - d * f * u, this._w = c * l * u + d * f * p;
				break;
			case "YZX":
				this._x = d * l * u + c * f * p, this._y = c * f * u + d * l * p, this._z = c * l * p - d * f * u, this._w = c * l * u - d * f * p;
				break;
			case "XZY":
				this._x = d * l * u - c * f * p, this._y = c * f * u - d * l * p, this._z = c * l * p + d * f * u, this._w = c * l * u + d * f * p;
				break;
			default: W("Quaternion: .setFromEuler() encountered an unknown order: " + a);
		}
		return t === !0 && this._onChangeCallback(), this;
	}
	setFromAxisAngle(e, t) {
		let n = t / 2, r = Math.sin(n);
		return this._x = e.x * r, this._y = e.y * r, this._z = e.z * r, this._w = Math.cos(n), this._onChangeCallback(), this;
	}
	setFromRotationMatrix(e) {
		let t = e.elements, n = t[0], r = t[4], i = t[8], a = t[1], o = t[5], s = t[9], c = t[2], l = t[6], u = t[10], d = n + o + u;
		if (d > 0) {
			let e = .5 / Math.sqrt(d + 1);
			this._w = .25 / e, this._x = (l - s) * e, this._y = (i - c) * e, this._z = (a - r) * e;
		} else if (n > o && n > u) {
			let e = 2 * Math.sqrt(1 + n - o - u);
			this._w = (l - s) / e, this._x = .25 * e, this._y = (r + a) / e, this._z = (i + c) / e;
		} else if (o > u) {
			let e = 2 * Math.sqrt(1 + o - n - u);
			this._w = (i - c) / e, this._x = (r + a) / e, this._y = .25 * e, this._z = (s + l) / e;
		} else {
			let e = 2 * Math.sqrt(1 + u - n - o);
			this._w = (a - r) / e, this._x = (i + c) / e, this._y = (s + l) / e, this._z = .25 * e;
		}
		return this._onChangeCallback(), this;
	}
	setFromUnitVectors(e, t) {
		let n = e.dot(t) + 1;
		return n < 1e-8 ? (n = 0, Math.abs(e.x) > Math.abs(e.z) ? (this._x = -e.y, this._y = e.x, this._z = 0, this._w = n) : (this._x = 0, this._y = -e.z, this._z = e.y, this._w = n)) : (this._x = e.y * t.z - e.z * t.y, this._y = e.z * t.x - e.x * t.z, this._z = e.x * t.y - e.y * t.x, this._w = n), this.normalize();
	}
	angleTo(e) {
		return 2 * Math.acos(Math.abs(K(this.dot(e), -1, 1)));
	}
	rotateTowards(e, t) {
		let n = this.angleTo(e);
		if (n === 0) return this;
		let r = Math.min(1, t / n);
		return this.slerp(e, r), this;
	}
	identity() {
		return this.set(0, 0, 0, 1);
	}
	invert() {
		return this.conjugate();
	}
	conjugate() {
		return this._x *= -1, this._y *= -1, this._z *= -1, this._onChangeCallback(), this;
	}
	dot(e) {
		return this._x * e._x + this._y * e._y + this._z * e._z + this._w * e._w;
	}
	lengthSq() {
		return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
	}
	length() {
		return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
	}
	normalize() {
		let e = this.length();
		return e === 0 ? (this._x = 0, this._y = 0, this._z = 0, this._w = 1) : (e = 1 / e, this._x *= e, this._y *= e, this._z *= e, this._w *= e), this._onChangeCallback(), this;
	}
	multiply(e) {
		return this.multiplyQuaternions(this, e);
	}
	premultiply(e) {
		return this.multiplyQuaternions(e, this);
	}
	multiplyQuaternions(e, t) {
		let n = e._x, r = e._y, i = e._z, a = e._w, o = t._x, s = t._y, c = t._z, l = t._w;
		return this._x = n * l + a * o + r * c - i * s, this._y = r * l + a * s + i * o - n * c, this._z = i * l + a * c + n * s - r * o, this._w = a * l - n * o - r * s - i * c, this._onChangeCallback(), this;
	}
	slerp(e, t) {
		let n = e._x, r = e._y, i = e._z, a = e._w, o = this.dot(e);
		o < 0 && (n = -n, r = -r, i = -i, a = -a, o = -o);
		let s = 1 - t;
		if (o < .9995) {
			let e = Math.acos(o), c = Math.sin(e);
			s = Math.sin(s * e) / c, t = Math.sin(t * e) / c, this._x = this._x * s + n * t, this._y = this._y * s + r * t, this._z = this._z * s + i * t, this._w = this._w * s + a * t, this._onChangeCallback();
		} else this._x = this._x * s + n * t, this._y = this._y * s + r * t, this._z = this._z * s + i * t, this._w = this._w * s + a * t, this.normalize();
		return this;
	}
	slerpQuaternions(e, t, n) {
		return this.copy(e).slerp(t, n);
	}
	random() {
		let e = 2 * Math.PI * Math.random(), t = 2 * Math.PI * Math.random(), n = Math.random(), r = Math.sqrt(1 - n), i = Math.sqrt(n);
		return this.set(r * Math.sin(e), r * Math.cos(e), i * Math.sin(t), i * Math.cos(t));
	}
	equals(e) {
		return e._x === this._x && e._y === this._y && e._z === this._z && e._w === this._w;
	}
	fromArray(e, t = 0) {
		return this._x = e[t], this._y = e[t + 1], this._z = e[t + 2], this._w = e[t + 3], this._onChangeCallback(), this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this._x, e[t + 1] = this._y, e[t + 2] = this._z, e[t + 3] = this._w, e;
	}
	fromBufferAttribute(e, t) {
		return this._x = e.getX(t), this._y = e.getY(t), this._z = e.getZ(t), this._w = e.getW(t), this._onChangeCallback(), this;
	}
	toJSON() {
		return this.toArray();
	}
	_onChange(e) {
		return this._onChangeCallback = e, this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x, yield this._y, yield this._z, yield this._w;
	}
};
P = Symbol.iterator;
var J = class {
	constructor(e = 0, t = 0, n = 0) {
		this.x = e, this.y = t, this.z = n;
	}
	set(e, t, n) {
		return n === void 0 && (n = this.z), this.x = e, this.y = t, this.z = n, this;
	}
	setScalar(e) {
		return this.x = e, this.y = e, this.z = e, this;
	}
	setX(e) {
		return this.x = e, this;
	}
	setY(e) {
		return this.y = e, this;
	}
	setZ(e) {
		return this.z = e, this;
	}
	setComponent(e, t) {
		switch (e) {
			case 0:
				this.x = t;
				break;
			case 1:
				this.y = t;
				break;
			case 2:
				this.z = t;
				break;
			default: throw Error("THREE.Vector3: index is out of range: " + e);
		}
		return this;
	}
	getComponent(e) {
		switch (e) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			default: throw Error("THREE.Vector3: index is out of range: " + e);
		}
	}
	clone() {
		return new this.constructor(this.x, this.y, this.z);
	}
	copy(e) {
		return this.x = e.x, this.y = e.y, this.z = e.z, this;
	}
	add(e) {
		return this.x += e.x, this.y += e.y, this.z += e.z, this;
	}
	addScalar(e) {
		return this.x += e, this.y += e, this.z += e, this;
	}
	addVectors(e, t) {
		return this.x = e.x + t.x, this.y = e.y + t.y, this.z = e.z + t.z, this;
	}
	addScaledVector(e, t) {
		return this.x += e.x * t, this.y += e.y * t, this.z += e.z * t, this;
	}
	sub(e) {
		return this.x -= e.x, this.y -= e.y, this.z -= e.z, this;
	}
	subScalar(e) {
		return this.x -= e, this.y -= e, this.z -= e, this;
	}
	subVectors(e, t) {
		return this.x = e.x - t.x, this.y = e.y - t.y, this.z = e.z - t.z, this;
	}
	multiply(e) {
		return this.x *= e.x, this.y *= e.y, this.z *= e.z, this;
	}
	multiplyScalar(e) {
		return this.x *= e, this.y *= e, this.z *= e, this;
	}
	multiplyVectors(e, t) {
		return this.x = e.x * t.x, this.y = e.y * t.y, this.z = e.z * t.z, this;
	}
	applyEuler(e) {
		return this.applyQuaternion(un.setFromEuler(e));
	}
	applyAxisAngle(e, t) {
		return this.applyQuaternion(un.setFromAxisAngle(e, t));
	}
	applyMatrix3(e) {
		let t = this.x, n = this.y, r = this.z, i = e.elements;
		return this.x = i[0] * t + i[3] * n + i[6] * r, this.y = i[1] * t + i[4] * n + i[7] * r, this.z = i[2] * t + i[5] * n + i[8] * r, this;
	}
	applyNormalMatrix(e) {
		return this.applyMatrix3(e).normalize();
	}
	applyMatrix4(e) {
		let t = this.x, n = this.y, r = this.z, i = e.elements, a = 1 / (i[3] * t + i[7] * n + i[11] * r + i[15]);
		return this.x = (i[0] * t + i[4] * n + i[8] * r + i[12]) * a, this.y = (i[1] * t + i[5] * n + i[9] * r + i[13]) * a, this.z = (i[2] * t + i[6] * n + i[10] * r + i[14]) * a, this;
	}
	applyQuaternion(e) {
		let t = this.x, n = this.y, r = this.z, i = e.x, a = e.y, o = e.z, s = e.w, c = 2 * (a * r - o * n), l = 2 * (o * t - i * r), u = 2 * (i * n - a * t);
		return this.x = t + s * c + a * u - o * l, this.y = n + s * l + o * c - i * u, this.z = r + s * u + i * l - a * c, this;
	}
	project(e) {
		return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix);
	}
	unproject(e) {
		return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld);
	}
	transformDirection(e) {
		let t = this.x, n = this.y, r = this.z, i = e.elements;
		return this.x = i[0] * t + i[4] * n + i[8] * r, this.y = i[1] * t + i[5] * n + i[9] * r, this.z = i[2] * t + i[6] * n + i[10] * r, this.normalize();
	}
	divide(e) {
		return this.x /= e.x, this.y /= e.y, this.z /= e.z, this;
	}
	divideScalar(e) {
		return this.multiplyScalar(1 / e);
	}
	min(e) {
		return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this.z = Math.min(this.z, e.z), this;
	}
	max(e) {
		return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this.z = Math.max(this.z, e.z), this;
	}
	clamp(e, t) {
		return this.x = K(this.x, e.x, t.x), this.y = K(this.y, e.y, t.y), this.z = K(this.z, e.z, t.z), this;
	}
	clampScalar(e, t) {
		return this.x = K(this.x, e, t), this.y = K(this.y, e, t), this.z = K(this.z, e, t), this;
	}
	clampLength(e, t) {
		let n = this.length();
		return this.divideScalar(n || 1).multiplyScalar(K(n, e, t));
	}
	floor() {
		return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this;
	}
	ceil() {
		return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this;
	}
	round() {
		return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this;
	}
	roundToZero() {
		return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this;
	}
	negate() {
		return this.x = -this.x, this.y = -this.y, this.z = -this.z, this;
	}
	dot(e) {
		return this.x * e.x + this.y * e.y + this.z * e.z;
	}
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z;
	}
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
	}
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
	}
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	setLength(e) {
		return this.normalize().multiplyScalar(e);
	}
	lerp(e, t) {
		return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this.z += (e.z - this.z) * t, this;
	}
	lerpVectors(e, t, n) {
		return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this.z = e.z + (t.z - e.z) * n, this;
	}
	cross(e) {
		return this.crossVectors(this, e);
	}
	crossVectors(e, t) {
		let n = e.x, r = e.y, i = e.z, a = t.x, o = t.y, s = t.z;
		return this.x = r * s - i * o, this.y = i * a - n * s, this.z = n * o - r * a, this;
	}
	projectOnVector(e) {
		let t = e.lengthSq();
		if (t === 0) return this.set(0, 0, 0);
		let n = e.dot(this) / t;
		return this.copy(e).multiplyScalar(n);
	}
	projectOnPlane(e) {
		return ln.copy(this).projectOnVector(e), this.sub(ln);
	}
	reflect(e) {
		return this.sub(ln.copy(e).multiplyScalar(2 * this.dot(e)));
	}
	angleTo(e) {
		let t = Math.sqrt(this.lengthSq() * e.lengthSq());
		if (t === 0) return Math.PI / 2;
		let n = this.dot(e) / t;
		return Math.acos(K(n, -1, 1));
	}
	distanceTo(e) {
		return Math.sqrt(this.distanceToSquared(e));
	}
	distanceToSquared(e) {
		let t = this.x - e.x, n = this.y - e.y, r = this.z - e.z;
		return t * t + n * n + r * r;
	}
	manhattanDistanceTo(e) {
		return Math.abs(this.x - e.x) + Math.abs(this.y - e.y) + Math.abs(this.z - e.z);
	}
	setFromSpherical(e) {
		return this.setFromSphericalCoords(e.radius, e.phi, e.theta);
	}
	setFromSphericalCoords(e, t, n) {
		let r = Math.sin(t) * e;
		return this.x = r * Math.sin(n), this.y = Math.cos(t) * e, this.z = r * Math.cos(n), this;
	}
	setFromCylindrical(e) {
		return this.setFromCylindricalCoords(e.radius, e.theta, e.y);
	}
	setFromCylindricalCoords(e, t, n) {
		return this.x = e * Math.sin(t), this.y = n, this.z = e * Math.cos(t), this;
	}
	setFromMatrixPosition(e) {
		let t = e.elements;
		return this.x = t[12], this.y = t[13], this.z = t[14], this;
	}
	setFromMatrixScale(e) {
		let t = this.setFromMatrixColumn(e, 0).length(), n = this.setFromMatrixColumn(e, 1).length(), r = this.setFromMatrixColumn(e, 2).length();
		return this.x = t, this.y = n, this.z = r, this;
	}
	setFromMatrixColumn(e, t) {
		return this.fromArray(e.elements, t * 4);
	}
	setFromMatrix3Column(e, t) {
		return this.fromArray(e.elements, t * 3);
	}
	setFromEuler(e) {
		return this.x = e._x, this.y = e._y, this.z = e._z, this;
	}
	setFromColor(e) {
		return this.x = e.r, this.y = e.g, this.z = e.b, this;
	}
	equals(e) {
		return e.x === this.x && e.y === this.y && e.z === this.z;
	}
	fromArray(e, t = 0) {
		return this.x = e[t], this.y = e[t + 1], this.z = e[t + 2], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.x, e[t + 1] = this.y, e[t + 2] = this.z, e;
	}
	fromBufferAttribute(e, t) {
		return this.x = e.getX(t), this.y = e.getY(t), this.z = e.getZ(t), this;
	}
	random() {
		return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this;
	}
	randomDirection() {
		let e = Math.random() * Math.PI * 2, t = Math.random() * 2 - 1, n = Math.sqrt(1 - t * t);
		return this.x = n * Math.cos(e), this.y = t, this.z = n * Math.sin(e), this;
	}
	*[P]() {
		yield this.x, yield this.y, yield this.z;
	}
};
O = J, O.prototype.isVector3 = !0;
var ln = /*@__PURE__*/ new J(), un = /*@__PURE__*/ new cn(), Y = class {
	constructor(e, t, n, r, i, a, o, s, c) {
		this.elements = [
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		], e !== void 0 && this.set(e, t, n, r, i, a, o, s, c);
	}
	set(e, t, n, r, i, a, o, s, c) {
		let l = this.elements;
		return l[0] = e, l[1] = r, l[2] = o, l[3] = t, l[4] = i, l[5] = s, l[6] = n, l[7] = a, l[8] = c, this;
	}
	identity() {
		return this.set(1, 0, 0, 0, 1, 0, 0, 0, 1), this;
	}
	copy(e) {
		let t = this.elements, n = e.elements;
		return t[0] = n[0], t[1] = n[1], t[2] = n[2], t[3] = n[3], t[4] = n[4], t[5] = n[5], t[6] = n[6], t[7] = n[7], t[8] = n[8], this;
	}
	extractBasis(e, t, n) {
		return e.setFromMatrix3Column(this, 0), t.setFromMatrix3Column(this, 1), n.setFromMatrix3Column(this, 2), this;
	}
	setFromMatrix4(e) {
		let t = e.elements;
		return this.set(t[0], t[4], t[8], t[1], t[5], t[9], t[2], t[6], t[10]), this;
	}
	multiply(e) {
		return this.multiplyMatrices(this, e);
	}
	premultiply(e) {
		return this.multiplyMatrices(e, this);
	}
	multiplyMatrices(e, t) {
		let n = e.elements, r = t.elements, i = this.elements, a = n[0], o = n[3], s = n[6], c = n[1], l = n[4], u = n[7], d = n[2], f = n[5], p = n[8], m = r[0], h = r[3], g = r[6], _ = r[1], v = r[4], y = r[7], b = r[2], x = r[5], S = r[8];
		return i[0] = a * m + o * _ + s * b, i[3] = a * h + o * v + s * x, i[6] = a * g + o * y + s * S, i[1] = c * m + l * _ + u * b, i[4] = c * h + l * v + u * x, i[7] = c * g + l * y + u * S, i[2] = d * m + f * _ + p * b, i[5] = d * h + f * v + p * x, i[8] = d * g + f * y + p * S, this;
	}
	multiplyScalar(e) {
		let t = this.elements;
		return t[0] *= e, t[3] *= e, t[6] *= e, t[1] *= e, t[4] *= e, t[7] *= e, t[2] *= e, t[5] *= e, t[8] *= e, this;
	}
	determinant() {
		let e = this.elements, t = e[0], n = e[1], r = e[2], i = e[3], a = e[4], o = e[5], s = e[6], c = e[7], l = e[8];
		return t * a * l - t * o * c - n * i * l + n * o * s + r * i * c - r * a * s;
	}
	invert() {
		let e = this.elements, t = e[0], n = e[1], r = e[2], i = e[3], a = e[4], o = e[5], s = e[6], c = e[7], l = e[8], u = l * a - o * c, d = o * s - l * i, f = c * i - a * s, p = t * u + n * d + r * f;
		if (p === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
		let m = 1 / p;
		return e[0] = u * m, e[1] = (r * c - l * n) * m, e[2] = (o * n - r * a) * m, e[3] = d * m, e[4] = (l * t - r * s) * m, e[5] = (r * i - o * t) * m, e[6] = f * m, e[7] = (n * s - c * t) * m, e[8] = (a * t - n * i) * m, this;
	}
	transpose() {
		let e, t = this.elements;
		return e = t[1], t[1] = t[3], t[3] = e, e = t[2], t[2] = t[6], t[6] = e, e = t[5], t[5] = t[7], t[7] = e, this;
	}
	getNormalMatrix(e) {
		return this.setFromMatrix4(e).invert().transpose();
	}
	transposeIntoArray(e) {
		let t = this.elements;
		return e[0] = t[0], e[1] = t[3], e[2] = t[6], e[3] = t[1], e[4] = t[4], e[5] = t[7], e[6] = t[2], e[7] = t[5], e[8] = t[8], this;
	}
	setUvTransform(e, t, n, r, i, a, o) {
		let s = Math.cos(i), c = Math.sin(i);
		return this.set(n * s, n * c, -n * (s * a + c * o) + a + e, -r * c, r * s, -r * (-c * a + s * o) + o + t, 0, 0, 1), this;
	}
	scale(e, t) {
		return At("Matrix3: .scale() is deprecated. Use .makeScale() instead."), this.premultiply(dn.makeScale(e, t)), this;
	}
	rotate(e) {
		return At("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."), this.premultiply(dn.makeRotation(-e)), this;
	}
	translate(e, t) {
		return At("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."), this.premultiply(dn.makeTranslation(e, t)), this;
	}
	makeTranslation(e, t) {
		return e.isVector2 ? this.set(1, 0, e.x, 0, 1, e.y, 0, 0, 1) : this.set(1, 0, e, 0, 1, t, 0, 0, 1), this;
	}
	makeRotation(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(t, -n, 0, n, t, 0, 0, 0, 1), this;
	}
	makeScale(e, t) {
		return this.set(e, 0, 0, 0, t, 0, 0, 0, 1), this;
	}
	equals(e) {
		let t = this.elements, n = e.elements;
		for (let e = 0; e < 9; e++) if (t[e] !== n[e]) return !1;
		return !0;
	}
	fromArray(e, t = 0) {
		for (let n = 0; n < 9; n++) this.elements[n] = e[n + t];
		return this;
	}
	toArray(e = [], t = 0) {
		let n = this.elements;
		return e[t] = n[0], e[t + 1] = n[1], e[t + 2] = n[2], e[t + 3] = n[3], e[t + 4] = n[4], e[t + 5] = n[5], e[t + 6] = n[6], e[t + 7] = n[7], e[t + 8] = n[8], e;
	}
	clone() {
		return new this.constructor().fromArray(this.elements);
	}
};
k = Y, k.prototype.isMatrix3 = !0;
var dn = /*@__PURE__*/ new Y(), fn = /*@__PURE__*/ new Y().set(.4123908, .3575843, .1804808, .212639, .7151687, .0721923, .0193308, .1191948, .9505322), pn = /*@__PURE__*/ new Y().set(3.2409699, -1.5373832, -.4986108, -.9692436, 1.8759675, .0415551, .0556301, -.203977, 1.0569715);
function mn() {
	let e = {
		enabled: !0,
		workingColorSpace: gt,
		spaces: {},
		convert: function(e, t, n) {
			return this.enabled === !1 || t === n || !t || !n || (this.spaces[t].transfer === "srgb" && (e.r = gn(e.r), e.g = gn(e.g), e.b = gn(e.b)), this.spaces[t].primaries !== this.spaces[n].primaries && (e.applyMatrix3(this.spaces[t].toXYZ), e.applyMatrix3(this.spaces[n].fromXYZ)), this.spaces[n].transfer === "srgb" && (e.r = _n(e.r), e.g = _n(e.g), e.b = _n(e.b))), e;
		},
		workingToColorSpace: function(e, t) {
			return this.convert(e, this.workingColorSpace, t);
		},
		colorSpaceToWorking: function(e, t) {
			return this.convert(e, t, this.workingColorSpace);
		},
		getPrimaries: function(e) {
			return this.spaces[e].primaries;
		},
		getTransfer: function(e) {
			return e === "" ? _t : this.spaces[e].transfer;
		},
		getToneMappingMode: function(e) {
			return this.spaces[e].outputColorSpaceConfig.toneMappingMode || "standard";
		},
		getLuminanceCoefficients: function(e, t = this.workingColorSpace) {
			return e.fromArray(this.spaces[t].luminanceCoefficients);
		},
		define: function(e) {
			Object.assign(this.spaces, e);
		},
		_getMatrix: function(e, t, n) {
			return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ);
		},
		_getDrawingBufferColorSpace: function(e) {
			return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace;
		},
		_getUnpackColorSpace: function(e = this.workingColorSpace) {
			return this.spaces[e].workingColorSpaceConfig.unpackColorSpace;
		}
	}, t = [
		.64,
		.33,
		.3,
		.6,
		.15,
		.06
	], n = [
		.2126,
		.7152,
		.0722
	], r = [.3127, .329];
	return e.define({
		[gt]: {
			primaries: t,
			whitePoint: r,
			transfer: _t,
			toXYZ: fn,
			fromXYZ: pn,
			luminanceCoefficients: n,
			workingColorSpaceConfig: { unpackColorSpace: ht },
			outputColorSpaceConfig: { drawingBufferColorSpace: ht }
		},
		[ht]: {
			primaries: t,
			whitePoint: r,
			transfer: vt,
			toXYZ: fn,
			fromXYZ: pn,
			luminanceCoefficients: n,
			outputColorSpaceConfig: { drawingBufferColorSpace: ht }
		}
	}), e;
}
var hn = /*@__PURE__*/ mn();
function gn(e) {
	return e < .04045 ? e * .0773993808 : (e * .9478672986 + .0521327014) ** 2.4;
}
function _n(e) {
	return e < .0031308 ? e * 12.92 : 1.055 * e ** .41666 - .055;
}
var vn, yn = class {
	static getDataURL(e, t = "image/png") {
		if (/^data:/i.test(e.src) || typeof HTMLCanvasElement > "u") return e.src;
		let n;
		if (e instanceof HTMLCanvasElement) n = e;
		else {
			vn === void 0 && (vn = Tt("canvas")), vn.width = e.width, vn.height = e.height;
			let t = vn.getContext("2d");
			e instanceof ImageData ? t.putImageData(e, 0, 0) : t.drawImage(e, 0, 0, e.width, e.height), n = vn;
		}
		return n.toDataURL(t);
	}
	static sRGBToLinear(e) {
		if (typeof HTMLImageElement < "u" && e instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && e instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && e instanceof ImageBitmap) {
			let t = Tt("canvas");
			t.width = e.width, t.height = e.height;
			let n = t.getContext("2d");
			n.drawImage(e, 0, 0, e.width, e.height);
			let r = n.getImageData(0, 0, e.width, e.height), i = r.data;
			for (let e = 0; e < i.length; e++) i[e] = gn(i[e] / 255) * 255;
			return n.putImageData(r, 0, 0), t;
		}
		if (e.data) {
			let t = e.data.slice(0);
			for (let e = 0; e < t.length; e++) t instanceof Uint8Array || t instanceof Uint8ClampedArray ? t[e] = Math.floor(gn(t[e] / 255) * 255) : t[e] = gn(t[e]);
			return {
				data: t,
				width: e.width,
				height: e.height
			};
		}
		return W("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."), e;
	}
}, bn = 0, xn = class {
	constructor(e = null) {
		this.isTextureSource = !0, Object.defineProperty(this, "id", { value: bn++ }), this.uuid = Rt(), this.data = e, this.dataReady = !0, this.version = 0;
	}
	getSize(e) {
		let t = this.data;
		return typeof HTMLVideoElement < "u" && t instanceof HTMLVideoElement ? e.set(t.videoWidth, t.videoHeight, 0) : typeof VideoFrame < "u" && t instanceof VideoFrame ? e.set(t.displayWidth, t.displayHeight, 0) : t === null ? e.set(0, 0, 0) : e.set(t.width || 0, t.height || 0, t.depth || 0), e;
	}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string";
		if (!t && e.images[this.uuid] !== void 0) return e.images[this.uuid];
		let n = {
			uuid: this.uuid,
			url: ""
		}, r = this.data;
		if (r !== null) {
			let e;
			if (Array.isArray(r)) {
				e = [];
				for (let t = 0, n = r.length; t < n; t++) r[t].isDataTexture ? e.push(Sn(r[t].image)) : e.push(Sn(r[t]));
			} else e = Sn(r);
			n.url = e;
		}
		return t || (e.images[this.uuid] = n), n;
	}
};
function Sn(e) {
	return typeof HTMLImageElement < "u" && e instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && e instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && e instanceof ImageBitmap ? yn.getDataURL(e) : e.data ? {
		data: Array.from(e.data),
		width: e.width,
		height: e.height,
		type: e.data.constructor.name
	} : (W("Texture: Unable to serialize Texture."), {});
}
var Cn = 0, wn = /*@__PURE__*/ new J(), Tn = class e extends Nt {
	constructor(t = e.DEFAULT_IMAGE, n = e.DEFAULT_MAPPING, r = ee, i = ee, a = z, o = ae, s = xe, c = oe, l = e.DEFAULT_ANISOTROPY, u = "") {
		super(), this.isTexture = !0, Object.defineProperty(this, "id", { value: Cn++ }), this.uuid = Rt(), this.name = "", this.source = new xn(t), this.mipmaps = [], this.mapping = n, this.channel = 0, this.wrapS = r, this.wrapT = i, this.magFilter = a, this.minFilter = o, this.anisotropy = l, this.format = s, this.internalFormat = null, this.type = c, this.offset = new q(0, 0), this.repeat = new q(1, 1), this.center = new q(0, 0), this.rotation = 0, this.matrixAutoUpdate = !0, this.matrix = new Y(), this.generateMipmaps = !0, this.mipmapsAutoUpdate = !0, this.premultiplyAlpha = !1, this.flipY = !0, this.unpackAlignment = 4, this.colorSpace = u, this.userData = {}, this.updateRanges = [], this.version = 0, this.onUpdate = null, this.renderTarget = null, this.isRenderTargetTexture = !1, this.isArrayTexture = !!(t && t.depth && t.depth > 1), this.pmremVersion = 0, this.isPMREMTexture = !1, this.normalized = !1;
	}
	get width() {
		return this.source.getSize(wn).x;
	}
	get height() {
		return this.source.getSize(wn).y;
	}
	get depth() {
		return this.source.getSize(wn).z;
	}
	get image() {
		return this.source.data;
	}
	set image(e) {
		this.source.data = e;
	}
	updateMatrix() {
		this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
	}
	addUpdateRange(e, t) {
		this.updateRanges.push({
			start: e,
			count: t
		});
	}
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		return this.name = e.name, this.source = e.source, this.mipmaps = e.mipmaps.slice(0), this.mapping = e.mapping, this.channel = e.channel, this.wrapS = e.wrapS, this.wrapT = e.wrapT, this.magFilter = e.magFilter, this.minFilter = e.minFilter, this.anisotropy = e.anisotropy, this.format = e.format, this.internalFormat = e.internalFormat, this.type = e.type, this.normalized = e.normalized, this.offset.copy(e.offset), this.repeat.copy(e.repeat), this.center.copy(e.center), this.rotation = e.rotation, this.matrixAutoUpdate = e.matrixAutoUpdate, this.matrix.copy(e.matrix), this.generateMipmaps = e.generateMipmaps, this.mipmapsAutoUpdate = e.mipmapsAutoUpdate, this.premultiplyAlpha = e.premultiplyAlpha, this.flipY = e.flipY, this.unpackAlignment = e.unpackAlignment, this.colorSpace = e.colorSpace, this.renderTarget = e.renderTarget, this.isRenderTargetTexture = e.isRenderTargetTexture, this.isPMREMTexture = e.isPMREMTexture, this.isArrayTexture = e.isArrayTexture, this.userData = JSON.parse(JSON.stringify(e.userData)), this.needsUpdate = !0, this;
	}
	setValues(e) {
		for (let t in e) {
			let n = e[t];
			if (n === void 0) {
				W(`Texture.setValues(): parameter '${t}' has value of undefined.`);
				continue;
			}
			let r = this[t];
			r === void 0 ? W(`Texture.setValues(): property '${t}' does not exist.`) : r && n && r.isVector2 && n.isVector2 || r && n && r.isVector3 && n.isVector3 || r && n && r.isMatrix3 && n.isMatrix3 ? r.copy(n) : this[t] = n;
		}
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string";
		if (!t && e.textures[this.uuid] !== void 0) return e.textures[this.uuid];
		let n = {
			metadata: {
				version: 4.7,
				type: "Texture",
				generator: "Texture.toJSON"
			},
			uuid: this.uuid,
			name: this.name,
			image: this.source.toJSON(e).uuid,
			mapping: this.mapping,
			channel: this.channel,
			repeat: [this.repeat.x, this.repeat.y],
			offset: [this.offset.x, this.offset.y],
			center: [this.center.x, this.center.y],
			rotation: this.rotation,
			wrap: [this.wrapS, this.wrapT],
			format: this.format,
			internalFormat: this.internalFormat,
			type: this.type,
			normalized: this.normalized,
			colorSpace: this.colorSpace,
			minFilter: this.minFilter,
			magFilter: this.magFilter,
			anisotropy: this.anisotropy,
			flipY: this.flipY,
			generateMipmaps: this.generateMipmaps,
			mipmapsAutoUpdate: this.mipmapsAutoUpdate,
			premultiplyAlpha: this.premultiplyAlpha,
			unpackAlignment: this.unpackAlignment
		};
		return Object.keys(this.userData).length > 0 && (n.userData = this.userData), t || (e.textures[this.uuid] = n), n;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	transformUv(e) {
		if (this.mapping !== 300) return e;
		if (e.applyMatrix3(this.matrix), e.x < 0 || e.x > 1) switch (this.wrapS) {
			case L:
				e.x -= Math.floor(e.x);
				break;
			case ee:
				e.x = e.x < 0 ? 0 : 1;
				break;
			case te: Math.abs(Math.floor(e.x) % 2) === 1 ? e.x = Math.ceil(e.x) - e.x : e.x -= Math.floor(e.x);
		}
		if (e.y < 0 || e.y > 1) switch (this.wrapT) {
			case L:
				e.y -= Math.floor(e.y);
				break;
			case ee:
				e.y = e.y < 0 ? 0 : 1;
				break;
			case te: Math.abs(Math.floor(e.y) % 2) === 1 ? e.y = Math.ceil(e.y) - e.y : e.y -= Math.floor(e.y);
		}
		return this.flipY && (e.y = 1 - e.y), e;
	}
	set needsUpdate(e) {
		e === !0 && (this.version++, this.source.needsUpdate = !0);
	}
	set needsPMREMUpdate(e) {
		e === !0 && this.pmremVersion++;
	}
};
Tn.DEFAULT_IMAGE = null, Tn.DEFAULT_MAPPING = 300, Tn.DEFAULT_ANISOTROPY = 1, F = Symbol.iterator;
var En = class {
	constructor(e = 0, t = 0, n = 0, r = 1) {
		this.x = e, this.y = t, this.z = n, this.w = r;
	}
	get width() {
		return this.z;
	}
	set width(e) {
		this.z = e;
	}
	get height() {
		return this.w;
	}
	set height(e) {
		this.w = e;
	}
	set(e, t, n, r) {
		return this.x = e, this.y = t, this.z = n, this.w = r, this;
	}
	setScalar(e) {
		return this.x = e, this.y = e, this.z = e, this.w = e, this;
	}
	setX(e) {
		return this.x = e, this;
	}
	setY(e) {
		return this.y = e, this;
	}
	setZ(e) {
		return this.z = e, this;
	}
	setW(e) {
		return this.w = e, this;
	}
	setComponent(e, t) {
		switch (e) {
			case 0:
				this.x = t;
				break;
			case 1:
				this.y = t;
				break;
			case 2:
				this.z = t;
				break;
			case 3:
				this.w = t;
				break;
			default: throw Error("THREE.Vector4: index is out of range: " + e);
		}
		return this;
	}
	getComponent(e) {
		switch (e) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			case 3: return this.w;
			default: throw Error("THREE.Vector4: index is out of range: " + e);
		}
	}
	clone() {
		return new this.constructor(this.x, this.y, this.z, this.w);
	}
	copy(e) {
		return this.x = e.x, this.y = e.y, this.z = e.z, this.w = e.w === void 0 ? 1 : e.w, this;
	}
	add(e) {
		return this.x += e.x, this.y += e.y, this.z += e.z, this.w += e.w, this;
	}
	addScalar(e) {
		return this.x += e, this.y += e, this.z += e, this.w += e, this;
	}
	addVectors(e, t) {
		return this.x = e.x + t.x, this.y = e.y + t.y, this.z = e.z + t.z, this.w = e.w + t.w, this;
	}
	addScaledVector(e, t) {
		return this.x += e.x * t, this.y += e.y * t, this.z += e.z * t, this.w += e.w * t, this;
	}
	sub(e) {
		return this.x -= e.x, this.y -= e.y, this.z -= e.z, this.w -= e.w, this;
	}
	subScalar(e) {
		return this.x -= e, this.y -= e, this.z -= e, this.w -= e, this;
	}
	subVectors(e, t) {
		return this.x = e.x - t.x, this.y = e.y - t.y, this.z = e.z - t.z, this.w = e.w - t.w, this;
	}
	multiply(e) {
		return this.x *= e.x, this.y *= e.y, this.z *= e.z, this.w *= e.w, this;
	}
	multiplyScalar(e) {
		return this.x *= e, this.y *= e, this.z *= e, this.w *= e, this;
	}
	applyMatrix4(e) {
		let t = this.x, n = this.y, r = this.z, i = this.w, a = e.elements;
		return this.x = a[0] * t + a[4] * n + a[8] * r + a[12] * i, this.y = a[1] * t + a[5] * n + a[9] * r + a[13] * i, this.z = a[2] * t + a[6] * n + a[10] * r + a[14] * i, this.w = a[3] * t + a[7] * n + a[11] * r + a[15] * i, this;
	}
	divide(e) {
		return this.x /= e.x, this.y /= e.y, this.z /= e.z, this.w /= e.w, this;
	}
	divideScalar(e) {
		return this.multiplyScalar(1 / e);
	}
	setAxisAngleFromQuaternion(e) {
		this.w = 2 * Math.acos(e.w);
		let t = Math.sqrt(1 - e.w * e.w);
		return t < 1e-4 ? (this.x = 1, this.y = 0, this.z = 0) : (this.x = e.x / t, this.y = e.y / t, this.z = e.z / t), this;
	}
	setAxisAngleFromRotationMatrix(e) {
		let t, n, r, i, a = .01, o = .1, s = e.elements, c = s[0], l = s[4], u = s[8], d = s[1], f = s[5], p = s[9], m = s[2], h = s[6], g = s[10];
		if (Math.abs(l - d) < a && Math.abs(u - m) < a && Math.abs(p - h) < a) {
			if (Math.abs(l + d) < o && Math.abs(u + m) < o && Math.abs(p + h) < o && Math.abs(c + f + g - 3) < o) return this.set(1, 0, 0, 0), this;
			t = Math.PI;
			let e = (c + 1) / 2, s = (f + 1) / 2, _ = (g + 1) / 2, v = (l + d) / 4, y = (u + m) / 4, b = (p + h) / 4;
			return e > s && e > _ ? e < a ? (n = 0, r = .707106781, i = .707106781) : (n = Math.sqrt(e), r = v / n, i = y / n) : s > _ ? s < a ? (n = .707106781, r = 0, i = .707106781) : (r = Math.sqrt(s), n = v / r, i = b / r) : _ < a ? (n = .707106781, r = .707106781, i = 0) : (i = Math.sqrt(_), n = y / i, r = b / i), this.set(n, r, i, t), this;
		}
		let _ = Math.sqrt((h - p) * (h - p) + (u - m) * (u - m) + (d - l) * (d - l));
		return Math.abs(_) < .001 && (_ = 1), this.x = (h - p) / _, this.y = (u - m) / _, this.z = (d - l) / _, this.w = Math.acos((c + f + g - 1) / 2), this;
	}
	setFromMatrixPosition(e) {
		let t = e.elements;
		return this.x = t[12], this.y = t[13], this.z = t[14], this.w = t[15], this;
	}
	min(e) {
		return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this.z = Math.min(this.z, e.z), this.w = Math.min(this.w, e.w), this;
	}
	max(e) {
		return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this.z = Math.max(this.z, e.z), this.w = Math.max(this.w, e.w), this;
	}
	clamp(e, t) {
		return this.x = K(this.x, e.x, t.x), this.y = K(this.y, e.y, t.y), this.z = K(this.z, e.z, t.z), this.w = K(this.w, e.w, t.w), this;
	}
	clampScalar(e, t) {
		return this.x = K(this.x, e, t), this.y = K(this.y, e, t), this.z = K(this.z, e, t), this.w = K(this.w, e, t), this;
	}
	clampLength(e, t) {
		let n = this.length();
		return this.divideScalar(n || 1).multiplyScalar(K(n, e, t));
	}
	floor() {
		return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this.w = Math.floor(this.w), this;
	}
	ceil() {
		return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this.w = Math.ceil(this.w), this;
	}
	round() {
		return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this.w = Math.round(this.w), this;
	}
	roundToZero() {
		return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this.w = Math.trunc(this.w), this;
	}
	negate() {
		return this.x = -this.x, this.y = -this.y, this.z = -this.z, this.w = -this.w, this;
	}
	dot(e) {
		return this.x * e.x + this.y * e.y + this.z * e.z + this.w * e.w;
	}
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
	}
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
	}
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
	}
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	setLength(e) {
		return this.normalize().multiplyScalar(e);
	}
	lerp(e, t) {
		return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this.z += (e.z - this.z) * t, this.w += (e.w - this.w) * t, this;
	}
	lerpVectors(e, t, n) {
		return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this.z = e.z + (t.z - e.z) * n, this.w = e.w + (t.w - e.w) * n, this;
	}
	equals(e) {
		return e.x === this.x && e.y === this.y && e.z === this.z && e.w === this.w;
	}
	fromArray(e, t = 0) {
		return this.x = e[t], this.y = e[t + 1], this.z = e[t + 2], this.w = e[t + 3], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.x, e[t + 1] = this.y, e[t + 2] = this.z, e[t + 3] = this.w, e;
	}
	fromBufferAttribute(e, t) {
		return this.x = e.getX(t), this.y = e.getY(t), this.z = e.getZ(t), this.w = e.getW(t), this;
	}
	random() {
		return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this.w = Math.random(), this;
	}
	*[F]() {
		yield this.x, yield this.y, yield this.z, yield this.w;
	}
};
A = En, A.prototype.isVector4 = !0;
var Dn = class extends Nt {
	constructor(e = 1, t = 1, n = {}) {
		super(), n = Object.assign({
			generateMipmaps: !1,
			internalFormat: null,
			minFilter: z,
			depthBuffer: !0,
			stencilBuffer: !1,
			resolveColorBuffer: !0,
			resolveDepthBuffer: !0,
			resolveStencilBuffer: !0,
			storeMultisampledColorBuffer: !0,
			storeMultisampledDepthBuffer: !0,
			storeMultisampledStencilBuffer: !0,
			depthTexture: null,
			samples: 0,
			count: 1,
			depth: 1,
			multiview: !1,
			useArrayDepthTexture: !1
		}, n), this.isRenderTarget = !0, this.width = e, this.height = t, this.depth = n.depth, this.scissor = new En(0, 0, e, t), this.scissorTest = !1, this.viewport = new En(0, 0, e, t), this.textures = [];
		let r = n.count;
		for (let i = 0; i < r; i++) this.textures[i] = new Tn({
			width: e,
			height: t,
			depth: n.depth
		}), this.textures[i].isRenderTargetTexture = !0, this.textures[i].renderTarget = this;
		this._setTextureOptions(n), this.depthBuffer = n.depthBuffer, this.stencilBuffer = n.stencilBuffer, this.resolveColorBuffer = n.resolveColorBuffer, this.resolveDepthBuffer = n.resolveDepthBuffer, this.resolveStencilBuffer = n.resolveStencilBuffer, this.storeMultisampledColorBuffer = n.storeMultisampledColorBuffer, this.storeMultisampledDepthBuffer = n.storeMultisampledDepthBuffer, this.storeMultisampledStencilBuffer = n.storeMultisampledStencilBuffer, this._depthTexture = null, this.depthTexture = n.depthTexture, this.samples = n.samples, this.multiview = n.multiview, this.useArrayDepthTexture = n.useArrayDepthTexture;
	}
	_setTextureOptions(e = {}) {
		let t = {
			minFilter: z,
			generateMipmaps: !1,
			flipY: !1,
			internalFormat: null
		};
		e.mapping !== void 0 && (t.mapping = e.mapping), e.wrapS !== void 0 && (t.wrapS = e.wrapS), e.wrapT !== void 0 && (t.wrapT = e.wrapT), e.wrapR !== void 0 && (t.wrapR = e.wrapR), e.magFilter !== void 0 && (t.magFilter = e.magFilter), e.minFilter !== void 0 && (t.minFilter = e.minFilter), e.format !== void 0 && (t.format = e.format), e.type !== void 0 && (t.type = e.type), e.anisotropy !== void 0 && (t.anisotropy = e.anisotropy), e.colorSpace !== void 0 && (t.colorSpace = e.colorSpace), e.flipY !== void 0 && (t.flipY = e.flipY), e.generateMipmaps !== void 0 && (t.generateMipmaps = e.generateMipmaps), e.mipmapsAutoUpdate !== void 0 && (t.mipmapsAutoUpdate = e.mipmapsAutoUpdate), e.internalFormat !== void 0 && (t.internalFormat = e.internalFormat);
		for (let e = 0; e < this.textures.length; e++) this.textures[e].setValues(t);
	}
	get texture() {
		return this.textures[0];
	}
	set texture(e) {
		this.textures[0] = e;
	}
	set depthTexture(e) {
		this._depthTexture !== null && this._depthTexture.renderTarget === this && (this._depthTexture.renderTarget = null), e !== null && e.renderTarget === null && (e.renderTarget = this), this._depthTexture = e;
	}
	get depthTexture() {
		return this._depthTexture;
	}
	setSize(e, t, n = 1) {
		if (this.width !== e || this.height !== t || this.depth !== n) {
			this.width = e, this.height = t, this.depth = n;
			for (let r = 0, i = this.textures.length; r < i; r++) this.textures[r].image.width = e, this.textures[r].image.height = t, this.textures[r].image.depth = n, this.textures[r].isData3DTexture !== !0 && (this.textures[r].isArrayTexture = this.textures[r].image.depth > 1);
			this.dispose();
		}
		this.viewport.set(0, 0, e, t), this.scissor.set(0, 0, e, t);
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		this.width = e.width, this.height = e.height, this.depth = e.depth, this.scissor.copy(e.scissor), this.scissorTest = e.scissorTest, this.viewport.copy(e.viewport), this.textures.length = 0;
		for (let t = 0, n = e.textures.length; t < n; t++) {
			this.textures[t] = e.textures[t].clone(), this.textures[t].isRenderTargetTexture = !0, this.textures[t].renderTarget = this;
			let n = Object.assign({}, e.textures[t].image);
			this.textures[t].source = new xn(n);
		}
		if (this.depthBuffer = e.depthBuffer, this.stencilBuffer = e.stencilBuffer, this.resolveColorBuffer = e.resolveColorBuffer, this.resolveDepthBuffer = e.resolveDepthBuffer, this.resolveStencilBuffer = e.resolveStencilBuffer, this.storeMultisampledColorBuffer = e.storeMultisampledColorBuffer, this.storeMultisampledDepthBuffer = e.storeMultisampledDepthBuffer, this.storeMultisampledStencilBuffer = e.storeMultisampledStencilBuffer, e.depthTexture !== null) {
			if (e.depthTexture.renderTarget === e) {
				let t = e.depthTexture.clone();
				t.renderTarget = null, this.depthTexture = t;
			} else this.depthTexture = e.depthTexture;
		} else this.depthTexture = null;
		return this.samples = e.samples, this.multiview = e.multiview, this.useArrayDepthTexture = e.useArrayDepthTexture, this;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
}, On = class extends Dn {
	constructor(e = 1, t = 1, n = {}) {
		super(e, t, n), this.isWebGLRenderTarget = !0;
	}
}, kn = class extends Tn {
	constructor(e = null, t = 1, n = 1, r = 1) {
		super(null), this.isDataArrayTexture = !0, this.image = {
			data: e,
			width: t,
			height: n,
			depth: r
		}, this.magFilter = R, this.minFilter = R, this.wrapR = ee, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1, this.layerUpdates = /* @__PURE__ */ new Set();
	}
	copy(e) {
		return super.copy(e), this.wrapR = e.wrapR, this;
	}
	addLayerUpdate(e) {
		this.layerUpdates.add(e);
	}
	clearLayerUpdates() {
		this.layerUpdates.clear();
	}
}, An = class extends Tn {
	constructor(e = null, t = 1, n = 1, r = 1) {
		super(null), this.isData3DTexture = !0, this.image = {
			data: e,
			width: t,
			height: n,
			depth: r
		}, this.magFilter = R, this.minFilter = R, this.wrapR = ee, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
	}
	copy(e) {
		return super.copy(e), this.wrapR = e.wrapR, this;
	}
}, jn = class e {
	constructor(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
		this.elements = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		], e !== void 0 && this.set(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h);
	}
	set(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
		let g = this.elements;
		return g[0] = e, g[4] = t, g[8] = n, g[12] = r, g[1] = i, g[5] = a, g[9] = o, g[13] = s, g[2] = c, g[6] = l, g[10] = u, g[14] = d, g[3] = f, g[7] = p, g[11] = m, g[15] = h, this;
	}
	identity() {
		return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
	}
	clone() {
		return new e().fromArray(this.elements);
	}
	copy(e) {
		let t = this.elements, n = e.elements;
		return t[0] = n[0], t[1] = n[1], t[2] = n[2], t[3] = n[3], t[4] = n[4], t[5] = n[5], t[6] = n[6], t[7] = n[7], t[8] = n[8], t[9] = n[9], t[10] = n[10], t[11] = n[11], t[12] = n[12], t[13] = n[13], t[14] = n[14], t[15] = n[15], this;
	}
	copyPosition(e) {
		let t = this.elements, n = e.elements;
		return t[12] = n[12], t[13] = n[13], t[14] = n[14], this;
	}
	setFromMatrix3(e) {
		let t = e.elements;
		return this.set(t[0], t[3], t[6], 0, t[1], t[4], t[7], 0, t[2], t[5], t[8], 0, 0, 0, 0, 1), this;
	}
	extractBasis(e, t, n) {
		return this.determinantAffine() === 0 ? (e.set(1, 0, 0), t.set(0, 1, 0), n.set(0, 0, 1), this) : (e.setFromMatrixColumn(this, 0), t.setFromMatrixColumn(this, 1), n.setFromMatrixColumn(this, 2), this);
	}
	makeBasis(e, t, n) {
		return this.set(e.x, t.x, n.x, 0, e.y, t.y, n.y, 0, e.z, t.z, n.z, 0, 0, 0, 0, 1), this;
	}
	extractRotation(e) {
		if (e.determinantAffine() === 0) return this.identity();
		let t = this.elements, n = e.elements, r = 1 / Mn.setFromMatrixColumn(e, 0).length(), i = 1 / Mn.setFromMatrixColumn(e, 1).length(), a = 1 / Mn.setFromMatrixColumn(e, 2).length();
		return t[0] = n[0] * r, t[1] = n[1] * r, t[2] = n[2] * r, t[3] = 0, t[4] = n[4] * i, t[5] = n[5] * i, t[6] = n[6] * i, t[7] = 0, t[8] = n[8] * a, t[9] = n[9] * a, t[10] = n[10] * a, t[11] = 0, t[12] = 0, t[13] = 0, t[14] = 0, t[15] = 1, this;
	}
	makeRotationFromEuler(e) {
		let t = this.elements, n = e.x, r = e.y, i = e.z, a = Math.cos(n), o = Math.sin(n), s = Math.cos(r), c = Math.sin(r), l = Math.cos(i), u = Math.sin(i);
		if (e.order === "XYZ") {
			let e = a * l, n = a * u, r = o * l, i = o * u;
			t[0] = s * l, t[4] = -s * u, t[8] = c, t[1] = n + r * c, t[5] = e - i * c, t[9] = -o * s, t[2] = i - e * c, t[6] = r + n * c, t[10] = a * s;
		} else if (e.order === "YXZ") {
			let e = s * l, n = s * u, r = c * l, i = c * u;
			t[0] = e + i * o, t[4] = r * o - n, t[8] = a * c, t[1] = a * u, t[5] = a * l, t[9] = -o, t[2] = n * o - r, t[6] = i + e * o, t[10] = a * s;
		} else if (e.order === "ZXY") {
			let e = s * l, n = s * u, r = c * l, i = c * u;
			t[0] = e - i * o, t[4] = -a * u, t[8] = r + n * o, t[1] = n + r * o, t[5] = a * l, t[9] = i - e * o, t[2] = -a * c, t[6] = o, t[10] = a * s;
		} else if (e.order === "ZYX") {
			let e = a * l, n = a * u, r = o * l, i = o * u;
			t[0] = s * l, t[4] = r * c - n, t[8] = e * c + i, t[1] = s * u, t[5] = i * c + e, t[9] = n * c - r, t[2] = -c, t[6] = o * s, t[10] = a * s;
		} else if (e.order === "YZX") {
			let e = a * s, n = a * c, r = o * s, i = o * c;
			t[0] = s * l, t[4] = i - e * u, t[8] = r * u + n, t[1] = u, t[5] = a * l, t[9] = -o * l, t[2] = -c * l, t[6] = n * u + r, t[10] = e - i * u;
		} else if (e.order === "XZY") {
			let e = a * s, n = a * c, r = o * s, i = o * c;
			t[0] = s * l, t[4] = -u, t[8] = c * l, t[1] = e * u + i, t[5] = a * l, t[9] = n * u - r, t[2] = r * u - n, t[6] = o * l, t[10] = i * u + e;
		}
		return t[3] = 0, t[7] = 0, t[11] = 0, t[12] = 0, t[13] = 0, t[14] = 0, t[15] = 1, this;
	}
	makeRotationFromQuaternion(e) {
		return this.compose(Pn, e, Fn);
	}
	lookAt(e, t, n) {
		let r = this.elements;
		return Rn.subVectors(e, t), Rn.lengthSq() === 0 && (Rn.z = 1), Rn.normalize(), In.crossVectors(n, Rn), In.lengthSq() === 0 && (Math.abs(n.z) === 1 ? Rn.x += 1e-4 : Rn.z += 1e-4, Rn.normalize(), In.crossVectors(n, Rn)), In.normalize(), Ln.crossVectors(Rn, In), r[0] = In.x, r[4] = Ln.x, r[8] = Rn.x, r[1] = In.y, r[5] = Ln.y, r[9] = Rn.y, r[2] = In.z, r[6] = Ln.z, r[10] = Rn.z, this;
	}
	multiply(e) {
		return this.multiplyMatrices(this, e);
	}
	premultiply(e) {
		return this.multiplyMatrices(e, this);
	}
	multiplyMatrices(e, t) {
		let n = e.elements, r = t.elements, i = this.elements, a = n[0], o = n[4], s = n[8], c = n[12], l = n[1], u = n[5], d = n[9], f = n[13], p = n[2], m = n[6], h = n[10], g = n[14], _ = n[3], v = n[7], y = n[11], b = n[15], x = r[0], S = r[4], C = r[8], w = r[12], T = r[1], E = r[5], D = r[9], O = r[13], k = r[2], A = r[6], j = r[10], M = r[14], N = r[3], P = r[7], F = r[11], I = r[15];
		return i[0] = a * x + o * T + s * k + c * N, i[4] = a * S + o * E + s * A + c * P, i[8] = a * C + o * D + s * j + c * F, i[12] = a * w + o * O + s * M + c * I, i[1] = l * x + u * T + d * k + f * N, i[5] = l * S + u * E + d * A + f * P, i[9] = l * C + u * D + d * j + f * F, i[13] = l * w + u * O + d * M + f * I, i[2] = p * x + m * T + h * k + g * N, i[6] = p * S + m * E + h * A + g * P, i[10] = p * C + m * D + h * j + g * F, i[14] = p * w + m * O + h * M + g * I, i[3] = _ * x + v * T + y * k + b * N, i[7] = _ * S + v * E + y * A + b * P, i[11] = _ * C + v * D + y * j + b * F, i[15] = _ * w + v * O + y * M + b * I, this;
	}
	multiplyScalar(e) {
		let t = this.elements;
		return t[0] *= e, t[4] *= e, t[8] *= e, t[12] *= e, t[1] *= e, t[5] *= e, t[9] *= e, t[13] *= e, t[2] *= e, t[6] *= e, t[10] *= e, t[14] *= e, t[3] *= e, t[7] *= e, t[11] *= e, t[15] *= e, this;
	}
	determinant() {
		let e = this.elements, t = e[0], n = e[4], r = e[8], i = e[12], a = e[1], o = e[5], s = e[9], c = e[13], l = e[2], u = e[6], d = e[10], f = e[14], p = e[3], m = e[7], h = e[11], g = e[15], _ = s * f - c * d, v = o * f - c * u, y = o * d - s * u, b = a * f - c * l, x = a * d - s * l, S = a * u - o * l;
		return t * (m * _ - h * v + g * y) - n * (p * _ - h * b + g * x) + r * (p * v - m * b + g * S) - i * (p * y - m * x + h * S);
	}
	determinantAffine() {
		let e = this.elements, t = e[0], n = e[4], r = e[8], i = e[1], a = e[5], o = e[9], s = e[2], c = e[6], l = e[10];
		return t * (a * l - o * c) - n * (i * l - o * s) + r * (i * c - a * s);
	}
	transpose() {
		let e = this.elements, t;
		return t = e[1], e[1] = e[4], e[4] = t, t = e[2], e[2] = e[8], e[8] = t, t = e[6], e[6] = e[9], e[9] = t, t = e[3], e[3] = e[12], e[12] = t, t = e[7], e[7] = e[13], e[13] = t, t = e[11], e[11] = e[14], e[14] = t, this;
	}
	setPosition(e, t, n) {
		let r = this.elements;
		return e.isVector3 ? (r[12] = e.x, r[13] = e.y, r[14] = e.z) : (r[12] = e, r[13] = t, r[14] = n), this;
	}
	invert() {
		let e = this.elements, t = e[0], n = e[1], r = e[2], i = e[3], a = e[4], o = e[5], s = e[6], c = e[7], l = e[8], u = e[9], d = e[10], f = e[11], p = e[12], m = e[13], h = e[14], g = e[15], _ = t * o - n * a, v = t * s - r * a, y = t * c - i * a, b = n * s - r * o, x = n * c - i * o, S = r * c - i * s, C = l * m - u * p, w = l * h - d * p, T = l * g - f * p, E = u * h - d * m, D = u * g - f * m, O = d * g - f * h, k = _ * O - v * D + y * E + b * T - x * w + S * C;
		if (k === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
		let A = 1 / k;
		return e[0] = (o * O - s * D + c * E) * A, e[1] = (r * D - n * O - i * E) * A, e[2] = (m * S - h * x + g * b) * A, e[3] = (d * x - u * S - f * b) * A, e[4] = (s * T - a * O - c * w) * A, e[5] = (t * O - r * T + i * w) * A, e[6] = (h * y - p * S - g * v) * A, e[7] = (l * S - d * y + f * v) * A, e[8] = (a * D - o * T + c * C) * A, e[9] = (n * T - t * D - i * C) * A, e[10] = (p * x - m * y + g * _) * A, e[11] = (u * y - l * x - f * _) * A, e[12] = (o * w - a * E - s * C) * A, e[13] = (t * E - n * w + r * C) * A, e[14] = (m * v - p * b - h * _) * A, e[15] = (l * b - u * v + d * _) * A, this;
	}
	scale(e) {
		let t = this.elements, n = e.x, r = e.y, i = e.z;
		return t[0] *= n, t[4] *= r, t[8] *= i, t[1] *= n, t[5] *= r, t[9] *= i, t[2] *= n, t[6] *= r, t[10] *= i, t[3] *= n, t[7] *= r, t[11] *= i, this;
	}
	getMaxScaleOnAxis() {
		let e = this.elements, t = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], n = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], r = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
		return Math.sqrt(Math.max(t, n, r));
	}
	makeTranslation(e, t, n) {
		return e.isVector3 ? this.set(1, 0, 0, e.x, 0, 1, 0, e.y, 0, 0, 1, e.z, 0, 0, 0, 1) : this.set(1, 0, 0, e, 0, 1, 0, t, 0, 0, 1, n, 0, 0, 0, 1), this;
	}
	makeRotationX(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(1, 0, 0, 0, 0, t, -n, 0, 0, n, t, 0, 0, 0, 0, 1), this;
	}
	makeRotationY(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(t, 0, n, 0, 0, 1, 0, 0, -n, 0, t, 0, 0, 0, 0, 1), this;
	}
	makeRotationZ(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(t, -n, 0, 0, n, t, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
	}
	makeRotationAxis(e, t) {
		let n = Math.cos(t), r = Math.sin(t), i = 1 - n, a = e.x, o = e.y, s = e.z, c = i * a, l = i * o;
		return this.set(c * a + n, c * o - r * s, c * s + r * o, 0, c * o + r * s, l * o + n, l * s - r * a, 0, c * s - r * o, l * s + r * a, i * s * s + n, 0, 0, 0, 0, 1), this;
	}
	makeScale(e, t, n) {
		return this.set(e, 0, 0, 0, 0, t, 0, 0, 0, 0, n, 0, 0, 0, 0, 1), this;
	}
	makeShear(e, t, n, r, i, a) {
		return this.set(1, n, i, 0, e, 1, a, 0, t, r, 1, 0, 0, 0, 0, 1), this;
	}
	compose(e, t, n) {
		let r = this.elements, i = t._x, a = t._y, o = t._z, s = t._w, c = i + i, l = a + a, u = o + o, d = i * c, f = i * l, p = i * u, m = a * l, h = a * u, g = o * u, _ = s * c, v = s * l, y = s * u, b = n.x, x = n.y, S = n.z;
		return r[0] = (1 - (m + g)) * b, r[1] = (f + y) * b, r[2] = (p - v) * b, r[3] = 0, r[4] = (f - y) * x, r[5] = (1 - (d + g)) * x, r[6] = (h + _) * x, r[7] = 0, r[8] = (p + v) * S, r[9] = (h - _) * S, r[10] = (1 - (d + m)) * S, r[11] = 0, r[12] = e.x, r[13] = e.y, r[14] = e.z, r[15] = 1, this;
	}
	decompose(e, t, n) {
		let r = this.elements;
		e.x = r[12], e.y = r[13], e.z = r[14];
		let i = this.determinantAffine();
		if (i === 0) return n.set(1, 1, 1), t.identity(), this;
		let a = Mn.set(r[0], r[1], r[2]).length(), o = Mn.set(r[4], r[5], r[6]).length(), s = Mn.set(r[8], r[9], r[10]).length();
		i < 0 && (a = -a), Nn.copy(this);
		let c = 1 / a, l = 1 / o, u = 1 / s;
		return Nn.elements[0] *= c, Nn.elements[1] *= c, Nn.elements[2] *= c, Nn.elements[4] *= l, Nn.elements[5] *= l, Nn.elements[6] *= l, Nn.elements[8] *= u, Nn.elements[9] *= u, Nn.elements[10] *= u, t.setFromRotationMatrix(Nn), n.x = a, n.y = o, n.z = s, this;
	}
	makePerspective(e, t, n, r, i, a, o = St, s = !1) {
		let c = this.elements, l = 2 * i / (t - e), u = 2 * i / (n - r), d = (t + e) / (t - e), f = (n + r) / (n - r), p, m;
		if (s) p = i / (a - i), m = a * i / (a - i);
		else if (o === 2e3) p = -(a + i) / (a - i), m = -2 * a * i / (a - i);
		else if (o === 2001) p = -a / (a - i), m = -a * i / (a - i);
		else throw Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + o);
		return c[0] = l, c[4] = 0, c[8] = d, c[12] = 0, c[1] = 0, c[5] = u, c[9] = f, c[13] = 0, c[2] = 0, c[6] = 0, c[10] = p, c[14] = m, c[3] = 0, c[7] = 0, c[11] = -1, c[15] = 0, this;
	}
	makeOrthographic(e, t, n, r, i, a, o = St, s = !1) {
		let c = this.elements, l = 2 / (t - e), u = 2 / (n - r), d = -(t + e) / (t - e), f = -(n + r) / (n - r), p, m;
		if (s) p = 1 / (a - i), m = a / (a - i);
		else if (o === 2e3) p = -2 / (a - i), m = -(a + i) / (a - i);
		else if (o === 2001) p = -1 / (a - i), m = -i / (a - i);
		else throw Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + o);
		return c[0] = l, c[4] = 0, c[8] = 0, c[12] = d, c[1] = 0, c[5] = u, c[9] = 0, c[13] = f, c[2] = 0, c[6] = 0, c[10] = p, c[14] = m, c[3] = 0, c[7] = 0, c[11] = 0, c[15] = 1, this;
	}
	equals(e) {
		let t = this.elements, n = e.elements;
		for (let e = 0; e < 16; e++) if (t[e] !== n[e]) return !1;
		return !0;
	}
	fromArray(e, t = 0) {
		for (let n = 0; n < 16; n++) this.elements[n] = e[n + t];
		return this;
	}
	toArray(e = [], t = 0) {
		let n = this.elements;
		return e[t] = n[0], e[t + 1] = n[1], e[t + 2] = n[2], e[t + 3] = n[3], e[t + 4] = n[4], e[t + 5] = n[5], e[t + 6] = n[6], e[t + 7] = n[7], e[t + 8] = n[8], e[t + 9] = n[9], e[t + 10] = n[10], e[t + 11] = n[11], e[t + 12] = n[12], e[t + 13] = n[13], e[t + 14] = n[14], e[t + 15] = n[15], e;
	}
};
j = jn, j.prototype.isMatrix4 = !0;
var Mn = /*@__PURE__*/ new J(), Nn = /*@__PURE__*/ new jn(), Pn = /*@__PURE__*/ new J(0, 0, 0), Fn = /*@__PURE__*/ new J(1, 1, 1), In = /*@__PURE__*/ new J(), Ln = /*@__PURE__*/ new J(), Rn = /*@__PURE__*/ new J(), zn = /*@__PURE__*/ new jn(), Bn = /*@__PURE__*/ new cn(), Vn = class e {
	constructor(t = 0, n = 0, r = 0, i = e.DEFAULT_ORDER) {
		this.isEuler = !0, this._x = t, this._y = n, this._z = r, this._order = i;
	}
	get x() {
		return this._x;
	}
	set x(e) {
		this._x = e, this._onChangeCallback();
	}
	get y() {
		return this._y;
	}
	set y(e) {
		this._y = e, this._onChangeCallback();
	}
	get z() {
		return this._z;
	}
	set z(e) {
		this._z = e, this._onChangeCallback();
	}
	get order() {
		return this._order;
	}
	set order(e) {
		this._order = e, this._onChangeCallback();
	}
	set(e, t, n, r = this._order) {
		return this._x = e, this._y = t, this._z = n, this._order = r, this._onChangeCallback(), this;
	}
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._order);
	}
	copy(e) {
		return this._x = e._x, this._y = e._y, this._z = e._z, this._order = e._order, this._onChangeCallback(), this;
	}
	setFromRotationMatrix(e, t = this._order, n = !0) {
		let r = e.elements, i = r[0], a = r[4], o = r[8], s = r[1], c = r[5], l = r[9], u = r[2], d = r[6], f = r[10];
		switch (t) {
			case "XYZ":
				this._y = Math.asin(K(o, -1, 1)), Math.abs(o) < .9999999 ? (this._x = Math.atan2(-l, f), this._z = Math.atan2(-a, i)) : (this._x = Math.atan2(d, c), this._z = 0);
				break;
			case "YXZ":
				this._x = Math.asin(-K(l, -1, 1)), Math.abs(l) < .9999999 ? (this._y = Math.atan2(o, f), this._z = Math.atan2(s, c)) : (this._y = Math.atan2(-u, i), this._z = 0);
				break;
			case "ZXY":
				this._x = Math.asin(K(d, -1, 1)), Math.abs(d) < .9999999 ? (this._y = Math.atan2(-u, f), this._z = Math.atan2(-a, c)) : (this._y = 0, this._z = Math.atan2(s, i));
				break;
			case "ZYX":
				this._y = Math.asin(-K(u, -1, 1)), Math.abs(u) < .9999999 ? (this._x = Math.atan2(d, f), this._z = Math.atan2(s, i)) : (this._x = 0, this._z = Math.atan2(-a, c));
				break;
			case "YZX":
				this._z = Math.asin(K(s, -1, 1)), Math.abs(s) < .9999999 ? (this._x = Math.atan2(-l, c), this._y = Math.atan2(-u, i)) : (this._x = 0, this._y = Math.atan2(o, f));
				break;
			case "XZY":
				this._z = Math.asin(-K(a, -1, 1)), Math.abs(a) < .9999999 ? (this._x = Math.atan2(d, c), this._y = Math.atan2(o, i)) : (this._x = Math.atan2(-l, f), this._y = 0);
				break;
			default: W("Euler: .setFromRotationMatrix() encountered an unknown order: " + t);
		}
		return this._order = t, n === !0 && this._onChangeCallback(), this;
	}
	setFromQuaternion(e, t, n) {
		return zn.makeRotationFromQuaternion(e), this.setFromRotationMatrix(zn, t, n);
	}
	setFromVector3(e, t = this._order) {
		return this.set(e.x, e.y, e.z, t);
	}
	reorder(e) {
		return Bn.setFromEuler(this), this.setFromQuaternion(Bn, e);
	}
	equals(e) {
		return e._x === this._x && e._y === this._y && e._z === this._z && e._order === this._order;
	}
	fromArray(e) {
		return this._x = e[0], this._y = e[1], this._z = e[2], e[3] !== void 0 && (this._order = e[3]), this._onChangeCallback(), this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this._x, e[t + 1] = this._y, e[t + 2] = this._z, e[t + 3] = this._order, e;
	}
	_onChange(e) {
		return this._onChangeCallback = e, this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x, yield this._y, yield this._z, yield this._order;
	}
};
Vn.DEFAULT_ORDER = "XYZ";
var Hn = class {
	constructor() {
		this.mask = 1;
	}
	set(e) {
		this.mask = 1 << e >>> 0;
	}
	enable(e) {
		this.mask |= 1 << e;
	}
	enableAll() {
		this.mask = -1;
	}
	toggle(e) {
		this.mask ^= 1 << e;
	}
	disable(e) {
		this.mask &= ~(1 << e);
	}
	disableAll() {
		this.mask = 0;
	}
	test(e) {
		return (this.mask & e.mask) !== 0;
	}
	isEnabled(e) {
		return !!(this.mask & 1 << e);
	}
}, Un = 0, Wn = /*@__PURE__*/ new J(), Gn = /*@__PURE__*/ new cn(), Kn = /*@__PURE__*/ new jn(), qn = /*@__PURE__*/ new J(), Jn = /*@__PURE__*/ new J(), Yn = /*@__PURE__*/ new J(), Xn = /*@__PURE__*/ new cn(), Zn = /*@__PURE__*/ new J(1, 0, 0), Qn = /*@__PURE__*/ new J(0, 1, 0), $n = /*@__PURE__*/ new J(0, 0, 1), er = { type: "added" }, tr = { type: "removed" }, nr = {
	type: "childadded",
	child: null
}, rr = {
	type: "childremoved",
	child: null
}, ir = class e extends Nt {
	constructor() {
		super(), this.isObject3D = !0, Object.defineProperty(this, "id", { value: Un++ }), this.uuid = Rt(), this.name = "", this.type = "Object3D", this.parent = null, this.children = [], this.up = e.DEFAULT_UP.clone();
		let t = new J(), n = new Vn(), r = new cn(), i = new J(1, 1, 1);
		function a() {
			r.setFromEuler(n, !1);
		}
		function o() {
			n.setFromQuaternion(r, void 0, !1);
		}
		n._onChange(a), r._onChange(o), Object.defineProperties(this, {
			position: {
				configurable: !0,
				enumerable: !0,
				value: t
			},
			rotation: {
				configurable: !0,
				enumerable: !0,
				value: n
			},
			quaternion: {
				configurable: !0,
				enumerable: !0,
				value: r
			},
			scale: {
				configurable: !0,
				enumerable: !0,
				value: i
			},
			modelViewMatrix: { value: new jn() },
			normalMatrix: { value: new Y() }
		}), this.matrix = new jn(), this.matrixWorld = new jn(), this.matrixAutoUpdate = e.DEFAULT_MATRIX_AUTO_UPDATE, this.matrixWorldAutoUpdate = e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE, this.matrixWorldNeedsUpdate = !1, this.layers = new Hn(), this.visible = !0, this.castShadow = !1, this.receiveShadow = !1, this.frustumCulled = !0, this.renderOrder = 0, this.animations = [], this.customDepthMaterial = void 0, this.customDistanceMaterial = void 0, this.static = !1, this.userData = {}, this.pivot = null;
	}
	onBeforeShadow() {}
	onAfterShadow() {}
	onBeforeRender() {}
	onAfterRender() {}
	applyMatrix4(e) {
		this.matrixAutoUpdate && this.updateMatrix(), this.matrix.premultiply(e), this.matrix.decompose(this.position, this.quaternion, this.scale), this.pivot !== null && this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot);
	}
	applyQuaternion(e) {
		return this.quaternion.premultiply(e), this;
	}
	setRotationFromAxisAngle(e, t) {
		this.quaternion.setFromAxisAngle(e, t);
	}
	setRotationFromEuler(e) {
		this.quaternion.setFromEuler(e, !0);
	}
	setRotationFromMatrix(e) {
		this.quaternion.setFromRotationMatrix(e);
	}
	setRotationFromQuaternion(e) {
		this.quaternion.copy(e);
	}
	rotateOnAxis(e, t) {
		return Gn.setFromAxisAngle(e, t), this.quaternion.multiply(Gn), this;
	}
	rotateOnWorldAxis(e, t) {
		return Gn.setFromAxisAngle(e, t), this.quaternion.premultiply(Gn), this;
	}
	rotateX(e) {
		return this.rotateOnAxis(Zn, e);
	}
	rotateY(e) {
		return this.rotateOnAxis(Qn, e);
	}
	rotateZ(e) {
		return this.rotateOnAxis($n, e);
	}
	translateOnAxis(e, t) {
		return Wn.copy(e).applyQuaternion(this.quaternion), this.position.add(Wn.multiplyScalar(t)), this;
	}
	translateX(e) {
		return this.translateOnAxis(Zn, e);
	}
	translateY(e) {
		return this.translateOnAxis(Qn, e);
	}
	translateZ(e) {
		return this.translateOnAxis($n, e);
	}
	localToWorld(e) {
		return this.updateWorldMatrix(!0, !1), e.applyMatrix4(this.matrixWorld);
	}
	worldToLocal(e) {
		return this.updateWorldMatrix(!0, !1), e.applyMatrix4(Kn.copy(this.matrixWorld).invert());
	}
	lookAt(e, t, n) {
		e.isVector3 ? qn.copy(e) : qn.set(e, t, n);
		let r = this.parent;
		this.updateWorldMatrix(!0, !1), Jn.setFromMatrixPosition(this.matrixWorld), this.isCamera || this.isLight ? Kn.lookAt(Jn, qn, this.up) : Kn.lookAt(qn, Jn, this.up), this.quaternion.setFromRotationMatrix(Kn), r && (Kn.extractRotation(r.matrixWorld), Gn.setFromRotationMatrix(Kn), this.quaternion.premultiply(Gn.invert()));
	}
	add(e) {
		if (arguments.length > 1) {
			for (let e = 0; e < arguments.length; e++) this.add(arguments[e]);
			return this;
		}
		return e === this ? (G("Object3D.add: object can't be added as a child of itself.", e), this) : (e && e.isObject3D ? (e.removeFromParent(), e.parent = this, this.children.push(e), e.dispatchEvent(er), nr.child = e, this.dispatchEvent(nr), nr.child = null) : G("Object3D.add: object not an instance of THREE.Object3D.", e), this);
	}
	remove(e) {
		if (arguments.length > 1) {
			for (let e = 0; e < arguments.length; e++) this.remove(arguments[e]);
			return this;
		}
		let t = this.children.indexOf(e);
		return t !== -1 && (e.parent = null, this.children.splice(t, 1), e.dispatchEvent(tr), rr.child = e, this.dispatchEvent(rr), rr.child = null), this;
	}
	removeFromParent() {
		let e = this.parent;
		return e !== null && e.remove(this), this;
	}
	clear() {
		return this.remove(...this.children);
	}
	attach(e) {
		return this.updateWorldMatrix(!0, !1), Kn.copy(this.matrixWorld).invert(), e.parent !== null && (e.parent.updateWorldMatrix(!0, !1), Kn.multiply(e.parent.matrixWorld)), e.applyMatrix4(Kn), e.removeFromParent(), e.parent = this, this.children.push(e), e.updateWorldMatrix(!1, !0), e.dispatchEvent(er), nr.child = e, this.dispatchEvent(nr), nr.child = null, this;
	}
	getObjectById(e) {
		return this.getObjectByProperty("id", e);
	}
	getObjectByName(e) {
		return this.getObjectByProperty("name", e);
	}
	getObjectByProperty(e, t) {
		if (this[e] === t) return this;
		for (let n = 0, r = this.children.length; n < r; n++) {
			let r = this.children[n].getObjectByProperty(e, t);
			if (r !== void 0) return r;
		}
	}
	getObjectsByProperty(e, t, n = []) {
		this[e] === t && n.push(this);
		let r = this.children;
		for (let i = 0, a = r.length; i < a; i++) r[i].getObjectsByProperty(e, t, n);
		return n;
	}
	getWorldPosition(e) {
		return this.updateWorldMatrix(!0, !1), e.setFromMatrixPosition(this.matrixWorld);
	}
	getWorldQuaternion(e) {
		return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(Jn, e, Yn), e;
	}
	getWorldScale(e) {
		return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(Jn, Xn, e), e;
	}
	getWorldDirection(e) {
		this.updateWorldMatrix(!0, !1);
		let t = this.matrixWorld.elements;
		return e.set(t[8], t[9], t[10]).normalize();
	}
	raycast() {}
	intersectsFrustum() {
		return !0;
	}
	traverse(e) {
		e(this);
		let t = this.children;
		for (let n = 0, r = t.length; n < r; n++) t[n].traverse(e);
	}
	traverseVisible(e) {
		if (this.visible === !1) return;
		e(this);
		let t = this.children;
		for (let n = 0, r = t.length; n < r; n++) t[n].traverseVisible(e);
	}
	traverseAncestors(e) {
		let t = this.parent;
		t !== null && (e(t), t.traverseAncestors(e));
	}
	updateMatrix() {
		this.matrix.compose(this.position, this.quaternion, this.scale);
		let e = this.pivot;
		if (e !== null) {
			let t = e.x, n = e.y, r = e.z, i = this.matrix.elements;
			i[12] += t - i[0] * t - i[4] * n - i[8] * r, i[13] += n - i[1] * t - i[5] * n - i[9] * r, i[14] += r - i[2] * t - i[6] * n - i[10] * r;
		}
		this.matrixWorldNeedsUpdate = !0;
	}
	updateMatrixWorld(e) {
		this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || e) && (this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = !1, e = !0);
		let t = this.children;
		for (let n = 0, r = t.length; n < r; n++) t[n].updateMatrixWorld(e);
	}
	updateWorldMatrix(e, t, n = !1) {
		let r = this.parent;
		if (e === !0 && r !== null && r.updateWorldMatrix(!0, !1), this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || n) && (this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = !1, n = !0), t === !0) {
			let e = this.children;
			for (let t = 0, r = e.length; t < r; t++) e[t].updateWorldMatrix(!1, !0, n);
		}
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string", n = {};
		t && (e = {
			geometries: {},
			materials: {},
			textures: {},
			images: {},
			shapes: {},
			skeletons: {},
			animations: {},
			nodes: {}
		}, n.metadata = {
			version: 4.7,
			type: "Object",
			generator: "Object3D.toJSON"
		});
		let r = {};
		r.uuid = this.uuid, r.type = this.type, r.name = this.name, r.castShadow = this.castShadow, r.receiveShadow = this.receiveShadow, r.visible = this.visible, r.frustumCulled = this.frustumCulled, r.renderOrder = this.renderOrder, r.static = this.static, r.matrixAutoUpdate = this.matrixAutoUpdate, Object.keys(this.userData).length > 0 && (r.userData = this.userData), r.layers = this.layers.mask, r.matrix = this.matrix.toArray(), r.up = this.up.toArray(), this.pivot !== null && (r.pivot = this.pivot.toArray()), this.morphTargetDictionary !== void 0 && (r.morphTargetDictionary = Object.assign({}, this.morphTargetDictionary)), this.morphTargetInfluences !== void 0 && (r.morphTargetInfluences = this.morphTargetInfluences.slice()), this.isInstancedMesh && (r.type = "InstancedMesh", r.count = this.count, r.instanceMatrix = this.instanceMatrix.toJSON(), this.instanceColor !== null && (r.instanceColor = this.instanceColor.toJSON())), this.isBatchedMesh && (r.type = "BatchedMesh", r.perObjectFrustumCulled = this.perObjectFrustumCulled, r.sortObjects = this.sortObjects, r.drawRanges = this._drawRanges, r.reservedRanges = this._reservedRanges, r.geometryInfo = this._geometryInfo.map((e) => ({
			...e,
			boundingBox: e.boundingBox ? e.boundingBox.toJSON() : void 0,
			boundingSphere: e.boundingSphere ? e.boundingSphere.toJSON() : void 0
		})), r.instanceInfo = this._instanceInfo.map((e) => ({ ...e })), r.availableInstanceIds = this._availableInstanceIds.slice(), r.availableGeometryIds = this._availableGeometryIds.slice(), r.nextIndexStart = this._nextIndexStart, r.nextVertexStart = this._nextVertexStart, r.geometryCount = this._geometryCount, r.maxInstanceCount = this._maxInstanceCount, r.maxVertexCount = this._maxVertexCount, r.maxIndexCount = this._maxIndexCount, r.geometryInitialized = this._geometryInitialized, r.matricesTexture = this._matricesTexture.toJSON(e), r.indirectTexture = this._indirectTexture.toJSON(e), this._colorsTexture !== null && (r.colorsTexture = this._colorsTexture.toJSON(e)), this.boundingSphere !== null && (r.boundingSphere = this.boundingSphere.toJSON()), this.boundingBox !== null && (r.boundingBox = this.boundingBox.toJSON()));
		function i(t, n) {
			return t[n.uuid] === void 0 && (t[n.uuid] = n.toJSON(e)), n.uuid;
		}
		if (this.isScene) this.background && (this.background.isColor ? r.background = this.background.toJSON() : this.background.isTexture && (r.background = this.background.toJSON(e).uuid)), this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== !0 && (r.environment = this.environment.toJSON(e).uuid);
		else if (this.isMesh || this.isLine || this.isPoints) {
			r.geometry = i(e.geometries, this.geometry);
			let t = this.geometry.parameters;
			if (t !== void 0 && t.shapes !== void 0) {
				let n = t.shapes;
				if (Array.isArray(n)) for (let t = 0, r = n.length; t < r; t++) {
					let r = n[t];
					i(e.shapes, r);
				}
				else i(e.shapes, n);
			}
		}
		if (this.isSkinnedMesh && (r.bindMode = this.bindMode, r.bindMatrix = this.bindMatrix.toArray(), this.skeleton !== void 0 && (i(e.skeletons, this.skeleton), r.skeleton = this.skeleton.uuid)), this.material !== void 0) {
			if (Array.isArray(this.material)) {
				let t = [];
				for (let n = 0, r = this.material.length; n < r; n++) t.push(i(e.materials, this.material[n]));
				r.material = t;
			} else r.material = i(e.materials, this.material);
		}
		if (this.children.length > 0) {
			r.children = [];
			for (let t = 0; t < this.children.length; t++) r.children.push(this.children[t].toJSON(e).object);
		}
		if (this.animations.length > 0) {
			r.animations = [];
			for (let t = 0; t < this.animations.length; t++) {
				let n = this.animations[t];
				r.animations.push(i(e.animations, n));
			}
		}
		if (t) {
			let t = a(e.geometries), r = a(e.materials), i = a(e.textures), o = a(e.images), s = a(e.shapes), c = a(e.skeletons), l = a(e.animations), u = a(e.nodes);
			t.length > 0 && (n.geometries = t), r.length > 0 && (n.materials = r), i.length > 0 && (n.textures = i), o.length > 0 && (n.images = o), s.length > 0 && (n.shapes = s), c.length > 0 && (n.skeletons = c), l.length > 0 && (n.animations = l), u.length > 0 && (n.nodes = u);
		}
		return n.object = r, n;
		function a(e) {
			let t = [];
			for (let n in e) {
				let r = e[n];
				delete r.metadata, t.push(r);
			}
			return t;
		}
	}
	clone(e) {
		return new this.constructor().copy(this, e);
	}
	copy(e, t = !0) {
		if (this.name = e.name, this.up.copy(e.up), this.position.copy(e.position), this.rotation.order = e.rotation.order, this.quaternion.copy(e.quaternion), this.scale.copy(e.scale), this.pivot = e.pivot === null ? null : e.pivot.clone(), this.matrix.copy(e.matrix), this.matrixWorld.copy(e.matrixWorld), this.matrixAutoUpdate = e.matrixAutoUpdate, this.matrixWorldAutoUpdate = e.matrixWorldAutoUpdate, this.matrixWorldNeedsUpdate = e.matrixWorldNeedsUpdate, this.layers.mask = e.layers.mask, this.visible = e.visible, this.castShadow = e.castShadow, this.receiveShadow = e.receiveShadow, this.frustumCulled = e.frustumCulled, this.renderOrder = e.renderOrder, this.static = e.static, this.animations = e.animations.slice(), this.userData = JSON.parse(JSON.stringify(e.userData)), t === !0) for (let t = 0; t < e.children.length; t++) {
			let n = e.children[t];
			this.add(n.clone());
		}
		return this;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
};
ir.DEFAULT_UP = /*@__PURE__*/ new J(0, 1, 0), ir.DEFAULT_MATRIX_AUTO_UPDATE = !0, ir.DEFAULT_MATRIX_WORLD_AUTO_UPDATE = !0;
var ar = class extends ir {
	constructor() {
		super(), this.isGroup = !0, this.type = "Group";
	}
}, or = { type: "move" }, sr = class {
	constructor() {
		this._targetRay = null, this._grip = null, this._hand = null;
	}
	getHandSpace() {
		return this._hand === null && (this._hand = new ar(), this._hand.matrixAutoUpdate = !1, this._hand.visible = !1, this._hand.joints = {}, this._hand.inputState = { pinching: !1 }), this._hand;
	}
	getTargetRaySpace() {
		return this._targetRay === null && (this._targetRay = new ar(), this._targetRay.matrixAutoUpdate = !1, this._targetRay.visible = !1, this._targetRay.hasLinearVelocity = !1, this._targetRay.linearVelocity = new J(), this._targetRay.hasAngularVelocity = !1, this._targetRay.angularVelocity = new J()), this._targetRay;
	}
	getGripSpace() {
		return this._grip === null && (this._grip = new ar(), this._grip.matrixAutoUpdate = !1, this._grip.visible = !1, this._grip.hasLinearVelocity = !1, this._grip.linearVelocity = new J(), this._grip.hasAngularVelocity = !1, this._grip.angularVelocity = new J(), this._grip.eventsEnabled = !1), this._grip;
	}
	dispatchEvent(e) {
		return this._targetRay !== null && this._targetRay.dispatchEvent(e), this._grip !== null && this._grip.dispatchEvent(e), this._hand !== null && this._hand.dispatchEvent(e), this;
	}
	connect(e) {
		if (e && e.hand) {
			let t = this._hand;
			if (t) for (let n of e.hand.values()) this._getHandJoint(t, n);
		}
		return this.dispatchEvent({
			type: "connected",
			data: e
		}), this;
	}
	disconnect(e) {
		return this.dispatchEvent({
			type: "disconnected",
			data: e
		}), this._targetRay !== null && (this._targetRay.visible = !1), this._grip !== null && (this._grip.visible = !1), this._hand !== null && (this._hand.visible = !1), this;
	}
	update(e, t, n) {
		let r = null, i = null, a = null, o = this._targetRay, s = this._grip, c = this._hand;
		if (e && t.session.visibilityState !== "visible-blurred") {
			if (c && e.hand) {
				a = !0;
				for (let r of e.hand.values()) {
					let e = t.getJointPose(r, n), i = this._getHandJoint(c, r);
					e !== null && (i.matrix.fromArray(e.transform.matrix), i.matrix.decompose(i.position, i.quaternion, i.scale), i.matrixWorldNeedsUpdate = !0, i.jointRadius = e.radius), i.visible = e !== null;
				}
				let r = c.joints["index-finger-tip"], i = c.joints["thumb-tip"], o = r.position.distanceTo(i.position);
				c.inputState.pinching && o > .025 ? (c.inputState.pinching = !1, this.dispatchEvent({
					type: "pinchend",
					handedness: e.handedness,
					target: this
				})) : !c.inputState.pinching && o <= .015 && (c.inputState.pinching = !0, this.dispatchEvent({
					type: "pinchstart",
					handedness: e.handedness,
					target: this
				}));
			} else s !== null && e.gripSpace && (i = t.getPose(e.gripSpace, n), i !== null && (s.matrix.fromArray(i.transform.matrix), s.matrix.decompose(s.position, s.quaternion, s.scale), s.matrixWorldNeedsUpdate = !0, i.linearVelocity ? (s.hasLinearVelocity = !0, s.linearVelocity.copy(i.linearVelocity)) : s.hasLinearVelocity = !1, i.angularVelocity ? (s.hasAngularVelocity = !0, s.angularVelocity.copy(i.angularVelocity)) : s.hasAngularVelocity = !1, s.eventsEnabled && s.dispatchEvent({
				type: "gripUpdated",
				data: e,
				target: this
			})));
			o !== null && (r = t.getPose(e.targetRaySpace, n), r === null && i !== null && (r = i), r !== null && (o.matrix.fromArray(r.transform.matrix), o.matrix.decompose(o.position, o.quaternion, o.scale), o.matrixWorldNeedsUpdate = !0, r.linearVelocity ? (o.hasLinearVelocity = !0, o.linearVelocity.copy(r.linearVelocity)) : o.hasLinearVelocity = !1, r.angularVelocity ? (o.hasAngularVelocity = !0, o.angularVelocity.copy(r.angularVelocity)) : o.hasAngularVelocity = !1, this.dispatchEvent(or)));
		}
		return o !== null && (o.visible = r !== null), s !== null && (s.visible = i !== null), c !== null && (c.visible = a !== null), this;
	}
	_getHandJoint(e, t) {
		if (e.joints[t.jointName] === void 0) {
			let n = new ar();
			n.matrixAutoUpdate = !1, n.visible = !1, e.joints[t.jointName] = n, e.add(n);
		}
		return e.joints[t.jointName];
	}
}, cr = {
	aliceblue: 15792383,
	antiquewhite: 16444375,
	aqua: 65535,
	aquamarine: 8388564,
	azure: 15794175,
	beige: 16119260,
	bisque: 16770244,
	black: 0,
	blanchedalmond: 16772045,
	blue: 255,
	blueviolet: 9055202,
	brown: 10824234,
	burlywood: 14596231,
	cadetblue: 6266528,
	chartreuse: 8388352,
	chocolate: 13789470,
	coral: 16744272,
	cornflowerblue: 6591981,
	cornsilk: 16775388,
	crimson: 14423100,
	cyan: 65535,
	darkblue: 139,
	darkcyan: 35723,
	darkgoldenrod: 12092939,
	darkgray: 11119017,
	darkgreen: 25600,
	darkgrey: 11119017,
	darkkhaki: 12433259,
	darkmagenta: 9109643,
	darkolivegreen: 5597999,
	darkorange: 16747520,
	darkorchid: 10040012,
	darkred: 9109504,
	darksalmon: 15308410,
	darkseagreen: 9419919,
	darkslateblue: 4734347,
	darkslategray: 3100495,
	darkslategrey: 3100495,
	darkturquoise: 52945,
	darkviolet: 9699539,
	deeppink: 16716947,
	deepskyblue: 49151,
	dimgray: 6908265,
	dimgrey: 6908265,
	dodgerblue: 2003199,
	firebrick: 11674146,
	floralwhite: 16775920,
	forestgreen: 2263842,
	fuchsia: 16711935,
	gainsboro: 14474460,
	ghostwhite: 16316671,
	gold: 16766720,
	goldenrod: 14329120,
	gray: 8421504,
	green: 32768,
	greenyellow: 11403055,
	grey: 8421504,
	honeydew: 15794160,
	hotpink: 16738740,
	indianred: 13458524,
	indigo: 4915330,
	ivory: 16777200,
	khaki: 15787660,
	lavender: 15132410,
	lavenderblush: 16773365,
	lawngreen: 8190976,
	lemonchiffon: 16775885,
	lightblue: 11393254,
	lightcoral: 15761536,
	lightcyan: 14745599,
	lightgoldenrodyellow: 16448210,
	lightgray: 13882323,
	lightgreen: 9498256,
	lightgrey: 13882323,
	lightpink: 16758465,
	lightsalmon: 16752762,
	lightseagreen: 2142890,
	lightskyblue: 8900346,
	lightslategray: 7833753,
	lightslategrey: 7833753,
	lightsteelblue: 11584734,
	lightyellow: 16777184,
	lime: 65280,
	limegreen: 3329330,
	linen: 16445670,
	magenta: 16711935,
	maroon: 8388608,
	mediumaquamarine: 6737322,
	mediumblue: 205,
	mediumorchid: 12211667,
	mediumpurple: 9662683,
	mediumseagreen: 3978097,
	mediumslateblue: 8087790,
	mediumspringgreen: 64154,
	mediumturquoise: 4772300,
	mediumvioletred: 13047173,
	midnightblue: 1644912,
	mintcream: 16121850,
	mistyrose: 16770273,
	moccasin: 16770229,
	navajowhite: 16768685,
	navy: 128,
	oldlace: 16643558,
	olive: 8421376,
	olivedrab: 7048739,
	orange: 16753920,
	orangered: 16729344,
	orchid: 14315734,
	palegoldenrod: 15657130,
	palegreen: 10025880,
	paleturquoise: 11529966,
	palevioletred: 14381203,
	papayawhip: 16773077,
	peachpuff: 16767673,
	peru: 13468991,
	pink: 16761035,
	plum: 14524637,
	powderblue: 11591910,
	purple: 8388736,
	rebeccapurple: 6697881,
	red: 16711680,
	rosybrown: 12357519,
	royalblue: 4286945,
	saddlebrown: 9127187,
	salmon: 16416882,
	sandybrown: 16032864,
	seagreen: 3050327,
	seashell: 16774638,
	sienna: 10506797,
	silver: 12632256,
	skyblue: 8900331,
	slateblue: 6970061,
	slategray: 7372944,
	slategrey: 7372944,
	snow: 16775930,
	springgreen: 65407,
	steelblue: 4620980,
	tan: 13808780,
	teal: 32896,
	thistle: 14204888,
	tomato: 16737095,
	turquoise: 4251856,
	violet: 15631086,
	wheat: 16113331,
	white: 16777215,
	whitesmoke: 16119285,
	yellow: 16776960,
	yellowgreen: 10145074
}, lr = {
	h: 0,
	s: 0,
	l: 0
}, ur = {
	h: 0,
	s: 0,
	l: 0
};
function dr(e, t, n) {
	return n < 0 && (n += 1), n > 1 && --n, n < 1 / 6 ? e + (t - e) * 6 * n : n < 1 / 2 ? t : n < 2 / 3 ? e + (t - e) * 6 * (2 / 3 - n) : e;
}
var fr = class {
	constructor(e, t, n) {
		return this.isColor = !0, this.r = 1, this.g = 1, this.b = 1, this.set(e, t, n);
	}
	set(e, t, n) {
		if (t === void 0 && n === void 0) {
			let t = e;
			t && t.isColor ? this.copy(t) : typeof t == "number" ? this.setHex(t) : typeof t == "string" && this.setStyle(t);
		} else this.setRGB(e, t, n);
		return this;
	}
	setScalar(e) {
		return this.r = e, this.g = e, this.b = e, this;
	}
	setHex(e, t = ht) {
		return e = Math.floor(e), this.r = (e >> 16 & 255) / 255, this.g = (e >> 8 & 255) / 255, this.b = (e & 255) / 255, hn.colorSpaceToWorking(this, t), this;
	}
	setRGB(e, t, n, r = hn.workingColorSpace) {
		return this.r = e, this.g = t, this.b = n, hn.colorSpaceToWorking(this, r), this;
	}
	setHSL(e, t, n, r = hn.workingColorSpace) {
		if (e = zt(e, 1), t = K(t, 0, 1), n = K(n, 0, 1), t === 0) this.r = this.g = this.b = n;
		else {
			let r = n <= .5 ? n * (1 + t) : n + t - n * t, i = 2 * n - r;
			this.r = dr(i, r, e + 1 / 3), this.g = dr(i, r, e), this.b = dr(i, r, e - 1 / 3);
		}
		return hn.colorSpaceToWorking(this, r), this;
	}
	setStyle(e, t = ht) {
		function n(t) {
			t !== void 0 && parseFloat(t) < 1 && W("Color: Alpha component of " + e + " will be ignored.");
		}
		let r;
		if (r = /^(\w+)\(([^\)]*)\)/.exec(e)) {
			let i, a = r[1], o = r[2];
			switch (a) {
				case "rgb":
				case "rgba":
					if (i = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(i[4]), this.setRGB(Math.min(255, parseInt(i[1], 10)) / 255, Math.min(255, parseInt(i[2], 10)) / 255, Math.min(255, parseInt(i[3], 10)) / 255, t);
					if (i = /^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(i[4]), this.setRGB(Math.min(100, parseFloat(i[1])) / 100, Math.min(100, parseFloat(i[2])) / 100, Math.min(100, parseFloat(i[3])) / 100, t);
					break;
				case "hsl":
				case "hsla":
					if (i = /^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(i[4]), this.setHSL(parseFloat(i[1]) / 360, parseFloat(i[2]) / 100, parseFloat(i[3]) / 100, t);
					break;
				default: W("Color: Unknown color model " + e);
			}
		} else if (r = /^\#([A-Fa-f\d]+)$/.exec(e)) {
			let n = r[1], i = n.length;
			if (i === 3) return this.setRGB(parseInt(n.charAt(0), 16) / 15, parseInt(n.charAt(1), 16) / 15, parseInt(n.charAt(2), 16) / 15, t);
			if (i === 6) return this.setHex(parseInt(n, 16), t);
			W("Color: Invalid hex color " + e);
		} else if (e && e.length > 0) return this.setColorName(e, t);
		return this;
	}
	setColorName(e, t = ht) {
		let n = cr[e.toLowerCase()];
		return n === void 0 ? W("Color: Unknown color " + e) : this.setHex(n, t), this;
	}
	clone() {
		return new this.constructor(this.r, this.g, this.b);
	}
	copy(e) {
		return this.r = e.r, this.g = e.g, this.b = e.b, this;
	}
	copySRGBToLinear(e) {
		return this.r = gn(e.r), this.g = gn(e.g), this.b = gn(e.b), this;
	}
	copyLinearToSRGB(e) {
		return this.r = _n(e.r), this.g = _n(e.g), this.b = _n(e.b), this;
	}
	convertSRGBToLinear() {
		return this.copySRGBToLinear(this), this;
	}
	convertLinearToSRGB() {
		return this.copyLinearToSRGB(this), this;
	}
	getHex(e = ht) {
		return hn.workingToColorSpace(pr.copy(this), e), Math.round(K(pr.r * 255, 0, 255)) * 65536 + Math.round(K(pr.g * 255, 0, 255)) * 256 + Math.round(K(pr.b * 255, 0, 255));
	}
	getHexString(e = ht) {
		return ("000000" + this.getHex(e).toString(16)).slice(-6);
	}
	getHSL(e, t = hn.workingColorSpace) {
		hn.workingToColorSpace(pr.copy(this), t);
		let n = pr.r, r = pr.g, i = pr.b, a = Math.max(n, r, i), o = Math.min(n, r, i), s, c, l = (o + a) / 2;
		if (o === a) s = 0, c = 0;
		else {
			let e = a - o;
			switch (c = l <= .5 ? e / (a + o) : e / (2 - a - o), a) {
				case n:
					s = (r - i) / e + (r < i ? 6 : 0);
					break;
				case r:
					s = (i - n) / e + 2;
					break;
				case i: s = (n - r) / e + 4;
			}
			s /= 6;
		}
		return e.h = s, e.s = c, e.l = l, e;
	}
	getRGB(e, t = hn.workingColorSpace) {
		return hn.workingToColorSpace(pr.copy(this), t), e.r = pr.r, e.g = pr.g, e.b = pr.b, e;
	}
	getStyle(e = ht) {
		hn.workingToColorSpace(pr.copy(this), e);
		let t = pr.r, n = pr.g, r = pr.b;
		return e === "srgb" ? `rgb(${Math.round(t * 255)},${Math.round(n * 255)},${Math.round(r * 255)})` : `color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`;
	}
	offsetHSL(e, t, n) {
		return this.getHSL(lr), this.setHSL(lr.h + e, lr.s + t, lr.l + n);
	}
	add(e) {
		return this.r += e.r, this.g += e.g, this.b += e.b, this;
	}
	addColors(e, t) {
		return this.r = e.r + t.r, this.g = e.g + t.g, this.b = e.b + t.b, this;
	}
	addScalar(e) {
		return this.r += e, this.g += e, this.b += e, this;
	}
	sub(e) {
		return this.r = Math.max(0, this.r - e.r), this.g = Math.max(0, this.g - e.g), this.b = Math.max(0, this.b - e.b), this;
	}
	multiply(e) {
		return this.r *= e.r, this.g *= e.g, this.b *= e.b, this;
	}
	multiplyScalar(e) {
		return this.r *= e, this.g *= e, this.b *= e, this;
	}
	lerp(e, t) {
		return this.r += (e.r - this.r) * t, this.g += (e.g - this.g) * t, this.b += (e.b - this.b) * t, this;
	}
	lerpColors(e, t, n) {
		return this.r = e.r + (t.r - e.r) * n, this.g = e.g + (t.g - e.g) * n, this.b = e.b + (t.b - e.b) * n, this;
	}
	lerpHSL(e, t) {
		this.getHSL(lr), e.getHSL(ur);
		let n = Ht(lr.h, ur.h, t), r = Ht(lr.s, ur.s, t), i = Ht(lr.l, ur.l, t);
		return this.setHSL(n, r, i), this;
	}
	setFromVector3(e) {
		return this.r = e.x, this.g = e.y, this.b = e.z, this;
	}
	applyMatrix3(e) {
		let t = this.r, n = this.g, r = this.b, i = e.elements;
		return this.r = i[0] * t + i[3] * n + i[6] * r, this.g = i[1] * t + i[4] * n + i[7] * r, this.b = i[2] * t + i[5] * n + i[8] * r, this;
	}
	equals(e) {
		return e.r === this.r && e.g === this.g && e.b === this.b;
	}
	fromArray(e, t = 0) {
		return this.r = e[t], this.g = e[t + 1], this.b = e[t + 2], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.r, e[t + 1] = this.g, e[t + 2] = this.b, e;
	}
	fromBufferAttribute(e, t) {
		return this.r = e.getX(t), this.g = e.getY(t), this.b = e.getZ(t), this;
	}
	toJSON() {
		return this.getHex();
	}
	*[Symbol.iterator]() {
		yield this.r, yield this.g, yield this.b;
	}
}, pr = /*@__PURE__*/ new fr();
fr.NAMES = cr;
var mr = class extends ir {
	constructor() {
		super(), this.isScene = !0, this.type = "Scene", this.background = null, this.environment = null, this.fog = null, this.backgroundBlurriness = 0, this.backgroundIntensity = 1, this.backgroundRotation = new Vn(), this.environmentIntensity = 1, this.environmentRotation = new Vn(), this.overrideMaterial = null, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
	}
	copy(e, t) {
		return super.copy(e, t), this.background = e.background === null ? null : e.background.clone(), this.environment = e.environment === null ? null : e.environment.clone(), this.fog = e.fog === null ? null : e.fog.clone(), this.backgroundBlurriness = e.backgroundBlurriness, this.backgroundIntensity = e.backgroundIntensity, this.backgroundRotation.copy(e.backgroundRotation), this.environmentIntensity = e.environmentIntensity, this.environmentRotation.copy(e.environmentRotation), this.overrideMaterial = e.overrideMaterial === null ? null : e.overrideMaterial.clone(), this.matrixAutoUpdate = e.matrixAutoUpdate, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return this.fog !== null && (t.object.fog = this.fog.toJSON()), t.object.backgroundBlurriness = this.backgroundBlurriness, t.object.backgroundIntensity = this.backgroundIntensity, t.object.backgroundRotation = this.backgroundRotation.toArray(), t.object.environmentIntensity = this.environmentIntensity, t.object.environmentRotation = this.environmentRotation.toArray(), t;
	}
}, hr = /*@__PURE__*/ new J(), gr = /*@__PURE__*/ new J(), _r = /*@__PURE__*/ new J(), vr = /*@__PURE__*/ new J(), yr = /*@__PURE__*/ new J(), br = /*@__PURE__*/ new J(), xr = /*@__PURE__*/ new J(), Sr = /*@__PURE__*/ new J(), Cr = /*@__PURE__*/ new J(), wr = /*@__PURE__*/ new J(), Tr = /*@__PURE__*/ new En(), Er = /*@__PURE__*/ new En(), Dr = /*@__PURE__*/ new En(), Or = class e {
	constructor(e = new J(), t = new J(), n = new J()) {
		this.a = e, this.b = t, this.c = n;
	}
	static getNormal(e, t, n, r) {
		r.subVectors(n, t), hr.subVectors(e, t), r.cross(hr);
		let i = r.lengthSq();
		return i > 0 ? r.multiplyScalar(1 / Math.sqrt(i)) : r.set(0, 0, 0);
	}
	static getBarycoord(e, t, n, r, i) {
		hr.subVectors(r, t), gr.subVectors(n, t), _r.subVectors(e, t);
		let a = hr.dot(hr), o = hr.dot(gr), s = hr.dot(_r), c = gr.dot(gr), l = gr.dot(_r), u = a * c - o * o;
		if (u === 0) return i.set(0, 0, 0), null;
		let d = 1 / u, f = (c * s - o * l) * d, p = (a * l - o * s) * d;
		return i.set(1 - f - p, p, f);
	}
	static containsPoint(e, t, n, r) {
		return this.getBarycoord(e, t, n, r, vr) !== null && vr.x >= 0 && vr.y >= 0 && vr.x + vr.y <= 1;
	}
	static getInterpolation(e, t, n, r, i, a, o, s) {
		return this.getBarycoord(e, t, n, r, vr) === null ? (s.x = 0, s.y = 0, "z" in s && (s.z = 0), "w" in s && (s.w = 0), null) : (s.setScalar(0), s.addScaledVector(i, vr.x), s.addScaledVector(a, vr.y), s.addScaledVector(o, vr.z), s);
	}
	static getInterpolatedAttribute(e, t, n, r, i, a) {
		return Tr.setScalar(0), Er.setScalar(0), Dr.setScalar(0), Tr.fromBufferAttribute(e, t), Er.fromBufferAttribute(e, n), Dr.fromBufferAttribute(e, r), a.setScalar(0), a.addScaledVector(Tr, i.x), a.addScaledVector(Er, i.y), a.addScaledVector(Dr, i.z), a;
	}
	static isFrontFacing(e, t, n, r) {
		return hr.subVectors(n, t), gr.subVectors(e, t), hr.cross(gr).dot(r) < 0;
	}
	set(e, t, n) {
		return this.a.copy(e), this.b.copy(t), this.c.copy(n), this;
	}
	setFromPointsAndIndices(e, t, n, r) {
		return this.a.copy(e[t]), this.b.copy(e[n]), this.c.copy(e[r]), this;
	}
	setFromAttributeAndIndices(e, t, n, r) {
		return this.a.fromBufferAttribute(e, t), this.b.fromBufferAttribute(e, n), this.c.fromBufferAttribute(e, r), this;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		return this.a.copy(e.a), this.b.copy(e.b), this.c.copy(e.c), this;
	}
	getArea() {
		return hr.subVectors(this.c, this.b), gr.subVectors(this.a, this.b), hr.cross(gr).length() * .5;
	}
	getMidpoint(e) {
		return e.addVectors(this.a, this.b).add(this.c).multiplyScalar(1 / 3);
	}
	getNormal(t) {
		return e.getNormal(this.a, this.b, this.c, t);
	}
	getPlane(e) {
		return e.setFromCoplanarPoints(this.a, this.b, this.c);
	}
	getBarycoord(t, n) {
		return e.getBarycoord(t, this.a, this.b, this.c, n);
	}
	getInterpolation(t, n, r, i, a) {
		return e.getInterpolation(t, this.a, this.b, this.c, n, r, i, a);
	}
	containsPoint(t) {
		return e.containsPoint(t, this.a, this.b, this.c);
	}
	isFrontFacing(t) {
		return e.isFrontFacing(this.a, this.b, this.c, t);
	}
	intersectsBox(e) {
		return e.intersectsTriangle(this);
	}
	closestPointToPoint(e, t) {
		let n = this.a, r = this.b, i = this.c, a, o;
		yr.subVectors(r, n), br.subVectors(i, n), Sr.subVectors(e, n);
		let s = yr.dot(Sr), c = br.dot(Sr);
		if (s <= 0 && c <= 0) return t.copy(n);
		Cr.subVectors(e, r);
		let l = yr.dot(Cr), u = br.dot(Cr);
		if (l >= 0 && u <= l) return t.copy(r);
		let d = s * u - l * c;
		if (d <= 0 && s >= 0 && l <= 0 && s - l > 0) return a = s / (s - l), t.copy(n).addScaledVector(yr, a);
		wr.subVectors(e, i);
		let f = yr.dot(wr), p = br.dot(wr);
		if (p >= 0 && f <= p) return t.copy(i);
		let m = f * c - s * p;
		if (m <= 0 && c >= 0 && p <= 0) return o = c / (c - p), t.copy(n).addScaledVector(br, o);
		let h = l * p - f * u;
		if (h <= 0 && u - l >= 0 && f - p >= 0) return xr.subVectors(i, r), o = (u - l) / (u - l + (f - p)), t.copy(r).addScaledVector(xr, o);
		let g = 1 / (h + m + d);
		return a = m * g, o = d * g, t.copy(n).addScaledVector(yr, a).addScaledVector(br, o);
	}
	equals(e) {
		return e.a.equals(this.a) && e.b.equals(this.b) && e.c.equals(this.c);
	}
}, kr = class {
	constructor(e = new J(Infinity, Infinity, Infinity), t = new J(-Infinity, -Infinity, -Infinity)) {
		this.isBox3 = !0, this.min = e, this.max = t;
	}
	set(e, t) {
		return this.min.copy(e), this.max.copy(t), this;
	}
	setFromArray(e) {
		this.makeEmpty();
		for (let t = 0, n = e.length; t < n; t += 3) this.expandByPoint(jr.fromArray(e, t));
		return this;
	}
	setFromBufferAttribute(e) {
		this.makeEmpty();
		for (let t = 0, n = e.count; t < n; t++) this.expandByPoint(jr.fromBufferAttribute(e, t));
		return this;
	}
	setFromPoints(e) {
		this.makeEmpty();
		for (let t = 0, n = e.length; t < n; t++) this.expandByPoint(e[t]);
		return this;
	}
	setFromCenterAndSize(e, t) {
		let n = jr.copy(t).multiplyScalar(.5);
		return this.min.copy(e).sub(n), this.max.copy(e).add(n), this;
	}
	setFromObject(e, t = !1) {
		return this.makeEmpty(), this.expandByObject(e, t);
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		return this.min.copy(e.min), this.max.copy(e.max), this;
	}
	makeEmpty() {
		return this.min.x = this.min.y = this.min.z = Infinity, this.max.x = this.max.y = this.max.z = -Infinity, this;
	}
	isEmpty() {
		return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
	}
	getCenter(e) {
		return this.isEmpty() ? e.set(0, 0, 0) : e.addVectors(this.min, this.max).multiplyScalar(.5);
	}
	getSize(e) {
		return this.isEmpty() ? e.set(0, 0, 0) : e.subVectors(this.max, this.min);
	}
	expandByPoint(e) {
		return this.min.min(e), this.max.max(e), this;
	}
	expandByVector(e) {
		return this.min.sub(e), this.max.add(e), this;
	}
	expandByScalar(e) {
		return this.min.addScalar(-e), this.max.addScalar(e), this;
	}
	expandByObject(e, t = !1) {
		e.updateWorldMatrix(!1, !1);
		let n = e.geometry;
		if (n !== void 0) {
			let r = n.getAttribute("position");
			if (t === !0 && r !== void 0 && e.isInstancedMesh !== !0 && e.isBatchedMesh !== !0) for (let t = 0, n = r.count; t < n; t++) e.isMesh === !0 ? e.getVertexPosition(t, jr) : jr.fromBufferAttribute(r, t), jr.applyMatrix4(e.matrixWorld), this.expandByPoint(jr);
			else e.boundingBox === void 0 ? (n.boundingBox === null && n.computeBoundingBox(), Mr.copy(n.boundingBox)) : (e.boundingBox === null && e.computeBoundingBox(), Mr.copy(e.boundingBox)), Mr.applyMatrix4(e.matrixWorld), this.union(Mr);
		}
		let r = e.children;
		for (let e = 0, n = r.length; e < n; e++) this.expandByObject(r[e], t);
		return this;
	}
	containsPoint(e) {
		return e.x >= this.min.x && e.x <= this.max.x && e.y >= this.min.y && e.y <= this.max.y && e.z >= this.min.z && e.z <= this.max.z;
	}
	containsBox(e) {
		return this.min.x <= e.min.x && e.max.x <= this.max.x && this.min.y <= e.min.y && e.max.y <= this.max.y && this.min.z <= e.min.z && e.max.z <= this.max.z;
	}
	getParameter(e, t) {
		return t.set((e.x - this.min.x) / (this.max.x - this.min.x), (e.y - this.min.y) / (this.max.y - this.min.y), (e.z - this.min.z) / (this.max.z - this.min.z));
	}
	intersectsBox(e) {
		return e.max.x >= this.min.x && e.min.x <= this.max.x && e.max.y >= this.min.y && e.min.y <= this.max.y && e.max.z >= this.min.z && e.min.z <= this.max.z;
	}
	intersectsSphere(e) {
		return this.clampPoint(e.center, jr), jr.distanceToSquared(e.center) <= e.radius * e.radius;
	}
	intersectsPlane(e) {
		let t, n;
		return e.normal.x > 0 ? (t = e.normal.x * this.min.x, n = e.normal.x * this.max.x) : (t = e.normal.x * this.max.x, n = e.normal.x * this.min.x), e.normal.y > 0 ? (t += e.normal.y * this.min.y, n += e.normal.y * this.max.y) : (t += e.normal.y * this.max.y, n += e.normal.y * this.min.y), e.normal.z > 0 ? (t += e.normal.z * this.min.z, n += e.normal.z * this.max.z) : (t += e.normal.z * this.max.z, n += e.normal.z * this.min.z), t <= -e.constant && n >= -e.constant;
	}
	intersectsTriangle(e) {
		if (this.isEmpty()) return !1;
		this.getCenter(zr), Br.subVectors(this.max, zr), Nr.subVectors(e.a, zr), Pr.subVectors(e.b, zr), Fr.subVectors(e.c, zr), Ir.subVectors(Pr, Nr), Lr.subVectors(Fr, Pr), Rr.subVectors(Nr, Fr);
		let t = [
			0,
			-Ir.z,
			Ir.y,
			0,
			-Lr.z,
			Lr.y,
			0,
			-Rr.z,
			Rr.y,
			Ir.z,
			0,
			-Ir.x,
			Lr.z,
			0,
			-Lr.x,
			Rr.z,
			0,
			-Rr.x,
			-Ir.y,
			Ir.x,
			0,
			-Lr.y,
			Lr.x,
			0,
			-Rr.y,
			Rr.x,
			0
		];
		return !Ur(t, Nr, Pr, Fr, Br) || (t = [
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		], !Ur(t, Nr, Pr, Fr, Br)) ? !1 : (Vr.crossVectors(Ir, Lr), t = [
			Vr.x,
			Vr.y,
			Vr.z
		], Ur(t, Nr, Pr, Fr, Br));
	}
	clampPoint(e, t) {
		return t.copy(e).clamp(this.min, this.max);
	}
	distanceToPoint(e) {
		return this.clampPoint(e, jr).distanceTo(e);
	}
	getBoundingSphere(e) {
		return this.isEmpty() ? e.makeEmpty() : (this.getCenter(e.center), e.radius = this.getSize(jr).length() * .5), e;
	}
	intersect(e) {
		return this.min.max(e.min), this.max.min(e.max), this.isEmpty() && this.makeEmpty(), this;
	}
	union(e) {
		return this.min.min(e.min), this.max.max(e.max), this;
	}
	applyMatrix4(e) {
		return this.isEmpty() || (Ar[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(e), Ar[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(e), Ar[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(e), Ar[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(e), Ar[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(e), Ar[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(e), Ar[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(e), Ar[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(e), this.setFromPoints(Ar)), this;
	}
	translate(e) {
		return this.min.add(e), this.max.add(e), this;
	}
	equals(e) {
		return e.min.equals(this.min) && e.max.equals(this.max);
	}
	toJSON() {
		return {
			min: this.min.toArray(),
			max: this.max.toArray()
		};
	}
	fromJSON(e) {
		return this.min.fromArray(e.min), this.max.fromArray(e.max), this;
	}
}, Ar = [
	/*@__PURE__*/ new J(),
	/*@__PURE__*/ new J(),
	/*@__PURE__*/ new J(),
	/*@__PURE__*/ new J(),
	/*@__PURE__*/ new J(),
	/*@__PURE__*/ new J(),
	/*@__PURE__*/ new J(),
	/*@__PURE__*/ new J()
], jr = /*@__PURE__*/ new J(), Mr = /*@__PURE__*/ new kr(), Nr = /*@__PURE__*/ new J(), Pr = /*@__PURE__*/ new J(), Fr = /*@__PURE__*/ new J(), Ir = /*@__PURE__*/ new J(), Lr = /*@__PURE__*/ new J(), Rr = /*@__PURE__*/ new J(), zr = /*@__PURE__*/ new J(), Br = /*@__PURE__*/ new J(), Vr = /*@__PURE__*/ new J(), Hr = /*@__PURE__*/ new J();
function Ur(e, t, n, r, i) {
	for (let a = 0, o = e.length - 3; a <= o; a += 3) {
		Hr.fromArray(e, a);
		let o = i.x * Math.abs(Hr.x) + i.y * Math.abs(Hr.y) + i.z * Math.abs(Hr.z), s = t.dot(Hr), c = n.dot(Hr), l = r.dot(Hr);
		if (Math.max(-Math.max(s, c, l), Math.min(s, c, l)) > o) return !1;
	}
	return !0;
}
var Wr = /*@__PURE__*/ new J(), Gr = /*@__PURE__*/ new q(), Kr = 0, qr = class extends Nt {
	constructor(e, t, n = !1) {
		if (super(), Array.isArray(e)) throw TypeError("THREE.BufferAttribute: array should be a Typed Array.");
		this.isBufferAttribute = !0, Object.defineProperty(this, "id", { value: Kr++ }), this.name = "", this.array = e, this.itemSize = t, this.count = e === void 0 ? 0 : e.length / t, this.normalized = n, this.usage = bt, this.updateRanges = [], this.gpuType = fe, this.version = 0, this._normalizationScale = e === void 0 ? void 0 : rn(e);
	}
	onUploadCallback() {}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
	setUsage(e) {
		return this.usage = e, this;
	}
	addUpdateRange(e, t) {
		this.updateRanges.push({
			start: e,
			count: t
		});
	}
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	copy(e) {
		return this.name = e.name, this.array = new e.array.constructor(e.array), this.itemSize = e.itemSize, this.count = e.count, this.normalized = e.normalized, this.usage = e.usage, this.gpuType = e.gpuType, this._normalizationScale = e._normalizationScale, this;
	}
	copyAt(e, t, n) {
		e *= this.itemSize, n *= t.itemSize;
		for (let r = 0, i = this.itemSize; r < i; r++) this.array[e + r] = t.array[n + r];
		return this;
	}
	copyArray(e) {
		return this.array.set(e), this;
	}
	applyMatrix3(e) {
		if (this.itemSize === 2) for (let t = 0, n = this.count; t < n; t++) Gr.fromBufferAttribute(this, t), Gr.applyMatrix3(e), this.setXY(t, Gr.x, Gr.y);
		else if (this.itemSize === 3) for (let t = 0, n = this.count; t < n; t++) Wr.fromBufferAttribute(this, t), Wr.applyMatrix3(e), this.setXYZ(t, Wr.x, Wr.y, Wr.z);
		return this;
	}
	applyMatrix4(e) {
		for (let t = 0, n = this.count; t < n; t++) Wr.fromBufferAttribute(this, t), Wr.applyMatrix4(e), this.setXYZ(t, Wr.x, Wr.y, Wr.z);
		return this;
	}
	applyNormalMatrix(e) {
		for (let t = 0, n = this.count; t < n; t++) Wr.fromBufferAttribute(this, t), Wr.applyNormalMatrix(e), this.setXYZ(t, Wr.x, Wr.y, Wr.z);
		return this;
	}
	transformDirection(e) {
		for (let t = 0, n = this.count; t < n; t++) Wr.fromBufferAttribute(this, t), Wr.transformDirection(e), this.setXYZ(t, Wr.x, Wr.y, Wr.z);
		return this;
	}
	set(e, t = 0) {
		return this.array.set(e, t), this;
	}
	getComponent(e, t) {
		let n = this.array[e * this.itemSize + t];
		return this.normalized && (n = this._denormalize(n)), n;
	}
	setComponent(e, t, n) {
		return this.normalized && (n = this._normalize(n)), this.array[e * this.itemSize + t] = n, this;
	}
	getX(e) {
		let t = this.array[e * this.itemSize];
		return this.normalized && (t = this._denormalize(t)), t;
	}
	setX(e, t) {
		return this.normalized && (t = this._normalize(t)), this.array[e * this.itemSize] = t, this;
	}
	getY(e) {
		let t = this.array[e * this.itemSize + 1];
		return this.normalized && (t = this._denormalize(t)), t;
	}
	setY(e, t) {
		return this.normalized && (t = this._normalize(t)), this.array[e * this.itemSize + 1] = t, this;
	}
	getZ(e) {
		let t = this.array[e * this.itemSize + 2];
		return this.normalized && (t = this._denormalize(t)), t;
	}
	setZ(e, t) {
		return this.normalized && (t = this._normalize(t)), this.array[e * this.itemSize + 2] = t, this;
	}
	getW(e) {
		let t = this.array[e * this.itemSize + 3];
		return this.normalized && (t = this._denormalize(t)), t;
	}
	setW(e, t) {
		return this.normalized && (t = this._normalize(t)), this.array[e * this.itemSize + 3] = t, this;
	}
	setXY(e, t, n) {
		return e *= this.itemSize, this.normalized && (t = this._normalize(t), n = this._normalize(n)), this.array[e + 0] = t, this.array[e + 1] = n, this;
	}
	setXYZ(e, t, n, r) {
		return e *= this.itemSize, this.normalized && (t = this._normalize(t), n = this._normalize(n), r = this._normalize(r)), this.array[e + 0] = t, this.array[e + 1] = n, this.array[e + 2] = r, this;
	}
	setXYZW(e, t, n, r, i) {
		return e *= this.itemSize, this.normalized && (t = this._normalize(t), n = this._normalize(n), r = this._normalize(r), i = this._normalize(i)), this.array[e + 0] = t, this.array[e + 1] = n, this.array[e + 2] = r, this.array[e + 3] = i, this;
	}
	onUpload(e) {
		return this.onUploadCallback = e, this;
	}
	clone() {
		return new this.constructor(this.array, this.itemSize).copy(this);
	}
	toJSON() {
		let e = {
			itemSize: this.itemSize,
			type: this.array.constructor.name,
			array: Array.from(this.array),
			normalized: this.normalized
		};
		return e.name = this.name, e.usage = this.usage, e.gpuType = this.gpuType, e;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	_denormalize(e) {
		let t = this._normalizationScale;
		return t === void 0 ? an(e, this.array) : Math.max(e / t, -1);
	}
	_normalize(e) {
		let t = this._normalizationScale;
		return t === void 0 ? on(e, this.array) : Math.round(e * t);
	}
}, Jr = class extends qr {
	constructor(e, t, n) {
		super(new Uint16Array(e), t, n);
	}
}, Yr = class extends qr {
	constructor(e, t, n) {
		super(new Uint32Array(e), t, n);
	}
}, Xr = class extends qr {
	constructor(e, t, n) {
		super(new Float32Array(e), t, n);
	}
}, Zr = /*@__PURE__*/ new kr(), Qr = /*@__PURE__*/ new J(), $r = /*@__PURE__*/ new J(), ei = class {
	constructor(e = new J(), t = -1) {
		this.isSphere = !0, this.center = e, this.radius = t;
	}
	set(e, t) {
		return this.center.copy(e), this.radius = t, this;
	}
	setFromPoints(e, t) {
		let n = this.center;
		t === void 0 ? Zr.setFromPoints(e).getCenter(n) : n.copy(t);
		let r = 0;
		for (let t = 0, i = e.length; t < i; t++) r = Math.max(r, n.distanceToSquared(e[t]));
		return this.radius = Math.sqrt(r), this;
	}
	copy(e) {
		return this.center.copy(e.center), this.radius = e.radius, this;
	}
	isEmpty() {
		return this.radius < 0;
	}
	makeEmpty() {
		return this.center.set(0, 0, 0), this.radius = -1, this;
	}
	containsPoint(e) {
		return e.distanceToSquared(this.center) <= this.radius * this.radius;
	}
	distanceToPoint(e) {
		return e.distanceTo(this.center) - this.radius;
	}
	intersectsSphere(e) {
		let t = this.radius + e.radius;
		return e.center.distanceToSquared(this.center) <= t * t;
	}
	intersectsBox(e) {
		return e.intersectsSphere(this);
	}
	intersectsPlane(e) {
		return Math.abs(e.distanceToPoint(this.center)) <= this.radius;
	}
	clampPoint(e, t) {
		let n = this.center.distanceToSquared(e);
		return t.copy(e), n > this.radius * this.radius && (t.sub(this.center).normalize(), t.multiplyScalar(this.radius).add(this.center)), t;
	}
	getBoundingBox(e) {
		return this.isEmpty() ? (e.makeEmpty(), e) : (e.set(this.center, this.center), e.expandByScalar(this.radius), e);
	}
	applyMatrix4(e) {
		return this.center.applyMatrix4(e), this.radius *= e.getMaxScaleOnAxis(), this;
	}
	translate(e) {
		return this.center.add(e), this;
	}
	expandByPoint(e) {
		if (this.isEmpty()) return this.center.copy(e), this.radius = 0, this;
		Qr.subVectors(e, this.center);
		let t = Qr.lengthSq();
		if (t > this.radius * this.radius) {
			let e = Math.sqrt(t), n = (e - this.radius) * .5;
			this.center.addScaledVector(Qr, n / e), this.radius += n;
		}
		return this;
	}
	union(e) {
		return e.isEmpty() ? this : this.isEmpty() ? (this.copy(e), this) : (this.center.equals(e.center) === !0 ? this.radius = Math.max(this.radius, e.radius) : ($r.subVectors(e.center, this.center).setLength(e.radius), this.expandByPoint(Qr.copy(e.center).add($r)), this.expandByPoint(Qr.copy(e.center).sub($r))), this);
	}
	equals(e) {
		return e.center.equals(this.center) && e.radius === this.radius;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	toJSON() {
		return {
			radius: this.radius,
			center: this.center.toArray()
		};
	}
	fromJSON(e) {
		return this.radius = e.radius, this.center.fromArray(e.center), this;
	}
}, ti = 0, ni = /*@__PURE__*/ new jn(), ri = /*@__PURE__*/ new ir(), ii = /*@__PURE__*/ new J(), ai = /*@__PURE__*/ new kr(), oi = /*@__PURE__*/ new kr(), si = /*@__PURE__*/ new J(), ci = class e extends Nt {
	constructor() {
		super(), this.isBufferGeometry = !0, Object.defineProperty(this, "id", { value: ti++ }), this.uuid = Rt(), this.name = "", this.type = "BufferGeometry", this.index = null, this.indirect = null, this.indirectOffset = 0, this.attributes = {}, this.morphAttributes = {}, this.morphTargetsRelative = !1, this.groups = [], this.boundingBox = null, this.boundingSphere = null, this.drawRange = {
			start: 0,
			count: Infinity
		}, this.userData = {}, this._transformed = !1;
	}
	getIndex() {
		return this.index;
	}
	setIndex(e) {
		return this.index = Array.isArray(e) ? new (Ct(e) ? Yr : Jr)(e, 1) : e, this;
	}
	setIndirect(e, t = 0) {
		return this.indirect = e, this.indirectOffset = t, this;
	}
	getIndirect() {
		return this.indirect;
	}
	getAttribute(e) {
		return this.attributes[e];
	}
	setAttribute(e, t) {
		return this.attributes[e] = t, this;
	}
	deleteAttribute(e) {
		return delete this.attributes[e], this;
	}
	hasAttribute(e) {
		return this.attributes[e] !== void 0;
	}
	addGroup(e, t, n = 0) {
		this.groups.push({
			start: e,
			count: t,
			materialIndex: n
		});
	}
	clearGroups() {
		this.groups = [];
	}
	setDrawRange(e, t) {
		this.drawRange.start = e, this.drawRange.count = t;
	}
	applyMatrix4(e) {
		let t = this.attributes.position;
		t !== void 0 && (t.applyMatrix4(e), t.needsUpdate = !0);
		let n = this.attributes.normal;
		if (n !== void 0) {
			let t = new Y().getNormalMatrix(e);
			n.applyNormalMatrix(t), n.needsUpdate = !0;
		}
		let r = this.attributes.tangent;
		return r !== void 0 && (r.transformDirection(e), r.needsUpdate = !0), this.boundingBox !== null && this.computeBoundingBox(), this.boundingSphere !== null && this.computeBoundingSphere(), this._transformed = !0, this;
	}
	applyQuaternion(e) {
		return ni.makeRotationFromQuaternion(e), this.applyMatrix4(ni), this;
	}
	rotateX(e) {
		return ni.makeRotationX(e), this.applyMatrix4(ni), this;
	}
	rotateY(e) {
		return ni.makeRotationY(e), this.applyMatrix4(ni), this;
	}
	rotateZ(e) {
		return ni.makeRotationZ(e), this.applyMatrix4(ni), this;
	}
	translate(e, t, n) {
		return ni.makeTranslation(e, t, n), this.applyMatrix4(ni), this;
	}
	scale(e, t, n) {
		return ni.makeScale(e, t, n), this.applyMatrix4(ni), this;
	}
	lookAt(e) {
		return ri.lookAt(e), ri.updateMatrix(), this.applyMatrix4(ri.matrix), this;
	}
	center() {
		return this.computeBoundingBox(), this.boundingBox.getCenter(ii).negate(), this.translate(ii.x, ii.y, ii.z), this;
	}
	setFromPoints(e) {
		let t = this.getAttribute("position");
		if (t === void 0) {
			let t = [];
			for (let n = 0, r = e.length; n < r; n++) {
				let r = e[n];
				t.push(r.x, r.y, r.z || 0);
			}
			this.setAttribute("position", new Xr(t, 3));
		} else {
			let n = Math.min(e.length, t.count);
			for (let r = 0; r < n; r++) {
				let n = e[r];
				t.setXYZ(r, n.x, n.y, n.z || 0);
			}
			e.length > t.count && W("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."), t.needsUpdate = !0;
		}
		return this;
	}
	computeBoundingBox() {
		this.boundingBox === null && (this.boundingBox = new kr());
		let e = this.attributes.position, t = this.morphAttributes.position;
		if (e && e.isGLBufferAttribute) G("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this), this.boundingBox.set(new J(-Infinity, -Infinity, -Infinity), new J(Infinity, Infinity, Infinity));
		else {
			if (e !== void 0) {
				if (this.boundingBox.setFromBufferAttribute(e), t) for (let e = 0, n = t.length; e < n; e++) {
					let n = t[e];
					ai.setFromBufferAttribute(n), this.morphTargetsRelative ? (si.addVectors(this.boundingBox.min, ai.min), this.boundingBox.expandByPoint(si), si.addVectors(this.boundingBox.max, ai.max), this.boundingBox.expandByPoint(si)) : (this.boundingBox.expandByPoint(ai.min), this.boundingBox.expandByPoint(ai.max));
				}
			} else this.boundingBox.makeEmpty();
			(isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) && G("BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The \"position\" attribute is likely to have NaN values.", this);
		}
	}
	computeBoundingSphere() {
		this.boundingSphere === null && (this.boundingSphere = new ei());
		let e = this.attributes.position, t = this.morphAttributes.position;
		if (e && e.isGLBufferAttribute) G("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this), this.boundingSphere.set(new J(), Infinity);
		else if (e) {
			let n = this.boundingSphere.center;
			if (ai.setFromBufferAttribute(e), t) for (let e = 0, n = t.length; e < n; e++) {
				let n = t[e];
				oi.setFromBufferAttribute(n), this.morphTargetsRelative ? (si.addVectors(ai.min, oi.min), ai.expandByPoint(si), si.addVectors(ai.max, oi.max), ai.expandByPoint(si)) : (ai.expandByPoint(oi.min), ai.expandByPoint(oi.max));
			}
			ai.getCenter(n);
			let r = 0;
			for (let t = 0, i = e.count; t < i; t++) si.fromBufferAttribute(e, t), r = Math.max(r, n.distanceToSquared(si));
			if (t) for (let i = 0, a = t.length; i < a; i++) {
				let a = t[i], o = this.morphTargetsRelative;
				for (let t = 0, i = a.count; t < i; t++) si.fromBufferAttribute(a, t), o && (ii.fromBufferAttribute(e, t), si.add(ii)), r = Math.max(r, n.distanceToSquared(si));
			}
			this.boundingSphere.radius = Math.sqrt(r), isNaN(this.boundingSphere.radius) && G("BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The \"position\" attribute is likely to have NaN values.", this);
		}
	}
	computeTangents() {
		let e = this.index, t = this.attributes;
		if (e === null || t.position === void 0 || t.normal === void 0 || t.uv === void 0) {
			G("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");
			return;
		}
		let n = t.position, r = t.normal, i = t.uv, a = this.getAttribute("tangent");
		(a === void 0 || a.count !== n.count) && (a = new qr(new Float32Array(4 * n.count), 4), this.setAttribute("tangent", a));
		let o = [], s = [], c = new Uint8Array(n.count);
		for (let e = 0; e < n.count; e++) o[e] = new J(), s[e] = new J();
		let l = new J(), u = new J(), d = new J(), f = new q(), p = new q(), m = new q(), h = new J(), g = new J();
		function _(e, t, r) {
			c[e] = c[t] = c[r] = 1, l.fromBufferAttribute(n, e), u.fromBufferAttribute(n, t), d.fromBufferAttribute(n, r), f.fromBufferAttribute(i, e), p.fromBufferAttribute(i, t), m.fromBufferAttribute(i, r), u.sub(l), d.sub(l), p.sub(f), m.sub(f);
			let a = 1 / (p.x * m.y - m.x * p.y);
			isFinite(a) && (h.copy(u).multiplyScalar(m.y).addScaledVector(d, -p.y).multiplyScalar(a), g.copy(d).multiplyScalar(p.x).addScaledVector(u, -m.x).multiplyScalar(a), o[e].add(h), o[t].add(h), o[r].add(h), s[e].add(g), s[t].add(g), s[r].add(g));
		}
		let v = this.groups;
		v.length === 0 && (v = [{
			start: 0,
			count: e.count
		}]);
		for (let t = 0, n = v.length; t < n; ++t) {
			let n = v[t], r = n.start, i = n.count;
			for (let t = r, n = r + i; t < n; t += 3) _(e.getX(t + 0), e.getX(t + 1), e.getX(t + 2));
		}
		let y = new J(), b = new J(), x = new J(), S = new J();
		function C(e) {
			x.fromBufferAttribute(r, e), S.copy(x);
			let t = o[e];
			y.copy(t), y.sub(x.multiplyScalar(x.dot(t))).normalize(), b.crossVectors(S, t);
			let n = b.dot(s[e]) < 0 ? -1 : 1;
			a.setXYZW(e, y.x, y.y, y.z, n);
		}
		for (let e = 0, t = n.count; e < t; ++e) c[e] && C(e);
		this._transformed = !0;
	}
	computeVertexNormals() {
		let e = this.index, t = this.getAttribute("position");
		if (t !== void 0) {
			let n = this.getAttribute("normal");
			if (n === void 0 || n.count !== t.count) n = new qr(new Float32Array(t.count * 3), 3), this.setAttribute("normal", n);
			else for (let e = 0, t = n.count; e < t; e++) n.setXYZ(e, 0, 0, 0);
			let r = new J(), i = new J(), a = new J(), o = new J(), s = new J(), c = new J(), l = new J(), u = new J();
			if (e) for (let d = 0, f = e.count; d < f; d += 3) {
				let f = e.getX(d + 0), p = e.getX(d + 1), m = e.getX(d + 2);
				r.fromBufferAttribute(t, f), i.fromBufferAttribute(t, p), a.fromBufferAttribute(t, m), l.subVectors(a, i), u.subVectors(r, i), l.cross(u), o.fromBufferAttribute(n, f), s.fromBufferAttribute(n, p), c.fromBufferAttribute(n, m), o.add(l), s.add(l), c.add(l), n.setXYZ(f, o.x, o.y, o.z), n.setXYZ(p, s.x, s.y, s.z), n.setXYZ(m, c.x, c.y, c.z);
			}
			else for (let e = 0, o = t.count; e < o; e += 3) r.fromBufferAttribute(t, e + 0), i.fromBufferAttribute(t, e + 1), a.fromBufferAttribute(t, e + 2), l.subVectors(a, i), u.subVectors(r, i), l.cross(u), n.setXYZ(e + 0, l.x, l.y, l.z), n.setXYZ(e + 1, l.x, l.y, l.z), n.setXYZ(e + 2, l.x, l.y, l.z);
			this.normalizeNormals(), n.needsUpdate = !0;
		}
	}
	normalizeNormals() {
		let e = this.attributes.normal;
		for (let t = 0, n = e.count; t < n; t++) si.fromBufferAttribute(e, t), si.normalize(), e.setXYZ(t, si.x, si.y, si.z);
	}
	toNonIndexed() {
		function t(e, t) {
			let n = e.array, r = e.itemSize, i = e.normalized, a = new n.constructor(t.length * r), o = 0, s = 0;
			for (let i = 0, c = t.length; i < c; i++) {
				o = e.isInterleavedBufferAttribute ? t[i] * e.data.stride + e.offset : t[i] * r;
				for (let e = 0; e < r; e++) a[s++] = n[o++];
			}
			return new qr(a, r, i);
		}
		if (this.index === null) return W("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."), this;
		let n = new e(), r = this.index.array, i = this.attributes;
		for (let e in i) {
			let a = i[e], o = t(a, r);
			n.setAttribute(e, o);
		}
		let a = this.morphAttributes;
		for (let e in a) {
			let i = [], o = a[e];
			for (let e = 0, n = o.length; e < n; e++) {
				let n = o[e], a = t(n, r);
				i.push(a);
			}
			n.morphAttributes[e] = i;
		}
		n.morphTargetsRelative = this.morphTargetsRelative;
		let o = this.groups;
		for (let e = 0, t = o.length; e < t; e++) {
			let t = o[e];
			n.addGroup(t.start, t.count, t.materialIndex);
		}
		return n;
	}
	toJSON() {
		let e = { metadata: {
			version: 4.7,
			type: "BufferGeometry",
			generator: "BufferGeometry.toJSON"
		} };
		if (e.uuid = this.uuid, e.type = this.parameters !== void 0 && this._transformed === !0 ? "BufferGeometry" : this.type, e.name = this.name, Object.keys(this.userData).length > 0 && (e.userData = this.userData), this.parameters !== void 0 && this._transformed !== !0) {
			let t = this.parameters;
			for (let n in t) t[n] !== void 0 && (e[n] = t[n]);
			return e;
		}
		e.data = { attributes: {} };
		let t = this.index;
		t !== null && (e.data.index = {
			type: t.array.constructor.name,
			array: Array.prototype.slice.call(t.array)
		});
		let n = this.attributes;
		for (let t in n) {
			let r = n[t];
			e.data.attributes[t] = r.toJSON(e.data);
		}
		let r = {}, i = !1;
		for (let t in this.morphAttributes) {
			let n = this.morphAttributes[t], a = [];
			for (let t = 0, r = n.length; t < r; t++) {
				let r = n[t];
				a.push(r.toJSON(e.data));
			}
			a.length > 0 && (r[t] = a, i = !0);
		}
		i && (e.data.morphAttributes = r, e.data.morphTargetsRelative = this.morphTargetsRelative);
		let a = this.groups;
		a.length > 0 && (e.data.groups = JSON.parse(JSON.stringify(a)));
		let o = this.boundingSphere;
		return o !== null && (e.data.boundingSphere = o.toJSON()), e;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		this.index = null, this.attributes = {}, this.morphAttributes = {}, this.groups = [], this.boundingBox = null, this.boundingSphere = null;
		let t = {};
		this.name = e.name;
		let n = e.index;
		n !== null && this.setIndex(n.clone());
		let r = e.attributes;
		for (let e in r) {
			let n = r[e];
			this.setAttribute(e, n.clone(t));
		}
		let i = e.morphAttributes;
		for (let e in i) {
			let n = [], r = i[e];
			for (let e = 0, i = r.length; e < i; e++) n.push(r[e].clone(t));
			this.morphAttributes[e] = n;
		}
		this.morphTargetsRelative = e.morphTargetsRelative;
		let a = e.groups;
		for (let e = 0, t = a.length; e < t; e++) {
			let t = a[e];
			this.addGroup(t.start, t.count, t.materialIndex);
		}
		let o = e.boundingBox;
		o !== null && (this.boundingBox = o.clone());
		let s = e.boundingSphere;
		return s !== null && (this.boundingSphere = s.clone()), this.drawRange.start = e.drawRange.start, this.drawRange.count = e.drawRange.count, this.userData = e.userData, this._transformed = e._transformed, this;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
}, li = /*@__PURE__*/ new J(), ui = /*@__PURE__*/ new J(), di = /*@__PURE__*/ new Y(), fi = class {
	constructor(e = new J(1, 0, 0), t = 0) {
		this.isPlane = !0, this.normal = e, this.constant = t;
	}
	set(e, t) {
		return this.normal.copy(e), this.constant = t, this;
	}
	setComponents(e, t, n, r) {
		return this.normal.set(e, t, n), this.constant = r, this;
	}
	setFromNormalAndCoplanarPoint(e, t) {
		return this.normal.copy(e), this.constant = -t.dot(this.normal), this;
	}
	setFromCoplanarPoints(e, t, n) {
		let r = li.subVectors(n, t).cross(ui.subVectors(e, t)).normalize();
		return this.setFromNormalAndCoplanarPoint(r, e), this;
	}
	copy(e) {
		return this.normal.copy(e.normal), this.constant = e.constant, this;
	}
	normalize() {
		let e = 1 / this.normal.length();
		return this.normal.multiplyScalar(e), this.constant *= e, this;
	}
	negate() {
		return this.constant *= -1, this.normal.negate(), this;
	}
	distanceToPoint(e) {
		return this.normal.dot(e) + this.constant;
	}
	distanceToSphere(e) {
		return this.distanceToPoint(e.center) - e.radius;
	}
	projectPoint(e, t) {
		return t.copy(e).addScaledVector(this.normal, -this.distanceToPoint(e));
	}
	intersectLine(e, t, n = !0) {
		let r = e.delta(li), i = this.normal.dot(r);
		if (i === 0) return this.distanceToPoint(e.start) === 0 ? t.copy(e.start) : null;
		let a = -(e.start.dot(this.normal) + this.constant) / i;
		return n === !0 && (a < 0 || a > 1) ? null : t.copy(e.start).addScaledVector(r, a);
	}
	intersectsLine(e) {
		let t = this.distanceToPoint(e.start), n = this.distanceToPoint(e.end);
		return t < 0 && n > 0 || n < 0 && t > 0;
	}
	intersectsBox(e) {
		return e.intersectsPlane(this);
	}
	intersectsSphere(e) {
		return e.intersectsPlane(this);
	}
	coplanarPoint(e) {
		return e.copy(this.normal).multiplyScalar(-this.constant);
	}
	applyMatrix4(e, t) {
		let n = t || di.getNormalMatrix(e), r = this.coplanarPoint(li).applyMatrix4(e), i = this.normal.applyMatrix3(n).normalize();
		return this.constant = -r.dot(i), this;
	}
	translate(e) {
		return this.constant -= e.dot(this.normal), this;
	}
	equals(e) {
		return e.normal.equals(this.normal) && e.constant === this.constant;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	toJSON() {
		return {
			normal: this.normal.toArray(),
			constant: this.constant
		};
	}
	fromJSON(e) {
		return this.normal.fromArray(e.normal), this.constant = e.constant, this;
	}
}, pi = 0, mi = class extends Nt {
	constructor() {
		super(), this.isMaterial = !0, Object.defineProperty(this, "id", { value: pi++ }), this.uuid = Rt(), this.name = "", this.type = "Material", this.blending = 1, this.side = 0, this.vertexColors = !1, this.opacity = 1, this.transparent = !1, this.alphaHash = !1, this.blendSrc = 204, this.blendDst = 205, this.blendEquation = 100, this.blendSrcAlpha = null, this.blendDstAlpha = null, this.blendEquationAlpha = null, this.blendColor = new fr(0, 0, 0), this.blendAlpha = 0, this.depthFunc = 3, this.depthTest = !0, this.depthWrite = !0, this.stencilWriteMask = 255, this.stencilFunc = 519, this.stencilRef = 0, this.stencilFuncMask = 255, this.stencilFail = yt, this.stencilZFail = yt, this.stencilZPass = yt, this.stencilWrite = !1, this.clippingPlanes = null, this.clipIntersection = !1, this.clipShadows = !1, this.shadowSide = null, this.colorWrite = !0, this.precision = null, this.polygonOffset = !1, this.polygonOffsetFactor = 0, this.polygonOffsetUnits = 0, this.dithering = !1, this.alphaToCoverage = !1, this.premultipliedAlpha = !1, this.forceSinglePass = !1, this.allowOverride = !0, this.visible = !0, this.toneMapped = !0, this.userData = {}, this.version = 0, this._alphaTest = 0;
	}
	get alphaTest() {
		return this._alphaTest;
	}
	set alphaTest(e) {
		this._alphaTest > 0 != e > 0 && this.version++, this._alphaTest = e;
	}
	onBeforeRender() {}
	onBeforeCompile() {}
	customProgramCacheKey() {
		return this.onBeforeCompile.toString();
	}
	setValues(e) {
		if (e !== void 0) for (let t in e) {
			let n = e[t];
			if (n === void 0) {
				W(`Material: parameter '${t}' has value of undefined.`);
				continue;
			}
			let r = this[t];
			r === void 0 ? W(`Material: '${t}' is not a property of THREE.${this.type}.`) : r && r.isColor ? r.set(n) : r && r.isVector2 && n && n.isVector2 || r && r.isEuler && n && n.isEuler || r && r.isVector3 && n && n.isVector3 ? r.copy(n) : this[t] = n;
		}
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string";
		t && (e = {
			textures: {},
			images: {}
		});
		let n = { metadata: {
			version: 4.7,
			type: "Material",
			generator: "Material.toJSON"
		} };
		n.uuid = this.uuid, n.type = this.type, n.blending = this.blending, n.side = this.side, n.shadowSide = this.shadowSide, n.vertexColors = this.vertexColors, n.opacity = this.opacity, n.transparent = this.transparent, n.blendSrc = this.blendSrc, n.blendDst = this.blendDst, n.blendEquation = this.blendEquation, n.blendSrcAlpha = this.blendSrcAlpha, n.blendDstAlpha = this.blendDstAlpha, n.blendEquationAlpha = this.blendEquationAlpha, n.blendColor = this.blendColor.getHex(), n.blendAlpha = this.blendAlpha, n.depthFunc = this.depthFunc, n.depthTest = this.depthTest, n.depthWrite = this.depthWrite, n.colorWrite = this.colorWrite, n.clipIntersection = this.clipIntersection, n.clipShadows = this.clipShadows, n.stencilWriteMask = this.stencilWriteMask, n.stencilFunc = this.stencilFunc, n.stencilRef = this.stencilRef, n.stencilFuncMask = this.stencilFuncMask, n.stencilFail = this.stencilFail, n.stencilZFail = this.stencilZFail, n.stencilZPass = this.stencilZPass, n.stencilWrite = this.stencilWrite, n.polygonOffset = this.polygonOffset, n.polygonOffsetFactor = this.polygonOffsetFactor, n.polygonOffsetUnits = this.polygonOffsetUnits, n.dithering = this.dithering, n.alphaTest = this.alphaTest, n.alphaHash = this.alphaHash, n.alphaToCoverage = this.alphaToCoverage, n.premultipliedAlpha = this.premultipliedAlpha, n.forceSinglePass = this.forceSinglePass, n.allowOverride = this.allowOverride, n.visible = this.visible, n.toneMapped = this.toneMapped, n.name = this.name, this.color && this.color.isColor && (n.color = this.color.getHex()), this.roughness !== void 0 && (n.roughness = this.roughness), this.metalness !== void 0 && (n.metalness = this.metalness), this.sheen !== void 0 && (n.sheen = this.sheen), this.sheenColor && this.sheenColor.isColor && (n.sheenColor = this.sheenColor.getHex()), this.sheenRoughness !== void 0 && (n.sheenRoughness = this.sheenRoughness), this.emissive && this.emissive.isColor && (n.emissive = this.emissive.getHex()), this.emissiveIntensity !== void 0 && (n.emissiveIntensity = this.emissiveIntensity), this.specular && this.specular.isColor && (n.specular = this.specular.getHex()), this.specularIntensity !== void 0 && (n.specularIntensity = this.specularIntensity), this.specularColor && this.specularColor.isColor && (n.specularColor = this.specularColor.getHex()), this.shininess !== void 0 && (n.shininess = this.shininess), this.clearcoat !== void 0 && (n.clearcoat = this.clearcoat), this.clearcoatRoughness !== void 0 && (n.clearcoatRoughness = this.clearcoatRoughness), this.diffuseRoughness !== void 0 && (n.diffuseRoughness = this.diffuseRoughness), this.diffuseRoughnessMap && this.diffuseRoughnessMap.isTexture && (n.diffuseRoughnessMap = this.diffuseRoughnessMap.toJSON(e).uuid), this.clearcoatMap && this.clearcoatMap.isTexture && (n.clearcoatMap = this.clearcoatMap.toJSON(e).uuid), this.clearcoatRoughnessMap && this.clearcoatRoughnessMap.isTexture && (n.clearcoatRoughnessMap = this.clearcoatRoughnessMap.toJSON(e).uuid), this.clearcoatNormalMap && this.clearcoatNormalMap.isTexture && (n.clearcoatNormalMap = this.clearcoatNormalMap.toJSON(e).uuid, n.clearcoatNormalScale = this.clearcoatNormalScale.toArray()), this.sheenColorMap && this.sheenColorMap.isTexture && (n.sheenColorMap = this.sheenColorMap.toJSON(e).uuid), this.sheenRoughnessMap && this.sheenRoughnessMap.isTexture && (n.sheenRoughnessMap = this.sheenRoughnessMap.toJSON(e).uuid), this.dispersion !== void 0 && (n.dispersion = this.dispersion), this.retroreflectivity !== void 0 && (n.retroreflectivity = this.retroreflectivity), this.iridescence !== void 0 && (n.iridescence = this.iridescence), this.iridescenceIOR !== void 0 && (n.iridescenceIOR = this.iridescenceIOR), this.iridescenceThicknessMinimum !== void 0 && (n.iridescenceThicknessMinimum = this.iridescenceThicknessMinimum), this.iridescenceThicknessMaximum !== void 0 && (n.iridescenceThicknessMaximum = this.iridescenceThicknessMaximum), this.iridescenceMap && this.iridescenceMap.isTexture && (n.iridescenceMap = this.iridescenceMap.toJSON(e).uuid), this.iridescenceThicknessMap && this.iridescenceThicknessMap.isTexture && (n.iridescenceThicknessMap = this.iridescenceThicknessMap.toJSON(e).uuid), this.anisotropy !== void 0 && (n.anisotropy = this.anisotropy), this.anisotropyRotation !== void 0 && (n.anisotropyRotation = this.anisotropyRotation), this.anisotropyMap && this.anisotropyMap.isTexture && (n.anisotropyMap = this.anisotropyMap.toJSON(e).uuid), this.map && this.map.isTexture && (n.map = this.map.toJSON(e).uuid), this.matcap && this.matcap.isTexture && (n.matcap = this.matcap.toJSON(e).uuid), this.alphaMap && this.alphaMap.isTexture && (n.alphaMap = this.alphaMap.toJSON(e).uuid), this.lightMap && this.lightMap.isTexture && (n.lightMap = this.lightMap.toJSON(e).uuid, n.lightMapIntensity = this.lightMapIntensity), this.aoMap && this.aoMap.isTexture && (n.aoMap = this.aoMap.toJSON(e).uuid, n.aoMapIntensity = this.aoMapIntensity), this.bumpMap && this.bumpMap.isTexture && (n.bumpMap = this.bumpMap.toJSON(e).uuid, n.bumpScale = this.bumpScale), this.normalMap && this.normalMap.isTexture && (n.normalMap = this.normalMap.toJSON(e).uuid, n.normalMapType = this.normalMapType, n.normalScale = this.normalScale.toArray()), this.displacementMap && this.displacementMap.isTexture && (n.displacementMap = this.displacementMap.toJSON(e).uuid, n.displacementScale = this.displacementScale, n.displacementBias = this.displacementBias), this.roughnessMap && this.roughnessMap.isTexture && (n.roughnessMap = this.roughnessMap.toJSON(e).uuid), this.metalnessMap && this.metalnessMap.isTexture && (n.metalnessMap = this.metalnessMap.toJSON(e).uuid), this.emissiveMap && this.emissiveMap.isTexture && (n.emissiveMap = this.emissiveMap.toJSON(e).uuid), this.specularMap && this.specularMap.isTexture && (n.specularMap = this.specularMap.toJSON(e).uuid), this.specularIntensityMap && this.specularIntensityMap.isTexture && (n.specularIntensityMap = this.specularIntensityMap.toJSON(e).uuid), this.specularColorMap && this.specularColorMap.isTexture && (n.specularColorMap = this.specularColorMap.toJSON(e).uuid), this.envMap && this.envMap.isTexture && (n.envMap = this.envMap.toJSON(e).uuid, this.combine !== void 0 && (n.combine = this.combine)), this.envMapRotation !== void 0 && (n.envMapRotation = this.envMapRotation.toArray()), this.envMapIntensity !== void 0 && (n.envMapIntensity = this.envMapIntensity), this.reflectivity !== void 0 && (n.reflectivity = this.reflectivity), this.refractionRatio !== void 0 && (n.refractionRatio = this.refractionRatio), this.gradientMap && this.gradientMap.isTexture && (n.gradientMap = this.gradientMap.toJSON(e).uuid), this.transmission !== void 0 && (n.transmission = this.transmission), this.transmissionMap && this.transmissionMap.isTexture && (n.transmissionMap = this.transmissionMap.toJSON(e).uuid), this.thickness !== void 0 && (n.thickness = this.thickness), this.thicknessMap && this.thicknessMap.isTexture && (n.thicknessMap = this.thicknessMap.toJSON(e).uuid), this.attenuationDistance !== void 0 && (n.attenuationDistance = this.attenuationDistance), this.attenuationColor !== void 0 && (n.attenuationColor = this.attenuationColor.getHex()), this.size !== void 0 && (n.size = this.size), this.sizeAttenuation !== void 0 && (n.sizeAttenuation = this.sizeAttenuation), Array.isArray(this.clippingPlanes) && this.clippingPlanes.length > 0 && (n.clippingPlanes = this.clippingPlanes.map((e) => e.toJSON())), this.rotation !== void 0 && (n.rotation = this.rotation), this.depthPacking !== void 0 && (n.depthPacking = this.depthPacking), this.linewidth !== void 0 && (n.linewidth = this.linewidth), this.linecap !== void 0 && (n.linecap = this.linecap), this.linejoin !== void 0 && (n.linejoin = this.linejoin), this.dashSize !== void 0 && (n.dashSize = this.dashSize), this.gapSize !== void 0 && (n.gapSize = this.gapSize), this.scale !== void 0 && (n.scale = this.scale), this.wireframe !== void 0 && (n.wireframe = this.wireframe), this.wireframeLinewidth !== void 0 && (n.wireframeLinewidth = this.wireframeLinewidth), this.wireframeLinecap !== void 0 && (n.wireframeLinecap = this.wireframeLinecap), this.wireframeLinejoin !== void 0 && (n.wireframeLinejoin = this.wireframeLinejoin), this.flatShading !== void 0 && (n.flatShading = this.flatShading), this.fog !== void 0 && (n.fog = this.fog), Object.keys(this.userData).length > 0 && (n.userData = this.userData);
		function r(e) {
			let t = [];
			for (let n in e) {
				let r = e[n];
				delete r.metadata, t.push(r);
			}
			return t;
		}
		if (t) {
			let t = r(e.textures), i = r(e.images);
			t.length > 0 && (n.textures = t), i.length > 0 && (n.images = i);
		}
		return n;
	}
	fromJSON(e, t) {
		if (e.uuid !== void 0 && (this.uuid = e.uuid), e.name !== void 0 && (this.name = e.name), e.color !== void 0 && this.color !== void 0 && this.color.setHex(e.color), e.roughness !== void 0 && (this.roughness = e.roughness), e.metalness !== void 0 && (this.metalness = e.metalness), e.sheen !== void 0 && (this.sheen = e.sheen), e.sheenColor !== void 0 && (this.sheenColor = new fr().setHex(e.sheenColor)), e.sheenRoughness !== void 0 && (this.sheenRoughness = e.sheenRoughness), e.emissive !== void 0 && this.emissive !== void 0 && this.emissive.setHex(e.emissive), e.specular !== void 0 && this.specular !== void 0 && this.specular.setHex(e.specular), e.specularIntensity !== void 0 && (this.specularIntensity = e.specularIntensity), e.specularColor !== void 0 && this.specularColor !== void 0 && this.specularColor.setHex(e.specularColor), e.shininess !== void 0 && (this.shininess = e.shininess), e.clearcoat !== void 0 && (this.clearcoat = e.clearcoat), e.clearcoatRoughness !== void 0 && (this.clearcoatRoughness = e.clearcoatRoughness), e.diffuseRoughness !== void 0 && (this.diffuseRoughness = e.diffuseRoughness), e.dispersion !== void 0 && (this.dispersion = e.dispersion), e.retroreflectivity !== void 0 && (this.retroreflectivity = e.retroreflectivity), e.iridescence !== void 0 && (this.iridescence = e.iridescence), e.iridescenceIOR !== void 0 && (this.iridescenceIOR = e.iridescenceIOR), e.iridescenceThicknessMinimum !== void 0 && (this.iridescenceThicknessMinimum = e.iridescenceThicknessMinimum), e.iridescenceThicknessMaximum !== void 0 && (this.iridescenceThicknessMaximum = e.iridescenceThicknessMaximum), e.iridescenceThicknessRange !== void 0 && (this.iridescenceThicknessMinimum = e.iridescenceThicknessRange[0], this.iridescenceThicknessMaximum = e.iridescenceThicknessRange[1]), e.transmission !== void 0 && (this.transmission = e.transmission), e.thickness !== void 0 && (this.thickness = e.thickness), e.attenuationDistance !== void 0 && (this.attenuationDistance = e.attenuationDistance), e.attenuationColor !== void 0 && this.attenuationColor !== void 0 && this.attenuationColor.setHex(e.attenuationColor), e.anisotropy !== void 0 && (this.anisotropy = e.anisotropy), e.anisotropyRotation !== void 0 && (this.anisotropyRotation = e.anisotropyRotation), e.fog !== void 0 && (this.fog = e.fog), e.flatShading !== void 0 && (this.flatShading = e.flatShading), e.blending !== void 0 && (this.blending = e.blending), e.combine !== void 0 && (this.combine = e.combine), e.side !== void 0 && (this.side = e.side), e.shadowSide !== void 0 && (this.shadowSide = e.shadowSide), e.opacity !== void 0 && (this.opacity = e.opacity), e.transparent !== void 0 && (this.transparent = e.transparent), e.alphaTest !== void 0 && (this.alphaTest = e.alphaTest), e.alphaHash !== void 0 && (this.alphaHash = e.alphaHash), e.depthFunc !== void 0 && (this.depthFunc = e.depthFunc), e.depthTest !== void 0 && (this.depthTest = e.depthTest), e.depthWrite !== void 0 && (this.depthWrite = e.depthWrite), e.colorWrite !== void 0 && (this.colorWrite = e.colorWrite), e.clippingPlanes !== void 0 && (this.clippingPlanes = e.clippingPlanes.map((e) => new fi().fromJSON(e))), e.clipIntersection !== void 0 && (this.clipIntersection = e.clipIntersection), e.clipShadows !== void 0 && (this.clipShadows = e.clipShadows), e.depthPacking !== void 0 && (this.depthPacking = e.depthPacking), e.blendSrc !== void 0 && (this.blendSrc = e.blendSrc), e.blendDst !== void 0 && (this.blendDst = e.blendDst), e.blendEquation !== void 0 && (this.blendEquation = e.blendEquation), e.blendSrcAlpha !== void 0 && (this.blendSrcAlpha = e.blendSrcAlpha), e.blendDstAlpha !== void 0 && (this.blendDstAlpha = e.blendDstAlpha), e.blendEquationAlpha !== void 0 && (this.blendEquationAlpha = e.blendEquationAlpha), e.blendColor !== void 0 && this.blendColor !== void 0 && this.blendColor.setHex(e.blendColor), e.blendAlpha !== void 0 && (this.blendAlpha = e.blendAlpha), e.stencilWriteMask !== void 0 && (this.stencilWriteMask = e.stencilWriteMask), e.stencilFunc !== void 0 && (this.stencilFunc = e.stencilFunc), e.stencilRef !== void 0 && (this.stencilRef = e.stencilRef), e.stencilFuncMask !== void 0 && (this.stencilFuncMask = e.stencilFuncMask), e.stencilFail !== void 0 && (this.stencilFail = e.stencilFail), e.stencilZFail !== void 0 && (this.stencilZFail = e.stencilZFail), e.stencilZPass !== void 0 && (this.stencilZPass = e.stencilZPass), e.stencilWrite !== void 0 && (this.stencilWrite = e.stencilWrite), e.wireframe !== void 0 && (this.wireframe = e.wireframe), e.wireframeLinewidth !== void 0 && (this.wireframeLinewidth = e.wireframeLinewidth), e.wireframeLinecap !== void 0 && (this.wireframeLinecap = e.wireframeLinecap), e.wireframeLinejoin !== void 0 && (this.wireframeLinejoin = e.wireframeLinejoin), e.rotation !== void 0 && (this.rotation = e.rotation), e.linewidth !== void 0 && (this.linewidth = e.linewidth), e.linecap !== void 0 && (this.linecap = e.linecap), e.linejoin !== void 0 && (this.linejoin = e.linejoin), e.dashSize !== void 0 && (this.dashSize = e.dashSize), e.gapSize !== void 0 && (this.gapSize = e.gapSize), e.scale !== void 0 && (this.scale = e.scale), e.polygonOffset !== void 0 && (this.polygonOffset = e.polygonOffset), e.polygonOffsetFactor !== void 0 && (this.polygonOffsetFactor = e.polygonOffsetFactor), e.polygonOffsetUnits !== void 0 && (this.polygonOffsetUnits = e.polygonOffsetUnits), e.dithering !== void 0 && (this.dithering = e.dithering), e.alphaToCoverage !== void 0 && (this.alphaToCoverage = e.alphaToCoverage), e.premultipliedAlpha !== void 0 && (this.premultipliedAlpha = e.premultipliedAlpha), e.forceSinglePass !== void 0 && (this.forceSinglePass = e.forceSinglePass), e.allowOverride !== void 0 && (this.allowOverride = e.allowOverride), e.visible !== void 0 && (this.visible = e.visible), e.toneMapped !== void 0 && (this.toneMapped = e.toneMapped), e.userData !== void 0 && (this.userData = e.userData), e.vertexColors !== void 0 && (this.vertexColors = typeof e.vertexColors == "number" ? e.vertexColors > 0 : e.vertexColors), e.size !== void 0 && (this.size = e.size), e.sizeAttenuation !== void 0 && (this.sizeAttenuation = e.sizeAttenuation), e.map !== void 0 && (this.map = t[e.map] || null), e.matcap !== void 0 && (this.matcap = t[e.matcap] || null), e.alphaMap !== void 0 && (this.alphaMap = t[e.alphaMap] || null), e.bumpMap !== void 0 && (this.bumpMap = t[e.bumpMap] || null), e.bumpScale !== void 0 && (this.bumpScale = e.bumpScale), e.normalMap !== void 0 && (this.normalMap = t[e.normalMap] || null), e.normalMapType !== void 0 && (this.normalMapType = e.normalMapType), e.normalScale !== void 0) {
			let t = e.normalScale;
			Array.isArray(t) === !1 && (t = [t, t]), this.normalScale = new q().fromArray(t);
		}
		return e.displacementMap !== void 0 && (this.displacementMap = t[e.displacementMap] || null), e.displacementScale !== void 0 && (this.displacementScale = e.displacementScale), e.displacementBias !== void 0 && (this.displacementBias = e.displacementBias), e.roughnessMap !== void 0 && (this.roughnessMap = t[e.roughnessMap] || null), e.metalnessMap !== void 0 && (this.metalnessMap = t[e.metalnessMap] || null), e.emissiveMap !== void 0 && (this.emissiveMap = t[e.emissiveMap] || null), e.emissiveIntensity !== void 0 && (this.emissiveIntensity = e.emissiveIntensity), e.specularMap !== void 0 && (this.specularMap = t[e.specularMap] || null), e.specularIntensityMap !== void 0 && (this.specularIntensityMap = t[e.specularIntensityMap] || null), e.specularColorMap !== void 0 && (this.specularColorMap = t[e.specularColorMap] || null), e.envMap !== void 0 && (this.envMap = t[e.envMap] || null), e.envMapRotation !== void 0 && this.envMapRotation.fromArray(e.envMapRotation), e.envMapIntensity !== void 0 && (this.envMapIntensity = e.envMapIntensity), e.reflectivity !== void 0 && (this.reflectivity = e.reflectivity), e.refractionRatio !== void 0 && (this.refractionRatio = e.refractionRatio), e.lightMap !== void 0 && (this.lightMap = t[e.lightMap] || null), e.lightMapIntensity !== void 0 && (this.lightMapIntensity = e.lightMapIntensity), e.aoMap !== void 0 && (this.aoMap = t[e.aoMap] || null), e.aoMapIntensity !== void 0 && (this.aoMapIntensity = e.aoMapIntensity), e.gradientMap !== void 0 && (this.gradientMap = t[e.gradientMap] || null), e.clearcoatMap !== void 0 && (this.clearcoatMap = t[e.clearcoatMap] || null), e.clearcoatRoughnessMap !== void 0 && (this.clearcoatRoughnessMap = t[e.clearcoatRoughnessMap] || null), e.clearcoatNormalMap !== void 0 && (this.clearcoatNormalMap = t[e.clearcoatNormalMap] || null), e.clearcoatNormalScale !== void 0 && (this.clearcoatNormalScale = new q().fromArray(e.clearcoatNormalScale)), e.diffuseRoughnessMap !== void 0 && (this.diffuseRoughnessMap = t[e.diffuseRoughnessMap] || null), e.iridescenceMap !== void 0 && (this.iridescenceMap = t[e.iridescenceMap] || null), e.iridescenceThicknessMap !== void 0 && (this.iridescenceThicknessMap = t[e.iridescenceThicknessMap] || null), e.transmissionMap !== void 0 && (this.transmissionMap = t[e.transmissionMap] || null), e.thicknessMap !== void 0 && (this.thicknessMap = t[e.thicknessMap] || null), e.anisotropyMap !== void 0 && (this.anisotropyMap = t[e.anisotropyMap] || null), e.sheenColorMap !== void 0 && (this.sheenColorMap = t[e.sheenColorMap] || null), e.sheenRoughnessMap !== void 0 && (this.sheenRoughnessMap = t[e.sheenRoughnessMap] || null), this;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		this.name = e.name, this.blending = e.blending, this.side = e.side, this.vertexColors = e.vertexColors, this.opacity = e.opacity, this.transparent = e.transparent, this.blendSrc = e.blendSrc, this.blendDst = e.blendDst, this.blendEquation = e.blendEquation, this.blendSrcAlpha = e.blendSrcAlpha, this.blendDstAlpha = e.blendDstAlpha, this.blendEquationAlpha = e.blendEquationAlpha, this.blendColor.copy(e.blendColor), this.blendAlpha = e.blendAlpha, this.depthFunc = e.depthFunc, this.depthTest = e.depthTest, this.depthWrite = e.depthWrite, this.stencilWriteMask = e.stencilWriteMask, this.stencilFunc = e.stencilFunc, this.stencilRef = e.stencilRef, this.stencilFuncMask = e.stencilFuncMask, this.stencilFail = e.stencilFail, this.stencilZFail = e.stencilZFail, this.stencilZPass = e.stencilZPass, this.stencilWrite = e.stencilWrite;
		let t = e.clippingPlanes, n = null;
		if (t !== null) {
			let e = t.length;
			n = Array(e);
			for (let r = 0; r !== e; ++r) n[r] = t[r].clone();
		}
		return this.clippingPlanes = n, this.clipIntersection = e.clipIntersection, this.clipShadows = e.clipShadows, this.shadowSide = e.shadowSide, this.colorWrite = e.colorWrite, this.precision = e.precision, this.polygonOffset = e.polygonOffset, this.polygonOffsetFactor = e.polygonOffsetFactor, this.polygonOffsetUnits = e.polygonOffsetUnits, this.dithering = e.dithering, this.alphaTest = e.alphaTest, this.alphaHash = e.alphaHash, this.alphaToCoverage = e.alphaToCoverage, this.premultipliedAlpha = e.premultipliedAlpha, this.forceSinglePass = e.forceSinglePass, this.allowOverride = e.allowOverride, this.visible = e.visible, this.toneMapped = e.toneMapped, this.userData = JSON.parse(JSON.stringify(e.userData)), this;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
}, hi = /*@__PURE__*/ new J(), gi = /*@__PURE__*/ new J(), _i = /*@__PURE__*/ new J(), vi = /*@__PURE__*/ new J(), yi = class {
	constructor(e = new J(), t = new J(0, 0, -1)) {
		this.origin = e, this.direction = t;
	}
	set(e, t) {
		return this.origin.copy(e), this.direction.copy(t), this;
	}
	copy(e) {
		return this.origin.copy(e.origin), this.direction.copy(e.direction), this;
	}
	at(e, t) {
		return t.copy(this.origin).addScaledVector(this.direction, e);
	}
	lookAt(e) {
		return this.direction.copy(e).sub(this.origin).normalize(), this;
	}
	recast(e) {
		return this.origin.copy(this.at(e, hi)), this;
	}
	closestPointToPoint(e, t) {
		t.subVectors(e, this.origin);
		let n = t.dot(this.direction);
		return n < 0 ? t.copy(this.origin) : t.copy(this.origin).addScaledVector(this.direction, n);
	}
	distanceToPoint(e) {
		return Math.sqrt(this.distanceSqToPoint(e));
	}
	distanceSqToPoint(e) {
		let t = hi.subVectors(e, this.origin).dot(this.direction);
		return t < 0 ? this.origin.distanceToSquared(e) : (hi.copy(this.origin).addScaledVector(this.direction, t), hi.distanceToSquared(e));
	}
	distanceSqToSegment(e, t, n, r) {
		gi.copy(e).add(t).multiplyScalar(.5), _i.copy(t).sub(e).normalize(), vi.copy(this.origin).sub(gi);
		let i = e.distanceTo(t) * .5, a = -this.direction.dot(_i), o = vi.dot(this.direction), s = -vi.dot(_i), c = vi.lengthSq(), l = Math.abs(1 - a * a), u, d, f, p;
		if (l > 0) {
			if (u = a * s - o, d = a * o - s, p = i * l, u >= 0) {
				if (d >= -p) {
					if (d <= p) {
						let e = 1 / l;
						u *= e, d *= e, f = u * (u + a * d + 2 * o) + d * (a * u + d + 2 * s) + c;
					} else d = i, u = Math.max(0, -(a * d + o)), f = -u * u + d * (d + 2 * s) + c;
				} else d = -i, u = Math.max(0, -(a * d + o)), f = -u * u + d * (d + 2 * s) + c;
			} else d <= -p ? (u = Math.max(0, -(-a * i + o)), d = u > 0 ? -i : Math.min(Math.max(-i, -s), i), f = -u * u + d * (d + 2 * s) + c) : d <= p ? (u = 0, d = Math.min(Math.max(-i, -s), i), f = d * (d + 2 * s) + c) : (u = Math.max(0, -(a * i + o)), d = u > 0 ? i : Math.min(Math.max(-i, -s), i), f = -u * u + d * (d + 2 * s) + c);
		} else d = a > 0 ? -i : i, u = Math.max(0, -(a * d + o)), f = -u * u + d * (d + 2 * s) + c;
		return n && n.copy(this.origin).addScaledVector(this.direction, u), r && r.copy(gi).addScaledVector(_i, d), f;
	}
	intersectSphere(e, t) {
		if (e.radius < 0) return null;
		hi.subVectors(e.center, this.origin);
		let n = hi.dot(this.direction), r = hi.dot(hi) - n * n, i = e.radius * e.radius;
		if (r > i) return null;
		let a = Math.sqrt(i - r), o = n - a, s = n + a;
		return s < 0 ? null : o < 0 ? this.at(s, t) : this.at(o, t);
	}
	intersectsSphere(e) {
		return e.radius < 0 ? !1 : this.distanceSqToPoint(e.center) <= e.radius * e.radius;
	}
	distanceToPlane(e) {
		let t = e.normal.dot(this.direction);
		if (t === 0) return e.distanceToPoint(this.origin) === 0 ? 0 : null;
		let n = -(this.origin.dot(e.normal) + e.constant) / t;
		return n >= 0 ? n : null;
	}
	intersectPlane(e, t) {
		let n = this.distanceToPlane(e);
		return n === null ? null : this.at(n, t);
	}
	intersectsPlane(e) {
		let t = e.distanceToPoint(this.origin);
		return t === 0 || e.normal.dot(this.direction) * t < 0;
	}
	intersectBox(e, t) {
		let n, r, i, a, o, s, c = 1 / this.direction.x, l = 1 / this.direction.y, u = 1 / this.direction.z, d = this.origin;
		return c >= 0 ? (n = (e.min.x - d.x) * c, r = (e.max.x - d.x) * c) : (n = (e.max.x - d.x) * c, r = (e.min.x - d.x) * c), l >= 0 ? (i = (e.min.y - d.y) * l, a = (e.max.y - d.y) * l) : (i = (e.max.y - d.y) * l, a = (e.min.y - d.y) * l), n > a || i > r || ((i > n || isNaN(n)) && (n = i), (a < r || isNaN(r)) && (r = a), u >= 0 ? (o = (e.min.z - d.z) * u, s = (e.max.z - d.z) * u) : (o = (e.max.z - d.z) * u, s = (e.min.z - d.z) * u), n > s || o > r) || ((o > n || n !== n) && (n = o), (s < r || r !== r) && (r = s), r < 0) ? null : this.at(n >= 0 ? n : r, t);
	}
	intersectsBox(e) {
		return this.intersectBox(e, hi) !== null;
	}
	intersectTriangle(e, t, n, r, i) {
		let a = this.origin, o = this.direction, s = o.x, c = o.y, l = o.z, u = e.x - a.x, d = e.y - a.y, f = e.z - a.z, p = t.x - a.x, m = t.y - a.y, h = t.z - a.z, g = n.x - a.x, _ = n.y - a.y, v = n.z - a.z, y = Math.abs(s), b = Math.abs(c), x = Math.abs(l), S, C, w, T, E, D, O, k, A, j, M, N;
		if (y >= b && y >= x ? (w = s, D = u, A = p, N = g, s >= 0 ? (S = c, C = l, T = d, E = f, O = m, k = h, j = _, M = v) : (S = l, C = c, T = f, E = d, O = h, k = m, j = v, M = _)) : b >= x ? (w = c, D = d, A = m, N = _, c >= 0 ? (S = l, C = s, T = f, E = u, O = h, k = p, j = v, M = g) : (S = s, C = l, T = u, E = f, O = p, k = h, j = g, M = v)) : (w = l, D = f, A = h, N = v, l >= 0 ? (S = s, C = c, T = u, E = d, O = p, k = m, j = g, M = _) : (S = c, C = s, T = d, E = u, O = m, k = p, j = _, M = g)), w === 0) return null;
		let P = S / w, F = C / w, I = 1 / w, L = T - P * D, ee = E - F * D, te = O - P * A, R = k - F * A, ne = j - P * N, re = M - F * N, z = ne * R - re * te, ie = L * re - ee * ne, ae = te * ee - R * L;
		if (r) {
			if (z < 0 || ie < 0 || ae < 0) return null;
		} else if ((z < 0 || ie < 0 || ae < 0) && (z > 0 || ie > 0 || ae > 0)) return null;
		let oe = z + ie + ae;
		if (oe === 0) return null;
		let se = I * (z * D + ie * A + ae * N);
		return (oe > 0 ? se < 0 : se > 0) ? null : this.at(se / oe, i);
	}
	applyMatrix4(e) {
		return this.origin.applyMatrix4(e), this.direction.transformDirection(e), this;
	}
	equals(e) {
		return e.origin.equals(this.origin) && e.direction.equals(this.direction);
	}
	clone() {
		return new this.constructor().copy(this);
	}
}, bi = class extends mi {
	constructor(e) {
		super(), this.isMeshBasicMaterial = !0, this.type = "MeshBasicMaterial", this.color = new fr(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new Vn(), this.combine = 0, this.reflectivity = 1, this.refractionRatio = .98, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.map = e.map, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.specularMap = e.specularMap, this.alphaMap = e.alphaMap, this.envMap = e.envMap, this.envMapRotation.copy(e.envMapRotation), this.combine = e.combine, this.reflectivity = e.reflectivity, this.refractionRatio = e.refractionRatio, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.fog = e.fog, this;
	}
}, xi = /*@__PURE__*/ new jn(), Si = /*@__PURE__*/ new yi(), Ci = /*@__PURE__*/ new ei(), wi = /*@__PURE__*/ new J(), Ti = /*@__PURE__*/ new J(), Ei = /*@__PURE__*/ new J(), Di = /*@__PURE__*/ new J(), Oi = /*@__PURE__*/ new J(), ki = /*@__PURE__*/ new J(), Ai = /*@__PURE__*/ new J(), ji = /*@__PURE__*/ new J(), Mi = class extends ir {
	constructor(e = new ci(), t = new bi()) {
		super(), this.isMesh = !0, this.type = "Mesh", this.geometry = e, this.material = t, this.morphTargetDictionary = void 0, this.morphTargetInfluences = void 0, this.count = 1, this.updateMorphTargets();
	}
	copy(e, t) {
		return super.copy(e, t), this.morphTargetInfluences = e.morphTargetInfluences === void 0 ? void 0 : e.morphTargetInfluences.slice(), this.morphTargetDictionary = e.morphTargetDictionary === void 0 ? void 0 : Object.assign({}, e.morphTargetDictionary), this.material = Array.isArray(e.material) ? e.material.slice() : e.material, this.geometry = e.geometry, this;
	}
	updateMorphTargets() {
		let e = this.geometry.morphAttributes, t = Object.keys(e);
		if (t.length > 0) {
			let n = e[t[0]];
			if (n !== void 0) {
				this.morphTargetInfluences = [], this.morphTargetDictionary = {};
				for (let e = 0, t = n.length; e < t; e++) {
					let t = n[e].name || String(e);
					this.morphTargetInfluences.push(0), this.morphTargetDictionary[t] = e;
				}
			}
		}
	}
	getVertexPosition(e, t) {
		let n = this.geometry, r = n.attributes.position, i = n.morphAttributes.position, a = n.morphTargetsRelative;
		t.fromBufferAttribute(r, e);
		let o = this.morphTargetInfluences;
		if (i && o) {
			ki.set(0, 0, 0);
			for (let n = 0, r = i.length; n < r; n++) {
				let r = o[n], s = i[n];
				r !== 0 && (Oi.fromBufferAttribute(s, e), a ? ki.addScaledVector(Oi, r) : ki.addScaledVector(Oi.sub(t), r));
			}
			t.add(ki);
		}
		return t;
	}
	intersectsFrustum(e) {
		return e.intersectsObject(this);
	}
	raycast(e, t) {
		let n = this.geometry, r = this.material, i = this.matrixWorld;
		r !== void 0 && (n.boundingSphere === null && n.computeBoundingSphere(), Ci.copy(n.boundingSphere), Ci.applyMatrix4(i), Si.copy(e.ray).recast(e.near), Ci.containsPoint(Si.origin) === !1 && (Si.intersectSphere(Ci, wi) === null || Si.origin.distanceToSquared(wi) > (e.far - e.near) ** 2) || (xi.copy(i).invert(), Si.copy(e.ray).applyMatrix4(xi), (n.boundingBox === null || Si.intersectsBox(n.boundingBox) !== !1) && this._computeIntersections(e, t, Si)));
	}
	_computeIntersections(e, t, n) {
		let r, i = this.geometry, a = this.material, o = i.index, s = i.attributes.position, c = i.attributes.uv, l = i.attributes.uv1, u = i.attributes.normal, d = i.groups, f = i.drawRange;
		if (o !== null) {
			if (Array.isArray(a)) for (let i = 0, s = d.length; i < s; i++) {
				let s = d[i], p = a[s.materialIndex], m = Math.max(s.start, f.start), h = Math.min(o.count, Math.min(s.start + s.count, f.start + f.count));
				for (let i = m, a = h; i < a; i += 3) {
					let a = o.getX(i), d = o.getX(i + 1), f = o.getX(i + 2);
					r = Pi(this, p, e, n, c, l, u, a, d, f), r && (r.faceIndex = Math.floor(i / 3), r.face.materialIndex = s.materialIndex, t.push(r));
				}
			}
			else {
				let i = Math.max(0, f.start), s = Math.min(o.count, f.start + f.count);
				for (let d = i, f = s; d < f; d += 3) {
					let i = o.getX(d), s = o.getX(d + 1), f = o.getX(d + 2);
					r = Pi(this, a, e, n, c, l, u, i, s, f), r && (r.faceIndex = Math.floor(d / 3), t.push(r));
				}
			}
		} else if (s !== void 0) {
			if (Array.isArray(a)) for (let i = 0, o = d.length; i < o; i++) {
				let o = d[i], p = a[o.materialIndex], m = Math.max(o.start, f.start), h = Math.min(s.count, Math.min(o.start + o.count, f.start + f.count));
				for (let i = m, a = h; i < a; i += 3) {
					let a = i, s = i + 1, d = i + 2;
					r = Pi(this, p, e, n, c, l, u, a, s, d), r && (r.faceIndex = Math.floor(i / 3), r.face.materialIndex = o.materialIndex, t.push(r));
				}
			}
			else {
				let i = Math.max(0, f.start), o = Math.min(s.count, f.start + f.count);
				for (let s = i, d = o; s < d; s += 3) {
					let i = s, o = s + 1, d = s + 2;
					r = Pi(this, a, e, n, c, l, u, i, o, d), r && (r.faceIndex = Math.floor(s / 3), t.push(r));
				}
			}
		}
	}
};
function Ni(e, t, n, r, i, a, o, s) {
	let c;
	if (c = t.side === 1 ? r.intersectTriangle(o, a, i, !0, s) : r.intersectTriangle(i, a, o, t.side === 0, s), c === null) return null;
	ji.copy(s), ji.applyMatrix4(e.matrixWorld);
	let l = n.ray.origin.distanceTo(ji);
	return l < n.near || l > n.far ? null : {
		distance: l,
		point: ji.clone(),
		object: e
	};
}
function Pi(e, t, n, r, i, a, o, s, c, l) {
	e.getVertexPosition(s, Ti), e.getVertexPosition(c, Ei), e.getVertexPosition(l, Di);
	let u = Ni(e, t, n, r, Ti, Ei, Di, Ai);
	if (u) {
		let e = new J();
		Or.getBarycoord(Ai, Ti, Ei, Di, e), i && (u.uv = Or.getInterpolatedAttribute(i, s, c, l, e, new q())), a && (u.uv1 = Or.getInterpolatedAttribute(a, s, c, l, e, new q())), o && (u.normal = Or.getInterpolatedAttribute(o, s, c, l, e, new J()), u.normal.dot(r.direction) > 0 && u.normal.multiplyScalar(-1));
		let t = {
			a: s,
			b: c,
			c: l,
			normal: new J(),
			materialIndex: 0
		};
		Or.getNormal(Ti, Ei, Di, t.normal), u.face = t, u.barycoord = e;
	}
	return u;
}
var Fi = class extends Tn {
	constructor(e = null, t = 1, n = 1, r, i, a, o, s, c = R, l = R, u, d) {
		super(null, a, o, s, c, l, r, i, u, d), this.isDataTexture = !0, this.image = {
			data: e,
			width: t,
			height: n
		}, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
	}
}, Ii = /*@__PURE__*/ new ei(), Li = /*@__PURE__*/ new q(.5, .5), Ri = /*@__PURE__*/ new J(), zi = class {
	constructor(e = new fi(), t = new fi(), n = new fi(), r = new fi(), i = new fi(), a = new fi()) {
		this.planes = [
			e,
			t,
			n,
			r,
			i,
			a
		];
	}
	set(e, t, n, r, i, a) {
		let o = this.planes;
		return o[0].copy(e), o[1].copy(t), o[2].copy(n), o[3].copy(r), o[4].copy(i), o[5].copy(a), this;
	}
	copy(e) {
		let t = this.planes;
		for (let n = 0; n < 6; n++) t[n].copy(e.planes[n]);
		return this;
	}
	setFromProjectionMatrix(e, t = St, n = !1) {
		let r = this.planes, i = e.elements, a = i[0], o = i[1], s = i[2], c = i[3], l = i[4], u = i[5], d = i[6], f = i[7], p = i[8], m = i[9], h = i[10], g = i[11], _ = i[12], v = i[13], y = i[14], b = i[15];
		if (r[0].setComponents(c - a, f - l, g - p, b - _).normalize(), r[1].setComponents(c + a, f + l, g + p, b + _).normalize(), r[2].setComponents(c + o, f + u, g + m, b + v).normalize(), r[3].setComponents(c - o, f - u, g - m, b - v).normalize(), n) r[4].setComponents(s, d, h, y).normalize(), r[5].setComponents(c - s, f - d, g - h, b - y).normalize();
		else if (r[4].setComponents(c - s, f - d, g - h, b - y).normalize(), t === 2e3) r[5].setComponents(c + s, f + d, g + h, b + y).normalize();
		else if (t === 2001) r[5].setComponents(s, d, h, y).normalize();
		else throw Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: " + t);
		return this;
	}
	intersectsObject(e) {
		if (e.boundingSphere !== void 0) e.boundingSphere === null && e.computeBoundingSphere(), Ii.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);
		else {
			let t = e.geometry;
			t.boundingSphere === null && t.computeBoundingSphere(), Ii.copy(t.boundingSphere).applyMatrix4(e.matrixWorld);
		}
		return this.intersectsSphere(Ii);
	}
	intersectsSprite(e) {
		return Ii.center.set(0, 0, 0), Ii.radius = .7071067811865476 + Li.distanceTo(e.center), Ii.applyMatrix4(e.matrixWorld), this.intersectsSphere(Ii);
	}
	intersectsSphere(e) {
		let t = this.planes, n = e.center, r = -e.radius;
		for (let e = 0; e < 6; e++) if (t[e].distanceToPoint(n) < r) return !1;
		return !0;
	}
	intersectsBox(e) {
		let t = this.planes;
		for (let n = 0; n < 6; n++) {
			let r = t[n];
			if (Ri.x = r.normal.x > 0 ? e.max.x : e.min.x, Ri.y = r.normal.y > 0 ? e.max.y : e.min.y, Ri.z = r.normal.z > 0 ? e.max.z : e.min.z, r.distanceToPoint(Ri) < 0) return !1;
		}
		return !0;
	}
	containsPoint(e) {
		let t = this.planes;
		for (let n = 0; n < 6; n++) if (t[n].distanceToPoint(e) < 0) return !1;
		return !0;
	}
	clone() {
		return new this.constructor().copy(this);
	}
}, Bi = /*@__PURE__*/ new jn(), Vi = class e {
	constructor() {
		this.coordinateSystem = St, this._frustums = [], this._count = 0;
	}
	setFromArrayCamera(e) {
		let t = e.cameras, n = this._frustums;
		for (let e = 0; e < t.length; e++) {
			let r = t[e];
			Bi.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), n[e] === void 0 && (n[e] = new zi()), n[e].setFromProjectionMatrix(Bi, r.coordinateSystem, r.reversedDepth);
		}
		return this._count = t.length, this;
	}
	getFrustum(e) {
		return this._frustums[e];
	}
	intersectsObject(e) {
		let t = this._frustums;
		for (let n = 0; n < this._count; n++) if (t[n].intersectsObject(e)) return !0;
		return !1;
	}
	intersectsSprite(e) {
		let t = this._frustums;
		for (let n = 0; n < this._count; n++) if (t[n].intersectsSprite(e)) return !0;
		return !1;
	}
	intersectsSphere(e) {
		let t = this._frustums;
		for (let n = 0; n < this._count; n++) if (t[n].intersectsSphere(e)) return !0;
		return !1;
	}
	intersectsBox(e) {
		let t = this._frustums;
		for (let n = 0; n < this._count; n++) if (t[n].intersectsBox(e)) return !0;
		return !1;
	}
	containsPoint(e) {
		let t = this._frustums;
		for (let n = 0; n < this._count; n++) if (t[n].containsPoint(e)) return !0;
		return !1;
	}
	copy(e) {
		this.coordinateSystem = e.coordinateSystem;
		let t = this._frustums, n = e._frustums;
		for (let r = 0; r < e._count; r++) t[r] === void 0 && (t[r] = new zi()), t[r].copy(n[r]);
		return this._count = e._count, this;
	}
	clone() {
		return new e().copy(this);
	}
}, Hi = class extends Tn {
	constructor(e = [], t = 301, n, r, i, a, o, s, c, l) {
		super(e, t, n, r, i, a, o, s, c, l), this.isCubeTexture = !0, this.flipY = !1;
	}
	get images() {
		return this.image;
	}
	set images(e) {
		this.image = e;
	}
}, Ui = class extends Tn {
	constructor(e, t, n = de, r, i, a, o = R, s = R, c, l = Se, u = 1) {
		if (l !== 1026 && l !== 1027) throw Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");
		super({
			width: e,
			height: t,
			depth: u
		}, r, i, a, o, s, l, n, c), this.isDepthTexture = !0, this.flipY = !1, this.generateMipmaps = !1, this.compareFunction = null;
	}
	copy(e) {
		return super.copy(e), this.source = new xn(Object.assign({}, e.image)), this.compareFunction = e.compareFunction, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.compareFunction = this.compareFunction, t;
	}
}, Wi = class extends Ui {
	constructor(e, t = de, n = 301, r, i, a = R, o = R, s, c = Se) {
		let l = {
			width: e,
			height: e,
			depth: 1
		}, u = [
			l,
			l,
			l,
			l,
			l,
			l
		];
		super(e, e, t, n, r, i, a, o, s, c), this.image = u, this.isCubeDepthTexture = !0, this.isCubeTexture = !0;
	}
	get images() {
		return this.image;
	}
	set images(e) {
		this.image = e;
	}
}, Gi = class extends Tn {
	constructor(e = null) {
		super(), this.sourceTexture = e, this.isExternalTexture = !0;
	}
	copy(e) {
		return super.copy(e), this.sourceTexture = e.sourceTexture, this;
	}
}, Ki = class e extends ci {
	constructor(e = 1, t = 1, n = 1, r = 1, i = 1, a = 1) {
		super(), this.type = "BoxGeometry", this.parameters = {
			width: e,
			height: t,
			depth: n,
			widthSegments: r,
			heightSegments: i,
			depthSegments: a
		};
		let o = this;
		r = Math.floor(r), i = Math.floor(i), a = Math.floor(a);
		let s = [], c = [], l = [], u = [], d = 0, f = 0;
		p("z", "y", "x", -1, -1, n, t, e, a, i, 0), p("z", "y", "x", 1, -1, n, t, -e, a, i, 1), p("x", "z", "y", 1, 1, e, n, t, r, a, 2), p("x", "z", "y", 1, -1, e, n, -t, r, a, 3), p("x", "y", "z", 1, -1, e, t, n, r, i, 4), p("x", "y", "z", -1, -1, e, t, -n, r, i, 5), this.setIndex(s), this.setAttribute("position", new Xr(c, 3)), this.setAttribute("normal", new Xr(l, 3)), this.setAttribute("uv", new Xr(u, 2));
		function p(e, t, n, r, i, a, p, m, h, g, _) {
			let v = a / h, y = p / g, b = a / 2, x = p / 2, S = m / 2, C = h + 1, w = g + 1, T = 0, E = 0, D = new J();
			for (let a = 0; a < w; a++) {
				let o = a * y - x;
				for (let s = 0; s < C; s++) D[e] = (s * v - b) * r, D[t] = o * i, D[n] = S, c.push(D.x, D.y, D.z), D[e] = 0, D[t] = 0, D[n] = m > 0 ? 1 : -1, l.push(D.x, D.y, D.z), u.push(s / h), u.push(1 - a / g), T += 1;
			}
			for (let e = 0; e < g; e++) for (let t = 0; t < h; t++) {
				let n = d + t + C * e, r = d + t + C * (e + 1), i = d + (t + 1) + C * (e + 1), a = d + (t + 1) + C * e;
				s.push(n, r, a), s.push(r, i, a), E += 6;
			}
			o.addGroup(f, E, _), f += E, d += T;
		}
	}
	copy(e) {
		return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
	}
	static fromJSON(t) {
		return new e(t.width, t.height, t.depth, t.widthSegments, t.heightSegments, t.depthSegments);
	}
}, qi = class e extends ci {
	constructor(e = 1, t = 1, n = 1, r = 1) {
		super(), this.type = "PlaneGeometry", this.parameters = {
			width: e,
			height: t,
			widthSegments: n,
			heightSegments: r
		};
		let i = e / 2, a = t / 2, o = Math.floor(n), s = Math.floor(r), c = o + 1, l = s + 1, u = e / o, d = t / s, f = [], p = [], m = [], h = [];
		for (let e = 0; e < l; e++) {
			let t = e * d - a;
			for (let n = 0; n < c; n++) {
				let r = n * u - i;
				p.push(r, -t, 0), m.push(0, 0, 1), h.push(n / o), h.push(1 - e / s);
			}
		}
		for (let e = 0; e < s; e++) for (let t = 0; t < o; t++) {
			let n = t + c * e, r = t + c * (e + 1), i = t + 1 + c * (e + 1), a = t + 1 + c * e;
			f.push(n, r, a), f.push(r, i, a);
		}
		this.setIndex(f), this.setAttribute("position", new Xr(p, 3)), this.setAttribute("normal", new Xr(m, 3)), this.setAttribute("uv", new Xr(h, 2));
	}
	copy(e) {
		return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
	}
	static fromJSON(t) {
		return new e(t.width, t.height, t.widthSegments, t.heightSegments);
	}
};
function Ji(e) {
	let t = {};
	for (let n in e) {
		t[n] = {};
		for (let r in e[n]) {
			let i = e[n][r];
			if (Xi(i)) i.isRenderTargetTexture ? (W("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."), t[n][r] = null) : t[n][r] = i.clone();
			else if (Array.isArray(i)) {
				if (Xi(i[0])) {
					let e = [];
					for (let t = 0, n = i.length; t < n; t++) e[t] = i[t].clone();
					t[n][r] = e;
				} else t[n][r] = i.slice();
			} else t[n][r] = i;
		}
	}
	return t;
}
function Yi(e) {
	let t = {};
	for (let n = 0; n < e.length; n++) {
		let r = Ji(e[n]);
		for (let e in r) t[e] = r[e];
	}
	return t;
}
function Xi(e) {
	return e && (e.isColor || e.isMatrix3 || e.isMatrix4 || e.isVector2 || e.isVector3 || e.isVector4 || e.isTexture || e.isQuaternion);
}
function Zi(e) {
	let t = [];
	for (let n = 0; n < e.length; n++) t.push(e[n].clone());
	return t;
}
function Qi(e) {
	let t = e.getRenderTarget();
	return t === null ? e.outputColorSpace : t.isXRRenderTarget === !0 ? t.texture.colorSpace : hn.workingColorSpace;
}
var $i = {
	clone: Ji,
	merge: Yi
}, ea = "void main() {\n	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n}", ta = "void main() {\n	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );\n}", na = class extends mi {
	constructor(e) {
		super(), this.isShaderMaterial = !0, this.type = "ShaderMaterial", this.defines = {}, this.uniforms = {}, this.uniformsGroups = [], this.vertexShader = ea, this.fragmentShader = ta, this.linewidth = 1, this.wireframe = !1, this.wireframeLinewidth = 1, this.fog = !1, this.lights = !1, this.clipping = !1, this.forceSinglePass = !0, this.extensions = {
			clipCullDistance: !1,
			multiDraw: !1
		}, this.defaultAttributeValues = {
			color: [
				1,
				1,
				1
			],
			uv: [0, 0],
			uv1: [0, 0]
		}, this.index0AttributeName = void 0, this.uniformsNeedUpdate = !1, this.glslVersion = null, e !== void 0 && this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.fragmentShader = e.fragmentShader, this.vertexShader = e.vertexShader, this.uniforms = Ji(e.uniforms), this.uniformsGroups = Zi(e.uniformsGroups), this.defines = Object.assign({}, e.defines), this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.fog = e.fog, this.lights = e.lights, this.clipping = e.clipping, this.extensions = Object.assign({}, e.extensions), this.glslVersion = e.glslVersion, this.defaultAttributeValues = Object.assign({}, e.defaultAttributeValues), this.index0AttributeName = e.index0AttributeName, this.uniformsNeedUpdate = e.uniformsNeedUpdate, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		t.glslVersion = this.glslVersion, t.uniforms = {};
		for (let n in this.uniforms) {
			let r = this.uniforms[n].value;
			r && r.isTexture ? t.uniforms[n] = {
				type: "t",
				value: r.toJSON(e).uuid
			} : r && r.isColor ? t.uniforms[n] = {
				type: "c",
				value: r.getHex()
			} : r && r.isVector2 ? t.uniforms[n] = {
				type: "v2",
				value: r.toArray()
			} : r && r.isVector3 ? t.uniforms[n] = {
				type: "v3",
				value: r.toArray()
			} : r && r.isVector4 ? t.uniforms[n] = {
				type: "v4",
				value: r.toArray()
			} : r && r.isMatrix3 ? t.uniforms[n] = {
				type: "m3",
				value: r.toArray()
			} : r && r.isMatrix4 ? t.uniforms[n] = {
				type: "m4",
				value: r.toArray()
			} : t.uniforms[n] = { value: r };
		}
		Object.keys(this.defines).length > 0 && (t.defines = this.defines), t.vertexShader = this.vertexShader, t.fragmentShader = this.fragmentShader, t.lights = this.lights, t.clipping = this.clipping;
		let n = {};
		for (let e in this.extensions) this.extensions[e] === !0 && (n[e] = !0);
		return Object.keys(n).length > 0 && (t.extensions = n), t;
	}
	fromJSON(e, t) {
		if (super.fromJSON(e, t), e.uniforms !== void 0) for (let n in e.uniforms) {
			let r = e.uniforms[n];
			switch (this.uniforms[n] = {}, r.type) {
				case "t":
					this.uniforms[n].value = t[r.value] || null;
					break;
				case "c":
					this.uniforms[n].value = new fr().setHex(r.value);
					break;
				case "v2":
					this.uniforms[n].value = new q().fromArray(r.value);
					break;
				case "v3":
					this.uniforms[n].value = new J().fromArray(r.value);
					break;
				case "v4":
					this.uniforms[n].value = new En().fromArray(r.value);
					break;
				case "m3":
					this.uniforms[n].value = new Y().fromArray(r.value);
					break;
				case "m4":
					this.uniforms[n].value = new jn().fromArray(r.value);
					break;
				default: this.uniforms[n].value = r.value;
			}
		}
		if (e.defines !== void 0 && (this.defines = e.defines), e.vertexShader !== void 0 && (this.vertexShader = e.vertexShader), e.fragmentShader !== void 0 && (this.fragmentShader = e.fragmentShader), e.glslVersion !== void 0 && (this.glslVersion = e.glslVersion), e.extensions !== void 0) for (let t in e.extensions) this.extensions[t] = e.extensions[t];
		return e.lights !== void 0 && (this.lights = e.lights), e.clipping !== void 0 && (this.clipping = e.clipping), this;
	}
}, ra = class extends na {
	constructor(e) {
		super(e), this.isRawShaderMaterial = !0, this.type = "RawShaderMaterial";
	}
}, ia = class extends mi {
	constructor(e) {
		super(), this.isMeshDepthMaterial = !0, this.type = "MeshDepthMaterial", this.depthPacking = mt, this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.wireframe = !1, this.wireframeLinewidth = 1, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.depthPacking = e.depthPacking, this.map = e.map, this.alphaMap = e.alphaMap, this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this;
	}
}, aa = class extends mi {
	constructor(e) {
		super(), this.isMeshDistanceMaterial = !0, this.type = "MeshDistanceMaterial", this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.map = e.map, this.alphaMap = e.alphaMap, this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this;
	}
};
function oa(e, t) {
	return !e || e.constructor === t ? e : typeof t.BYTES_PER_ELEMENT == "number" ? new t(e) : Array.prototype.slice.call(e);
}
function sa(e) {
	return e !== void 0 && e.inTangents !== void 0 && e.outTangents !== void 0;
}
var ca = class {
	constructor(e, t, n, r) {
		this.parameterPositions = e, this._cachedIndex = 0, this.resultBuffer = r === void 0 ? new t.constructor(n) : r, this.sampleValues = t, this.valueSize = n, this.settings = null, this.DefaultSettings_ = {};
	}
	evaluate(e) {
		let t = this.parameterPositions, n = this._cachedIndex, r = t[n], i = t[n - 1];
		validate_interval: {
			seek: {
				let a;
				linear_scan: {
					forward_scan: if (!(e < r)) {
						for (let a = n + 2;;) {
							if (r === void 0) {
								if (e < i) break forward_scan;
								return n = t.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
							}
							if (n === a) break;
							if (i = r, r = t[++n], e < r) break seek;
						}
						a = t.length;
						break linear_scan;
					}
					if (!(e >= i)) {
						let o = t[1];
						e < o && (n = 2, i = o);
						for (let a = n - 2;;) {
							if (i === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
							if (n === a) break;
							if (r = i, i = t[--n - 1], e >= i) break seek;
						}
						a = n, n = 0;
						break linear_scan;
					}
					break validate_interval;
				}
				for (; n < a;) {
					let r = n + a >>> 1;
					e < t[r] ? a = r : n = r + 1;
				}
				if (r = t[n], i = t[n - 1], i === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
				if (r === void 0) return n = t.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
			}
			this._cachedIndex = n, this.intervalChanged_(n, i, r);
		}
		return this.interpolate_(n, i, e, r);
	}
	getSettings_() {
		return this.settings || this.DefaultSettings_;
	}
	copySampleValue_(e) {
		let t = this.resultBuffer, n = this.sampleValues, r = this.valueSize, i = e * r;
		for (let e = 0; e !== r; ++e) t[e] = n[i + e];
		return t;
	}
	interpolate_() {
		throw Error("THREE.Interpolant: Call to abstract method.");
	}
	intervalChanged_() {}
}, la = class extends ca {
	constructor(e, t, n, r) {
		super(e, t, n, r), this._weightPrev = -0, this._offsetPrev = -0, this._weightNext = -0, this._offsetNext = -0, this.DefaultSettings_ = {
			endingStart: dt,
			endingEnd: dt
		};
	}
	intervalChanged_(e, t, n) {
		let r = this.parameterPositions, i = e - 2, a = e + 1, o = r[i], s = r[a];
		if (o === void 0) switch (this.getSettings_().endingStart) {
			case ft:
				i = e, o = 2 * t - n;
				break;
			case pt:
				i = r.length - 2, o = t + r[i] - r[i + 1];
				break;
			default: i = e, o = n;
		}
		if (s === void 0) switch (this.getSettings_().endingEnd) {
			case ft:
				a = e, s = 2 * n - t;
				break;
			case pt:
				a = 1, s = n + r[1] - r[0];
				break;
			default: a = e - 1, s = t;
		}
		let c = (n - t) * .5, l = this.valueSize;
		this._weightPrev = c / (t - o), this._weightNext = c / (s - n), this._offsetPrev = i * l, this._offsetNext = a * l;
	}
	interpolate_(e, t, n, r) {
		let i = this.resultBuffer, a = this.sampleValues, o = this.valueSize, s = e * o, c = s - o, l = this._offsetPrev, u = this._offsetNext, d = this._weightPrev, f = this._weightNext, p = (n - t) / (r - t), m = p * p, h = m * p, g = -d * h + 2 * d * m - d * p, _ = (1 + d) * h + (-1.5 - 2 * d) * m + (-.5 + d) * p + 1, v = (-1 - f) * h + (1.5 + f) * m + .5 * p, y = f * h - f * m;
		for (let e = 0; e !== o; ++e) i[e] = g * a[l + e] + _ * a[c + e] + v * a[s + e] + y * a[u + e];
		return i;
	}
}, ua = class extends ca {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	interpolate_(e, t, n, r) {
		let i = this.resultBuffer, a = this.sampleValues, o = this.valueSize, s = e * o, c = s - o, l = (n - t) / (r - t), u = 1 - l;
		for (let e = 0; e !== o; ++e) i[e] = a[c + e] * u + a[s + e] * l;
		return i;
	}
}, da = class extends ca {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	interpolate_(e) {
		return this.copySampleValue_(e - 1);
	}
}, fa = class extends ca {
	interpolate_(e, t, n, r) {
		let i = this.resultBuffer, a = this.sampleValues, o = this.valueSize, s = e * o, c = s - o, l = this.inTangents, u = this.outTangents;
		if (!l || !u) {
			let e = (n - t) / (r - t), l = 1 - e;
			for (let t = 0; t !== o; ++t) i[t] = a[c + t] * l + a[s + t] * e;
			return i;
		}
		let d = o * 2, f = e - 1;
		for (let p = 0; p !== o; ++p) {
			let o = a[c + p], m = a[s + p], h = f * d + p * 2, g = u[h], _ = u[h + 1], v = e * d + p * 2, y = l[v], b = l[v + 1], x = ha(n, t, g, y, r);
			i[p] = pa(x, o, _, b, m);
		}
		return i;
	}
};
function pa(e, t, n, r, i) {
	let a = 1 - e;
	return a * a * a * t + 3 * a * a * e * n + 3 * a * e * e * r + e * e * e * i;
}
function ma(e, t, n, r, i) {
	let a = 1 - e;
	return 3 * a * a * (n - t) + 6 * a * e * (r - n) + 3 * e * e * (i - r);
}
function ha(e, t, n, r, i) {
	let a = (e - t) / (i - t);
	for (let o = 0; o < 8; o++) {
		let o = pa(a, t, n, r, i) - e;
		if (Math.abs(o) < 1e-10) break;
		let s = ma(a, t, n, r, i);
		if (Math.abs(s) < 1e-10) break;
		a = Math.max(0, Math.min(1, a - o / s));
	}
	return a;
}
var ga = class {
	constructor(e, t, n, r) {
		if (e === void 0) throw Error("THREE.KeyframeTrack: track name is undefined");
		if (t === void 0 || t.length === 0) throw Error("THREE.KeyframeTrack: no keyframes in track named " + e);
		this.name = e, this.times = oa(t, this.TimeBufferType), this.values = oa(n, this.ValueBufferType), this.setInterpolation(r || this.DefaultInterpolation);
	}
	static toJSON(e) {
		let t = e.constructor, n;
		if (t.toJSON !== this.toJSON) n = t.toJSON(e);
		else {
			n = {
				name: e.name,
				times: oa(e.times, Array),
				values: oa(e.values, Array)
			};
			let t = e.getInterpolation();
			t !== e.DefaultInterpolation && (n.interpolation = t), sa(e.settings) && (n.settings = {
				inTangents: oa(e.settings.inTangents, Array),
				outTangents: oa(e.settings.outTangents, Array)
			});
		}
		return n.type = e.ValueTypeName, n;
	}
	InterpolantFactoryMethodDiscrete(e) {
		return new da(this.times, this.values, this.getValueSize(), e);
	}
	InterpolantFactoryMethodLinear(e) {
		return new ua(this.times, this.values, this.getValueSize(), e);
	}
	InterpolantFactoryMethodSmooth(e) {
		return new la(this.times, this.values, this.getValueSize(), e);
	}
	InterpolantFactoryMethodBezier(e) {
		let t = new fa(this.times, this.values, this.getValueSize(), e);
		return this.settings && (t.inTangents = this.settings.inTangents, t.outTangents = this.settings.outTangents), t;
	}
	setInterpolation(e) {
		let t;
		switch (e) {
			case st:
				t = this.InterpolantFactoryMethodDiscrete;
				break;
			case ct:
				t = this.InterpolantFactoryMethodLinear;
				break;
			case lt:
				t = this.InterpolantFactoryMethodSmooth;
				break;
			case ut: t = this.InterpolantFactoryMethodBezier;
		}
		if (t === void 0) {
			let t = "unsupported interpolation for " + this.ValueTypeName + " keyframe track named " + this.name;
			if (this.createInterpolant === void 0) {
				if (e !== this.DefaultInterpolation) this.setInterpolation(this.DefaultInterpolation);
				else throw Error(t);
			}
			return W("KeyframeTrack:", t), this;
		}
		return this.createInterpolant = t, this;
	}
	getInterpolation() {
		switch (this.createInterpolant) {
			case this.InterpolantFactoryMethodDiscrete: return st;
			case this.InterpolantFactoryMethodLinear: return ct;
			case this.InterpolantFactoryMethodSmooth: return lt;
			case this.InterpolantFactoryMethodBezier: return ut;
		}
	}
	getValueSize() {
		return this.values.length / this.times.length;
	}
	shift(e) {
		if (e !== 0) {
			let t = this.times;
			for (let n = 0, r = t.length; n !== r; ++n) t[n] += e;
			sa(this.settings) && (_a(this.settings.inTangents, e), _a(this.settings.outTangents, e));
		}
		return this;
	}
	scale(e) {
		if (e !== 1) {
			let t = this.times;
			for (let n = 0, r = t.length; n !== r; ++n) t[n] *= e;
			sa(this.settings) && (va(this.settings.inTangents, e), va(this.settings.outTangents, e));
		}
		return this;
	}
	trim(e, t) {
		let n = this.times, r = n.length, i = 0, a = r - 1;
		for (; i !== r && n[i] < e;) ++i;
		for (; a !== -1 && n[a] > t;) --a;
		if (++a, i !== 0 || a !== r) {
			i >= a && (a = Math.max(a, 1), i = a - 1);
			let e = this.getValueSize();
			this.times = n.slice(i, a), this.values = this.values.slice(i * e, a * e);
		}
		return this;
	}
	validate() {
		let e = !0, t = this.getValueSize();
		t - Math.floor(t) !== 0 && (G("KeyframeTrack: Invalid value size in track.", this), e = !1);
		let n = this.times, r = this.values, i = n.length;
		i === 0 && (G("KeyframeTrack: Track is empty.", this), e = !1);
		let a = null;
		for (let t = 0; t !== i; t++) {
			let r = n[t];
			if (typeof r == "number" && isNaN(r)) {
				G("KeyframeTrack: Time is not a valid number.", this, t, r), e = !1;
				break;
			}
			if (a !== null && a > r) {
				G("KeyframeTrack: Out of order keys.", this, t, r, a), e = !1;
				break;
			}
			a = r;
		}
		if (r !== void 0 && wt(r)) for (let t = 0, n = r.length; t !== n; ++t) {
			let n = r[t];
			if (isNaN(n)) {
				G("KeyframeTrack: Value is not a valid number.", this, t, n), e = !1;
				break;
			}
		}
		return e;
	}
	optimize() {
		let e = this.times.slice(), t = this.values.slice(), n = this.getValueSize(), r = this.getInterpolation() === lt, i = e.length - 1, a = 1;
		for (let o = 1; o < i; ++o) {
			let i = !1, s = e[o];
			if (s !== e[o + 1] && (o !== 1 || s !== e[0])) {
				if (r) i = !0;
				else {
					let e = o * n, r = e - n, a = e + n;
					for (let o = 0; o !== n; ++o) {
						let n = t[e + o];
						if (n !== t[r + o] || n !== t[a + o]) {
							i = !0;
							break;
						}
					}
				}
			}
			if (i) {
				if (o !== a) {
					e[a] = e[o];
					let r = o * n, i = a * n;
					for (let e = 0; e !== n; ++e) t[i + e] = t[r + e];
				}
				++a;
			}
		}
		if (i > 0) {
			e[a] = e[i];
			for (let e = i * n, r = a * n, o = 0; o !== n; ++o) t[r + o] = t[e + o];
			++a;
		}
		return a === e.length ? (this.times = e, this.values = t) : (this.times = e.slice(0, a), this.values = t.slice(0, a * n)), this;
	}
	clone() {
		let e = this.times.slice(), t = this.values.slice(), n = this.constructor, r = new n(this.name, e, t);
		return r.createInterpolant = this.createInterpolant, sa(this.settings) && (r.settings = {
			inTangents: this.settings.inTangents.slice(),
			outTangents: this.settings.outTangents.slice()
		}), r;
	}
};
function _a(e, t) {
	for (let n = 0, r = e.length; n !== r; n += 2) e[n] += t;
}
function va(e, t) {
	for (let n = 0, r = e.length; n !== r; n += 2) e[n] *= t;
}
ga.prototype.ValueTypeName = "", ga.prototype.TimeBufferType = Float32Array, ga.prototype.ValueBufferType = Float32Array, ga.prototype.DefaultInterpolation = ct;
var ya = class extends ga {
	constructor(e, t, n) {
		super(e, t, n);
	}
};
ya.prototype.ValueTypeName = "bool", ya.prototype.ValueBufferType = Array, ya.prototype.DefaultInterpolation = st, ya.prototype.InterpolantFactoryMethodLinear = void 0, ya.prototype.InterpolantFactoryMethodSmooth = void 0;
var ba = class extends ga {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
};
ba.prototype.ValueTypeName = "color";
var xa = class extends ga {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
};
xa.prototype.ValueTypeName = "number";
var Sa = class extends ca {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	interpolate_(e, t, n, r) {
		let i = this.resultBuffer, a = this.sampleValues, o = this.valueSize, s = (n - t) / (r - t), c = e * o;
		for (let e = c + o; c !== e; c += 4) cn.slerpFlat(i, 0, a, c - o, a, c, s);
		return i;
	}
}, Ca = class extends ga {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	InterpolantFactoryMethodLinear(e) {
		return new Sa(this.times, this.values, this.getValueSize(), e);
	}
};
Ca.prototype.ValueTypeName = "quaternion", Ca.prototype.InterpolantFactoryMethodSmooth = void 0;
var wa = class extends ga {
	constructor(e, t, n) {
		super(e, t, n);
	}
};
wa.prototype.ValueTypeName = "string", wa.prototype.ValueBufferType = Array, wa.prototype.DefaultInterpolation = st, wa.prototype.InterpolantFactoryMethodLinear = void 0, wa.prototype.InterpolantFactoryMethodSmooth = void 0;
var Ta = class extends ga {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
};
Ta.prototype.ValueTypeName = "vector";
var Ea = /*@__PURE__*/ new J(), Da = /*@__PURE__*/ new cn(), Oa = /*@__PURE__*/ new J(), ka = class extends ir {
	constructor() {
		super(), this.isCamera = !0, this.type = "Camera", this.matrixWorldInverse = new jn(), this.projectionMatrix = new jn(), this.projectionMatrixInverse = new jn(), this.coordinateSystem = St, this._reversedDepth = !1;
	}
	get reversedDepth() {
		return this._reversedDepth;
	}
	copy(e, t) {
		return super.copy(e, t), this.matrixWorldInverse.copy(e.matrixWorldInverse), this.projectionMatrix.copy(e.projectionMatrix), this.projectionMatrixInverse.copy(e.projectionMatrixInverse), this.coordinateSystem = e.coordinateSystem, this;
	}
	getWorldDirection(e) {
		return super.getWorldDirection(e).negate();
	}
	updateMatrixWorld(e) {
		super.updateMatrixWorld(e), this.matrixWorld.decompose(Ea, Da, Oa), Oa.x === 1 && Oa.y === 1 && Oa.z === 1 ? this.matrixWorldInverse.copy(this.matrixWorld).invert() : this.matrixWorldInverse.compose(Ea, Da, Oa.set(1, 1, 1)).invert();
	}
	updateWorldMatrix(e, t, n = !1) {
		super.updateWorldMatrix(e, t, n), this.matrixWorld.decompose(Ea, Da, Oa), Oa.x === 1 && Oa.y === 1 && Oa.z === 1 ? this.matrixWorldInverse.copy(this.matrixWorld).invert() : this.matrixWorldInverse.compose(Ea, Da, Oa.set(1, 1, 1)).invert();
	}
	clone() {
		return new this.constructor().copy(this);
	}
}, Aa = /*@__PURE__*/ new J(), ja = /*@__PURE__*/ new q(), Ma = /*@__PURE__*/ new q(), Na = class extends ka {
	constructor(e = 50, t = 1, n = .1, r = 2e3) {
		super(), this.isPerspectiveCamera = !0, this.type = "PerspectiveCamera", this.fov = e, this.zoom = 1, this.near = n, this.far = r, this.focus = 10, this.aspect = t, this.view = null, this.filmGauge = 35, this.filmOffset = 0, this.updateProjectionMatrix();
	}
	copy(e, t) {
		return super.copy(e, t), this.fov = e.fov, this.zoom = e.zoom, this.near = e.near, this.far = e.far, this.focus = e.focus, this.aspect = e.aspect, this.view = e.view === null ? null : Object.assign({}, e.view), this.filmGauge = e.filmGauge, this.filmOffset = e.filmOffset, this;
	}
	setFocalLength(e) {
		let t = .5 * this.getFilmHeight() / e;
		this.fov = Lt * 2 * Math.atan(t), this.updateProjectionMatrix();
	}
	getFocalLength() {
		let e = Math.tan(It * .5 * this.fov);
		return .5 * this.getFilmHeight() / e;
	}
	getEffectiveFOV() {
		return Lt * 2 * Math.atan(Math.tan(It * .5 * this.fov) / this.zoom);
	}
	getFilmWidth() {
		return this.filmGauge * Math.min(this.aspect, 1);
	}
	getFilmHeight() {
		return this.filmGauge / Math.max(this.aspect, 1);
	}
	getViewBounds(e, t, n) {
		Aa.set(-1, -1, .5).applyMatrix4(this.projectionMatrixInverse), t.set(Aa.x, Aa.y).multiplyScalar(-e / Aa.z), Aa.set(1, 1, .5).applyMatrix4(this.projectionMatrixInverse), n.set(Aa.x, Aa.y).multiplyScalar(-e / Aa.z);
	}
	getViewSize(e, t) {
		return this.getViewBounds(e, ja, Ma), t.subVectors(Ma, ja);
	}
	setViewOffset(e, t, n, r, i, a) {
		this.aspect = e / t, this.view === null && (this.view = {
			enabled: !0,
			fullWidth: 1,
			fullHeight: 1,
			offsetX: 0,
			offsetY: 0,
			width: 1,
			height: 1
		}), this.view.enabled = !0, this.view.fullWidth = e, this.view.fullHeight = t, this.view.offsetX = n, this.view.offsetY = r, this.view.width = i, this.view.height = a, this.updateProjectionMatrix();
	}
	clearViewOffset() {
		this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
	}
	updateProjectionMatrix() {
		let e = this.near, t = e * Math.tan(It * .5 * this.fov) / this.zoom, n = 2 * t, r = this.aspect * n, i = -.5 * r, a = this.view;
		if (this.view !== null && this.view.enabled) {
			let e = a.fullWidth, o = a.fullHeight;
			i += a.offsetX * r / e, t -= a.offsetY * n / o, r *= a.width / e, n *= a.height / o;
		}
		let o = this.filmOffset;
		o !== 0 && (i += e * o / this.getFilmWidth()), this.projectionMatrix.makePerspective(i, i + r, t, t - n, e, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.object.fov = this.fov, t.object.zoom = this.zoom, t.object.near = this.near, t.object.far = this.far, t.object.focus = this.focus, t.object.aspect = this.aspect, this.view !== null && (t.object.view = Object.assign({}, this.view)), t.object.filmGauge = this.filmGauge, t.object.filmOffset = this.filmOffset, t;
	}
}, Pa = class extends ka {
	constructor(e = -1, t = 1, n = 1, r = -1, i = .1, a = 2e3) {
		super(), this.isOrthographicCamera = !0, this.type = "OrthographicCamera", this.zoom = 1, this.view = null, this.left = e, this.right = t, this.top = n, this.bottom = r, this.near = i, this.far = a, this.updateProjectionMatrix();
	}
	copy(e, t) {
		return super.copy(e, t), this.left = e.left, this.right = e.right, this.top = e.top, this.bottom = e.bottom, this.near = e.near, this.far = e.far, this.zoom = e.zoom, this.view = e.view === null ? null : Object.assign({}, e.view), this;
	}
	setViewOffset(e, t, n, r, i, a) {
		this.view === null && (this.view = {
			enabled: !0,
			fullWidth: 1,
			fullHeight: 1,
			offsetX: 0,
			offsetY: 0,
			width: 1,
			height: 1
		}), this.view.enabled = !0, this.view.fullWidth = e, this.view.fullHeight = t, this.view.offsetX = n, this.view.offsetY = r, this.view.width = i, this.view.height = a, this.updateProjectionMatrix();
	}
	clearViewOffset() {
		this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
	}
	updateProjectionMatrix() {
		let e = (this.right - this.left) / (2 * this.zoom), t = (this.top - this.bottom) / (2 * this.zoom), n = (this.right + this.left) / 2, r = (this.top + this.bottom) / 2, i = n - e, a = n + e, o = r + t, s = r - t;
		if (this.view !== null && this.view.enabled) {
			let e = (this.right - this.left) / this.view.fullWidth / this.zoom, t = (this.top - this.bottom) / this.view.fullHeight / this.zoom;
			i += e * this.view.offsetX, a = i + e * this.view.width, o -= t * this.view.offsetY, s = o - t * this.view.height;
		}
		this.projectionMatrix.makeOrthographic(i, a, o, s, this.near, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.object.zoom = this.zoom, t.object.left = this.left, t.object.right = this.right, t.object.top = this.top, t.object.bottom = this.bottom, t.object.near = this.near, t.object.far = this.far, this.view !== null && (t.object.view = Object.assign({}, this.view)), t;
	}
}, Fa = -90, Ia = 1, La = class extends ir {
	constructor(e, t, n) {
		super(), this.type = "CubeCamera", this.renderTarget = n, this.coordinateSystem = null, this.activeMipmapLevel = 0;
		let r = new Na(Fa, Ia, e, t);
		r.layers = this.layers, this.add(r);
		let i = new Na(Fa, Ia, e, t);
		i.layers = this.layers, this.add(i);
		let a = new Na(Fa, Ia, e, t);
		a.layers = this.layers, this.add(a);
		let o = new Na(Fa, Ia, e, t);
		o.layers = this.layers, this.add(o);
		let s = new Na(Fa, Ia, e, t);
		s.layers = this.layers, this.add(s);
		let c = new Na(Fa, Ia, e, t);
		c.layers = this.layers, this.add(c);
	}
	updateCoordinateSystem() {
		let e = this.coordinateSystem, t = this.children.concat(), [n, r, i, a, o, s] = t;
		for (let e of t) this.remove(e);
		if (e === 2e3) n.up.set(0, 1, 0), n.lookAt(1, 0, 0), r.up.set(0, 1, 0), r.lookAt(-1, 0, 0), i.up.set(0, 0, -1), i.lookAt(0, 1, 0), a.up.set(0, 0, 1), a.lookAt(0, -1, 0), o.up.set(0, 1, 0), o.lookAt(0, 0, 1), s.up.set(0, 1, 0), s.lookAt(0, 0, -1);
		else if (e === 2001) n.up.set(0, -1, 0), n.lookAt(-1, 0, 0), r.up.set(0, -1, 0), r.lookAt(1, 0, 0), i.up.set(0, 0, 1), i.lookAt(0, 1, 0), a.up.set(0, 0, -1), a.lookAt(0, -1, 0), o.up.set(0, -1, 0), o.lookAt(0, 0, 1), s.up.set(0, -1, 0), s.lookAt(0, 0, -1);
		else throw Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: " + e);
		for (let e of t) this.add(e), e.updateMatrixWorld();
	}
	update(e, t) {
		this.parent === null && this.updateMatrixWorld();
		let { renderTarget: n, activeMipmapLevel: r } = this;
		this.coordinateSystem !== e.coordinateSystem && (this.coordinateSystem = e.coordinateSystem, this.updateCoordinateSystem());
		let [i, a, o, s, c, l] = this.children, u = e.getRenderTarget(), d = e.getActiveCubeFace(), f = e.getActiveMipmapLevel(), p = e.xr.enabled;
		e.xr.enabled = !1;
		let m = n.texture.mipmapsAutoUpdate;
		n.texture.mipmapsAutoUpdate = !1;
		let h = !1;
		h = e.isWebGLRenderer === !0 ? e.state.buffers.depth.getReversed() : e.reversedDepthBuffer, e.setRenderTarget(n, 0, r), h && e.autoClear === !1 && e.clearDepth(), e.render(t, i), e.setRenderTarget(n, 1, r), h && e.autoClear === !1 && e.clearDepth(), e.render(t, a), e.setRenderTarget(n, 2, r), h && e.autoClear === !1 && e.clearDepth(), e.render(t, o), e.setRenderTarget(n, 3, r), h && e.autoClear === !1 && e.clearDepth(), e.render(t, s), e.setRenderTarget(n, 4, r), h && e.autoClear === !1 && e.clearDepth(), e.render(t, c), n.texture.mipmapsAutoUpdate = m, e.setRenderTarget(n, 5, r), h && e.autoClear === !1 && e.clearDepth(), e.render(t, l), e.setRenderTarget(u, d, f), e.xr.enabled = p, n.texture.needsPMREMUpdate = !0;
	}
}, Ra = class extends Na {
	constructor(e = []) {
		super(), this.isArrayCamera = !0, this.isMultiViewCamera = !1, this.cameras = e, this.perCameraFrustumCulled = !1;
	}
}, za = "\\[\\]\\.:\\/", Ba = /* @__PURE__ */ RegExp("[\\[\\]\\.:\\/]", "g"), Va = "[^\\[\\]\\.:\\/]", Ha = "[^" + za.replace("\\.", "") + "]", Ua = /*@__PURE__*/ "((?:WC+[\\/:])*)".replace("WC", Va), Wa = /*@__PURE__*/ "(WCOD+)?".replace("WCOD", Ha), Ga = /*@__PURE__*/ "(?:\\.(WC+)(?:\\[(.+)\\])?)?".replace("WC", Va), Ka = /*@__PURE__*/ "\\.(WC+)(?:\\[(.+)\\])?".replace("WC", Va), qa = RegExp("^" + Ua + Wa + Ga + Ka + "$"), Ja = [
	"material",
	"materials",
	"bones",
	"map"
], Ya = class {
	constructor(e, t, n) {
		let r = n || Xa.parseTrackName(t);
		this._targetGroup = e, this._bindings = e.subscribe_(t, r);
	}
	getValue(e, t) {
		this.bind();
		let n = this._targetGroup.nCachedObjects_, r = this._bindings[n];
		r !== void 0 && r.getValue(e, t);
	}
	setValue(e, t) {
		let n = this._bindings;
		for (let r = this._targetGroup.nCachedObjects_, i = n.length; r !== i; ++r) n[r].setValue(e, t);
	}
	bind() {
		let e = this._bindings;
		for (let t = this._targetGroup.nCachedObjects_, n = e.length; t !== n; ++t) e[t].bind();
	}
	unbind() {
		let e = this._bindings;
		for (let t = this._targetGroup.nCachedObjects_, n = e.length; t !== n; ++t) e[t].unbind();
	}
}, Xa = class e {
	constructor(t, n, r) {
		this.path = n, this.parsedPath = r || e.parseTrackName(n), this.node = e.findNode(t, this.parsedPath.nodeName), this.rootNode = t, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
	}
	static create(t, n, r) {
		return t && t.isAnimationObjectGroup ? new e.Composite(t, n, r) : new e(t, n, r);
	}
	static sanitizeNodeName(e) {
		return e.replace(/\s/g, "_").replace(Ba, "");
	}
	static parseTrackName(e) {
		let t = qa.exec(e);
		if (t === null) throw Error("THREE.PropertyBinding: Cannot parse trackName: " + e);
		let n = {
			nodeName: t[2],
			objectName: t[3],
			objectIndex: t[4],
			propertyName: t[5],
			propertyIndex: t[6]
		}, r = n.nodeName && n.nodeName.lastIndexOf(".");
		if (r !== void 0 && r !== -1) {
			let e = n.nodeName.substring(r + 1);
			Ja.indexOf(e) !== -1 && (n.nodeName = n.nodeName.substring(0, r), n.objectName = e);
		}
		if (n.propertyName === null || n.propertyName.length === 0) throw Error("THREE.PropertyBinding: can not parse propertyName from trackName: " + e);
		return n;
	}
	static findNode(e, t) {
		if (t === void 0 || t === "" || t === "." || t === -1 || t === e.name || t === e.uuid) return e;
		if (e.skeleton) {
			let n = e.skeleton.getBoneByName(t);
			if (n !== void 0) return n;
		}
		if (e.children) {
			let n = function(e) {
				for (let r = 0; r < e.length; r++) {
					let i = e[r];
					if (i.name === t || i.uuid === t) return i;
					let a = n(i.children);
					if (a) return a;
				}
				return null;
			}, r = n(e.children);
			if (r) return r;
		}
		return null;
	}
	_getValue_unavailable() {}
	_setValue_unavailable() {}
	_getValue_direct(e, t) {
		e[t] = this.targetObject[this.propertyName];
	}
	_getValue_array(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) e[t++] = n[r];
	}
	_getValue_arrayElement(e, t) {
		e[t] = this.resolvedProperty[this.propertyIndex];
	}
	_getValue_toArray(e, t) {
		this.resolvedProperty.toArray(e, t);
	}
	_setValue_direct(e, t) {
		this.targetObject[this.propertyName] = e[t];
	}
	_setValue_direct_setNeedsUpdate(e, t) {
		this.targetObject[this.propertyName] = e[t], this.targetObject.needsUpdate = !0;
	}
	_setValue_direct_setMatrixWorldNeedsUpdate(e, t) {
		this.targetObject[this.propertyName] = e[t], this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_setValue_array(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) n[r] = e[t++];
	}
	_setValue_array_setNeedsUpdate(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) n[r] = e[t++];
		this.targetObject.needsUpdate = !0;
	}
	_setValue_array_setMatrixWorldNeedsUpdate(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) n[r] = e[t++];
		this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_setValue_arrayElement(e, t) {
		this.resolvedProperty[this.propertyIndex] = e[t];
	}
	_setValue_arrayElement_setNeedsUpdate(e, t) {
		this.resolvedProperty[this.propertyIndex] = e[t], this.targetObject.needsUpdate = !0;
	}
	_setValue_arrayElement_setMatrixWorldNeedsUpdate(e, t) {
		this.resolvedProperty[this.propertyIndex] = e[t], this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_setValue_fromArray(e, t) {
		this.resolvedProperty.fromArray(e, t);
	}
	_setValue_fromArray_setNeedsUpdate(e, t) {
		this.resolvedProperty.fromArray(e, t), this.targetObject.needsUpdate = !0;
	}
	_setValue_fromArray_setMatrixWorldNeedsUpdate(e, t) {
		this.resolvedProperty.fromArray(e, t), this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_getValue_unbound(e, t) {
		this.bind(), this.getValue(e, t);
	}
	_setValue_unbound(e, t) {
		this.bind(), this.setValue(e, t);
	}
	bind() {
		let t = this.node, n = this.parsedPath, r = n.objectName, i = n.propertyName, a = n.propertyIndex;
		if (t || (t = e.findNode(this.rootNode, n.nodeName), this.node = t), this.getValue = this._getValue_unavailable, this.setValue = this._setValue_unavailable, !t) {
			W("PropertyBinding: No target node found for track: " + this.path + ".");
			return;
		}
		if (r) {
			let e = n.objectIndex;
			switch (r) {
				case "materials":
					if (!t.material) {
						G("PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!t.material.materials) {
						G("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.", this);
						return;
					}
					t = t.material.materials;
					break;
				case "bones":
					if (!t.skeleton) {
						G("PropertyBinding: Can not bind to bones as node does not have a skeleton.", this);
						return;
					}
					t = t.skeleton.bones;
					for (let n = 0; n < t.length; n++) if (t[n].name === e) {
						e = n;
						break;
					}
					break;
				case "map":
					if ("map" in t) {
						t = t.map;
						break;
					}
					if (!t.material) {
						G("PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!t.material.map) {
						G("PropertyBinding: Can not bind to material.map as node.material does not have a map.", this);
						return;
					}
					t = t.material.map;
					break;
				default:
					if (t[r] === void 0) {
						G("PropertyBinding: Can not bind to objectName of node undefined.", this);
						return;
					}
					t = t[r];
			}
			if (e !== void 0) {
				if (t[e] === void 0) {
					G("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.", this, t);
					return;
				}
				t = t[e];
			}
		}
		let o = t[i];
		if (o === void 0) {
			let e = n.nodeName;
			G("PropertyBinding: Trying to update property for track: " + e + "." + i + " but it wasn't found.", t);
			return;
		}
		let s = this.Versioning.None;
		this.targetObject = t, t.isMaterial === !0 ? s = this.Versioning.NeedsUpdate : t.isObject3D === !0 && (s = this.Versioning.MatrixWorldNeedsUpdate);
		let c = this.BindingType.Direct;
		if (a !== void 0) {
			if (i === "morphTargetInfluences") {
				if (!t.geometry) {
					G("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.", this);
					return;
				}
				if (!t.geometry.morphAttributes) {
					G("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.", this);
					return;
				}
				t.morphTargetDictionary[a] !== void 0 && (a = t.morphTargetDictionary[a]);
			}
			c = this.BindingType.ArrayElement, this.resolvedProperty = o, this.propertyIndex = a;
		} else o.fromArray !== void 0 && o.toArray !== void 0 ? (c = this.BindingType.HasFromToArray, this.resolvedProperty = o) : Array.isArray(o) ? (c = this.BindingType.EntireArray, this.resolvedProperty = o) : this.propertyName = i;
		this.getValue = this.GetterByBindingType[c], this.setValue = this.SetterByBindingTypeAndVersioning[c][s];
	}
	unbind() {
		this.node = null, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
	}
};
Xa.Composite = Ya, Xa.prototype.BindingType = {
	Direct: 0,
	EntireArray: 1,
	ArrayElement: 2,
	HasFromToArray: 3
}, Xa.prototype.Versioning = {
	None: 0,
	NeedsUpdate: 1,
	MatrixWorldNeedsUpdate: 2
}, Xa.prototype.GetterByBindingType = [
	Xa.prototype._getValue_direct,
	Xa.prototype._getValue_array,
	Xa.prototype._getValue_arrayElement,
	Xa.prototype._getValue_toArray
], Xa.prototype.SetterByBindingTypeAndVersioning = [
	[
		Xa.prototype._setValue_direct,
		Xa.prototype._setValue_direct_setNeedsUpdate,
		Xa.prototype._setValue_direct_setMatrixWorldNeedsUpdate
	],
	[
		Xa.prototype._setValue_array,
		Xa.prototype._setValue_array_setNeedsUpdate,
		Xa.prototype._setValue_array_setMatrixWorldNeedsUpdate
	],
	[
		Xa.prototype._setValue_arrayElement,
		Xa.prototype._setValue_arrayElement_setNeedsUpdate,
		Xa.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate
	],
	[
		Xa.prototype._setValue_fromArray,
		Xa.prototype._setValue_fromArray_setNeedsUpdate,
		Xa.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate
	]
], M = class {
	constructor(e, t, n, r) {
		this.elements = [
			1,
			0,
			0,
			1
		], e !== void 0 && this.set(e, t, n, r);
	}
	identity() {
		return this.set(1, 0, 0, 1), this;
	}
	fromArray(e, t = 0) {
		for (let n = 0; n < 4; n++) this.elements[n] = e[n + t];
		return this;
	}
	set(e, t, n, r) {
		let i = this.elements;
		return i[0] = e, i[2] = t, i[1] = n, i[3] = r, this;
	}
}, M.prototype.isMatrix2 = !0;
var Za = class extends Nt {
	constructor(e, t = null) {
		super(), this.object = e, this.domElement = t, this.enabled = !0, this.state = -1, this.keys = {}, this.mouseButtons = {
			LEFT: null,
			MIDDLE: null,
			RIGHT: null
		}, this.touches = {
			ONE: null,
			TWO: null
		};
	}
	connect(e) {
		this.domElement !== null && this.disconnect(), this.domElement = e;
	}
	disconnect() {}
	dispose() {}
	update() {}
};
function Qa(e, t, n, r) {
	let i = $a(r);
	switch (n) {
		case ye: return e * t;
		case we: return e * t / i.components * i.byteLength;
		case Te: return e * t / i.components * i.byteLength;
		case Ee: return e * t * 2 / i.components * i.byteLength;
		case De: return e * t * 2 / i.components * i.byteLength;
		case be: return e * t * 3 / i.components * i.byteLength;
		case xe: return e * t * 4 / i.components * i.byteLength;
		case Oe: return e * t * 4 / i.components * i.byteLength;
		case ke:
		case B: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 8;
		case Ae:
		case je: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
		case V:
		case H: return Math.max(e, 16) * Math.max(t, 8) / 4;
		case Me:
		case Ne: return Math.max(e, 8) * Math.max(t, 8) / 2;
		case U:
		case Pe:
		case Ie:
		case Le: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 8;
		case Fe:
		case Re:
		case ze: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
		case Be: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
		case Ve: return Math.floor((e + 4) / 5) * Math.floor((t + 3) / 4) * 16;
		case He: return Math.floor((e + 4) / 5) * Math.floor((t + 4) / 5) * 16;
		case Ue: return Math.floor((e + 5) / 6) * Math.floor((t + 4) / 5) * 16;
		case We: return Math.floor((e + 5) / 6) * Math.floor((t + 5) / 6) * 16;
		case Ge: return Math.floor((e + 7) / 8) * Math.floor((t + 4) / 5) * 16;
		case Ke: return Math.floor((e + 7) / 8) * Math.floor((t + 5) / 6) * 16;
		case qe: return Math.floor((e + 7) / 8) * Math.floor((t + 7) / 8) * 16;
		case Je: return Math.floor((e + 9) / 10) * Math.floor((t + 4) / 5) * 16;
		case Ye: return Math.floor((e + 9) / 10) * Math.floor((t + 5) / 6) * 16;
		case Xe: return Math.floor((e + 9) / 10) * Math.floor((t + 7) / 8) * 16;
		case Ze: return Math.floor((e + 9) / 10) * Math.floor((t + 9) / 10) * 16;
		case Qe: return Math.floor((e + 11) / 12) * Math.floor((t + 9) / 10) * 16;
		case $e: return Math.floor((e + 11) / 12) * Math.floor((t + 11) / 12) * 16;
		case et:
		case tt:
		case nt: return Math.ceil(e / 4) * Math.ceil(t / 4) * 16;
		case rt:
		case it: return Math.ceil(e / 4) * Math.ceil(t / 4) * 8;
		case at:
		case ot: return Math.ceil(e / 4) * Math.ceil(t / 4) * 16;
	}
	throw Error(`Unable to determine texture byte length for ${n} format.`);
}
function $a(e) {
	switch (e) {
		case oe:
		case se: return {
			byteLength: 1,
			components: 1
		};
		case le:
		case ce:
		case pe: return {
			byteLength: 2,
			components: 1
		};
		case me:
		case he: return {
			byteLength: 2,
			components: 4
		};
		case de:
		case ue:
		case fe: return {
			byteLength: 4,
			components: 1
		};
		case _e:
		case ve: return {
			byteLength: 4,
			components: 3
		};
	}
	throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`);
}
typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: { revision: "187" } })), typeof window < "u" && (window.__THREE__ ? W("WARNING: Multiple instances of Three.js being imported.") : window.__THREE__ = "187");
// node_modules/three/build/three.module.js
function eo() {
	let e = null, t = !1, n = null, r = null;
	function i(t, a) {
		r = e.requestAnimationFrame(i), n(t, a);
	}
	return {
		start: function() {
			t !== !0 && n !== null && e !== null && (r = e.requestAnimationFrame(i), t = !0);
		},
		stop: function() {
			e !== null && e.cancelAnimationFrame(r), t = !1;
		},
		setAnimationLoop: function(e) {
			n = e;
		},
		setContext: function(t) {
			e = t;
		}
	};
}
function to(e) {
	let t = /* @__PURE__ */ new WeakMap();
	function n(t, n) {
		let r = t.array, i = t.usage, a = r.byteLength, o = e.createBuffer();
		e.bindBuffer(n, o), e.bufferData(n, r, i), t.onUploadCallback();
		let s;
		if (r instanceof Float32Array) s = e.FLOAT;
		else if (typeof Float16Array < "u" && r instanceof Float16Array) s = e.HALF_FLOAT;
		else if (r instanceof Uint16Array) s = t.isFloat16BufferAttribute ? e.HALF_FLOAT : e.UNSIGNED_SHORT;
		else if (r instanceof Int16Array) s = e.SHORT;
		else if (r instanceof Uint32Array) s = e.UNSIGNED_INT;
		else if (r instanceof Int32Array) s = e.INT;
		else if (r instanceof Int8Array) s = e.BYTE;
		else if (r instanceof Uint8Array) s = e.UNSIGNED_BYTE;
		else if (r instanceof Uint8ClampedArray) s = e.UNSIGNED_BYTE;
		else throw Error("THREE.WebGLAttributes: Unsupported buffer data format: " + r);
		return {
			buffer: o,
			type: s,
			bytesPerElement: r.BYTES_PER_ELEMENT,
			version: t.version,
			size: a
		};
	}
	function r(t, n, r) {
		let i = n.array, a = n.updateRanges;
		if (e.bindBuffer(r, t), a.length === 0) e.bufferSubData(r, 0, i);
		else {
			a.sort((e, t) => e.start - t.start);
			let t = 0;
			for (let e = 1; e < a.length; e++) {
				let n = a[t], r = a[e];
				r.start <= n.start + n.count + 1 ? n.count = Math.max(n.count, r.start + r.count - n.start) : (++t, a[t] = r);
			}
			a.length = t + 1;
			for (let t = 0, n = a.length; t < n; t++) {
				let n = a[t];
				e.bufferSubData(r, n.start * i.BYTES_PER_ELEMENT, i, n.start, n.count);
			}
			n.clearUpdateRanges();
		}
		n.onUploadCallback();
	}
	function i(e) {
		return e.isInterleavedBufferAttribute && (e = e.data), t.get(e);
	}
	function a(n) {
		n.isInterleavedBufferAttribute && (n = n.data);
		let r = t.get(n);
		r && (e.deleteBuffer(r.buffer), t.delete(n));
	}
	function o(e, i) {
		if (e.isInterleavedBufferAttribute && (e = e.data), e.isGLBufferAttribute) {
			let n = t.get(e);
			(!n || n.version < e.version) && t.set(e, {
				buffer: e.buffer,
				type: e.type,
				bytesPerElement: e.elementSize,
				version: e.version
			});
			return;
		}
		let a = t.get(e);
		if (a === void 0) t.set(e, n(e, i));
		else if (a.version < e.version) {
			if (a.size !== e.array.byteLength) throw Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");
			r(a.buffer, e, i), a.version = e.version;
		}
	}
	return {
		get: i,
		remove: a,
		update: o
	};
}
var X = {
	alphahash_fragment: "#ifdef USE_ALPHAHASH\n	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;\n#endif",
	alphahash_pars_fragment: "#ifdef USE_ALPHAHASH\n	const float ALPHA_HASH_SCALE = 0.05;\n	float hash2D( vec2 value ) {\n		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );\n	}\n	float hash3D( vec3 value ) {\n		return hash2D( vec2( hash2D( value.xy ), value.z ) );\n	}\n	float getAlphaHashThreshold( vec3 position ) {\n		float maxDeriv = max(\n			length( dFdx( position.xyz ) ),\n			length( dFdy( position.xyz ) )\n		);\n		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );\n		vec2 pixScales = vec2(\n			exp2( floor( log2( pixScale ) ) ),\n			exp2( ceil( log2( pixScale ) ) )\n		);\n		vec2 alpha = vec2(\n			hash3D( floor( pixScales.x * position.xyz ) ),\n			hash3D( floor( pixScales.y * position.xyz ) )\n		);\n		float lerpFactor = fract( log2( pixScale ) );\n		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;\n		float a = min( lerpFactor, 1.0 - lerpFactor );\n		vec3 cases = vec3(\n			x * x / ( 2.0 * a * ( 1.0 - a ) ),\n			( x - 0.5 * a ) / ( 1.0 - a ),\n			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )\n		);\n		float threshold = ( x < ( 1.0 - a ) )\n			? ( ( x < a ) ? cases.x : cases.y )\n			: cases.z;\n		return clamp( threshold , 1.0e-6, 1.0 );\n	}\n#endif",
	alphamap_fragment: "#ifdef USE_ALPHAMAP\n	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;\n#endif",
	alphamap_pars_fragment: "#ifdef USE_ALPHAMAP\n	uniform sampler2D alphaMap;\n#endif",
	alphatest_fragment: "#ifdef USE_ALPHATEST\n	#ifdef ALPHA_TO_COVERAGE\n	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );\n	if ( diffuseColor.a == 0.0 ) discard;\n	#else\n	if ( diffuseColor.a < alphaTest ) discard;\n	#endif\n#endif",
	alphatest_pars_fragment: "#ifdef USE_ALPHATEST\n	uniform float alphaTest;\n#endif",
	aomap_fragment: "#ifdef USE_AOMAP\n	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;\n	reflectedLight.indirectDiffuse *= ambientOcclusion;\n	#if defined( USE_CLEARCOAT ) \n		clearcoatSpecularIndirect *= ambientOcclusion;\n	#endif\n	#if defined( USE_SHEEN ) \n		sheenSpecularIndirect *= ambientOcclusion;\n	#endif\n	#if defined( USE_ENVMAP ) && defined( STANDARD )\n		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );\n		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );\n	#endif\n#endif",
	aomap_pars_fragment: "#ifdef USE_AOMAP\n	uniform sampler2D aoMap;\n	uniform float aoMapIntensity;\n#endif",
	batching_pars_vertex: "#ifdef USE_BATCHING\n	#if ! defined( GL_ANGLE_multi_draw )\n	#define gl_DrawID _gl_DrawID\n	uniform int _gl_DrawID;\n	#endif\n	uniform highp sampler2D batchingTexture;\n	uniform highp usampler2D batchingIdTexture;\n	mat4 getBatchingMatrix( const in float i ) {\n		int size = textureSize( batchingTexture, 0 ).x;\n		int j = int( i ) * 4;\n		int x = j % size;\n		int y = j / size;\n		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );\n		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );\n		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );\n		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );\n		return mat4( v1, v2, v3, v4 );\n	}\n	float getIndirectIndex( const in int i ) {\n		int size = textureSize( batchingIdTexture, 0 ).x;\n		int x = i % size;\n		int y = i / size;\n		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );\n	}\n#endif\n#ifdef USE_BATCHING_COLOR\n	uniform sampler2D batchingColorTexture;\n	vec4 getBatchingColor( const in float i ) {\n		int size = textureSize( batchingColorTexture, 0 ).x;\n		int j = int( i );\n		int x = j % size;\n		int y = j / size;\n		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );\n	}\n#endif",
	batching_vertex: "#ifdef USE_BATCHING\n	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );\n#endif",
	begin_vertex: "vec3 transformed = vec3( position );\n#ifdef USE_ALPHAHASH\n	vPosition = vec3( position );\n#endif",
	beginnormal_vertex: "vec3 objectNormal = vec3( normal );\n#ifdef USE_TANGENT\n	vec3 objectTangent = vec3( tangent.xyz );\n#endif",
	bsdfs: "float G_BlinnPhong_Implicit( ) {\n	return 0.25;\n}\nfloat D_BlinnPhong( const in float shininess, const in float dotNH ) {\n	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );\n}\nvec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {\n	vec3 halfDir = normalize( lightDir + viewDir );\n	float dotNH = saturate( dot( normal, halfDir ) );\n	float dotVH = saturate( dot( viewDir, halfDir ) );\n	vec3 F = F_Schlick( specularColor, 1.0, dotVH );\n	float G = G_BlinnPhong_Implicit( );\n	float D = D_BlinnPhong( shininess, dotNH );\n	return F * ( G * D );\n} // validated",
	iridescence_fragment: "#ifdef USE_IRIDESCENCE\n	const mat3 XYZ_TO_REC709 = mat3(\n		 3.2404542, -0.9692660,  0.0556434,\n		-1.5371385,  1.8760108, -0.2040259,\n		-0.4985314,  0.0415560,  1.0572252\n	);\n	vec3 Fresnel0ToIor( vec3 fresnel0 ) {\n		vec3 sqrtF0 = sqrt( fresnel0 );\n		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );\n	}\n	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {\n		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );\n	}\n	float IorToFresnel0( float transmittedIor, float incidentIor ) {\n		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));\n	}\n	vec3 evalSensitivity( float OPD, vec3 shift ) {\n		float phase = 2.0 * PI * OPD * 1.0e-9;\n		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );\n		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );\n		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );\n		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );\n		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );\n		xyz /= 1.0685e-7;\n		vec3 rgb = XYZ_TO_REC709 * xyz;\n		return rgb;\n	}\n	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {\n		vec3 I;\n		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );\n		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );\n		float cosTheta2Sq = 1.0 - sinTheta2Sq;\n		if ( cosTheta2Sq < 0.0 ) {\n			return vec3( 1.0 );\n		}\n		float cosTheta2 = sqrt( cosTheta2Sq );\n		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );\n		float R12 = F_Schlick( R0, 1.0, cosTheta1 );\n		float T121 = 1.0 - R12;\n		float phi12 = 0.0;\n		if ( iridescenceIOR < outsideIOR ) phi12 = PI;\n		float phi21 = PI - phi12;\n		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );\n		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );\n		vec3 phi23 = vec3( 0.0 );\n		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;\n		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;\n		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;\n		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;\n		vec3 phi = vec3( phi21 ) + phi23;\n		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );\n		vec3 r123 = sqrt( R123 );\n		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );\n		vec3 C0 = R12 + Rs;\n		I = C0;\n		vec3 Cm = Rs - T121;\n		for ( int m = 1; m <= 2; ++ m ) {\n			Cm *= r123;\n			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );\n			I += Cm * Sm;\n		}\n		return max( I, vec3( 0.0 ) );\n	}\n#endif",
	bumpmap_pars_fragment: "#ifdef USE_BUMPMAP\n	uniform sampler2D bumpMap;\n	uniform float bumpScale;\n	vec2 dHdxy_fwd() {\n		vec2 dSTdx = dFdx( vBumpMapUv );\n		vec2 dSTdy = dFdy( vBumpMapUv );\n		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;\n		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;\n		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;\n		return vec2( dBx, dBy );\n	}\n	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {\n		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );\n		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );\n		vec3 vN = surf_norm;\n		vec3 R1 = cross( vSigmaY, vN );\n		vec3 R2 = cross( vN, vSigmaX );\n		float fDet = dot( vSigmaX, R1 ) * faceDirection;\n		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );\n		return normalize( abs( fDet ) * surf_norm - vGrad );\n	}\n#endif",
	clipping_planes_fragment: "#if NUM_CLIPPING_PLANES > 0\n	vec4 plane;\n	#ifdef ALPHA_TO_COVERAGE\n		float distanceToPlane, distanceGradient;\n		float clipOpacity = 1.0;\n		#pragma unroll_loop_start\n		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {\n			plane = clippingPlanes[ i ];\n			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;\n			distanceGradient = fwidth( distanceToPlane ) / 2.0;\n			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );\n			if ( clipOpacity == 0.0 ) discard;\n		}\n		#pragma unroll_loop_end\n		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES\n			float unionClipOpacity = 1.0;\n			#pragma unroll_loop_start\n			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {\n				plane = clippingPlanes[ i ];\n				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;\n				distanceGradient = fwidth( distanceToPlane ) / 2.0;\n				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );\n			}\n			#pragma unroll_loop_end\n			clipOpacity *= 1.0 - unionClipOpacity;\n		#endif\n		diffuseColor.a *= clipOpacity;\n		if ( diffuseColor.a == 0.0 ) discard;\n	#else\n		#pragma unroll_loop_start\n		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {\n			plane = clippingPlanes[ i ];\n			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;\n		}\n		#pragma unroll_loop_end\n		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES\n			bool clipped = true;\n			#pragma unroll_loop_start\n			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {\n				plane = clippingPlanes[ i ];\n				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;\n			}\n			#pragma unroll_loop_end\n			if ( clipped ) discard;\n		#endif\n	#endif\n#endif",
	clipping_planes_pars_fragment: "#if NUM_CLIPPING_PLANES > 0\n	varying vec3 vClipPosition;\n	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];\n#endif",
	clipping_planes_pars_vertex: "#if NUM_CLIPPING_PLANES > 0\n	varying vec3 vClipPosition;\n#endif",
	clipping_planes_vertex: "#if NUM_CLIPPING_PLANES > 0\n	vClipPosition = - mvPosition.xyz;\n#endif",
	color_fragment: "#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )\n	diffuseColor *= vColor;\n#endif",
	color_pars_fragment: "#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )\n	varying vec4 vColor;\n#endif",
	color_pars_vertex: "#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )\n	varying vec4 vColor;\n#endif",
	color_vertex: "#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )\n	vColor = vec4( 1.0 );\n#endif\n#ifdef USE_COLOR_ALPHA\n	vColor *= color;\n#elif defined( USE_COLOR )\n	vColor.rgb *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\n	vColor.rgb *= instanceColor.rgb;\n#endif\n#ifdef USE_BATCHING_COLOR\n	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );\n#endif",
	common: "#define PI 3.141592653589793\n#define PI2 6.283185307179586\n#define PI_HALF 1.5707963267948966\n#define RECIPROCAL_PI 0.3183098861837907\n#define RECIPROCAL_PI2 0.15915494309189535\n#define EPSILON 1e-6\n#ifndef saturate\n#define saturate( a ) clamp( a, 0.0, 1.0 )\n#endif\n#define whiteComplement( a ) ( 1.0 - saturate( a ) )\nfloat pow2( const in float x ) { return x*x; }\nvec3 pow2( const in vec3 x ) { return x*x; }\nfloat pow3( const in float x ) { return x*x*x; }\nfloat pow4( const in float x ) { float x2 = x*x; return x2*x2; }\nfloat max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }\nfloat average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }\nhighp float rand( const in vec2 uv ) {\n	const highp float a = 12.9898, b = 78.233, c = 43758.5453;\n	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );\n	return fract( sin( sn ) * c );\n}\n#ifdef HIGH_PRECISION\n	float precisionSafeLength( vec3 v ) { return length( v ); }\n#else\n	float precisionSafeLength( vec3 v ) {\n		float maxComponent = max3( abs( v ) );\n		return length( v / maxComponent ) * maxComponent;\n	}\n#endif\nstruct IncidentLight {\n	vec3 color;\n	vec3 direction;\n	bool visible;\n};\nstruct ReflectedLight {\n	vec3 directDiffuse;\n	vec3 directSpecular;\n	vec3 indirectDiffuse;\n	vec3 indirectSpecular;\n};\n#ifdef USE_ALPHAHASH\n	varying vec3 vPosition;\n#endif\nvec3 transformDirection( in vec3 dir, in mat4 matrix ) {\n	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );\n}\n#define inverseTransformDirection transformDirectionByInverseViewMatrix\nvec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {\n	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );\n}\nvec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {\n	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );\n}\nbool isPerspectiveMatrix( mat4 m ) {\n	return m[ 2 ][ 3 ] == - 1.0;\n}\nvec2 equirectUv( in vec3 dir ) {\n	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;\n	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;\n	return vec2( u, v );\n}\nvec3 BRDF_Lambert( const in vec3 diffuseColor ) {\n	return RECIPROCAL_PI * diffuseColor;\n}\nvec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {\n	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );\n	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );\n}\nfloat F_Schlick( const in float f0, const in float f90, const in float dotVH ) {\n	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );\n	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );\n} // validated",
	defaultnormal_vertex: "vec3 transformedNormal = objectNormal;\n#ifdef USE_TANGENT\n	vec3 transformedTangent = objectTangent;\n#endif\n#ifdef USE_BATCHING\n	mat3 bm = mat3( batchingMatrix );\n	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );\n	transformedNormal = bm * transformedNormal;\n	#ifdef USE_TANGENT\n		transformedTangent = bm * transformedTangent;\n	#endif\n#endif\n#ifdef USE_INSTANCING\n	mat3 im = mat3( instanceMatrix );\n	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );\n	transformedNormal = im * transformedNormal;\n	#ifdef USE_TANGENT\n		transformedTangent = im * transformedTangent;\n	#endif\n#endif\ntransformedNormal = normalMatrix * transformedNormal;\n#ifdef FLIP_SIDED\n	transformedNormal = - transformedNormal;\n#endif\n#ifdef USE_TANGENT\n	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;\n#endif",
	displacementmap_pars_vertex: "#ifdef USE_DISPLACEMENTMAP\n	uniform sampler2D displacementMap;\n	uniform float displacementScale;\n	uniform float displacementBias;\n#endif",
	displacementmap_vertex: "#ifdef USE_DISPLACEMENTMAP\n	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );\n#endif",
	emissivemap_fragment: "#ifdef USE_EMISSIVEMAP\n	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );\n	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE\n		emissiveColor = sRGBTransferEOTF( emissiveColor );\n	#endif\n	totalEmissiveRadiance *= emissiveColor.rgb;\n#endif",
	emissivemap_pars_fragment: "#ifdef USE_EMISSIVEMAP\n	uniform sampler2D emissiveMap;\n#endif",
	colorspace_fragment: "gl_FragColor = linearToOutputTexel( gl_FragColor );",
	colorspace_pars_fragment: "vec4 LinearTransferOETF( in vec4 value ) {\n	return value;\n}\nvec4 sRGBTransferEOTF( in vec4 value ) {\n	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );\n}\nvec4 sRGBTransferOETF( in vec4 value ) {\n	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );\n}",
	envmap_fragment: "#ifdef USE_ENVMAP\n	#ifdef ENV_WORLDPOS\n		vec3 cameraToFrag;\n		if ( isOrthographic ) {\n			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );\n		} else {\n			cameraToFrag = normalize( vWorldPosition - cameraPosition );\n		}\n		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );\n		#ifdef ENVMAP_MODE_REFLECTION\n			vec3 reflectVec = reflect( cameraToFrag, worldNormal );\n		#else\n			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );\n		#endif\n	#else\n		vec3 reflectVec = vReflect;\n	#endif\n	#ifdef ENVMAP_TYPE_CUBE\n		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );\n		#ifdef ENVMAP_BLENDING_MULTIPLY\n			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );\n		#elif defined( ENVMAP_BLENDING_MIX )\n			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );\n		#elif defined( ENVMAP_BLENDING_ADD )\n			outgoingLight += envColor.xyz * specularStrength * reflectivity;\n		#endif\n	#endif\n#endif",
	envmap_common_pars_fragment: "#ifdef USE_ENVMAP\n	uniform float envMapIntensity;\n	uniform mat3 envMapRotation;\n	uniform samplerCube envMap;\n	#ifdef ENVMAP_TYPE_PMREM\n		float roughnessToMip( const in float roughness ) {\n			float r = clamp( roughness, 0.0, 1.0 );\n			return ENVMAP_MAX_LOD * r * ( 2.0 - r );\n		}\n	#endif\n#endif",
	envmap_pars_fragment: "#ifdef USE_ENVMAP\n	uniform float reflectivity;\n	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )\n		#define ENV_WORLDPOS\n	#endif\n	#ifdef ENV_WORLDPOS\n		varying vec3 vWorldPosition;\n		uniform float refractionRatio;\n	#else\n		varying vec3 vReflect;\n	#endif\n#endif",
	envmap_pars_vertex: "#ifdef USE_ENVMAP\n	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )\n		#define ENV_WORLDPOS\n	#endif\n	#ifdef ENV_WORLDPOS\n		\n		varying vec3 vWorldPosition;\n	#else\n		varying vec3 vReflect;\n		uniform float refractionRatio;\n	#endif\n#endif",
	envmap_physical_pars_fragment: "#ifdef USE_ENVMAP\n	vec3 getIBLIrradiance( const in vec3 normal ) {\n		#ifdef ENVMAP_TYPE_PMREM\n			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );\n			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );\n			return PI * envMapColor.rgb * envMapIntensity;\n		#else\n			return vec3( 0.0 );\n		#endif\n	}\n	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {\n		#ifdef ENVMAP_TYPE_PMREM\n			vec3 reflectVec = reflect( - viewDir, normal );\n			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );\n			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );\n			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );\n			return envMapColor.rgb * envMapIntensity;\n		#else\n			return vec3( 0.0 );\n		#endif\n	}\n	#ifdef USE_RETROREFLECTION\n		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {\n			#ifdef ENVMAP_TYPE_PMREM\n				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );\n				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );\n				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );\n				return envMapColor.rgb * envMapIntensity;\n			#else\n				return vec3( 0.0 );\n			#endif\n		}\n	#endif\n	#ifdef USE_ANISOTROPY\n		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {\n			#ifdef ENVMAP_TYPE_PMREM\n				vec3 bentNormal = cross( bitangent, viewDir );\n				bentNormal = normalize( cross( bentNormal, bitangent ) );\n				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );\n				return getIBLRadiance( viewDir, bentNormal, roughness );\n			#else\n				return vec3( 0.0 );\n			#endif\n		}\n		#ifdef USE_RETROREFLECTION\n			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {\n				#ifdef ENVMAP_TYPE_PMREM\n					vec3 bentNormal = cross( bitangent, viewDir );\n					bentNormal = normalize( cross( bentNormal, bitangent ) );\n					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );\n					return getIBLRetroRadiance( viewDir, bentNormal, roughness );\n				#else\n					return vec3( 0.0 );\n				#endif\n			}\n		#endif\n	#endif\n#endif",
	envmap_vertex: "#ifdef USE_ENVMAP\n	#ifdef ENV_WORLDPOS\n		vWorldPosition = worldPosition.xyz;\n	#else\n		vec3 cameraToVertex;\n		if ( isOrthographic ) {\n			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );\n		} else {\n			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );\n		}\n		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );\n		#ifdef ENVMAP_MODE_REFLECTION\n			vReflect = reflect( cameraToVertex, worldNormal );\n		#else\n			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );\n		#endif\n	#endif\n#endif",
	fog_vertex: "#ifdef USE_FOG\n	vFogDepth = - mvPosition.z;\n#endif",
	fog_pars_vertex: "#ifdef USE_FOG\n	varying float vFogDepth;\n#endif",
	fog_fragment: "#ifdef USE_FOG\n	#ifdef FOG_EXP2\n		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n	#else\n		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );\n	#endif\n	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );\n#endif",
	fog_pars_fragment: "#ifdef USE_FOG\n	uniform vec3 fogColor;\n	varying float vFogDepth;\n	#ifdef FOG_EXP2\n		uniform float fogDensity;\n	#else\n		uniform float fogNear;\n		uniform float fogFar;\n	#endif\n#endif",
	gradientmap_pars_fragment: "#ifdef USE_GRADIENTMAP\n	uniform sampler2D gradientMap;\n#endif\nvec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {\n	float dotNL = dot( normal, lightDirection );\n	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );\n	#ifdef USE_GRADIENTMAP\n		return vec3( texture2D( gradientMap, coord ).r );\n	#else\n		vec2 fw = fwidth( coord ) * 0.5;\n		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );\n	#endif\n}",
	lightmap_pars_fragment: "#ifdef USE_LIGHTMAP\n	uniform sampler2D lightMap;\n	uniform float lightMapIntensity;\n#endif",
	lights_lambert_fragment: "LambertMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb;\nmaterial.specularStrength = specularStrength;",
	lights_lambert_pars_fragment: "varying vec3 vViewPosition;\nstruct LambertMaterial {\n	vec3 diffuseColor;\n	float specularStrength;\n};\nvoid RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {\n	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n	vec3 irradiance = dotNL * directLight.color;\n	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\nvoid RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {\n	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\n#define RE_Direct				RE_Direct_Lambert\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert",
	lights_pars_begin: "uniform bool receiveShadow;\nuniform vec3 ambientLightColor;\n#if defined( USE_LIGHT_PROBES )\n	uniform vec3 lightProbe[ 9 ];\n#endif\nvec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {\n	float x = normal.x, y = normal.y, z = normal.z;\n	vec3 result = shCoefficients[ 0 ] * 0.886227;\n	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;\n	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;\n	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;\n	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;\n	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;\n	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );\n	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;\n	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );\n	return result;\n}\nvec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {\n	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );\n	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );\n	return irradiance;\n}\nvec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {\n	vec3 irradiance = ambientLightColor;\n	return irradiance;\n}\nfloat getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {\n	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );\n	if ( cutoffDistance > 0.0 ) {\n		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );\n	}\n	return distanceFalloff;\n}\nfloat getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {\n	return smoothstep( coneCosine, penumbraCosine, angleCosine );\n}\n#if NUM_SUN_LIGHTS > 0\n	struct SunLight {\n		vec3 direction;\n		vec3 color;\n	};\n	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];\n	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {\n		light.color = sunLight.color;\n		light.direction = sunLight.direction;\n		light.visible = true;\n	}\n#endif\n#if NUM_DIR_LIGHTS > 0\n	struct DirectionalLight {\n		vec3 direction;\n		vec3 color;\n	};\n	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];\n	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {\n		light.color = directionalLight.color;\n		light.direction = directionalLight.direction;\n		light.visible = true;\n	}\n#endif\n#if NUM_POINT_LIGHTS > 0\n	struct PointLight {\n		vec3 position;\n		vec3 color;\n		float distance;\n		float decay;\n	};\n	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];\n	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {\n		vec3 lVector = pointLight.position - geometryPosition;\n		light.direction = normalize( lVector );\n		float lightDistance = length( lVector );\n		light.color = pointLight.color;\n		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );\n		light.visible = ( light.color != vec3( 0.0 ) );\n	}\n#endif\n#if NUM_SPOT_LIGHTS > 0\n	struct SpotLight {\n		vec3 position;\n		vec3 direction;\n		vec3 color;\n		float distance;\n		float decay;\n		float coneCos;\n		float penumbraCos;\n	};\n	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];\n	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {\n		vec3 lVector = spotLight.position - geometryPosition;\n		light.direction = normalize( lVector );\n		float angleCos = dot( light.direction, spotLight.direction );\n		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );\n		if ( spotAttenuation > 0.0 ) {\n			float lightDistance = length( lVector );\n			light.color = spotLight.color * spotAttenuation;\n			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );\n			light.visible = ( light.color != vec3( 0.0 ) );\n		} else {\n			light.color = vec3( 0.0 );\n			light.visible = false;\n		}\n	}\n#endif\n#if NUM_RECT_AREA_LIGHTS > 0\n	struct RectAreaLight {\n		vec3 color;\n		vec3 position;\n		vec3 halfWidth;\n		vec3 halfHeight;\n	};\n	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;\n	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];\n#endif\n#if NUM_HEMI_LIGHTS > 0\n	struct HemisphereLight {\n		vec3 direction;\n		vec3 skyColor;\n		vec3 groundColor;\n	};\n	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];\n	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {\n		float dotNL = dot( normal, hemiLight.direction );\n		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;\n		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );\n		return irradiance;\n	}\n#endif\n#include <lightprobes_pars_fragment>",
	lights_toon_fragment: "ToonMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb;",
	lights_toon_pars_fragment: "varying vec3 vViewPosition;\nstruct ToonMaterial {\n	vec3 diffuseColor;\n};\nvoid RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {\n	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;\n	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\nvoid RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {\n	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\n#define RE_Direct				RE_Direct_Toon\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon",
	lights_phong_fragment: "BlinnPhongMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb;\nmaterial.specularColor = specular;\nmaterial.specularShininess = shininess;\nmaterial.specularStrength = specularStrength;",
	lights_phong_pars_fragment: "varying vec3 vViewPosition;\nstruct BlinnPhongMaterial {\n	vec3 diffuseColor;\n	vec3 specularColor;\n	float specularShininess;\n	float specularStrength;\n};\nvoid RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {\n	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n	vec3 irradiance = dotNL * directLight.color;\n	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;\n}\nvoid RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {\n	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\n#define RE_Direct				RE_Direct_BlinnPhong\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong",
	lights_physical_fragment: "PhysicalMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb;\nmaterial.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );\nmaterial.metalness = metalnessFactor;\nvec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );\nfloat geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );\nmaterial.roughness = max( roughnessFactor, 0.045 );\nmaterial.roughness += geometryRoughness;\nmaterial.roughness = min( material.roughness, 1.0 );\n#ifdef USE_DIFFUSE_ROUGHNESS\n	float diffuseRoughnessFactor = diffuseRoughness;\n	#ifdef USE_DIFFUSE_ROUGHNESSMAP\n		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;\n	#endif\n	material.diffuseRoughness = saturate( diffuseRoughnessFactor );\n#endif\n#ifdef IOR\n	material.ior = ior;\n	#ifdef USE_SPECULAR\n		float specularIntensityFactor = specularIntensity;\n		vec3 specularColorFactor = specularColor;\n		#ifdef USE_SPECULAR_COLORMAP\n			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;\n		#endif\n		#ifdef USE_SPECULAR_INTENSITYMAP\n			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;\n		#endif\n		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );\n	#else\n		float specularIntensityFactor = 1.0;\n		vec3 specularColorFactor = vec3( 1.0 );\n		material.specularF90 = 1.0;\n	#endif\n	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;\n	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );\n#else\n	material.specularColor = vec3( 0.04 );\n	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );\n	material.specularF90 = 1.0;\n#endif\n#ifdef USE_CLEARCOAT\n	material.clearcoat = clearcoat;\n	material.clearcoatRoughness = clearcoatRoughness;\n	material.clearcoatF0 = vec3( 0.04 );\n	material.clearcoatF90 = 1.0;\n	#ifdef USE_CLEARCOATMAP\n		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;\n	#endif\n	#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;\n	#endif\n	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );\n	material.clearcoatRoughness += geometryRoughness;\n	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );\n#endif\n#ifdef USE_DISPERSION\n	material.dispersion = dispersion;\n#endif\n#ifdef USE_RETROREFLECTION\n	material.retroreflectivity = retroreflectivity;\n#endif\n#ifdef USE_IRIDESCENCE\n	material.iridescence = iridescence;\n	material.iridescenceIOR = iridescenceIOR;\n	#ifdef USE_IRIDESCENCEMAP\n		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;\n	#endif\n	#ifdef USE_IRIDESCENCE_THICKNESSMAP\n		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;\n	#else\n		material.iridescenceThickness = iridescenceThicknessMaximum;\n	#endif\n#endif\n#ifdef USE_SHEEN\n	material.sheenColor = sheenColor;\n	#ifdef USE_SHEEN_COLORMAP\n		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;\n	#endif\n	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );\n	#ifdef USE_SHEEN_ROUGHNESSMAP\n		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;\n	#endif\n#endif\n#ifdef USE_ANISOTROPY\n	#ifdef USE_ANISOTROPYMAP\n		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );\n		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;\n		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;\n	#else\n		vec2 anisotropyV = anisotropyVector;\n	#endif\n	material.anisotropy = length( anisotropyV );\n	if( material.anisotropy == 0.0 ) {\n		anisotropyV = vec2( 1.0, 0.0 );\n	} else {\n		anisotropyV /= material.anisotropy;\n		material.anisotropy = saturate( material.anisotropy );\n	}\n	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );\n	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;\n	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;\n#endif",
	lights_physical_pars_fragment: "uniform sampler2D dfgLUT;\nstruct PhysicalMaterial {\n	vec3 diffuseColor;\n	vec3 diffuseContribution;\n	vec3 specularColor;\n	vec3 specularColorBlended;\n	float roughness;\n	float metalness;\n	float specularF90;\n	float dispersion;\n	vec2 dfg;\n	vec3 multiScatteringCompensation;\n	#ifdef USE_DIFFUSE_ROUGHNESS\n		float diffuseRoughness;\n	#endif\n	#ifdef USE_RETROREFLECTION\n		float retroreflectivity;\n	#endif\n	#ifdef USE_CLEARCOAT\n		float clearcoat;\n		float clearcoatRoughness;\n		vec3 clearcoatF0;\n		float clearcoatF90;\n	#endif\n	#ifdef USE_IRIDESCENCE\n		float iridescence;\n		float iridescenceIOR;\n		float iridescenceThickness;\n		vec3 iridescenceFresnel;\n		vec3 iridescenceF0Dielectric;\n		vec3 iridescenceF0Metallic;\n	#endif\n	#ifdef USE_SHEEN\n		vec3 sheenColor;\n		float sheenRoughness;\n	#endif\n	#ifdef IOR\n		float ior;\n	#endif\n	#ifdef USE_TRANSMISSION\n		float transmission;\n		float transmissionAlpha;\n		float thickness;\n		float attenuationDistance;\n		vec3 attenuationColor;\n	#endif\n	#ifdef USE_ANISOTROPY\n		float anisotropy;\n		float alphaT;\n		vec3 anisotropyT;\n		vec3 anisotropyB;\n	#endif\n};\nvec3 clearcoatSpecularDirect = vec3( 0.0 );\nvec3 clearcoatSpecularIndirect = vec3( 0.0 );\nvec3 sheenSpecularDirect = vec3( 0.0 );\nvec3 sheenSpecularIndirect = vec3(0.0 );\nvec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {\n    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );\n    float x2 = x * x;\n    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );\n    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );\n}\n#ifdef USE_DIFFUSE_ROUGHNESS\n	const float EON_EPSILON = 1e-7;\n	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {\n		float muComp = 1.0 - mu;\n		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );\n		return A * ( 1.0 + roughness * gOverPi );\n	}\n	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {\n		vec3 rho = saturate( diffuseColor );\n		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );\n		float dotNL = saturate( dot( normal, lightDir ) );\n		float dotNV = saturate( dot( normal, viewDir ) );\n		float s = dot( lightDir, viewDir ) - dotNL * dotNV;\n		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;\n		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );\n		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );\n		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );\n		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );\n		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );\n		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );\n		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI\n			* max( EON_EPSILON, 1.0 - albedoV )\n			* max( EON_EPSILON, 1.0 - albedoL )\n			/ max( EON_EPSILON, 1.0 - averageAlbedo );\n		return singleScatter + multiScatter;\n	}\n	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {\n		vec3 rho = saturate( diffuseColor );\n		if ( roughness <= EON_EPSILON ) return rho;\n		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );\n		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );\n		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );\n		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );\n		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );\n	}\n#endif\nfloat V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {\n	float a2 = pow2( alpha );\n	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );\n	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );\n	return 0.5 / max( gv + gl, EPSILON );\n}\nfloat D_GGX( const in float alpha, const in float dotNH ) {\n	float a2 = pow2( alpha );\n	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;\n	return RECIPROCAL_PI * a2 / pow2( denom );\n}\n#ifdef USE_ANISOTROPY\n	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {\n		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );\n		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );\n		return 0.5 / max( gv + gl, EPSILON );\n	}\n	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {\n		float a2 = alphaT * alphaB;\n		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );\n		highp float v2 = dot( v, v );\n		float w2 = a2 / v2;\n		return RECIPROCAL_PI * a2 * pow2 ( w2 );\n	}\n#endif\n#ifdef USE_CLEARCOAT\n	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {\n		vec3 f0 = material.clearcoatF0;\n		float f90 = material.clearcoatF90;\n		float roughness = max( material.clearcoatRoughness, 0.045 );\n		float alpha = pow2( roughness );\n		vec3 halfDir = normalize( lightDir + viewDir );\n		float dotNL = saturate( dot( normal, lightDir ) );\n		float dotNV = saturate( dot( normal, viewDir ) );\n		float dotNH = saturate( dot( normal, halfDir ) );\n		float dotVH = saturate( dot( viewDir, halfDir ) );\n		vec3 F = F_Schlick( f0, f90, dotVH );\n		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );\n		float D = D_GGX( alpha, dotNH );\n		return F * ( V * D );\n	}\n#endif\nvec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {\n	vec3 f0 = material.specularColorBlended;\n	float f90 = material.specularF90;\n	float roughness = max( material.roughness, 0.045 );\n	float alpha = pow2( roughness );\n	vec3 halfDir = normalize( lightDir + viewDir );\n	float dotNL = saturate( dot( normal, lightDir ) );\n	float dotNV = saturate( dot( normal, viewDir ) );\n	float dotNH = saturate( dot( normal, halfDir ) );\n	float dotVH = saturate( dot( viewDir, halfDir ) );\n	vec3 F = F_Schlick( f0, f90, dotVH );\n	#ifdef USE_IRIDESCENCE\n		F = mix( F, material.iridescenceFresnel, material.iridescence );\n	#endif\n	#ifdef USE_ANISOTROPY\n		float dotTL = dot( material.anisotropyT, lightDir );\n		float dotTV = dot( material.anisotropyT, viewDir );\n		float dotTH = dot( material.anisotropyT, halfDir );\n		float dotBL = dot( material.anisotropyB, lightDir );\n		float dotBV = dot( material.anisotropyB, viewDir );\n		float dotBH = dot( material.anisotropyB, halfDir );\n		float alphaT = max( material.alphaT, alpha );\n		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );\n		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );\n	#else\n		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );\n		float D = D_GGX( alpha, dotNH );\n	#endif\n	return F * ( V * D );\n}\nvec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {\n	const float LUT_SIZE = 64.0;\n	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;\n	const float LUT_BIAS = 0.5 / LUT_SIZE;\n	float dotNV = saturate( dot( N, V ) );\n	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );\n	uv = uv * LUT_SCALE + LUT_BIAS;\n	return uv;\n}\nfloat LTC_ClippedSphereFormFactor( const in vec3 f ) {\n	float l = length( f );\n	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );\n}\nvec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {\n	float x = dot( v1, v2 );\n	float y = abs( x );\n	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;\n	float b = 3.4175940 + ( 4.1616724 + y ) * y;\n	float v = a / b;\n	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;\n	return cross( v1, v2 ) * theta_sintheta;\n}\nvec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {\n	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];\n	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];\n	vec3 lightNormal = cross( v1, v2 );\n	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );\n	vec3 T1, T2;\n	T1 = normalize( V - N * dot( V, N ) );\n	T2 = - cross( N, T1 );\n	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );\n	vec3 coords[ 4 ];\n	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );\n	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );\n	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );\n	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );\n	coords[ 0 ] = normalize( coords[ 0 ] );\n	coords[ 1 ] = normalize( coords[ 1 ] );\n	coords[ 2 ] = normalize( coords[ 2 ] );\n	coords[ 3 ] = normalize( coords[ 3 ] );\n	vec3 vectorFormFactor = vec3( 0.0 );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );\n	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );\n	return vec3( result );\n}\n#if defined( USE_SHEEN )\nfloat D_Charlie( float roughness, float dotNH ) {\n	float alpha = pow2( roughness );\n	float invAlpha = 1.0 / alpha;\n	float cos2h = dotNH * dotNH;\n	float sin2h = max( 1.0 - cos2h, 0.0078125 );\n	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );\n}\nfloat V_Neubelt( float dotNV, float dotNL ) {\n	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );\n}\nvec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {\n	vec3 halfDir = normalize( lightDir + viewDir );\n	float dotNL = saturate( dot( normal, lightDir ) );\n	float dotNV = saturate( dot( normal, viewDir ) );\n	float dotNH = saturate( dot( normal, halfDir ) );\n	float D = D_Charlie( sheenRoughness, dotNH );\n	float V = V_Neubelt( dotNV, dotNL );\n	return sheenColor * ( D * V );\n}\n#endif\nfloat IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {\n	float dotNV = saturate( dot( normal, viewDir ) );\n	float r2 = roughness * roughness;\n	float rInv = 1.0 / ( roughness + 0.1 );\n	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;\n	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;\n	float DG = exp( a * dotNV + b );\n	return saturate( DG );\n}\nvec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {\n	float dotNV = saturate( dot( normal, viewDir ) );\n	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;\n	return specularColor * fab.x + specularF90 * fab.y;\n}\n#ifdef USE_IRIDESCENCE\nvoid computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {\n#else\nvoid computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {\n#endif\n	#ifdef USE_IRIDESCENCE\n		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );\n	#else\n		vec3 Fr = specularColor;\n	#endif\n	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;\n	float Ess = fab.x + fab.y;\n	float Ems = 1.0 - Ess;\n	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );\n	singleScatter += FssEss;\n	multiScatter += Fms * Ems;\n}\n#if NUM_RECT_AREA_LIGHTS > 0\n	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n		vec3 normal = geometryNormal;\n		vec3 viewDir = geometryViewDir;\n		vec3 position = geometryPosition;\n		vec3 lightPos = rectAreaLight.position;\n		vec3 halfWidth = rectAreaLight.halfWidth;\n		vec3 halfHeight = rectAreaLight.halfHeight;\n		vec3 lightColor = rectAreaLight.color;\n		float roughness = material.roughness;\n		vec3 rectCoords[ 4 ];\n		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;\n		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;\n		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;\n		vec2 uv = LTC_Uv( normal, viewDir, roughness );\n		vec4 t1 = texture2D( ltc_1, uv );\n		vec4 t2 = texture2D( ltc_2, uv );\n		mat3 mInv = mat3(\n			vec3( t1.x, 0, t1.y ),\n			vec3(    0, 1,    0 ),\n			vec3( t1.z, 0, t1.w )\n		);\n		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );\n		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );\n		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );\n		#ifdef USE_CLEARCOAT\n			vec3 Ncc = geometryClearcoatNormal;\n			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );\n			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );\n			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );\n			mat3 mInvClearcoat = mat3(\n				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),\n				vec3(             0, 1,             0 ),\n				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )\n			);\n			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;\n			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );\n		#endif\n	}\n#endif\nvoid RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n	vec3 irradiance = dotNL * directLight.color;\n	#ifdef USE_CLEARCOAT\n		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );\n		vec3 ccIrradiance = dotNLcc * directLight.color;\n		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );\n	#endif\n	#ifdef USE_SHEEN\n \n 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );\n \n 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );\n 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );\n \n 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );\n \n 		irradiance *= sheenEnergyComp;\n \n 	#endif\n	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );\n	#ifdef USE_RETROREFLECTION\n		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );\n		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );\n		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );\n	#endif\n	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;\n	vec3 halfDir = normalize( directLight.direction + geometryViewDir );\n	float dotVH = saturate( dot( geometryViewDir, halfDir ) );\n	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );\n	#ifdef USE_RETROREFLECTION\n		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );\n		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );\n		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );\n		F = mix( F, retroF, saturate( material.retroreflectivity ) );\n	#endif\n	#ifdef USE_DIFFUSE_ROUGHNESS\n		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );\n	#else\n		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );\n	#endif\n	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );\n}\nvoid RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n	vec3 singleScattering = vec3( 0.0 );\n	vec3 multiScattering = vec3( 0.0 );\n	#ifdef USE_IRIDESCENCE\n		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );\n	#else\n		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );\n	#endif\n	#ifdef USE_DIFFUSE_ROUGHNESS\n		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );\n		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );\n		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );\n	#else\n		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );\n	#endif\n	#ifdef USE_SHEEN\n		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );\n		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;\n		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;\n		diffuse *= sheenEnergyComp;\n	#endif\n	reflectedLight.indirectDiffuse += diffuse;\n}\nvoid RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {\n	#ifdef USE_CLEARCOAT\n		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );\n	#endif\n	#ifdef USE_SHEEN\n		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;\n 	#endif\n	vec3 singleScatteringDielectric = vec3( 0.0 );\n	vec3 multiScatteringDielectric = vec3( 0.0 );\n	vec3 singleScatteringMetallic = vec3( 0.0 );\n	vec3 multiScatteringMetallic = vec3( 0.0 );\n	#ifdef USE_IRIDESCENCE\n		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );\n		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );\n	#else\n		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );\n		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );\n	#endif\n	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );\n	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );\n	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;\n	#ifdef USE_DIFFUSE_ROUGHNESS\n		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );\n		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );\n	#else\n		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );\n	#endif\n	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;\n	vec3 indirectSpecular = radiance * singleScattering;\n	indirectSpecular += multiScattering * cosineWeightedIrradiance;\n	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;\n	#ifdef USE_SHEEN\n		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );\n		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;\n		indirectSpecular *= sheenEnergyComp;\n		indirectDiffuse *= sheenEnergyComp;\n	#endif\n	reflectedLight.indirectSpecular += indirectSpecular;\n	reflectedLight.indirectDiffuse += indirectDiffuse;\n}\n#define RE_Direct				RE_Direct_Physical\n#define RE_Direct_RectArea		RE_Direct_RectArea_Physical\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical\n#define RE_IndirectSpecular		RE_IndirectSpecular_Physical\nfloat computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {\n	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );\n}",
	lights_fragment_begin: "\nvec3 geometryPosition = - vViewPosition;\nvec3 geometryNormal = normal;\nvec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );\nvec3 geometryClearcoatNormal = vec3( 0.0 );\n#ifdef USE_CLEARCOAT\n	geometryClearcoatNormal = clearcoatNormal;\n#endif\n#ifdef USE_IRIDESCENCE\n	float dotNVi = saturate( dot( normal, geometryViewDir ) );\n	if ( material.iridescenceThickness == 0.0 ) {\n		material.iridescence = 0.0;\n	} else {\n		material.iridescence = saturate( material.iridescence );\n	}\n	if ( material.iridescence > 0.0 ) {\n		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );\n		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );\n		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );\n		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );\n		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );\n	}\n#endif\n#ifdef STANDARD\n	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );\n	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;\n	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )\n		float EssMs = material.dfg.x + material.dfg.y;\n		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );\n	#endif\n#endif\nIncidentLight directLight;\n#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )\n	PointLight pointLight;\n	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0\n	PointLightShadow pointLightShadow;\n	#endif\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {\n		pointLight = pointLights[ i ];\n		getPointLightInfo( pointLight, geometryPosition, directLight );\n		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )\n		pointLightShadow = pointLightShadows[ i ];\n		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;\n		#endif\n		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )\n	SpotLight spotLight;\n	vec4 spotColor;\n	vec3 spotLightCoord;\n	bool inSpotLightMap;\n	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0\n	SpotLightShadow spotLightShadow;\n	#endif\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {\n		spotLight = spotLights[ i ];\n		getSpotLightInfo( spotLight, geometryPosition, directLight );\n		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )\n		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX\n		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )\n		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS\n		#else\n		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )\n		#endif\n		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )\n			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;\n			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );\n			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );\n			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;\n		#endif\n		#undef SPOT_LIGHT_MAP_INDEX\n		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )\n		spotLightShadow = spotLightShadows[ i ];\n		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;\n		#endif\n		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )\n	SunLight sunLight;\n	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0\n	SunLightShadow sunLightShadow;\n	#endif\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {\n		sunLight = sunLights[ i ];\n		getSunLightInfo( sunLight, directLight );\n		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )\n		sunLightShadow = sunLightShadows[ i ];\n		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;\n		#endif\n		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )\n	DirectionalLight directionalLight;\n	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n	DirectionalLightShadow directionalLightShadow;\n	#endif\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {\n		directionalLight = directionalLights[ i ];\n		getDirectionalLightInfo( directionalLight, directLight );\n		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )\n		directionalLightShadow = directionalLightShadows[ i ];\n		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;\n		#endif\n		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )\n	RectAreaLight rectAreaLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {\n		rectAreaLight = rectAreaLights[ i ];\n		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if defined( RE_IndirectDiffuse )\n	vec3 iblIrradiance = vec3( 0.0 );\n	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );\n	#if defined( USE_LIGHT_PROBES )\n		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );\n	#endif\n	#if ( NUM_HEMI_LIGHTS > 0 )\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {\n			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );\n		}\n		#pragma unroll_loop_end\n	#endif\n	#if NUM_LIGHT_PROBE_GRIDS > 0\n		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;\n		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );\n		int probeGrid = - 1;\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {\n			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;\n		}\n		#pragma unroll_loop_end\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {\n			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );\n		}\n		#pragma unroll_loop_end\n	#endif\n#endif\n#if defined( RE_IndirectSpecular )\n	vec3 radiance = vec3( 0.0 );\n	vec3 clearcoatRadiance = vec3( 0.0 );\n#endif",
	lights_fragment_maps: "#if defined( RE_IndirectDiffuse )\n	#ifdef USE_LIGHTMAP\n		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );\n		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;\n		irradiance += lightMapIrradiance;\n	#endif\n	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )\n		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )\n			iblIrradiance += getIBLIrradiance( geometryNormal );\n		#endif\n	#endif\n#endif\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n	#ifdef USE_ANISOTROPY\n		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );\n	#else\n		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n	#endif\n	#ifdef USE_RETROREFLECTION\n		#ifdef USE_ANISOTROPY\n			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );\n		#else\n			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );\n		#endif\n		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );\n	#endif\n	radiance += iblRadiance;\n	#ifdef USE_CLEARCOAT\n		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );\n	#endif\n#endif",
	lights_fragment_end: "#if defined( RE_IndirectDiffuse )\n	#if defined( LAMBERT ) || defined( PHONG )\n		irradiance += iblIrradiance;\n	#endif\n	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n#endif\n#if defined( RE_IndirectSpecular )\n	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n#endif",
	lightprobes_pars_fragment: "#if NUM_LIGHT_PROBE_GRIDS > 0\nuniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];\nuniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];\nuniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];\nuniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];\nbool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {\n	vec3 spacing = ( probesMax - probesMin ) / probesResolution;\n	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;\n	vec3 margin = spacing * 0.01;\n	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );\n}\nvec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {\n	vec3 res = probesResolution;\n	vec3 gridRange = probesMax - probesMin;\n	vec3 probeSpacing = gridRange / res;\n	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;\n	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );\n	float nz          = res.z;\n	float paddedSlices = nz + 2.0;\n	float atlasDepth  = 7.0 * paddedSlices;\n	float uvZBase     = uvw.z * nz + 1.0;\n	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );\n	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );\n	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );\n	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );\n	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );\n	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );\n	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );\n	vec3 c0 = s0.xyz;\n	vec3 c1 = vec3( s0.w, s1.xy );\n	vec3 c2 = vec3( s1.zw, s2.x );\n	vec3 c3 = s2.yzw;\n	vec3 c4 = s3.xyz;\n	vec3 c5 = vec3( s3.w, s4.xy );\n	vec3 c6 = vec3( s4.zw, s5.x );\n	vec3 c7 = s5.yzw;\n	vec3 c8 = s6.xyz;\n	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;\n	vec3 result = c0 * 0.886227;\n	result += c1 * 2.0 * 0.511664 * y;\n	result += c2 * 2.0 * 0.511664 * z;\n	result += c3 * 2.0 * 0.511664 * x;\n	result += c4 * 2.0 * 0.429043 * x * y;\n	result += c5 * 2.0 * 0.429043 * y * z;\n	result += c6 * ( 0.743125 * z * z - 0.247708 );\n	result += c7 * 2.0 * 0.429043 * x * z;\n	result += c8 * 0.429043 * ( x * x - y * y );\n	return max( result, vec3( 0.0 ) );\n}\n#endif",
	logdepthbuf_fragment: "#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )\n	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;\n#endif",
	logdepthbuf_pars_fragment: "#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )\n	uniform float logDepthBufFC;\n	varying float vFragDepth;\n	varying float vIsPerspective;\n#endif",
	logdepthbuf_pars_vertex: "#ifdef USE_LOGARITHMIC_DEPTH_BUFFER\n	varying float vFragDepth;\n	varying float vIsPerspective;\n#endif",
	logdepthbuf_vertex: "#ifdef USE_LOGARITHMIC_DEPTH_BUFFER\n	vFragDepth = 1.0 + gl_Position.w;\n	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );\n#endif",
	map_fragment: "#ifdef USE_MAP\n	vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n	#ifdef DECODE_VIDEO_TEXTURE\n		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );\n	#endif\n	diffuseColor *= sampledDiffuseColor;\n#endif",
	map_pars_fragment: "#ifdef USE_MAP\n	uniform sampler2D map;\n#endif",
	map_particle_fragment: "#if defined( USE_MAP ) || defined( USE_ALPHAMAP )\n	#if defined( USE_POINTS_UV )\n		vec2 uv = vUv;\n	#else\n		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;\n	#endif\n#endif\n#ifdef USE_MAP\n	diffuseColor *= texture2D( map, uv );\n#endif\n#ifdef USE_ALPHAMAP\n	diffuseColor.a *= texture2D( alphaMap, uv ).g;\n#endif",
	map_particle_pars_fragment: "#if defined( USE_POINTS_UV )\n	varying vec2 vUv;\n#else\n	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )\n		uniform mat3 uvTransform;\n	#endif\n#endif\n#ifdef USE_MAP\n	uniform sampler2D map;\n#endif\n#ifdef USE_ALPHAMAP\n	uniform sampler2D alphaMap;\n#endif",
	metalnessmap_fragment: "float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\n	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );\n	metalnessFactor *= texelMetalness.b;\n#endif",
	metalnessmap_pars_fragment: "#ifdef USE_METALNESSMAP\n	uniform sampler2D metalnessMap;\n#endif",
	morphinstance_vertex: "#ifdef USE_INSTANCING_MORPH\n	float morphTargetInfluences[ MORPHTARGETS_COUNT ];\n	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;\n	}\n#endif",
	morphcolor_vertex: "#if defined( USE_MORPHCOLORS )\n	#if defined( USE_COLOR_ALPHA )\n		vColor *= morphTargetBaseInfluence;\n	#elif defined( USE_COLOR )\n		vColor.rgb *= morphTargetBaseInfluence;\n	#endif\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		#if defined( USE_COLOR_ALPHA )\n			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];\n		#elif defined( USE_COLOR )\n			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];\n		#endif\n	}\n#endif",
	morphnormal_vertex: "#ifdef USE_MORPHNORMALS\n	objectNormal *= morphTargetBaseInfluence;\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];\n	}\n#endif",
	morphtarget_pars_vertex: "#ifdef USE_MORPHTARGETS\n	#ifndef USE_INSTANCING_MORPH\n		uniform float morphTargetBaseInfluence;\n		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];\n	#endif\n	uniform sampler2DArray morphTargetsTexture;\n	uniform ivec2 morphTargetsTextureSize;\n	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {\n		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;\n		int y = texelIndex / morphTargetsTextureSize.x;\n		int x = texelIndex - y * morphTargetsTextureSize.x;\n		ivec3 morphUV = ivec3( x, y, morphTargetIndex );\n		return texelFetch( morphTargetsTexture, morphUV, 0 );\n	}\n#endif",
	morphtarget_vertex: "#ifdef USE_MORPHTARGETS\n	transformed *= morphTargetBaseInfluence;\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];\n	}\n#endif",
	normal_fragment_begin: "float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;\n#ifdef FLAT_SHADED\n	vec3 fdx = dFdx( vViewPosition );\n	vec3 fdy = dFdy( vViewPosition );\n	vec3 normal = normalize( cross( fdx, fdy ) );\n#else\n	vec3 normal = normalize( vNormal );\n	#ifdef DOUBLE_SIDED\n		normal *= faceDirection;\n	#endif\n#endif\n#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )\n	#ifdef USE_TANGENT\n		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );\n	#else\n		mat3 tbn = getTangentFrame( - vViewPosition, normal,\n		#if defined( USE_NORMALMAP )\n			vNormalMapUv\n		#elif defined( USE_CLEARCOAT_NORMALMAP )\n			vClearcoatNormalMapUv\n		#else\n			vUv\n		#endif\n		);\n	#endif\n	#ifdef DOUBLE_SIDED\n		tbn[0] *= faceDirection;\n		tbn[1] *= faceDirection;\n	#endif\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	#ifdef USE_TANGENT\n		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );\n	#else\n		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );\n	#endif\n	#ifdef DOUBLE_SIDED\n		tbn2[0] *= faceDirection;\n		tbn2[1] *= faceDirection;\n	#endif\n#endif\nvec3 nonPerturbedNormal = normal;",
	normal_fragment_maps: "#ifdef USE_NORMALMAP_OBJECTSPACE\n	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\n	#ifdef FLIP_SIDED\n		normal = - normal;\n	#endif\n	#ifdef DOUBLE_SIDED\n		normal = normal * faceDirection;\n	#endif\n	normal = normalize( normalMatrix * normal );\n#elif defined( USE_NORMALMAP_TANGENTSPACE )\n	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\n	#if defined( USE_PACKED_NORMALMAP )\n		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );\n	#endif\n	mapN.xy *= normalScale;\n	normal = normalize( tbn * mapN );\n#elif defined( USE_BUMPMAP )\n	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );\n#endif",
	normal_pars_fragment: "#ifndef FLAT_SHADED\n	varying vec3 vNormal;\n	#ifdef USE_TANGENT\n		varying vec3 vTangent;\n		varying vec3 vBitangent;\n	#endif\n#endif",
	normal_pars_vertex: "#ifndef FLAT_SHADED\n	varying vec3 vNormal;\n	#ifdef USE_TANGENT\n		varying vec3 vTangent;\n		varying vec3 vBitangent;\n	#endif\n#endif",
	normal_vertex: "#ifndef FLAT_SHADED\n	vNormal = normalize( transformedNormal );\n	#ifdef USE_TANGENT\n		vTangent = normalize( transformedTangent );\n		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );\n		#ifdef FLIP_SIDED\n			vBitangent = - vBitangent;\n		#endif\n	#endif\n#endif",
	normalmap_pars_fragment: "#ifdef USE_NORMALMAP\n	uniform sampler2D normalMap;\n	uniform vec2 normalScale;\n#endif\n#ifdef USE_NORMALMAP_OBJECTSPACE\n	uniform mat3 normalMatrix;\n#endif\n#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )\n	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {\n		vec3 q0 = dFdx( eye_pos.xyz );\n		vec3 q1 = dFdy( eye_pos.xyz );\n		vec2 st0 = dFdx( uv.st );\n		vec2 st1 = dFdy( uv.st );\n		vec3 N = surf_norm;\n		vec3 q1perp = cross( q1, N );\n		vec3 q0perp = cross( N, q0 );\n		vec3 T = q1perp * st0.x + q0perp * st1.x;\n		vec3 B = q1perp * st0.y + q0perp * st1.y;\n		float det = max( dot( T, T ), dot( B, B ) );\n		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );\n		return mat3( T * scale, B * scale, N );\n	}\n#endif",
	clearcoat_normal_fragment_begin: "#ifdef USE_CLEARCOAT\n	vec3 clearcoatNormal = nonPerturbedNormal;\n#endif",
	clearcoat_normal_fragment_maps: "#ifdef USE_CLEARCOAT_NORMALMAP\n	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;\n	clearcoatMapN.xy *= clearcoatNormalScale;\n	clearcoatNormal = normalize( tbn2 * clearcoatMapN );\n#endif",
	clearcoat_pars_fragment: "#ifdef USE_CLEARCOATMAP\n	uniform sampler2D clearcoatMap;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	uniform sampler2D clearcoatNormalMap;\n	uniform vec2 clearcoatNormalScale;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	uniform sampler2D clearcoatRoughnessMap;\n#endif",
	iridescence_pars_fragment: "#ifdef USE_IRIDESCENCEMAP\n	uniform sampler2D iridescenceMap;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	uniform sampler2D iridescenceThicknessMap;\n#endif",
	opaque_fragment: "#ifdef OPAQUE\ndiffuseColor.a = 1.0;\n#endif\n#ifdef USE_TRANSMISSION\ndiffuseColor.a *= material.transmissionAlpha;\n#endif\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );",
	packing: "vec3 packNormalToRGB( const in vec3 normal ) {\n	return normalize( normal ) * 0.5 + 0.5;\n}\nvec3 unpackRGBToNormal( const in vec3 rgb ) {\n	return 2.0 * rgb.xyz - 1.0;\n}\nconst float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;\nconst float Inv255 = 1. / 255.;\nconst vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );\nconst vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );\nconst vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );\nconst vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );\nvec4 packDepthToRGBA( const in float v ) {\n	if( v <= 0.0 )\n		return vec4( 0., 0., 0., 0. );\n	if( v >= 1.0 )\n		return vec4( 1., 1., 1., 1. );\n	float vuf;\n	float af = modf( v * PackFactors.a, vuf );\n	float bf = modf( vuf * ShiftRight8, vuf );\n	float gf = modf( vuf * ShiftRight8, vuf );\n	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );\n}\nvec3 packDepthToRGB( const in float v ) {\n	if( v <= 0.0 )\n		return vec3( 0., 0., 0. );\n	if( v >= 1.0 )\n		return vec3( 1., 1., 1. );\n	float vuf;\n	float bf = modf( v * PackFactors.b, vuf );\n	float gf = modf( vuf * ShiftRight8, vuf );\n	return vec3( vuf * Inv255, gf * PackUpscale, bf );\n}\nvec2 packDepthToRG( const in float v ) {\n	if( v <= 0.0 )\n		return vec2( 0., 0. );\n	if( v >= 1.0 )\n		return vec2( 1., 1. );\n	float vuf;\n	float gf = modf( v * 256., vuf );\n	return vec2( vuf * Inv255, gf );\n}\nfloat unpackRGBAToDepth( const in vec4 v ) {\n	return dot( v, UnpackFactors4 );\n}\nfloat unpackRGBToDepth( const in vec3 v ) {\n	return dot( v, UnpackFactors3 );\n}\nfloat unpackRGToDepth( const in vec2 v ) {\n	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;\n}\nvec4 pack2HalfToRGBA( const in vec2 v ) {\n	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );\n	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );\n}\nvec2 unpackRGBATo2Half( const in vec4 v ) {\n	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );\n}\nfloat viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {\n	return ( viewZ + near ) / ( near - far );\n}\nfloat orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {\n	#ifdef USE_REVERSED_DEPTH_BUFFER\n	\n		return depth * ( far - near ) - far;\n	#else\n		return depth * ( near - far ) - near;\n	#endif\n}\nfloat viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {\n	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );\n}\nfloat perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {\n	\n	#ifdef USE_REVERSED_DEPTH_BUFFER\n		return ( near * far ) / ( ( near - far ) * depth - near );\n	#else\n		return ( near * far ) / ( ( far - near ) * depth - far );\n	#endif\n}",
	premultiplied_alpha_fragment: "#ifdef PREMULTIPLIED_ALPHA\n	gl_FragColor.rgb *= gl_FragColor.a;\n#endif",
	project_vertex: "vec4 mvPosition = vec4( transformed, 1.0 );\n#ifdef USE_BATCHING\n	mvPosition = batchingMatrix * mvPosition;\n#endif\n#ifdef USE_INSTANCING\n	mvPosition = instanceMatrix * mvPosition;\n#endif\nmvPosition = modelViewMatrix * mvPosition;\ngl_Position = projectionMatrix * mvPosition;",
	dithering_fragment: "#ifdef DITHERING\n	gl_FragColor.rgb = dithering( gl_FragColor.rgb );\n#endif",
	dithering_pars_fragment: "#ifdef DITHERING\n	vec3 dithering( vec3 color ) {\n		float grid_position = rand( gl_FragCoord.xy );\n		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );\n		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );\n		return color + dither_shift_RGB;\n	}\n#endif",
	roughnessmap_fragment: "float roughnessFactor = roughness;\n#ifdef USE_ROUGHNESSMAP\n	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );\n	roughnessFactor *= texelRoughness.g;\n#endif",
	roughnessmap_pars_fragment: "#ifdef USE_ROUGHNESSMAP\n	uniform sampler2D roughnessMap;\n#endif",
	shadowmap_pars_fragment: "#if NUM_SPOT_LIGHT_COORDS > 0\n	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];\n#endif\n#if NUM_SPOT_LIGHT_MAPS > 0\n	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];\n#endif\n#ifdef USE_SHADOWMAP\n	#if NUM_SUN_LIGHT_SHADOWS > 0\n		#define SUN_LIGHT_CASCADES 2\n		#if defined( SHADOWMAP_TYPE_PCF )\n			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];\n		#else\n			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];\n		#endif\n		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];\n		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];\n		varying vec4 vSunShadowWorldPosition;\n		varying vec3 vSunShadowWorldNormal;\n		struct SunLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n		#if defined( SHADOWMAP_TYPE_PCF )\n			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];\n		#else\n			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];\n		#endif\n		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];\n		struct DirectionalLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_SPOT_LIGHT_SHADOWS > 0\n		#if defined( SHADOWMAP_TYPE_PCF )\n			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];\n		#else\n			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];\n		#endif\n		struct SpotLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n		#if defined( SHADOWMAP_TYPE_PCF )\n			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];\n		#elif defined( SHADOWMAP_TYPE_BASIC )\n			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];\n		#endif\n		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];\n		struct PointLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n			float shadowCameraNear;\n			float shadowCameraFar;\n		};\n		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];\n	#endif\n	#if defined( SHADOWMAP_TYPE_PCF )\n		float interleavedGradientNoise( vec2 position ) {\n			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );\n		}\n		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {\n			const float goldenAngle = 2.399963229728653;\n			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );\n			float theta = float( sampleIndex ) * goldenAngle + phi;\n			return vec2( cos( theta ), sin( theta ) ) * r;\n		}\n	#endif\n	#if defined( SHADOWMAP_TYPE_PCF )\n		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {\n			float shadow = 1.0;\n			shadowCoord.xyz /= shadowCoord.w;\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				shadowCoord.z -= shadowBias;\n			#else\n				shadowCoord.z += shadowBias;\n			#endif\n			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;\n			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;\n			if ( frustumTest ) {\n				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;\n				vec2 radius = shadowRadius * texelSize;\n				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;\n				shadow = (\n					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +\n					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +\n					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +\n					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +\n					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )\n				) * 0.2;\n			}\n			return mix( 1.0, shadow, shadowIntensity );\n		}\n	#elif defined( SHADOWMAP_TYPE_VSM )\n		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {\n			float shadow = 1.0;\n			shadowCoord.xyz /= shadowCoord.w;\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				shadowCoord.z -= shadowBias;\n			#else\n				shadowCoord.z += shadowBias;\n			#endif\n			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;\n			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;\n			if ( frustumTest ) {\n				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;\n				float mean = distribution.x;\n				float variance = distribution.y * distribution.y;\n				#ifdef USE_REVERSED_DEPTH_BUFFER\n					float hard_shadow = step( mean, shadowCoord.z );\n				#else\n					float hard_shadow = step( shadowCoord.z, mean );\n				#endif\n				\n				if ( hard_shadow == 1.0 ) {\n					shadow = 1.0;\n				} else {\n					variance = max( variance, 0.0000001 );\n					float d = shadowCoord.z - mean;\n					float p_max = variance / ( variance + d * d );\n					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );\n					shadow = max( hard_shadow, p_max );\n				}\n			}\n			return mix( 1.0, shadow, shadowIntensity );\n		}\n	#else\n		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {\n			float shadow = 1.0;\n			shadowCoord.xyz /= shadowCoord.w;\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				shadowCoord.z -= shadowBias;\n			#else\n				shadowCoord.z += shadowBias;\n			#endif\n			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;\n			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;\n			if ( frustumTest ) {\n				float depth = texture2D( shadowMap, shadowCoord.xy ).r;\n				#ifdef USE_REVERSED_DEPTH_BUFFER\n					shadow = step( depth, shadowCoord.z );\n				#else\n					shadow = step( shadowCoord.z, depth );\n				#endif\n			}\n			return mix( 1.0, shadow, shadowIntensity );\n		}\n	#endif\n	#if NUM_SUN_LIGHT_SHADOWS > 0\n		float getSunShadow(\n			#if defined( SHADOWMAP_TYPE_PCF )\n				sampler2DShadow shadowMap,\n			#else\n				sampler2D shadowMap,\n			#endif\n			SunLightShadow sunLightShadow,\n			int shadowIndex\n		) {\n			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );\n			float viewDepth = vSunShadowWorldPosition.w;\n			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;\n			float shadow = 1.0;\n			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {\n				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];\n				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {\n					float cascadeShadow = getShadow(\n						shadowMap,\n						sunLightShadow.shadowMapSize,\n						sunLightShadow.shadowIntensity,\n						sunLightShadow.shadowBias,\n						sunLightShadow.shadowRadius,\n						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition\n					);\n					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );\n				}\n			}\n			return shadow;\n		}\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n	#if defined( SHADOWMAP_TYPE_PCF )\n	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {\n		float shadow = 1.0;\n		vec3 lightToPosition = shadowCoord.xyz;\n		vec3 bd3D = normalize( lightToPosition );\n		vec3 absVec = abs( lightToPosition );\n		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );\n		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {\n			float lightDistance = length( lightToPosition );\n			float depthRange = shadowCameraFar - shadowCameraNear;\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				float depthA = - shadowCameraNear / depthRange - shadowBias;\n				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );\n			#else\n				float depthA = shadowCameraFar / depthRange + shadowBias;\n				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );\n			#endif\n			float texelSize = shadowRadius / shadowMapSize.x;\n			vec3 absDir = abs( bd3D );\n			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );\n			tangent = normalize( cross( bd3D, tangent ) );\n			vec3 bitangent = cross( bd3D, tangent );\n			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;\n			shadow = 0.0;\n			for ( int i = 0; i < 5; i ++ ) {\n				vec2 offset = vogelDiskSample( i, 5, phi );\n				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;\n				vec3 absDirection = abs( direction );\n				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );\n				shadow += texture( shadowMap, vec4( direction, dp ) );\n			}\n			shadow *= 0.2;\n		}\n		return mix( 1.0, shadow, shadowIntensity );\n	}\n	#elif defined( SHADOWMAP_TYPE_BASIC )\n	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {\n		float shadow = 1.0;\n		vec3 lightToPosition = shadowCoord.xyz;\n		vec3 absVec = abs( lightToPosition );\n		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );\n		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {\n			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );\n			dp += shadowBias;\n			vec3 bd3D = normalize( lightToPosition );\n			float depth = textureCube( shadowMap, bd3D ).r;\n			#ifdef USE_REVERSED_DEPTH_BUFFER\n				depth = 1.0 - depth;\n			#endif\n			shadow = step( dp, depth );\n		}\n		return mix( 1.0, shadow, shadowIntensity );\n	}\n	#endif\n	#endif\n#endif",
	shadowmap_pars_vertex: "#if NUM_SPOT_LIGHT_COORDS > 0\n	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];\n	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];\n#endif\n#ifdef USE_SHADOWMAP\n	#if NUM_SUN_LIGHT_SHADOWS > 0\n		varying vec4 vSunShadowWorldPosition;\n		varying vec3 vSunShadowWorldNormal;\n	#endif\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];\n		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];\n		struct DirectionalLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_SPOT_LIGHT_SHADOWS > 0\n		struct SpotLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];\n		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];\n		struct PointLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n			float shadowCameraNear;\n			float shadowCameraFar;\n		};\n		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];\n	#endif\n#endif",
	shadowmap_vertex: "#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )\n	#ifdef HAS_NORMAL\n		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );\n	#else\n		vec3 shadowWorldNormal = vec3( 0.0 );\n	#endif\n	vec4 shadowWorldPosition;\n#endif\n#if defined( USE_SHADOWMAP )\n	#if NUM_SUN_LIGHT_SHADOWS > 0\n		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );\n		vSunShadowWorldNormal = shadowWorldNormal;\n	#endif\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {\n			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );\n			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;\n		}\n		#pragma unroll_loop_end\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {\n			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );\n			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;\n		}\n		#pragma unroll_loop_end\n	#endif\n#endif\n#if NUM_SPOT_LIGHT_COORDS > 0\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {\n		shadowWorldPosition = worldPosition;\n		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )\n			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;\n		#endif\n		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;\n	}\n	#pragma unroll_loop_end\n#endif",
	shadowmask_pars_fragment: "float getShadowMask() {\n	float shadow = 1.0;\n	#ifdef USE_SHADOWMAP\n	#if NUM_SUN_LIGHT_SHADOWS > 0\n	SunLightShadow sunLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {\n		sunLight = sunLightShadows[ i ];\n		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;\n	}\n	#pragma unroll_loop_end\n	#endif\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n	DirectionalLightShadow directionalLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {\n		directionalLight = directionalLightShadows[ i ];\n		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;\n	}\n	#pragma unroll_loop_end\n	#endif\n	#if NUM_SPOT_LIGHT_SHADOWS > 0\n	SpotLightShadow spotLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {\n		spotLight = spotLightShadows[ i ];\n		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;\n	}\n	#pragma unroll_loop_end\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )\n	PointLightShadow pointLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {\n		pointLight = pointLightShadows[ i ];\n		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;\n	}\n	#pragma unroll_loop_end\n	#endif\n	#endif\n	return shadow;\n}",
	skinbase_vertex: "#ifdef USE_SKINNING\n	mat4 boneMatX = getBoneMatrix( skinIndex.x );\n	mat4 boneMatY = getBoneMatrix( skinIndex.y );\n	mat4 boneMatZ = getBoneMatrix( skinIndex.z );\n	mat4 boneMatW = getBoneMatrix( skinIndex.w );\n#endif",
	skinning_pars_vertex: "#ifdef USE_SKINNING\n	uniform mat4 bindMatrix;\n	uniform mat4 bindMatrixInverse;\n	uniform highp sampler2D boneTexture;\n	mat4 getBoneMatrix( const in float i ) {\n		int size = textureSize( boneTexture, 0 ).x;\n		int j = int( i ) * 4;\n		int x = j % size;\n		int y = j / size;\n		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );\n		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );\n		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );\n		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );\n		return mat4( v1, v2, v3, v4 );\n	}\n#endif",
	skinning_vertex: "#ifdef USE_SKINNING\n	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );\n	vec4 skinned = vec4( 0.0 );\n	skinned += boneMatX * skinVertex * skinWeight.x;\n	skinned += boneMatY * skinVertex * skinWeight.y;\n	skinned += boneMatZ * skinVertex * skinWeight.z;\n	skinned += boneMatW * skinVertex * skinWeight.w;\n	transformed = ( bindMatrixInverse * skinned ).xyz;\n#endif",
	skinnormal_vertex: "#ifdef USE_SKINNING\n	mat4 skinMatrix = mat4( 0.0 );\n	skinMatrix += skinWeight.x * boneMatX;\n	skinMatrix += skinWeight.y * boneMatY;\n	skinMatrix += skinWeight.z * boneMatZ;\n	skinMatrix += skinWeight.w * boneMatW;\n	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;\n	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;\n	#ifdef USE_TANGENT\n		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;\n	#endif\n#endif",
	specularmap_fragment: "float specularStrength;\n#ifdef USE_SPECULARMAP\n	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );\n	specularStrength = texelSpecular.r;\n#else\n	specularStrength = 1.0;\n#endif",
	specularmap_pars_fragment: "#ifdef USE_SPECULARMAP\n	uniform sampler2D specularMap;\n#endif",
	tonemapping_fragment: "#if defined( TONE_MAPPING )\n	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n#endif",
	tonemapping_pars_fragment: "#ifndef saturate\n#define saturate( a ) clamp( a, 0.0, 1.0 )\n#endif\nuniform float toneMappingExposure;\nvec3 LinearToneMapping( vec3 color ) {\n	return saturate( toneMappingExposure * color );\n}\nvec3 ReinhardToneMapping( vec3 color ) {\n	color *= toneMappingExposure;\n	return saturate( color / ( vec3( 1.0 ) + color ) );\n}\nvec3 CineonToneMapping( vec3 color ) {\n	color *= toneMappingExposure;\n	color = max( vec3( 0.0 ), color - 0.004 );\n	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );\n}\nvec3 RRTAndODTFit( vec3 v ) {\n	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;\n	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;\n	return a / b;\n}\nvec3 ACESFilmicToneMapping( vec3 color ) {\n	const mat3 ACESInputMat = mat3(\n		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),\n		vec3( 0.04823, 0.01566, 0.83777 )\n	);\n	const mat3 ACESOutputMat = mat3(\n		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),\n		vec3( -0.07367, -0.00605,  1.07602 )\n	);\n	color *= toneMappingExposure / 0.6;\n	color = ACESInputMat * color;\n	color = RRTAndODTFit( color );\n	color = ACESOutputMat * color;\n	return saturate( color );\n}\nconst mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(\n	vec3( 1.6605, - 0.1246, - 0.0182 ),\n	vec3( - 0.5876, 1.1329, - 0.1006 ),\n	vec3( - 0.0728, - 0.0083, 1.1187 )\n);\nconst mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(\n	vec3( 0.6274, 0.0691, 0.0164 ),\n	vec3( 0.3293, 0.9195, 0.0880 ),\n	vec3( 0.0433, 0.0113, 0.8956 )\n);\nvec3 agxDefaultContrastApprox( vec3 x ) {\n	vec3 x2 = x * x;\n	vec3 x4 = x2 * x2;\n	return + 15.5 * x4 * x2\n		- 40.14 * x4 * x\n		+ 31.96 * x4\n		- 6.868 * x2 * x\n		+ 0.4298 * x2\n		+ 0.1191 * x\n		- 0.00232;\n}\nvec3 AgXToneMapping( vec3 color ) {\n	const mat3 AgXInsetMatrix = mat3(\n		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),\n		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),\n		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )\n	);\n	const mat3 AgXOutsetMatrix = mat3(\n		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),\n		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),\n		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )\n	);\n	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;\n	color *= toneMappingExposure;\n	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;\n	color = AgXInsetMatrix * color;\n	color = max( color, 1e-10 );	color = log2( color );\n	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );\n	color = clamp( color, 0.0, 1.0 );\n	color = agxDefaultContrastApprox( color );\n	color = AgXOutsetMatrix * color;\n	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );\n	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;\n	color = clamp( color, 0.0, 1.0 );\n	return color;\n}\nvec3 NeutralToneMapping( vec3 color ) {\n	const float StartCompression = 0.8 - 0.04;\n	const float Desaturation = 0.15;\n	color *= toneMappingExposure;\n	float x = min( color.r, min( color.g, color.b ) );\n	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;\n	color -= offset;\n	float peak = max( color.r, max( color.g, color.b ) );\n	if ( peak < StartCompression ) return color;\n	float d = 1. - StartCompression;\n	float newPeak = 1. - d * d / ( peak + d - StartCompression );\n	color *= newPeak / peak;\n	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );\n	return mix( color, vec3( newPeak ), g );\n}\nvec3 CustomToneMapping( vec3 color ) { return color; }",
	transmission_fragment: "#ifdef USE_TRANSMISSION\n	material.transmission = transmission;\n	material.transmissionAlpha = 1.0;\n	material.thickness = thickness;\n	material.attenuationDistance = attenuationDistance;\n	material.attenuationColor = attenuationColor;\n	#ifdef USE_TRANSMISSIONMAP\n		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;\n	#endif\n	#ifdef USE_THICKNESSMAP\n		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;\n	#endif\n	vec3 pos = vWorldPosition;\n	vec3 v = normalize( cameraPosition - pos );\n	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );\n	vec4 transmitted = getIBLVolumeRefraction(\n		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,\n		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,\n		material.attenuationColor, material.attenuationDistance );\n	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );\n	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );\n#endif",
	transmission_pars_fragment: "#ifdef USE_TRANSMISSION\n	uniform float transmission;\n	uniform float thickness;\n	uniform float attenuationDistance;\n	uniform vec3 attenuationColor;\n	#ifdef USE_TRANSMISSIONMAP\n		uniform sampler2D transmissionMap;\n	#endif\n	#ifdef USE_THICKNESSMAP\n		uniform sampler2D thicknessMap;\n	#endif\n	uniform vec2 transmissionSamplerSize;\n	uniform sampler2D transmissionSamplerMap;\n	uniform mat4 modelMatrix;\n	uniform mat4 projectionMatrix;\n	varying vec3 vWorldPosition;\n	float w0( float a ) {\n		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );\n	}\n	float w1( float a ) {\n		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );\n	}\n	float w2( float a ){\n		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );\n	}\n	float w3( float a ) {\n		return ( 1.0 / 6.0 ) * ( a * a * a );\n	}\n	float g0( float a ) {\n		return w0( a ) + w1( a );\n	}\n	float g1( float a ) {\n		return w2( a ) + w3( a );\n	}\n	float h0( float a ) {\n		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );\n	}\n	float h1( float a ) {\n		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );\n	}\n	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {\n		uv = uv * texelSize.zw + 0.5;\n		vec2 iuv = floor( uv );\n		vec2 fuv = fract( uv );\n		float g0x = g0( fuv.x );\n		float g1x = g1( fuv.x );\n		float h0x = h0( fuv.x );\n		float h1x = h1( fuv.x );\n		float h0y = h0( fuv.y );\n		float h1y = h1( fuv.y );\n		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;\n		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;\n		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;\n		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;\n		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +\n			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );\n	}\n	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {\n		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );\n		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );\n		vec2 fLodSizeInv = 1.0 / fLodSize;\n		vec2 cLodSizeInv = 1.0 / cLodSize;\n		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );\n		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );\n		return mix( fSample, cSample, fract( lod ) );\n	}\n	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {\n		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );\n		vec3 modelScale;\n		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );\n		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );\n		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );\n		return normalize( refractionVector ) * thickness * modelScale;\n	}\n	float applyIorToRoughness( const in float roughness, const in float ior ) {\n		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );\n	}\n	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {\n		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );\n		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );\n	}\n	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {\n		if ( isinf( attenuationDistance ) ) {\n			return vec3( 1.0 );\n		} else {\n			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;\n			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;\n		}\n	}\n	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,\n		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,\n		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,\n		const in vec3 attenuationColor, const in float attenuationDistance ) {\n		vec4 transmittedLight;\n		vec3 transmittance;\n		#ifdef USE_DISPERSION\n			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;\n			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );\n			for ( int i = 0; i < 3; i ++ ) {\n				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );\n				vec3 refractedRayExit = position + transmissionRay;\n				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );\n				vec2 refractionCoords = ndcPos.xy / ndcPos.w;\n				refractionCoords += 1.0;\n				refractionCoords /= 2.0;\n				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );\n				transmittedLight[ i ] = transmissionSample[ i ];\n				transmittedLight.a += transmissionSample.a;\n				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];\n			}\n			transmittedLight.a /= 3.0;\n		#else\n			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );\n			vec3 refractedRayExit = position + transmissionRay;\n			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );\n			vec2 refractionCoords = ndcPos.xy / ndcPos.w;\n			refractionCoords += 1.0;\n			refractionCoords /= 2.0;\n			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );\n			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );\n		#endif\n		vec3 attenuatedColor = transmittance * transmittedLight.rgb;\n		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );\n		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;\n		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );\n	}\n#endif",
	uv_pars_fragment: "#if defined( USE_UV ) || defined( USE_ANISOTROPY )\n	varying vec2 vUv;\n#endif\n#ifdef USE_MAP\n	varying vec2 vMapUv;\n#endif\n#ifdef USE_ALPHAMAP\n	varying vec2 vAlphaMapUv;\n#endif\n#ifdef USE_LIGHTMAP\n	varying vec2 vLightMapUv;\n#endif\n#ifdef USE_AOMAP\n	varying vec2 vAoMapUv;\n#endif\n#ifdef USE_BUMPMAP\n	varying vec2 vBumpMapUv;\n#endif\n#ifdef USE_NORMALMAP\n	varying vec2 vNormalMapUv;\n#endif\n#ifdef USE_EMISSIVEMAP\n	varying vec2 vEmissiveMapUv;\n#endif\n#ifdef USE_METALNESSMAP\n	varying vec2 vMetalnessMapUv;\n#endif\n#ifdef USE_ROUGHNESSMAP\n	varying vec2 vRoughnessMapUv;\n#endif\n#ifdef USE_DIFFUSE_ROUGHNESSMAP\n	varying vec2 vDiffuseRoughnessMapUv;\n#endif\n#ifdef USE_ANISOTROPYMAP\n	varying vec2 vAnisotropyMapUv;\n#endif\n#ifdef USE_CLEARCOATMAP\n	varying vec2 vClearcoatMapUv;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	varying vec2 vClearcoatNormalMapUv;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	varying vec2 vClearcoatRoughnessMapUv;\n#endif\n#ifdef USE_IRIDESCENCEMAP\n	varying vec2 vIridescenceMapUv;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	varying vec2 vIridescenceThicknessMapUv;\n#endif\n#ifdef USE_SHEEN_COLORMAP\n	varying vec2 vSheenColorMapUv;\n#endif\n#ifdef USE_SHEEN_ROUGHNESSMAP\n	varying vec2 vSheenRoughnessMapUv;\n#endif\n#ifdef USE_SPECULARMAP\n	varying vec2 vSpecularMapUv;\n#endif\n#ifdef USE_SPECULAR_COLORMAP\n	varying vec2 vSpecularColorMapUv;\n#endif\n#ifdef USE_SPECULAR_INTENSITYMAP\n	varying vec2 vSpecularIntensityMapUv;\n#endif\n#ifdef USE_TRANSMISSIONMAP\n	uniform mat3 transmissionMapTransform;\n	varying vec2 vTransmissionMapUv;\n#endif\n#ifdef USE_THICKNESSMAP\n	uniform mat3 thicknessMapTransform;\n	varying vec2 vThicknessMapUv;\n#endif",
	uv_pars_vertex: "#if defined( USE_UV ) || defined( USE_ANISOTROPY )\n	varying vec2 vUv;\n#endif\n#ifdef USE_MAP\n	uniform mat3 mapTransform;\n	varying vec2 vMapUv;\n#endif\n#ifdef USE_ALPHAMAP\n	uniform mat3 alphaMapTransform;\n	varying vec2 vAlphaMapUv;\n#endif\n#ifdef USE_LIGHTMAP\n	uniform mat3 lightMapTransform;\n	varying vec2 vLightMapUv;\n#endif\n#ifdef USE_AOMAP\n	uniform mat3 aoMapTransform;\n	varying vec2 vAoMapUv;\n#endif\n#ifdef USE_BUMPMAP\n	uniform mat3 bumpMapTransform;\n	varying vec2 vBumpMapUv;\n#endif\n#ifdef USE_NORMALMAP\n	uniform mat3 normalMapTransform;\n	varying vec2 vNormalMapUv;\n#endif\n#ifdef USE_DISPLACEMENTMAP\n	uniform mat3 displacementMapTransform;\n	varying vec2 vDisplacementMapUv;\n#endif\n#ifdef USE_EMISSIVEMAP\n	uniform mat3 emissiveMapTransform;\n	varying vec2 vEmissiveMapUv;\n#endif\n#ifdef USE_METALNESSMAP\n	uniform mat3 metalnessMapTransform;\n	varying vec2 vMetalnessMapUv;\n#endif\n#ifdef USE_ROUGHNESSMAP\n	uniform mat3 roughnessMapTransform;\n	varying vec2 vRoughnessMapUv;\n#endif\n#ifdef USE_DIFFUSE_ROUGHNESSMAP\n	uniform mat3 diffuseRoughnessMapTransform;\n	varying vec2 vDiffuseRoughnessMapUv;\n#endif\n#ifdef USE_ANISOTROPYMAP\n	uniform mat3 anisotropyMapTransform;\n	varying vec2 vAnisotropyMapUv;\n#endif\n#ifdef USE_CLEARCOATMAP\n	uniform mat3 clearcoatMapTransform;\n	varying vec2 vClearcoatMapUv;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	uniform mat3 clearcoatNormalMapTransform;\n	varying vec2 vClearcoatNormalMapUv;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	uniform mat3 clearcoatRoughnessMapTransform;\n	varying vec2 vClearcoatRoughnessMapUv;\n#endif\n#ifdef USE_SHEEN_COLORMAP\n	uniform mat3 sheenColorMapTransform;\n	varying vec2 vSheenColorMapUv;\n#endif\n#ifdef USE_SHEEN_ROUGHNESSMAP\n	uniform mat3 sheenRoughnessMapTransform;\n	varying vec2 vSheenRoughnessMapUv;\n#endif\n#ifdef USE_IRIDESCENCEMAP\n	uniform mat3 iridescenceMapTransform;\n	varying vec2 vIridescenceMapUv;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	uniform mat3 iridescenceThicknessMapTransform;\n	varying vec2 vIridescenceThicknessMapUv;\n#endif\n#ifdef USE_SPECULARMAP\n	uniform mat3 specularMapTransform;\n	varying vec2 vSpecularMapUv;\n#endif\n#ifdef USE_SPECULAR_COLORMAP\n	uniform mat3 specularColorMapTransform;\n	varying vec2 vSpecularColorMapUv;\n#endif\n#ifdef USE_SPECULAR_INTENSITYMAP\n	uniform mat3 specularIntensityMapTransform;\n	varying vec2 vSpecularIntensityMapUv;\n#endif\n#ifdef USE_TRANSMISSIONMAP\n	uniform mat3 transmissionMapTransform;\n	varying vec2 vTransmissionMapUv;\n#endif\n#ifdef USE_THICKNESSMAP\n	uniform mat3 thicknessMapTransform;\n	varying vec2 vThicknessMapUv;\n#endif",
	uv_vertex: "#if defined( USE_UV ) || defined( USE_ANISOTROPY )\n	vUv = vec3( uv, 1 ).xy;\n#endif\n#ifdef USE_MAP\n	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_ALPHAMAP\n	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_LIGHTMAP\n	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_AOMAP\n	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_BUMPMAP\n	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_NORMALMAP\n	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_DISPLACEMENTMAP\n	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_EMISSIVEMAP\n	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_METALNESSMAP\n	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_ROUGHNESSMAP\n	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_DIFFUSE_ROUGHNESSMAP\n	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_ANISOTROPYMAP\n	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_CLEARCOATMAP\n	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_IRIDESCENCEMAP\n	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SHEEN_COLORMAP\n	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SHEEN_ROUGHNESSMAP\n	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SPECULARMAP\n	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SPECULAR_COLORMAP\n	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SPECULAR_INTENSITYMAP\n	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_TRANSMISSIONMAP\n	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_THICKNESSMAP\n	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;\n#endif",
	worldpos_vertex: "#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n	vec4 worldPosition = vec4( transformed, 1.0 );\n	#ifdef USE_BATCHING\n		worldPosition = batchingMatrix * worldPosition;\n	#endif\n	#ifdef USE_INSTANCING\n		worldPosition = instanceMatrix * worldPosition;\n	#endif\n	worldPosition = modelMatrix * worldPosition;\n#endif",
	background_vert: "varying vec2 vUv;\nuniform mat3 uvTransform;\nvoid main() {\n	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;\n	gl_Position = vec4( position.xy, 1.0, 1.0 );\n}",
	background_frag: "uniform sampler2D t2D;\nuniform float backgroundIntensity;\nvarying vec2 vUv;\nvoid main() {\n	vec4 texColor = texture2D( t2D, vUv );\n	#ifdef DECODE_VIDEO_TEXTURE\n		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );\n	#endif\n	texColor.rgb *= backgroundIntensity;\n	gl_FragColor = texColor;\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}",
	backgroundCube_vert: "varying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vWorldDirection = transformDirection( position, modelMatrix );\n	#include <begin_vertex>\n	#include <project_vertex>\n	gl_Position.z = gl_Position.w;\n}",
	backgroundCube_frag: "uniform float backgroundBlurriness;\nuniform float backgroundIntensity;\nuniform mat3 backgroundRotation;\nvarying vec3 vWorldDirection;\n#include <envmap_common_pars_fragment>\nvoid main() {\n	#ifdef ENVMAP_TYPE_PMREM\n		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );\n	#else\n		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );\n	#endif\n	texColor.rgb *= backgroundIntensity;\n	gl_FragColor = texColor;\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}",
	cube_vert: "varying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vWorldDirection = transformDirection( position, modelMatrix );\n	#include <begin_vertex>\n	#include <project_vertex>\n	gl_Position.z = gl_Position.w;\n}",
	cube_frag: "uniform samplerCube tCube;\nuniform float tFlip;\nuniform float opacity;\nvarying vec3 vWorldDirection;\nvoid main() {\n	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );\n	gl_FragColor = texColor;\n	gl_FragColor.a *= opacity;\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}",
	depth_vert: "#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vHighPrecisionZW;\nvoid main() {\n	#include <uv_vertex>\n	#include <batching_vertex>\n	#include <skinbase_vertex>\n	#include <morphinstance_vertex>\n	#ifdef USE_DISPLACEMENTMAP\n		#include <beginnormal_vertex>\n		#include <morphnormal_vertex>\n		#include <skinnormal_vertex>\n	#endif\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vHighPrecisionZW = gl_Position.zw;\n}",
	depth_frag: "#if DEPTH_PACKING == 3200\n	uniform float opacity;\n#endif\n#include <common>\n#include <packing>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvarying vec2 vHighPrecisionZW;\nvoid main() {\n	vec4 diffuseColor = vec4( 1.0 );\n	#include <clipping_planes_fragment>\n	#if DEPTH_PACKING == 3200\n		diffuseColor.a = opacity;\n	#endif\n	#include <map_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <logdepthbuf_fragment>\n	#ifdef USE_REVERSED_DEPTH_BUFFER\n		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];\n	#else\n		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;\n	#endif\n	#if DEPTH_PACKING == 3200\n		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );\n	#elif DEPTH_PACKING == 3201\n		gl_FragColor = packDepthToRGBA( fragCoordZ );\n	#elif DEPTH_PACKING == 3202\n		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );\n	#elif DEPTH_PACKING == 3203\n		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );\n	#endif\n}",
	distance_vert: "#define DISTANCE\nvarying vec3 vWorldPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <batching_vertex>\n	#include <skinbase_vertex>\n	#include <morphinstance_vertex>\n	#ifdef USE_DISPLACEMENTMAP\n		#include <beginnormal_vertex>\n		#include <morphnormal_vertex>\n		#include <skinnormal_vertex>\n	#endif\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <worldpos_vertex>\n	#include <clipping_planes_vertex>\n	vWorldPosition = worldPosition.xyz;\n}",
	distance_frag: "#define DISTANCE\nuniform vec3 referencePosition;\nuniform float nearDistance;\nuniform float farDistance;\nvarying vec3 vWorldPosition;\n#include <common>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( 1.0 );\n	#include <clipping_planes_fragment>\n	#include <map_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	float dist = length( vWorldPosition - referencePosition );\n	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );\n	dist = saturate( dist );\n	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );\n}",
	equirect_vert: "varying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vWorldDirection = transformDirection( position, modelMatrix );\n	#include <begin_vertex>\n	#include <project_vertex>\n}",
	equirect_frag: "uniform sampler2D tEquirect;\nvarying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vec3 direction = normalize( vWorldDirection );\n	vec2 sampleUV = equirectUv( direction );\n	gl_FragColor = texture2D( tEquirect, sampleUV );\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}",
	linedashed_vert: "uniform float scale;\nattribute float lineDistance;\nvarying float vLineDistance;\n#include <common>\n#include <uv_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	vLineDistance = scale * lineDistance;\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <fog_vertex>\n}",
	linedashed_frag: "uniform vec3 diffuse;\nuniform float opacity;\nuniform float dashSize;\nuniform float totalSize;\nvarying float vLineDistance;\n#include <common>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	if ( mod( vLineDistance, totalSize ) > dashSize ) {\n		discard;\n	}\n	vec3 outgoingLight = vec3( 0.0 );\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	outgoingLight = diffuseColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n}",
	meshbasic_vert: "#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <envmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )\n		#include <beginnormal_vertex>\n		#include <morphnormal_vertex>\n		#include <skinbase_vertex>\n		#include <skinnormal_vertex>\n		#include <defaultnormal_vertex>\n	#endif\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <worldpos_vertex>\n	#include <envmap_vertex>\n	#include <fog_vertex>\n}",
	meshbasic_frag: "uniform vec3 diffuse;\nuniform float opacity;\n#ifndef FLAT_SHADED\n	varying vec3 vNormal;\n#endif\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_pars_fragment>\n#include <fog_pars_fragment>\n#include <specularmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <specularmap_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	#ifdef USE_LIGHTMAP\n		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );\n		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;\n	#else\n		reflectedLight.indirectDiffuse += vec3( 1.0 );\n	#endif\n	#include <aomap_fragment>\n	reflectedLight.indirectDiffuse *= diffuseColor.rgb;\n	vec3 outgoingLight = reflectedLight.indirectDiffuse;\n	#include <envmap_fragment>\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}",
	meshlambert_vert: "#define LAMBERT\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <envmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <envmap_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}",
	meshlambert_frag: "#define LAMBERT\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform float opacity;\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_pars_fragment>\n#include <envmap_physical_pars_fragment>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_lambert_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <specularmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <specularmap_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_lambert_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n	#include <envmap_fragment>\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}",
	meshmatcap_vert: "#define MATCAP\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <color_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <fog_vertex>\n	vViewPosition = - mvPosition.xyz;\n}",
	meshmatcap_frag: "#define MATCAP\nuniform vec3 diffuse;\nuniform float opacity;\nuniform sampler2D matcap;\nvarying vec3 vViewPosition;\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <fog_pars_fragment>\n#include <normal_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	vec3 viewDir = normalize( vViewPosition );\n	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );\n	vec3 y = cross( viewDir, x );\n	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;\n	#ifdef USE_MATCAP\n		vec4 matcapColor = texture2D( matcap, uv );\n	#else\n		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );\n	#endif\n	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}",
	meshnormal_vert: "#define NORMAL\n#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )\n	varying vec3 vViewPosition;\n#endif\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphinstance_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )\n	vViewPosition = - mvPosition.xyz;\n#endif\n}",
	meshnormal_frag: "#define NORMAL\nuniform float opacity;\n#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )\n	varying vec3 vViewPosition;\n#endif\n#include <uv_pars_fragment>\n#include <normal_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );\n	#include <clipping_planes_fragment>\n	#include <logdepthbuf_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );\n	#ifdef OPAQUE\n		gl_FragColor.a = 1.0;\n	#endif\n}",
	meshphong_vert: "#define PHONG\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <envmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphinstance_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <envmap_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}",
	meshphong_frag: "#define PHONG\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform vec3 specular;\nuniform float shininess;\nuniform float opacity;\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_pars_fragment>\n#include <envmap_physical_pars_fragment>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_phong_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <specularmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <specularmap_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_phong_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;\n	#include <envmap_fragment>\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}",
	meshphysical_vert: "#define STANDARD\nvarying vec3 vViewPosition;\n#ifdef USE_TRANSMISSION\n	varying vec3 vWorldPosition;\n#endif\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n#ifdef USE_TRANSMISSION\n	vWorldPosition = worldPosition.xyz;\n#endif\n}",
	meshphysical_frag: "#define STANDARD\n#ifdef PHYSICAL\n	#define IOR\n	#define USE_SPECULAR\n#endif\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform float roughness;\nuniform float metalness;\nuniform float opacity;\n#ifdef IOR\n	uniform float ior;\n#endif\n#ifdef USE_SPECULAR\n	uniform float specularIntensity;\n	uniform vec3 specularColor;\n	#ifdef USE_SPECULAR_COLORMAP\n		uniform sampler2D specularColorMap;\n	#endif\n	#ifdef USE_SPECULAR_INTENSITYMAP\n		uniform sampler2D specularIntensityMap;\n	#endif\n#endif\n#ifdef USE_CLEARCOAT\n	uniform float clearcoat;\n	uniform float clearcoatRoughness;\n#endif\n#ifdef USE_DIFFUSE_ROUGHNESS\n	uniform float diffuseRoughness;\n	#ifdef USE_DIFFUSE_ROUGHNESSMAP\n		uniform sampler2D diffuseRoughnessMap;\n	#endif\n#endif\n#ifdef USE_DISPERSION\n	uniform float dispersion;\n#endif\n#ifdef USE_RETROREFLECTION\n	uniform float retroreflectivity;\n#endif\n#ifdef USE_IRIDESCENCE\n	uniform float iridescence;\n	uniform float iridescenceIOR;\n	uniform float iridescenceThicknessMinimum;\n	uniform float iridescenceThicknessMaximum;\n#endif\n#ifdef USE_SHEEN\n	uniform vec3 sheenColor;\n	uniform float sheenRoughness;\n	#ifdef USE_SHEEN_COLORMAP\n		uniform sampler2D sheenColorMap;\n	#endif\n	#ifdef USE_SHEEN_ROUGHNESSMAP\n		uniform sampler2D sheenRoughnessMap;\n	#endif\n#endif\n#ifdef USE_ANISOTROPY\n	uniform vec2 anisotropyVector;\n	#ifdef USE_ANISOTROPYMAP\n		uniform sampler2D anisotropyMap;\n	#endif\n#endif\nvarying vec3 vViewPosition;\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <iridescence_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_physical_pars_fragment>\n#include <fog_pars_fragment>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_physical_pars_fragment>\n#include <transmission_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <clearcoat_pars_fragment>\n#include <iridescence_pars_fragment>\n#include <roughnessmap_pars_fragment>\n#include <metalnessmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <roughnessmap_fragment>\n	#include <metalnessmap_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <clearcoat_normal_fragment_begin>\n	#include <clearcoat_normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_physical_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\n	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\n	#include <transmission_fragment>\n	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;\n	#ifdef USE_SHEEN\n \n		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;\n \n 	#endif\n	#ifdef USE_CLEARCOAT\n		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );\n		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );\n		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;\n	#endif\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}",
	meshtoon_vert: "#define TOON\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}",
	meshtoon_frag: "#define TOON\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform float opacity;\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <gradientmap_pars_fragment>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_toon_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_toon_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}",
	points_vert: "uniform float size;\nuniform float scale;\n#include <common>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\n#ifdef USE_POINTS_UV\n	varying vec2 vUv;\n	uniform mat3 uvTransform;\n#endif\nvoid main() {\n	#ifdef USE_POINTS_UV\n		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;\n	#endif\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <project_vertex>\n	gl_PointSize = size;\n	#ifdef USE_SIZEATTENUATION\n		bool isPerspective = isPerspectiveMatrix( projectionMatrix );\n		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );\n	#endif\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <worldpos_vertex>\n	#include <fog_vertex>\n}",
	points_frag: "uniform vec3 diffuse;\nuniform float opacity;\n#include <common>\n#include <color_pars_fragment>\n#include <map_particle_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	vec3 outgoingLight = vec3( 0.0 );\n	#include <logdepthbuf_fragment>\n	#include <map_particle_fragment>\n	#include <color_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	outgoingLight = diffuseColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n}",
	shadow_vert: "#include <common>\n#include <batching_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <shadowmap_pars_vertex>\nvoid main() {\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphinstance_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <worldpos_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}",
	shadow_frag: "uniform vec3 color;\nuniform float opacity;\n#include <common>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <logdepthbuf_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\nvoid main() {\n	#include <logdepthbuf_fragment>\n	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n}",
	sprite_vert: "uniform float rotation;\nuniform vec2 center;\n#include <common>\n#include <uv_pars_vertex>\n#include <fog_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	vec4 mvPosition = modelViewMatrix[ 3 ];\n	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );\n	#ifndef USE_SIZEATTENUATION\n		bool isPerspective = isPerspectiveMatrix( projectionMatrix );\n		if ( isPerspective ) scale *= - mvPosition.z;\n	#endif\n	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;\n	vec2 rotatedPosition;\n	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;\n	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;\n	mvPosition.xy += rotatedPosition;\n	gl_Position = projectionMatrix * mvPosition;\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <fog_vertex>\n}",
	sprite_frag: "uniform vec3 diffuse;\nuniform float opacity;\n#include <common>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	vec3 outgoingLight = vec3( 0.0 );\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	outgoingLight = diffuseColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n}"
}, Z = {
	common: {
		diffuse: { value: /*@__PURE__*/ new fr(16777215) },
		opacity: { value: 1 },
		map: { value: null },
		mapTransform: { value: /*@__PURE__*/ new Y() },
		alphaMap: { value: null },
		alphaMapTransform: { value: /*@__PURE__*/ new Y() },
		alphaTest: { value: 0 }
	},
	specularmap: {
		specularMap: { value: null },
		specularMapTransform: { value: /*@__PURE__*/ new Y() }
	},
	envmap: {
		envMap: { value: null },
		envMapRotation: { value: /*@__PURE__*/ new Y() },
		reflectivity: { value: 1 },
		ior: { value: 1.5 },
		refractionRatio: { value: .98 },
		dfgLUT: { value: null }
	},
	aomap: {
		aoMap: { value: null },
		aoMapIntensity: { value: 1 },
		aoMapTransform: { value: /*@__PURE__*/ new Y() }
	},
	lightmap: {
		lightMap: { value: null },
		lightMapIntensity: { value: 1 },
		lightMapTransform: { value: /*@__PURE__*/ new Y() }
	},
	bumpmap: {
		bumpMap: { value: null },
		bumpMapTransform: { value: /*@__PURE__*/ new Y() },
		bumpScale: { value: 1 }
	},
	normalmap: {
		normalMap: { value: null },
		normalMapTransform: { value: /*@__PURE__*/ new Y() },
		normalScale: { value: /*@__PURE__*/ new q(1, 1) }
	},
	displacementmap: {
		displacementMap: { value: null },
		displacementMapTransform: { value: /*@__PURE__*/ new Y() },
		displacementScale: { value: 1 },
		displacementBias: { value: 0 }
	},
	emissivemap: {
		emissiveMap: { value: null },
		emissiveMapTransform: { value: /*@__PURE__*/ new Y() }
	},
	metalnessmap: {
		metalnessMap: { value: null },
		metalnessMapTransform: { value: /*@__PURE__*/ new Y() }
	},
	roughnessmap: {
		roughnessMap: { value: null },
		roughnessMapTransform: { value: /*@__PURE__*/ new Y() }
	},
	gradientmap: { gradientMap: { value: null } },
	fog: {
		fogDensity: { value: 25e-5 },
		fogNear: { value: 1 },
		fogFar: { value: 2e3 },
		fogColor: { value: /*@__PURE__*/ new fr(16777215) }
	},
	lights: {
		ambientLightColor: { value: [] },
		lightProbe: { value: [] },
		sunLights: {
			value: [],
			properties: {
				direction: {},
				color: {}
			}
		},
		sunLightShadows: {
			value: [],
			properties: {
				shadowIntensity: 1,
				shadowBias: {},
				shadowNormalBias: {},
				shadowRadius: {},
				shadowMapSize: {}
			}
		},
		sunShadowMatrix: { value: [] },
		sunShadowCascade: { value: [] },
		directionalLights: {
			value: [],
			properties: {
				direction: {},
				color: {}
			}
		},
		directionalLightShadows: {
			value: [],
			properties: {
				shadowIntensity: 1,
				shadowBias: {},
				shadowNormalBias: {},
				shadowRadius: {},
				shadowMapSize: {}
			}
		},
		directionalShadowMatrix: { value: [] },
		spotLights: {
			value: [],
			properties: {
				color: {},
				position: {},
				direction: {},
				distance: {},
				coneCos: {},
				penumbraCos: {},
				decay: {}
			}
		},
		spotLightShadows: {
			value: [],
			properties: {
				shadowIntensity: 1,
				shadowBias: {},
				shadowNormalBias: {},
				shadowRadius: {},
				shadowMapSize: {}
			}
		},
		spotLightMap: { value: [] },
		spotLightMatrix: { value: [] },
		pointLights: {
			value: [],
			properties: {
				color: {},
				position: {},
				decay: {},
				distance: {}
			}
		},
		pointLightShadows: {
			value: [],
			properties: {
				shadowIntensity: 1,
				shadowBias: {},
				shadowNormalBias: {},
				shadowRadius: {},
				shadowMapSize: {},
				shadowCameraNear: {},
				shadowCameraFar: {}
			}
		},
		pointShadowMatrix: { value: [] },
		hemisphereLights: {
			value: [],
			properties: {
				direction: {},
				skyColor: {},
				groundColor: {}
			}
		},
		rectAreaLights: {
			value: [],
			properties: {
				color: {},
				position: {},
				width: {},
				height: {}
			}
		},
		ltc_1: { value: null },
		ltc_2: { value: null },
		probesSH: { value: [] },
		probesMin: { value: [] },
		probesMax: { value: [] },
		probesResolution: { value: [] }
	},
	points: {
		diffuse: { value: /*@__PURE__*/ new fr(16777215) },
		opacity: { value: 1 },
		size: { value: 1 },
		scale: { value: 1 },
		map: { value: null },
		alphaMap: { value: null },
		alphaMapTransform: { value: /*@__PURE__*/ new Y() },
		alphaTest: { value: 0 },
		uvTransform: { value: /*@__PURE__*/ new Y() }
	},
	sprite: {
		diffuse: { value: /*@__PURE__*/ new fr(16777215) },
		opacity: { value: 1 },
		center: { value: /*@__PURE__*/ new q(.5, .5) },
		rotation: { value: 0 },
		map: { value: null },
		mapTransform: { value: /*@__PURE__*/ new Y() },
		alphaMap: { value: null },
		alphaMapTransform: { value: /*@__PURE__*/ new Y() },
		alphaTest: { value: 0 }
	}
}, no = {
	basic: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.specularmap,
			Z.envmap,
			Z.aomap,
			Z.lightmap,
			Z.fog
		]),
		vertexShader: X.meshbasic_vert,
		fragmentShader: X.meshbasic_frag
	},
	lambert: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.specularmap,
			Z.envmap,
			Z.aomap,
			Z.lightmap,
			Z.emissivemap,
			Z.bumpmap,
			Z.normalmap,
			Z.displacementmap,
			Z.fog,
			Z.lights,
			{
				emissive: { value: /*@__PURE__*/ new fr(0) },
				envMapIntensity: { value: 1 }
			}
		]),
		vertexShader: X.meshlambert_vert,
		fragmentShader: X.meshlambert_frag
	},
	phong: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.specularmap,
			Z.envmap,
			Z.aomap,
			Z.lightmap,
			Z.emissivemap,
			Z.bumpmap,
			Z.normalmap,
			Z.displacementmap,
			Z.fog,
			Z.lights,
			{
				emissive: { value: /*@__PURE__*/ new fr(0) },
				specular: { value: /*@__PURE__*/ new fr(1118481) },
				shininess: { value: 30 },
				envMapIntensity: { value: 1 }
			}
		]),
		vertexShader: X.meshphong_vert,
		fragmentShader: X.meshphong_frag
	},
	standard: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.envmap,
			Z.aomap,
			Z.lightmap,
			Z.emissivemap,
			Z.bumpmap,
			Z.normalmap,
			Z.displacementmap,
			Z.roughnessmap,
			Z.metalnessmap,
			Z.fog,
			Z.lights,
			{
				emissive: { value: /*@__PURE__*/ new fr(0) },
				roughness: { value: 1 },
				metalness: { value: 0 },
				envMapIntensity: { value: 1 }
			}
		]),
		vertexShader: X.meshphysical_vert,
		fragmentShader: X.meshphysical_frag
	},
	toon: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.aomap,
			Z.lightmap,
			Z.emissivemap,
			Z.bumpmap,
			Z.normalmap,
			Z.displacementmap,
			Z.gradientmap,
			Z.fog,
			Z.lights,
			{ emissive: { value: /*@__PURE__*/ new fr(0) } }
		]),
		vertexShader: X.meshtoon_vert,
		fragmentShader: X.meshtoon_frag
	},
	matcap: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.bumpmap,
			Z.normalmap,
			Z.displacementmap,
			Z.fog,
			{ matcap: { value: null } }
		]),
		vertexShader: X.meshmatcap_vert,
		fragmentShader: X.meshmatcap_frag
	},
	points: {
		uniforms: /*@__PURE__*/ Yi([Z.points, Z.fog]),
		vertexShader: X.points_vert,
		fragmentShader: X.points_frag
	},
	dashed: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.fog,
			{
				scale: { value: 1 },
				dashSize: { value: 1 },
				totalSize: { value: 2 }
			}
		]),
		vertexShader: X.linedashed_vert,
		fragmentShader: X.linedashed_frag
	},
	depth: {
		uniforms: /*@__PURE__*/ Yi([Z.common, Z.displacementmap]),
		vertexShader: X.depth_vert,
		fragmentShader: X.depth_frag
	},
	normal: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.bumpmap,
			Z.normalmap,
			Z.displacementmap,
			{ opacity: { value: 1 } }
		]),
		vertexShader: X.meshnormal_vert,
		fragmentShader: X.meshnormal_frag
	},
	sprite: {
		uniforms: /*@__PURE__*/ Yi([Z.sprite, Z.fog]),
		vertexShader: X.sprite_vert,
		fragmentShader: X.sprite_frag
	},
	background: {
		uniforms: {
			uvTransform: { value: /*@__PURE__*/ new Y() },
			t2D: { value: null },
			backgroundIntensity: { value: 1 }
		},
		vertexShader: X.background_vert,
		fragmentShader: X.background_frag
	},
	backgroundCube: {
		uniforms: {
			envMap: { value: null },
			backgroundBlurriness: { value: 0 },
			backgroundIntensity: { value: 1 },
			backgroundRotation: { value: /*@__PURE__*/ new Y() }
		},
		vertexShader: X.backgroundCube_vert,
		fragmentShader: X.backgroundCube_frag
	},
	cube: {
		uniforms: {
			tCube: { value: null },
			tFlip: { value: -1 },
			opacity: { value: 1 }
		},
		vertexShader: X.cube_vert,
		fragmentShader: X.cube_frag
	},
	equirect: {
		uniforms: { tEquirect: { value: null } },
		vertexShader: X.equirect_vert,
		fragmentShader: X.equirect_frag
	},
	distance: {
		uniforms: /*@__PURE__*/ Yi([
			Z.common,
			Z.displacementmap,
			{
				referencePosition: { value: /*@__PURE__*/ new J() },
				nearDistance: { value: 1 },
				farDistance: { value: 1e3 }
			}
		]),
		vertexShader: X.distance_vert,
		fragmentShader: X.distance_frag
	},
	shadow: {
		uniforms: /*@__PURE__*/ Yi([
			Z.lights,
			Z.fog,
			{
				color: { value: /*@__PURE__*/ new fr(0) },
				opacity: { value: 1 }
			}
		]),
		vertexShader: X.shadow_vert,
		fragmentShader: X.shadow_frag
	}
};
no.physical = {
	uniforms: /*@__PURE__*/ Yi([no.standard.uniforms, {
		clearcoat: { value: 0 },
		clearcoatMap: { value: null },
		clearcoatMapTransform: { value: /*@__PURE__*/ new Y() },
		clearcoatNormalMap: { value: null },
		clearcoatNormalMapTransform: { value: /*@__PURE__*/ new Y() },
		clearcoatNormalScale: { value: /*@__PURE__*/ new q(1, 1) },
		clearcoatRoughness: { value: 0 },
		clearcoatRoughnessMap: { value: null },
		clearcoatRoughnessMapTransform: { value: /*@__PURE__*/ new Y() },
		diffuseRoughness: { value: 0 },
		diffuseRoughnessMap: { value: null },
		diffuseRoughnessMapTransform: { value: /*@__PURE__*/ new Y() },
		dispersion: { value: 0 },
		retroreflectivity: { value: 0 },
		iridescence: { value: 0 },
		iridescenceMap: { value: null },
		iridescenceMapTransform: { value: /*@__PURE__*/ new Y() },
		iridescenceIOR: { value: 1.3 },
		iridescenceThicknessMinimum: { value: 100 },
		iridescenceThicknessMaximum: { value: 400 },
		iridescenceThicknessMap: { value: null },
		iridescenceThicknessMapTransform: { value: /*@__PURE__*/ new Y() },
		sheen: { value: 0 },
		sheenColor: { value: /*@__PURE__*/ new fr(0) },
		sheenColorMap: { value: null },
		sheenColorMapTransform: { value: /*@__PURE__*/ new Y() },
		sheenRoughness: { value: 1 },
		sheenRoughnessMap: { value: null },
		sheenRoughnessMapTransform: { value: /*@__PURE__*/ new Y() },
		transmission: { value: 0 },
		transmissionMap: { value: null },
		transmissionMapTransform: { value: /*@__PURE__*/ new Y() },
		transmissionSamplerSize: { value: /*@__PURE__*/ new q() },
		transmissionSamplerMap: { value: null },
		thickness: { value: 0 },
		thicknessMap: { value: null },
		thicknessMapTransform: { value: /*@__PURE__*/ new Y() },
		attenuationDistance: { value: 0 },
		attenuationColor: { value: /*@__PURE__*/ new fr(0) },
		specularColor: { value: /*@__PURE__*/ new fr(1, 1, 1) },
		specularColorMap: { value: null },
		specularColorMapTransform: { value: /*@__PURE__*/ new Y() },
		specularIntensity: { value: 1 },
		specularIntensityMap: { value: null },
		specularIntensityMapTransform: { value: /*@__PURE__*/ new Y() },
		anisotropyVector: { value: /*@__PURE__*/ new q() },
		anisotropyMap: { value: null },
		anisotropyMapTransform: { value: /*@__PURE__*/ new Y() }
	}]),
	vertexShader: X.meshphysical_vert,
	fragmentShader: X.meshphysical_frag
};
var ro = {
	r: 0,
	b: 0,
	g: 0
}, io = /*@__PURE__*/ new jn(), ao = /*@__PURE__*/ new Y();
ao.set(-1, 0, 0, 0, 1, 0, 0, 0, 1);
function oo(e, t, n, r, i, a) {
	let o = new fr(0), s = i === !0 ? 0 : 1, c, l, u = null, d = 0, f = null;
	function p(e) {
		let n = e.isScene === !0 ? e.background : null;
		if (n && n.isTexture) {
			let r = e.backgroundBlurriness > 0;
			n = t.get(n, r);
		}
		return n;
	}
	function m(t) {
		let r = !1, i = p(t);
		i === null ? g(o, s) : i && i.isColor && (g(i, 1), r = !0);
		let c = e.xr.getEnvironmentBlendMode();
		c === "additive" ? n.buffers.color.setClear(0, 0, 0, 1, a) : c === "alpha-blend" && n.buffers.color.setClear(0, 0, 0, 0, a), (e.autoClear || r) && (n.buffers.depth.setTest(!0), n.buffers.depth.setMask(!0), n.buffers.color.setMask(!0), e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil));
	}
	function h(t, n) {
		let i = p(n);
		i && i.isCubeTexture ? (l === void 0 && (l = new Mi(new Ki(1, 1, 1), new na({
			name: "BackgroundCubeMaterial",
			uniforms: Ji(no.backgroundCube.uniforms),
			vertexShader: no.backgroundCube.vertexShader,
			fragmentShader: no.backgroundCube.fragmentShader,
			side: 1,
			depthTest: !1,
			depthWrite: !1,
			fog: !1,
			allowOverride: !1
		})), l.geometry.deleteAttribute("normal"), l.geometry.deleteAttribute("uv"), l.onBeforeRender = function(e, t, n) {
			this.matrixWorld.copyPosition(n.matrixWorld);
		}, Object.defineProperty(l.material, "envMap", { get: function() {
			return this.uniforms.envMap.value;
		} }), r.update(l)), l.material.uniforms.envMap.value = i, l.material.uniforms.backgroundBlurriness.value = n.backgroundBlurriness, l.material.uniforms.backgroundIntensity.value = n.backgroundIntensity, l.material.uniforms.backgroundRotation.value.setFromMatrix4(io.makeRotationFromEuler(n.backgroundRotation)).transpose(), i.isRenderTargetTexture === !1 && l.material.uniforms.backgroundRotation.value.premultiply(ao), l.material.toneMapped = hn.getTransfer(i.colorSpace) !== vt, (u !== i || d !== i.version || f !== e.toneMapping) && (l.material.needsUpdate = !0, u = i, d = i.version, f = e.toneMapping), l.layers.enableAll(), t.unshift(l, l.geometry, l.material, 0, 0, null)) : i && i.isTexture && (c === void 0 && (c = new Mi(new qi(2, 2), new na({
			name: "BackgroundMaterial",
			uniforms: Ji(no.background.uniforms),
			vertexShader: no.background.vertexShader,
			fragmentShader: no.background.fragmentShader,
			side: 0,
			depthTest: !1,
			depthWrite: !1,
			fog: !1,
			allowOverride: !1
		})), c.geometry.deleteAttribute("normal"), Object.defineProperty(c.material, "map", { get: function() {
			return this.uniforms.t2D.value;
		} }), r.update(c)), c.material.uniforms.t2D.value = i, c.material.uniforms.backgroundIntensity.value = n.backgroundIntensity, c.material.toneMapped = hn.getTransfer(i.colorSpace) !== vt, i.matrixAutoUpdate === !0 && i.updateMatrix(), c.material.uniforms.uvTransform.value.copy(i.matrix), (u !== i || d !== i.version || f !== e.toneMapping) && (c.material.needsUpdate = !0, u = i, d = i.version, f = e.toneMapping), c.layers.enableAll(), t.unshift(c, c.geometry, c.material, 0, 0, null));
	}
	function g(t, r) {
		t.getRGB(ro, Qi(e)), n.buffers.color.setClear(ro.r, ro.g, ro.b, r, a);
	}
	function _() {
		l !== void 0 && (l.geometry.dispose(), l.material.dispose(), l = void 0), c !== void 0 && (c.geometry.dispose(), c.material.dispose(), c = void 0);
	}
	return {
		getClearColor: function() {
			return o;
		},
		setClearColor: function(e, t = 1) {
			o.set(e), s = t, g(o, s);
		},
		getClearAlpha: function() {
			return s;
		},
		setClearAlpha: function(e) {
			s = e, g(o, s);
		},
		render: m,
		addToRenderList: h,
		dispose: _
	};
}
function so(e, t) {
	let n = e.getParameter(e.MAX_VERTEX_ATTRIBS), r = {}, i = f(null), a = i, o = !1;
	function s(n, r, i, s, c) {
		let u = !1, f = d(n, s, i, r);
		a !== f && (a = f, l(a.object)), u = p(n, s, i, c), u && m(n, s, i, c), c !== null && t.update(c, e.ELEMENT_ARRAY_BUFFER), (u || o) && (o = !1, b(n, r, i, s), c !== null && e.bindBuffer(e.ELEMENT_ARRAY_BUFFER, t.get(c).buffer));
	}
	function c() {
		return e.createVertexArray();
	}
	function l(t) {
		return e.bindVertexArray(t);
	}
	function u(t) {
		return e.deleteVertexArray(t);
	}
	function d(e, t, n, i) {
		let a = i.wireframe === !0, o = r[t.id];
		o === void 0 && (o = {}, r[t.id] = o);
		let s = e.isInstancedMesh === !0 ? e.id : 0, l = o[s];
		l === void 0 && (l = {}, o[s] = l);
		let u = l[n.id];
		u === void 0 && (u = {}, l[n.id] = u);
		let d = u[a];
		return d === void 0 && (d = f(c()), u[a] = d), d;
	}
	function f(e) {
		let t = [], r = [], i = [];
		for (let e = 0; e < n; e++) t[e] = 0, r[e] = 0, i[e] = 0;
		return {
			geometry: null,
			program: null,
			wireframe: !1,
			newAttributes: t,
			enabledAttributes: r,
			attributeDivisors: i,
			object: e,
			attributes: {},
			index: null
		};
	}
	function p(e, t, n, r) {
		let i = a.attributes, o = t.attributes, s = 0, c = n.getAttributes();
		for (let t in c) if (c[t].location >= 0) {
			let n = i[t], r = o[t];
			if (r === void 0 && (t === "instanceMatrix" && e.instanceMatrix && (r = e.instanceMatrix), t === "instanceColor" && e.instanceColor && (r = e.instanceColor)), n === void 0 || n.attribute !== r || r && n.data !== r.data) return !0;
			s++;
		}
		return a.attributesNum !== s || a.index !== r;
	}
	function m(e, t, n, r) {
		let i = {}, o = t.attributes, s = 0, c = n.getAttributes();
		for (let t in c) if (c[t].location >= 0) {
			let n = o[t];
			n === void 0 && (t === "instanceMatrix" && e.instanceMatrix && (n = e.instanceMatrix), t === "instanceColor" && e.instanceColor && (n = e.instanceColor));
			let r = {};
			r.attribute = n, n && n.data && (r.data = n.data), i[t] = r, s++;
		}
		a.attributes = i, a.attributesNum = s, a.index = r;
	}
	function h() {
		let e = a.newAttributes;
		for (let t = 0, n = e.length; t < n; t++) e[t] = 0;
	}
	function g(e) {
		_(e, 0);
	}
	function _(t, n) {
		let r = a.newAttributes, i = a.enabledAttributes, o = a.attributeDivisors;
		r[t] = 1, i[t] === 0 && (e.enableVertexAttribArray(t), i[t] = 1), o[t] !== n && (e.vertexAttribDivisor(t, n), o[t] = n);
	}
	function v() {
		let t = a.newAttributes, n = a.enabledAttributes;
		for (let r = 0, i = n.length; r < i; r++) n[r] !== t[r] && (e.disableVertexAttribArray(r), n[r] = 0);
	}
	function y(t, n, r, i, a, o, s) {
		s === !0 ? e.vertexAttribIPointer(t, n, r, a, o) : e.vertexAttribPointer(t, n, r, i, a, o);
	}
	function b(n, r, i, a) {
		h();
		let o = a.attributes, s = i.getAttributes(), c = r.defaultAttributeValues;
		for (let r in s) {
			let i = s[r];
			if (i.location >= 0) {
				let s = o[r];
				if (s === void 0 && (r === "instanceMatrix" && n.instanceMatrix && (s = n.instanceMatrix), r === "instanceColor" && n.instanceColor && (s = n.instanceColor)), s !== void 0) {
					let r = s.normalized, o = s.itemSize, c = t.get(s);
					if (c === void 0) continue;
					let l = c.buffer, u = c.type, d = c.bytesPerElement, f = u === e.INT || u === e.UNSIGNED_INT || s.gpuType === 1013;
					if (s.isInterleavedBufferAttribute) {
						let t = s.data, c = t.isInterleavedBuffer === !0 ? t.stride : t.itemSize, p = s.offset;
						if (t.isInstancedInterleavedBuffer || t.isInstancedBufferAttribute) {
							for (let e = 0; e < i.locationSize; e++) _(i.location + e, t.meshPerAttribute);
							n.isInstancedMesh !== !0 && a._maxInstanceCount === void 0 && (a._maxInstanceCount = t.meshPerAttribute * t.count);
						} else for (let e = 0; e < i.locationSize; e++) g(i.location + e);
						e.bindBuffer(e.ARRAY_BUFFER, l);
						for (let e = 0; e < i.locationSize; e++) y(i.location + e, o / i.locationSize, u, r, c * d, (p + o / i.locationSize * e) * d, f);
					} else {
						if (s.isInstancedBufferAttribute) {
							for (let e = 0; e < i.locationSize; e++) _(i.location + e, s.meshPerAttribute);
							n.isInstancedMesh !== !0 && a._maxInstanceCount === void 0 && (a._maxInstanceCount = s.meshPerAttribute * s.count);
						} else for (let e = 0; e < i.locationSize; e++) g(i.location + e);
						e.bindBuffer(e.ARRAY_BUFFER, l);
						for (let e = 0; e < i.locationSize; e++) y(i.location + e, o / i.locationSize, u, r, o * d, o / i.locationSize * e * d, f);
					}
				} else if (c !== void 0) {
					let t = c[r];
					if (t !== void 0) switch (t.length) {
						case 2:
							e.vertexAttrib2fv(i.location, t);
							break;
						case 3:
							e.vertexAttrib3fv(i.location, t);
							break;
						case 4:
							e.vertexAttrib4fv(i.location, t);
							break;
						default: e.vertexAttrib1fv(i.location, t);
					}
				}
			}
		}
		v();
	}
	function x() {
		T();
		for (let e in r) {
			let t = r[e];
			for (let e in t) {
				let n = t[e];
				for (let e in n) {
					let t = n[e];
					for (let e in t) u(t[e].object), delete t[e];
					delete n[e];
				}
			}
			delete r[e];
		}
	}
	function S(e) {
		if (r[e.id] === void 0) return;
		let t = r[e.id];
		for (let e in t) {
			let n = t[e];
			for (let e in n) {
				let t = n[e];
				for (let e in t) u(t[e].object), delete t[e];
				delete n[e];
			}
		}
		delete r[e.id];
	}
	function C(e) {
		for (let t in r) {
			let n = r[t];
			for (let t in n) {
				let r = n[t];
				if (r[e.id] === void 0) continue;
				let i = r[e.id];
				for (let e in i) u(i[e].object), delete i[e];
				delete r[e.id];
			}
		}
	}
	function w(e) {
		for (let t in r) {
			let n = r[t], i = e.isInstancedMesh === !0 ? e.id : 0, a = n[i];
			if (a !== void 0) {
				for (let e in a) {
					let t = a[e];
					for (let e in t) u(t[e].object), delete t[e];
					delete a[e];
				}
				delete n[i], Object.keys(n).length === 0 && delete r[t];
			}
		}
	}
	function T() {
		E(), o = !0, a !== i && (a = i, l(a.object));
	}
	function E() {
		i.geometry = null, i.program = null, i.wireframe = !1;
	}
	return {
		setup: s,
		reset: T,
		resetDefaultState: E,
		dispose: x,
		releaseStatesOfGeometry: S,
		releaseStatesOfObject: w,
		releaseStatesOfProgram: C,
		initAttributes: h,
		enableAttribute: g,
		disableUnusedAttributes: v
	};
}
function co(e, t, n) {
	let r;
	function i(e) {
		r = e;
	}
	function a(t, i) {
		e.drawArrays(r, t, i), n.update(i, r, 1);
	}
	function o(t, i, a) {
		a !== 0 && (e.drawArraysInstanced(r, t, i, a), n.update(i, r, a));
	}
	function s(e, i, a) {
		if (a === 0) return;
		t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(r, e, 0, i, 0, a);
		let o = 0;
		for (let e = 0; e < a; e++) o += i[e];
		n.update(o, r, 1);
	}
	this.setMode = i, this.render = a, this.renderInstances = o, this.renderMultiDraw = s;
}
function lo(e, t, n, r) {
	let i;
	function a() {
		if (i !== void 0) return i;
		if (t.has("EXT_texture_filter_anisotropic") === !0) {
			let n = t.get("EXT_texture_filter_anisotropic");
			i = e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
		} else i = 0;
		return i;
	}
	function o(t) {
		return t === 1023 || r.convert(t) === e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT);
	}
	function s(n) {
		let i = n === 1016 && (t.has("EXT_color_buffer_half_float") || t.has("EXT_color_buffer_float"));
		return !(n !== 1009 && n !== 1015 && !i && r.convert(n) !== e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE));
	}
	function c(t) {
		if (t === "highp") {
			if (e.getShaderPrecisionFormat(e.VERTEX_SHADER, e.HIGH_FLOAT).precision > 0 && e.getShaderPrecisionFormat(e.FRAGMENT_SHADER, e.HIGH_FLOAT).precision > 0) return "highp";
			t = "mediump";
		}
		return t === "mediump" && e.getShaderPrecisionFormat(e.VERTEX_SHADER, e.MEDIUM_FLOAT).precision > 0 && e.getShaderPrecisionFormat(e.FRAGMENT_SHADER, e.MEDIUM_FLOAT).precision > 0 ? "mediump" : "lowp";
	}
	let l = n.precision === void 0 ? "highp" : n.precision, u = c(l);
	u !== l && (W("WebGLRenderer:", l, "not supported, using", u, "instead."), l = u);
	let d = n.reversedDepthBuffer === !0 && t.has("EXT_clip_control"), f = n.logarithmicDepthBuffer === !0 && d === !1;
	n.reversedDepthBuffer === !0 && d === !1 && W("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."), n.logarithmicDepthBuffer === !0 && d === !0 && W("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");
	let p = e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS), m = e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS), h = e.getParameter(e.MAX_TEXTURE_SIZE), g = e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE), _ = e.getParameter(e.MAX_VERTEX_ATTRIBS), v = e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS), y = e.getParameter(e.MAX_VARYING_VECTORS), b = e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS), x = e.getParameter(e.MAX_SAMPLES), S = e.getParameter(e.SAMPLES);
	return {
		isWebGL2: !0,
		getMaxAnisotropy: a,
		getMaxPrecision: c,
		textureFormatReadable: o,
		textureTypeReadable: s,
		precision: l,
		logarithmicDepthBuffer: f,
		reversedDepthBuffer: d,
		maxTextures: p,
		maxVertexTextures: m,
		maxTextureSize: h,
		maxCubemapSize: g,
		maxAttributes: _,
		maxVertexUniforms: v,
		maxVaryings: y,
		maxFragmentUniforms: b,
		maxSamples: x,
		samples: S
	};
}
function uo(e) {
	let t = this, n = null, r = 0, i = !1, a = !1, o = new fi(), s = new Y(), c = {
		value: null,
		needsUpdate: !1
	};
	this.uniform = c, this.numPlanes = 0, this.numIntersection = 0, this.init = function(e, t) {
		let n = e.length !== 0 || t || r !== 0 || i;
		return i = t, r = e.length, n;
	}, this.beginShadows = function() {
		a = !0, u(null);
	}, this.endShadows = function() {
		a = !1;
	}, this.setGlobalState = function(e, t) {
		n = u(e, t, 0);
	}, this.setState = function(t, o, s) {
		let d = t.clippingPlanes, f = t.clipIntersection, p = t.clipShadows, m = e.get(t);
		if (!i || d === null || d.length === 0 || a && !p) a ? u(null) : l();
		else {
			let e = a ? 0 : r, t = e * 4, i = m.clippingState || null;
			c.value = i, i = u(d, o, t, s);
			for (let e = 0; e !== t; ++e) i[e] = n[e];
			m.clippingState = i, this.numIntersection = f ? this.numPlanes : 0, this.numPlanes += e;
		}
	};
	function l() {
		c.value !== n && (c.value = n, c.needsUpdate = r > 0), t.numPlanes = r, t.numIntersection = 0;
	}
	function u(e, n, r, i) {
		let a = e === null ? 0 : e.length, l = null;
		if (a !== 0) {
			if (l = c.value, i !== !0 || l === null) {
				let t = r + a * 4, i = n.matrixWorldInverse;
				s.getNormalMatrix(i), (l === null || l.length < t) && (l = new Float32Array(t));
				for (let t = 0, n = r; t !== a; ++t, n += 4) o.copy(e[t]).applyMatrix4(i, s), o.normal.toArray(l, n), l[n + 3] = o.constant;
			}
			c.value = l, c.needsUpdate = !0;
		}
		return t.numPlanes = a, t.numIntersection = 0, l;
	}
}
var fo = class extends On {
	constructor(e = 1, t = {}) {
		super(e, e, t), this.isWebGLCubeRenderTarget = !0;
		let n = {
			width: e,
			height: e,
			depth: 1
		}, r = [
			n,
			n,
			n,
			n,
			n,
			n
		];
		this.texture = new Hi(r), this._setTextureOptions(t), this.texture.isRenderTargetTexture = !0;
	}
	fromEquirectangularTexture(e, t) {
		this.texture.type = t.type, this.texture.colorSpace = t.colorSpace, this.texture.generateMipmaps = t.generateMipmaps, this.texture.minFilter = t.minFilter, this.texture.magFilter = t.magFilter;
		let n = {
			uniforms: { tEquirect: { value: null } },
			vertexShader: "\n\n				varying vec3 vWorldDirection;\n\n				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {\n\n					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );\n\n				}\n\n				void main() {\n\n					vWorldDirection = transformDirection( position, modelMatrix );\n\n					#include <begin_vertex>\n					#include <project_vertex>\n\n				}\n			",
			fragmentShader: "\n\n				uniform sampler2D tEquirect;\n\n				varying vec3 vWorldDirection;\n\n				#include <common>\n\n				void main() {\n\n					vec3 direction = normalize( vWorldDirection );\n\n					vec2 sampleUV = equirectUv( direction );\n\n					gl_FragColor = texture2D( tEquirect, sampleUV );\n\n				}\n			"
		}, r = new Ki(5, 5, 5), i = new na({
			name: "CubemapFromEquirect",
			uniforms: Ji(n.uniforms),
			vertexShader: n.vertexShader,
			fragmentShader: n.fragmentShader,
			side: 1,
			blending: 0
		});
		i.uniforms.tEquirect.value = t;
		let a = new Mi(r, i), o = t.minFilter;
		return t.minFilter === 1008 && (t.minFilter = z), new La(1, 10, this).update(e, a), t.minFilter = o, a.geometry.dispose(), a.material.dispose(), this;
	}
	clear(e, t = !0, n = !0, r = !0) {
		let i = e.getRenderTarget();
		for (let i = 0; i < 6; i++) e.setRenderTarget(this, i), e.clear(t, n, r);
		e.setRenderTarget(i);
	}
}, po = 256, mo = 3, ho = 20, go = 256, _o = 16, vo = 3, yo = /*@__PURE__*/ new J(), bo = /*@__PURE__*/ new fr(), xo = class e {
	constructor(e) {
		this._renderer = e, this._cubeSize = 0, this._sourceTarget = null, this._cubeCamera = new La(1, 10, null), this._boxMesh = new Mi(new Ki(5, 5, 5), null), this._cubemapMaterial = null, this._equirectMaterial = null, this._blurMaterial = null, this._ggxMaterial = null, this._integrationMaterial = null;
	}
	fromScene(e, t = 0, n = .1, r = 100, i = {}) {
		let { size: a = 256, position: o = yo } = i, s = this._renderer;
		this._setSize(a);
		let c = this._allocateTarget(), l = this._getSourceTarget(!0);
		t > 0 && (l.texture.mipmapsAutoUpdate = !1);
		let u = s.autoClear, d = s.autoClearColor, f = s.autoClearDepth, p = s.autoClearStencil, m = e.background;
		s.autoClear = !0, s.autoClearColor = !0, s.autoClearDepth = !0, s.autoClearStencil = !0, m === null && (e.background = s.getClearColor(bo));
		let h = new La(n, r, l);
		return h.position.copy(o), h.update(s, e), s.autoClear = u, s.autoClearColor = d, s.autoClearDepth = f, s.autoClearStencil = p, e.background = m, t > 0 && (l.texture.mipmapsAutoUpdate = !0, this._blur(c, t)), this._applyPMREM(c), c;
	}
	fromEquirectangular(e, t = null) {
		return this._fromTexture(e, t);
	}
	fromCubemap(e, t = null) {
		return this._fromTexture(e, t);
	}
	compileCubemapShader() {
		this._cubemapMaterial === null && (this._cubemapMaterial = Oo(), this._compileMaterial(this._cubemapMaterial));
	}
	compileEquirectangularShader() {
		this._equirectMaterial === null && (this._equirectMaterial = Do(), this._compileMaterial(this._equirectMaterial));
	}
	dispose() {
		this._sourceTarget !== null && this._sourceTarget.dispose(), this._cubemapMaterial !== null && this._cubemapMaterial.dispose(), this._equirectMaterial !== null && this._equirectMaterial.dispose(), this._blurMaterial !== null && this._blurMaterial.dispose(), this._ggxMaterial !== null && this._ggxMaterial.dispose(), this._integrationMaterial !== null && this._integrationMaterial.dispose(), this._boxMesh.geometry.dispose();
	}
	static lodToRoughness(e, t) {
		return t > 0 ? 1 - Math.sqrt(1 - e / t) : 0;
	}
	_setSize(e) {
		this._cubeSize = Math.max(po, tn(e));
	}
	_fromTexture(e, t) {
		e.mapping === 301 || e.mapping === 302 ? this._setSize(e.image.length === 0 ? po : e.image[0].width || e.image[0].image.width) : this._setSize(e.image.width / 4);
		let n = t || this._allocateTarget();
		return this._textureToCubemap(e), this._applyPMREM(n), n;
	}
	_allocateTarget() {
		let e = this._cubeSize, t = So(e, !1, !1), n = Math.log2(e) - mo;
		for (let r = 0; r <= n; r++) t.texture.mipmaps.push({
			width: e >> r,
			height: e >> r
		});
		return t.texture.name = "PMREM", t.texture.isPMREMTexture = !0, t;
	}
	_getSourceTarget(e = !1) {
		let t = this._cubeSize, n = this._sourceTarget;
		return (n === null || n.width !== t || e && n.depthBuffer === !1) && (n !== null && n.dispose(), this._sourceTarget = So(t, !0, e)), this._sourceTarget;
	}
	_compileMaterial(e) {
		this._boxMesh.material = e, this._renderer.compile(this._boxMesh, this._cubeCamera.children[0]);
	}
	_renderCube(e, t, n) {
		let r = this._boxMesh, i = this._cubeCamera;
		r.material = n, i.renderTarget = e, i.activeMipmapLevel = t;
		let a = e.width >> t;
		e.viewport.set(0, 0, a, a), i.update(this._renderer, r), e.viewport.set(0, 0, e.width, e.height);
	}
	_textureToCubemap(e) {
		let t;
		e.mapping === 301 || e.mapping === 302 ? (this._cubemapMaterial === null && (this._cubemapMaterial = Oo()), t = this._cubemapMaterial, t.uniforms.flipEnvMap.value = e.isRenderTargetTexture === !1 ? -1 : 1) : (this._equirectMaterial === null && (this._equirectMaterial = Do()), t = this._equirectMaterial), t.uniforms.envMap.value = e, this._renderCube(this._getSourceTarget(), 0, t);
	}
	_applyPMREM(t) {
		this._ggxMaterial === null && (this._ggxMaterial = wo(), this._integrationMaterial = To());
		let n = this._cubeSize, r = t.texture.mipmaps.length - 1, i = this._ggxMaterial.uniforms;
		i.envMap.value = this._sourceTarget.texture;
		let a = this._integrationMaterial.uniforms;
		a.envMap.value = this._sourceTarget.texture, a.sourceLod.value = Math.log2(n / _o);
		for (let o = 0; o <= r; o++) {
			let s = e.lodToRoughness(o, r);
			if (o > r - vo) a.roughness.value = s, this._renderCube(t, o, this._integrationMaterial);
			else {
				let e = s > 0 ? Math.log2(n) + .5 * Math.log2(6 / (go * s ** 4)) + .5 : 0;
				i.roughness.value = s, i.lodBias.value = e, this._renderCube(t, o, this._ggxMaterial);
			}
		}
	}
	_blur(e, t) {
		this._blurMaterial === null && (this._blurMaterial = Eo());
		let n = this._blurMaterial, r = n.uniforms, i = this._sourceTarget;
		r.sigma.value = Math.min(t, Math.PI) / Math.SQRT2, r.envMap.value = i.texture, this._renderCube(e, 0, n), r.envMap.value = e.texture, this._renderCube(i, 0, n);
	}
};
function So(e, t, n) {
	return new fo(e, {
		minFilter: ae,
		generateMipmaps: t,
		type: pe,
		colorSpace: gt,
		depthBuffer: n
	});
}
function Co(e, t, n) {
	return new na({
		name: e,
		uniforms: t,
		vertexShader: X.cube_vert,
		fragmentShader: n,
		side: 1,
		blending: 0,
		depthTest: !1,
		depthWrite: !1
	});
}
function wo() {
	return Co("PMREMGGXConvolution", {
		envMap: { value: null },
		roughness: { value: 0 },
		lodBias: { value: 0 }
	}, `

		#define GGX_SAMPLES ${go}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`);
}
function To() {
	return Co("PMREMGGXIntegration", {
		envMap: { value: null },
		roughness: { value: 0 },
		sourceLod: { value: 0 },
		sourceSize: { value: _o }
	}, "\n\n		varying vec3 vWorldDirection;\n\n		uniform samplerCube envMap;\n		uniform float roughness;\n		uniform float sourceLod;\n		uniform int sourceSize;\n\n		void main() {\n\n			vec3 N = normalize( vWorldDirection );\n\n			float alpha = roughness * roughness;\n			float alpha2 = alpha * alpha;\n\n			float texelSize = 2.0 / float( sourceSize );\n\n			vec3 prefilteredColor = vec3( 0.0 );\n			float totalWeight = 0.0;\n\n			// Pair opposite texels: only the one in N's hemisphere contributes.\n			for ( int face = 0; face < 3; face ++ ) {\n\n				for ( int y = 0; y < sourceSize; y ++ ) {\n\n					for ( int x = 0; x < sourceSize; x ++ ) {\n\n						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;\n						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );\n\n						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );\n						float NdotL = dot( N, texelDirection );\n						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;\n						NdotL = abs( NdotL ) * invDistance;\n\n						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors\n						// in the GGX distribution and texel solid angle cancel when normalized.\n						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;\n						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );\n\n						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;\n						totalWeight += weight;\n\n					}\n\n				}\n\n			}\n\n			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );\n\n		}\n	");
}
function Eo() {
	return Co("PMREMSphericalGaussianBlur", {
		envMap: { value: null },
		sigma: { value: 0 }
	}, `

		#define SAMPLES ${ho}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`);
}
function Do() {
	return Co("PMREMEquirectangularToCubemap", { envMap: { value: null } }, "\n\n		varying vec3 vWorldDirection;\n\n		uniform sampler2D envMap;\n\n		#include <common>\n\n		void main() {\n\n			// Average four subpixel samples to preserve small, bright features.\n			vec3 direction = normalize( vWorldDirection );\n			vec3 dx = dFdx( direction ) * 0.25;\n			vec3 dy = dFdy( direction ) * 0.25;\n\n			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;\n			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;\n			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;\n			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;\n			gl_FragColor = vec4( color * 0.25, 1.0 );\n\n		}\n	");
}
function Oo() {
	return Co("PMREMCubemapToCubemap", {
		envMap: { value: null },
		flipEnvMap: { value: -1 }
	}, "\n\n		varying vec3 vWorldDirection;\n\n		uniform samplerCube envMap;\n		uniform float flipEnvMap;\n\n		void main() {\n\n			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );\n\n		}\n	");
}
function ko(e) {
	let t = /* @__PURE__ */ new WeakMap(), n = /* @__PURE__ */ new WeakMap(), r = null;
	function i(e, t = !1) {
		return e == null ? null : t ? o(e) : a(e);
	}
	function a(n) {
		if (n && n.isTexture) {
			let r = n.mapping;
			if (r === 303 || r === 304) {
				if (t.has(n)) {
					let e = t.get(n).texture;
					return s(e, n.mapping);
				}
				{
					let r = n.image;
					if (r && r.height > 0) {
						let i = new fo(r.height);
						return i.fromEquirectangularTexture(e, n), t.set(n, i), n.addEventListener("dispose", l), s(i.texture, n.mapping);
					}
					return null;
				}
			}
		}
		return n;
	}
	function o(t) {
		if (t && t.isTexture && t.isPMREMTexture !== !0) {
			let i = t.mapping, a = i === 303 || i === 304, o = i === 301 || i === 302;
			if (a || o) {
				let i = n.get(t), s = i === void 0 ? 0 : i.texture.pmremVersion;
				if (t.isRenderTargetTexture && t.pmremVersion !== s) return r === null && (r = new xo(e)), i = a ? r.fromEquirectangular(t, i) : r.fromCubemap(t, i), i.texture.pmremVersion = t.pmremVersion, n.set(t, i), i.texture;
				if (i !== void 0) return i.texture;
				{
					let s = t.image;
					return a && s && s.height > 0 || o && s && c(s) ? (r === null && (r = new xo(e)), i = a ? r.fromEquirectangular(t) : r.fromCubemap(t), i.texture.pmremVersion = t.pmremVersion, n.set(t, i), t.addEventListener("dispose", u), i.texture) : null;
				}
			}
		}
		return t;
	}
	function s(e, t) {
		return t === 303 ? e.mapping = 301 : t === 304 && (e.mapping = 302), e;
	}
	function c(e) {
		let t = 0;
		for (let n = 0; n < 6; n++) e[n] !== void 0 && t++;
		return t === 6;
	}
	function l(e) {
		let n = e.target;
		n.removeEventListener("dispose", l);
		let r = t.get(n);
		r !== void 0 && (t.delete(n), r.dispose());
	}
	function u(e) {
		let t = e.target;
		t.removeEventListener("dispose", u);
		let r = n.get(t);
		r !== void 0 && (n.delete(t), r.dispose());
	}
	function d() {
		t = /* @__PURE__ */ new WeakMap(), n = /* @__PURE__ */ new WeakMap(), r !== null && (r.dispose(), r = null);
	}
	return {
		get: i,
		dispose: d
	};
}
function Ao(e) {
	let t = {};
	function n(n) {
		if (t[n] !== void 0) return t[n];
		let r = e.getExtension(n);
		return t[n] = r, r;
	}
	return {
		has: function(e) {
			return n(e) !== null;
		},
		init: function() {
			n("EXT_color_buffer_float"), n("WEBGL_clip_cull_distance"), n("OES_texture_float_linear"), n("EXT_color_buffer_half_float"), n("WEBGL_multisampled_render_to_texture"), n("WEBGL_render_shared_exponent");
		},
		get: function(e) {
			let t = n(e);
			return t === null && At("WebGLRenderer: " + e + " extension not supported."), t;
		}
	};
}
function jo(e, t, n, r) {
	let i = {}, a = /* @__PURE__ */ new WeakMap(), o = new FinalizationRegistry((e) => delete i[e]);
	function s(e) {
		c(e.target);
	}
	function c(e) {
		e.index !== null && t.remove(e.index);
		for (let n in e.attributes) t.remove(e.attributes[n]);
		e.removeEventListener("dispose", s), delete i[e.id], o.unregister(e);
		let c = a.get(e);
		c && (t.remove(c), a.delete(e)), r.releaseStatesOfGeometry(e), e.isInstancedBufferGeometry === !0 && delete e._maxInstanceCount, n.memory.geometries--;
	}
	function l(e, t) {
		return i[t.id] === void 0 && (t.addEventListener("dispose", s), i[t.id] = new WeakRef(t), o.register(t, t.id, t), n.memory.geometries++), t;
	}
	function u(n) {
		let r = n.attributes;
		for (let n in r) t.update(r[n], e.ARRAY_BUFFER);
	}
	function d(e) {
		let n = e.index, r = e.attributes.position, i = 0;
		if (r === void 0) return;
		let o = n === null ? r.array.length / 3 - 1 : n.array.length, s = new (r.count >= 65535 ? Yr : Jr)(Math.ceil(o / 3) * 6, 1), c = s.array;
		if (n !== null) {
			let e = n.array;
			i = n.version;
			for (let t = 0, n = 0; t < o; t += 3) {
				let r = e[t + 0], i = e[t + 1], a = e[t + 2];
				c[n++] = r, c[n++] = i, c[n++] = i, c[n++] = a, c[n++] = a, c[n++] = r;
			}
		} else {
			i = r.version;
			for (let e = 0, t = 0; e < o; e += 3) {
				let n = e + 0, r = e + 1, i = e + 2;
				c[t++] = n, c[t++] = r, c[t++] = r, c[t++] = i, c[t++] = i, c[t++] = n;
			}
		}
		s.version = i;
		let l = a.get(e);
		l && t.remove(l), a.set(e, s);
	}
	function f(e) {
		let t = a.get(e);
		if (t) {
			let n = e.index;
			n !== null && t.version < n.version && d(e);
		} else d(e);
		return a.get(e);
	}
	function p() {
		for (let e in i) {
			let t = i[e].deref();
			t !== void 0 && c(t);
		}
	}
	return {
		get: l,
		update: u,
		getWireframeAttribute: f,
		dispose: p
	};
}
function Mo(e, t, n) {
	let r;
	function i(e) {
		r = e;
	}
	let a, o;
	function s(e) {
		a = e.type, o = e.bytesPerElement;
	}
	function c(t, i) {
		e.drawElements(r, i, a, t * o), n.update(i, r, 1);
	}
	function l(t, i, s) {
		s !== 0 && (e.drawElementsInstanced(r, i, a, t * o, s), n.update(i, r, s));
	}
	function u(e, i, o) {
		if (o === 0) return;
		t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(r, i, 0, a, e, 0, o);
		let s = 0;
		for (let e = 0; e < o; e++) s += i[e];
		n.update(s, r, 1);
	}
	this.setMode = i, this.setIndex = s, this.render = c, this.renderInstances = l, this.renderMultiDraw = u;
}
function No(e) {
	let t = {
		geometries: 0,
		textures: 0
	}, n = {
		frame: 0,
		calls: 0,
		triangles: 0,
		points: 0,
		lines: 0
	};
	function r(t, r, i) {
		switch (n.calls++, r) {
			case e.TRIANGLES:
				n.triangles += t / 3 * i;
				break;
			case e.LINES:
				n.lines += t / 2 * i;
				break;
			case e.LINE_STRIP:
				n.lines += i * (t - 1);
				break;
			case e.LINE_LOOP:
				n.lines += i * t;
				break;
			case e.POINTS:
				n.points += i * t;
				break;
			default: G("WebGLInfo: Unknown draw mode:", r);
		}
	}
	function i() {
		n.calls = 0, n.triangles = 0, n.points = 0, n.lines = 0;
	}
	return {
		memory: t,
		render: n,
		programs: null,
		autoReset: !0,
		reset: i,
		update: r
	};
}
function Po(e, t, n) {
	let r = /* @__PURE__ */ new WeakMap(), i = new En();
	function a(a, o, s) {
		let c = a.morphTargetInfluences, l = o.morphAttributes.position || o.morphAttributes.normal || o.morphAttributes.color, u = l === void 0 ? 0 : l.length, d = r.get(o);
		if (d === void 0 || d.count !== u) {
			d !== void 0 && d.texture.dispose();
			let e = o.morphAttributes.position !== void 0, n = o.morphAttributes.normal !== void 0, a = o.morphAttributes.color !== void 0, s = o.morphAttributes.position || [], c = o.morphAttributes.normal || [], l = o.morphAttributes.color || [], f = 0;
			e === !0 && (f = 1), n === !0 && (f = 2), a === !0 && (f = 3);
			let p = o.attributes.position.count * f, m = 1;
			p > t.maxTextureSize && (m = Math.ceil(p / t.maxTextureSize), p = t.maxTextureSize);
			let h = new Float32Array(p * m * 4 * u), g = new kn(h, p, m, u);
			g.type = fe, g.needsUpdate = !0;
			let _ = f * 4;
			for (let t = 0; t < u; t++) {
				let r = s[t], o = c[t], u = l[t], d = p * m * 4 * t;
				for (let t = 0; t < r.count; t++) {
					let s = t * _;
					e === !0 && (i.fromBufferAttribute(r, t), h[d + s + 0] = i.x, h[d + s + 1] = i.y, h[d + s + 2] = i.z, h[d + s + 3] = 0), n === !0 && (i.fromBufferAttribute(o, t), h[d + s + 4] = i.x, h[d + s + 5] = i.y, h[d + s + 6] = i.z, h[d + s + 7] = 0), a === !0 && (i.fromBufferAttribute(u, t), h[d + s + 8] = i.x, h[d + s + 9] = i.y, h[d + s + 10] = i.z, h[d + s + 11] = u.itemSize === 4 ? i.w : 1);
				}
			}
			d = {
				count: u,
				texture: g,
				size: new q(p, m)
			}, r.set(o, d);
			function v() {
				g.dispose(), r.delete(o), o.removeEventListener("dispose", v);
			}
			o.addEventListener("dispose", v);
		}
		if (a.isInstancedMesh === !0 && a.morphTexture !== null) s.getUniforms().setValue(e, "morphTexture", a.morphTexture, n);
		else {
			let t = 0;
			for (let e = 0; e < c.length; e++) t += c[e];
			let n = o.morphTargetsRelative ? 1 : 1 - t;
			s.getUniforms().setValue(e, "morphTargetBaseInfluence", n), s.getUniforms().setValue(e, "morphTargetInfluences", c);
		}
		s.getUniforms().setValue(e, "morphTargetsTexture", d.texture, n), s.getUniforms().setValue(e, "morphTargetsTextureSize", d.size);
	}
	return { update: a };
}
function Fo(e, t, n, r, i) {
	let a = /* @__PURE__ */ new WeakMap();
	function o(r) {
		let o = i.render.frame, s = r.geometry, l = t.get(r, s);
		if (a.get(l) !== o && (t.update(l), a.set(l, o)), r.isInstancedMesh && (r.hasEventListener("dispose", c) === !1 && r.addEventListener("dispose", c), a.get(r) !== o && (n.update(r.instanceMatrix, e.ARRAY_BUFFER), r.instanceColor !== null && n.update(r.instanceColor, e.ARRAY_BUFFER), a.set(r, o))), r.isSkinnedMesh) {
			let e = r.skeleton;
			a.get(e) !== o && (e.update(), a.set(e, o));
		}
		return l;
	}
	function s() {
		a = /* @__PURE__ */ new WeakMap();
	}
	function c(e) {
		let t = e.target;
		t.removeEventListener("dispose", c), r.releaseStatesOfObject(t), n.remove(t.instanceMatrix), t.instanceColor !== null && n.remove(t.instanceColor);
	}
	return {
		update: o,
		dispose: s
	};
}
var Io = {
	1: "LINEAR_TONE_MAPPING",
	2: "REINHARD_TONE_MAPPING",
	3: "CINEON_TONE_MAPPING",
	4: "ACES_FILMIC_TONE_MAPPING",
	6: "AGX_TONE_MAPPING",
	7: "NEUTRAL_TONE_MAPPING",
	5: "CUSTOM_TONE_MAPPING"
};
function Lo(e, t, n, r, i, a) {
	let o = new On(t, n, {
		type: e,
		depthBuffer: i,
		stencilBuffer: a,
		samples: r ? 4 : 0,
		storeMultisampledDepthBuffer: !1,
		storeMultisampledStencilBuffer: !1,
		resolveDepthBuffer: !1,
		resolveStencilBuffer: !1
	}), s = null, c = null, l = null, u = new ci();
	u.setAttribute("position", new Xr([
		-1,
		3,
		0,
		-1,
		-1,
		0,
		3,
		-1,
		0
	], 3)), u.setAttribute("uv", new Xr([
		0,
		2,
		0,
		0,
		2,
		0
	], 2));
	let d = new ra({
		uniforms: { tDiffuse: { value: null } },
		vertexShader: "\n			precision highp float;\n\n			uniform mat4 modelViewMatrix;\n			uniform mat4 projectionMatrix;\n\n			attribute vec3 position;\n			attribute vec2 uv;\n\n			varying vec2 vUv;\n\n			void main() {\n				vUv = uv;\n				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n			}",
		fragmentShader: "\n			precision highp float;\n\n			uniform sampler2D tDiffuse;\n\n			varying vec2 vUv;\n\n			#include <tonemapping_pars_fragment>\n			#include <colorspace_pars_fragment>\n\n			void main() {\n				gl_FragColor = texture2D( tDiffuse, vUv );\n\n				#ifdef LINEAR_TONE_MAPPING\n					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );\n				#elif defined( REINHARD_TONE_MAPPING )\n					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );\n				#elif defined( CINEON_TONE_MAPPING )\n					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );\n				#elif defined( ACES_FILMIC_TONE_MAPPING )\n					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );\n				#elif defined( AGX_TONE_MAPPING )\n					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );\n				#elif defined( NEUTRAL_TONE_MAPPING )\n					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );\n				#elif defined( CUSTOM_TONE_MAPPING )\n					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );\n				#endif\n\n				#ifdef SRGB_TRANSFER\n					gl_FragColor = sRGBTransferOETF( gl_FragColor );\n				#endif\n			}",
		depthTest: !1,
		depthWrite: !1
	}), f = new Mi(u, d), p = new Pa(-1, 1, 1, -1, 0, 1), m = null, h = null, g = !1, _, v = null, y = [], b = !1;
	this.setSize = function(e, t) {
		o.setSize(e, t), s !== null && s.setSize(e, t), c !== null && c.setSize(e, t);
		for (let n = 0; n < y.length; n++) {
			let r = y[n];
			r.setSize && r.setSize(e, t);
		}
	}, this.setEffects = function(e) {
		y = e, b = y.length > 0 && y[0].isRenderPass === !0;
		let t = o.width, n = o.height;
		y.length > 0 && s === null && (s = new On(t, n, {
			type: pe,
			depthBuffer: !1,
			stencilBuffer: !1
		}), c = new On(t, n, {
			type: pe,
			depthBuffer: !1,
			stencilBuffer: !1
		}));
		let r = i === !0 && y.some((e) => e.needsDepthTexture === !0);
		r !== (o.depthTexture !== null) && (r === !0 && l === null && (l = new Ui(t, n), a === !0 && (l.format = Ce, l.type = ge)), o.dispose(), o.depthTexture = r ? l : null, o.resolveDepthBuffer = r, o.storeMultisampledDepthBuffer = r);
		for (let e = 0; e < y.length; e++) {
			let i = y[e];
			i.setSize && i.setSize(t, n), r && i.needsDepthTexture === !0 && i.setDepthTexture && i.setDepthTexture(l);
		}
	}, this.begin = function(e, t) {
		if (g || e.toneMapping === 0 && y.length === 0) return !1;
		if (v = t, t !== null) {
			let e = t.width, n = t.height;
			(o.width !== e || o.height !== n) && this.setSize(e, n);
		}
		return b === !1 && e.setRenderTarget(o), _ = e.toneMapping, e.toneMapping = 0, !0;
	}, this.hasRenderPass = function() {
		return b;
	}, this.end = function(e, t) {
		e.toneMapping = _, g = !0;
		let n = o, r = s;
		for (let i = 0; i < y.length; i++) {
			let a = y[i];
			a.enabled !== !1 && (a.render(e, r, n, t), a.needsSwap !== !1 && (n = r, r = r === s ? c : s));
		}
		if (m !== e.outputColorSpace || h !== e.toneMapping) {
			m = e.outputColorSpace, h = e.toneMapping, d.defines = {}, hn.getTransfer(m) === "srgb" && (d.defines.SRGB_TRANSFER = "");
			let t = Io[h];
			t && (d.defines[t] = ""), d.needsUpdate = !0;
		}
		d.uniforms.tDiffuse.value = n.texture, e.setRenderTarget(v), e.render(f, p), v = null, g = !1;
	}, this.isCompositing = function() {
		return g;
	}, this.dispose = function() {
		o.dispose(), s !== null && s.dispose(), c !== null && c.dispose(), u.dispose(), d.dispose();
	};
}
var Ro = /*@__PURE__*/ new Tn(), zo = /*@__PURE__*/ new Ui(1, 1), Bo = /*@__PURE__*/ new Wi(1), Vo = /*@__PURE__*/ new kn(), Ho = /*@__PURE__*/ new An(), Uo = /*@__PURE__*/ new Hi(), Wo = [], Go = [], Ko = /* @__PURE__ */ new Float32Array(16), qo = /* @__PURE__ */ new Float32Array(9), Jo = /* @__PURE__ */ new Float32Array(4);
function Yo(e, t, n) {
	let r = e[0];
	if (r <= 0 || r > 0) return e;
	let i = t * n, a = Wo[i];
	if (a === void 0 && (a = new Float32Array(i), Wo[i] = a), t !== 0) {
		r.toArray(a, 0);
		for (let r = 1, i = 0; r !== t; ++r) i += n, e[r].toArray(a, i);
	}
	return a;
}
function Xo(e, t) {
	if (e.length !== t.length) return !1;
	for (let n = 0, r = e.length; n < r; n++) if (e[n] !== t[n]) return !1;
	return !0;
}
function Zo(e, t) {
	for (let n = 0, r = t.length; n < r; n++) e[n] = t[n];
}
function Qo(e, t) {
	let n = Go[t];
	n === void 0 && (n = new Int32Array(t), Go[t] = n);
	for (let r = 0; r !== t; ++r) n[r] = e.allocateTextureUnit();
	return n;
}
function $o(e, t) {
	let n = this.cache;
	n[0] !== t && (e.uniform1f(this.addr, t), n[0] = t);
}
function es(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y) && (e.uniform2f(this.addr, t.x, t.y), n[0] = t.x, n[1] = t.y);
	else {
		if (Xo(n, t)) return;
		e.uniform2fv(this.addr, t), Zo(n, t);
	}
}
function ts(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y || n[2] !== t.z) && (e.uniform3f(this.addr, t.x, t.y, t.z), n[0] = t.x, n[1] = t.y, n[2] = t.z);
	else if (t.r !== void 0) (n[0] !== t.r || n[1] !== t.g || n[2] !== t.b) && (e.uniform3f(this.addr, t.r, t.g, t.b), n[0] = t.r, n[1] = t.g, n[2] = t.b);
	else {
		if (Xo(n, t)) return;
		e.uniform3fv(this.addr, t), Zo(n, t);
	}
}
function ns(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y || n[2] !== t.z || n[3] !== t.w) && (e.uniform4f(this.addr, t.x, t.y, t.z, t.w), n[0] = t.x, n[1] = t.y, n[2] = t.z, n[3] = t.w);
	else {
		if (Xo(n, t)) return;
		e.uniform4fv(this.addr, t), Zo(n, t);
	}
}
function rs(e, t) {
	let n = this.cache, r = t.elements;
	if (r === void 0) {
		if (Xo(n, t)) return;
		e.uniformMatrix2fv(this.addr, !1, t), Zo(n, t);
	} else {
		if (Xo(n, r)) return;
		Jo.set(r), e.uniformMatrix2fv(this.addr, !1, Jo), Zo(n, r);
	}
}
function is(e, t) {
	let n = this.cache, r = t.elements;
	if (r === void 0) {
		if (Xo(n, t)) return;
		e.uniformMatrix3fv(this.addr, !1, t), Zo(n, t);
	} else {
		if (Xo(n, r)) return;
		qo.set(r), e.uniformMatrix3fv(this.addr, !1, qo), Zo(n, r);
	}
}
function as(e, t) {
	let n = this.cache, r = t.elements;
	if (r === void 0) {
		if (Xo(n, t)) return;
		e.uniformMatrix4fv(this.addr, !1, t), Zo(n, t);
	} else {
		if (Xo(n, r)) return;
		Ko.set(r), e.uniformMatrix4fv(this.addr, !1, Ko), Zo(n, r);
	}
}
function os(e, t) {
	let n = this.cache;
	n[0] !== t && (e.uniform1i(this.addr, t), n[0] = t);
}
function ss(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y) && (e.uniform2i(this.addr, t.x, t.y), n[0] = t.x, n[1] = t.y);
	else {
		if (Xo(n, t)) return;
		e.uniform2iv(this.addr, t), Zo(n, t);
	}
}
function cs(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y || n[2] !== t.z) && (e.uniform3i(this.addr, t.x, t.y, t.z), n[0] = t.x, n[1] = t.y, n[2] = t.z);
	else {
		if (Xo(n, t)) return;
		e.uniform3iv(this.addr, t), Zo(n, t);
	}
}
function ls(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y || n[2] !== t.z || n[3] !== t.w) && (e.uniform4i(this.addr, t.x, t.y, t.z, t.w), n[0] = t.x, n[1] = t.y, n[2] = t.z, n[3] = t.w);
	else {
		if (Xo(n, t)) return;
		e.uniform4iv(this.addr, t), Zo(n, t);
	}
}
function us(e, t) {
	let n = this.cache;
	n[0] !== t && (e.uniform1ui(this.addr, t), n[0] = t);
}
function ds(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y) && (e.uniform2ui(this.addr, t.x, t.y), n[0] = t.x, n[1] = t.y);
	else {
		if (Xo(n, t)) return;
		e.uniform2uiv(this.addr, t), Zo(n, t);
	}
}
function fs(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y || n[2] !== t.z) && (e.uniform3ui(this.addr, t.x, t.y, t.z), n[0] = t.x, n[1] = t.y, n[2] = t.z);
	else {
		if (Xo(n, t)) return;
		e.uniform3uiv(this.addr, t), Zo(n, t);
	}
}
function ps(e, t) {
	let n = this.cache;
	if (t.x !== void 0) (n[0] !== t.x || n[1] !== t.y || n[2] !== t.z || n[3] !== t.w) && (e.uniform4ui(this.addr, t.x, t.y, t.z, t.w), n[0] = t.x, n[1] = t.y, n[2] = t.z, n[3] = t.w);
	else {
		if (Xo(n, t)) return;
		e.uniform4uiv(this.addr, t), Zo(n, t);
	}
}
function ms(e) {
	return e.version === 0 && (e.compareFunction = 519, e.needsUpdate = !0), e;
}
function hs(e, t, n) {
	let r = this.cache, i = n.allocateTextureUnit();
	r[0] !== i && (e.uniform1i(this.addr, i), r[0] = i);
	let a;
	a = this.type === e.SAMPLER_2D_SHADOW ? ms(zo) : Ro, n.setTexture2D(t || a, i);
}
function gs(e, t, n) {
	let r = this.cache, i = n.allocateTextureUnit();
	r[0] !== i && (e.uniform1i(this.addr, i), r[0] = i), n.setTexture3D(t || Ho, i);
}
function _s(e, t, n) {
	let r = this.cache, i = n.allocateTextureUnit();
	r[0] !== i && (e.uniform1i(this.addr, i), r[0] = i);
	let a;
	a = this.type === e.SAMPLER_CUBE_SHADOW ? ms(Bo) : Uo, n.setTextureCube(t || a, i);
}
function vs(e, t, n) {
	let r = this.cache, i = n.allocateTextureUnit();
	r[0] !== i && (e.uniform1i(this.addr, i), r[0] = i), n.setTexture2DArray(t || Vo, i);
}
function ys(e) {
	switch (e) {
		case 5126: return $o;
		case 35664: return es;
		case 35665: return ts;
		case 35666: return ns;
		case 35674: return rs;
		case 35675: return is;
		case 35676: return as;
		case 5124:
		case 35670: return os;
		case 35667:
		case 35671: return ss;
		case 35668:
		case 35672: return cs;
		case 35669:
		case 35673: return ls;
		case 5125: return us;
		case 36294: return ds;
		case 36295: return fs;
		case 36296: return ps;
		case 35678:
		case 36198:
		case 36298:
		case 36306:
		case 35682: return hs;
		case 35679:
		case 36299:
		case 36307: return gs;
		case 35680:
		case 36300:
		case 36308:
		case 36293: return _s;
		case 36289:
		case 36303:
		case 36311:
		case 36292: return vs;
	}
}
function bs(e, t) {
	e.uniform1fv(this.addr, t);
}
function xs(e, t) {
	let n = Yo(t, this.size, 2);
	e.uniform2fv(this.addr, n);
}
function Ss(e, t) {
	let n = Yo(t, this.size, 3);
	e.uniform3fv(this.addr, n);
}
function Cs(e, t) {
	let n = Yo(t, this.size, 4);
	e.uniform4fv(this.addr, n);
}
function ws(e, t) {
	let n = Yo(t, this.size, 4);
	e.uniformMatrix2fv(this.addr, !1, n);
}
function Ts(e, t) {
	let n = Yo(t, this.size, 9);
	e.uniformMatrix3fv(this.addr, !1, n);
}
function Es(e, t) {
	let n = Yo(t, this.size, 16);
	e.uniformMatrix4fv(this.addr, !1, n);
}
function Ds(e, t) {
	e.uniform1iv(this.addr, t);
}
function Os(e, t) {
	e.uniform2iv(this.addr, t);
}
function ks(e, t) {
	e.uniform3iv(this.addr, t);
}
function As(e, t) {
	e.uniform4iv(this.addr, t);
}
function js(e, t) {
	e.uniform1uiv(this.addr, t);
}
function Ms(e, t) {
	e.uniform2uiv(this.addr, t);
}
function Ns(e, t) {
	e.uniform3uiv(this.addr, t);
}
function Ps(e, t) {
	e.uniform4uiv(this.addr, t);
}
function Fs(e, t, n) {
	let r = this.cache, i = t.length, a = Qo(n, i);
	Xo(r, a) || (e.uniform1iv(this.addr, a), Zo(r, a));
	let o;
	o = this.type === e.SAMPLER_2D_SHADOW ? ms(zo) : Ro;
	for (let e = 0; e !== i; ++e) n.setTexture2D(t[e] || o, a[e]);
}
function Is(e, t, n) {
	let r = this.cache, i = t.length, a = Qo(n, i);
	Xo(r, a) || (e.uniform1iv(this.addr, a), Zo(r, a));
	for (let e = 0; e !== i; ++e) n.setTexture3D(t[e] || Ho, a[e]);
}
function Ls(e, t, n) {
	let r = this.cache, i = t.length, a = Qo(n, i);
	Xo(r, a) || (e.uniform1iv(this.addr, a), Zo(r, a));
	let o;
	o = this.type === e.SAMPLER_CUBE_SHADOW ? ms(Bo) : Uo;
	for (let e = 0; e !== i; ++e) n.setTextureCube(t[e] || o, a[e]);
}
function Rs(e, t, n) {
	let r = this.cache, i = t.length, a = Qo(n, i);
	Xo(r, a) || (e.uniform1iv(this.addr, a), Zo(r, a));
	for (let e = 0; e !== i; ++e) n.setTexture2DArray(t[e] || Vo, a[e]);
}
function zs(e) {
	switch (e) {
		case 5126: return bs;
		case 35664: return xs;
		case 35665: return Ss;
		case 35666: return Cs;
		case 35674: return ws;
		case 35675: return Ts;
		case 35676: return Es;
		case 5124:
		case 35670: return Ds;
		case 35667:
		case 35671: return Os;
		case 35668:
		case 35672: return ks;
		case 35669:
		case 35673: return As;
		case 5125: return js;
		case 36294: return Ms;
		case 36295: return Ns;
		case 36296: return Ps;
		case 35678:
		case 36198:
		case 36298:
		case 36306:
		case 35682: return Fs;
		case 35679:
		case 36299:
		case 36307: return Is;
		case 35680:
		case 36300:
		case 36308:
		case 36293: return Ls;
		case 36289:
		case 36303:
		case 36311:
		case 36292: return Rs;
	}
}
var Bs = class {
	constructor(e, t, n) {
		this.id = e, this.addr = n, this.cache = [], this.type = t.type, this.setValue = ys(t.type);
	}
}, Vs = class {
	constructor(e, t, n) {
		this.id = e, this.addr = n, this.cache = [], this.type = t.type, this.size = t.size, this.setValue = zs(t.type);
	}
}, Hs = class {
	constructor(e) {
		this.id = e, this.seq = [], this.map = {};
	}
	setValue(e, t, n) {
		let r = this.seq;
		for (let i = 0, a = r.length; i !== a; ++i) {
			let a = r[i];
			a.setValue(e, t[a.id], n);
		}
	}
}, Us = /(\w+)(\])?(\[|\.)?/g;
function Ws(e, t) {
	e.seq.push(t), e.map[t.id] = t;
}
function Gs(e, t, n) {
	let r = e.name, i = r.length;
	for (Us.lastIndex = 0;;) {
		let a = Us.exec(r), o = Us.lastIndex, s = a[1], c = a[2] === "]", l = a[3];
		if (c && (s |= 0), l === void 0 || l === "[" && o + 2 === i) {
			Ws(n, l === void 0 ? new Bs(s, e, t) : new Vs(s, e, t));
			break;
		}
		{
			let e = n.map[s];
			e === void 0 && (e = new Hs(s), Ws(n, e)), n = e;
		}
	}
}
var Ks = class {
	constructor(e, t) {
		this.seq = [], this.map = {};
		let n = e.getProgramParameter(t, e.ACTIVE_UNIFORMS);
		for (let r = 0; r < n; ++r) {
			let n = e.getActiveUniform(t, r);
			Gs(n, e.getUniformLocation(t, n.name), this);
		}
		let r = [], i = [];
		for (let t of this.seq) t.type === e.SAMPLER_2D_SHADOW || t.type === e.SAMPLER_CUBE_SHADOW || t.type === e.SAMPLER_2D_ARRAY_SHADOW ? r.push(t) : i.push(t);
		r.length > 0 && (this.seq = r.concat(i));
	}
	setValue(e, t, n, r) {
		let i = this.map[t];
		i !== void 0 && i.setValue(e, n, r);
	}
	setOptional(e, t, n) {
		let r = t[n];
		r !== void 0 && this.setValue(e, n, r);
	}
	static upload(e, t, n, r) {
		for (let i = 0, a = t.length; i !== a; ++i) {
			let a = t[i], o = n[a.id];
			o.needsUpdate !== !1 && a.setValue(e, o.value, r);
		}
	}
	static seqWithValue(e, t) {
		let n = [];
		for (let r = 0, i = e.length; r !== i; ++r) {
			let i = e[r];
			i.id in t && n.push(i);
		}
		return n;
	}
};
function qs(e, t, n) {
	let r = e.createShader(t);
	return e.shaderSource(r, n), e.compileShader(r), r;
}
var Js = 37297, Ys = 0;
function Xs(e, t) {
	let n = e.split("\n"), r = [], i = Math.max(t - 6, 0), a = Math.min(t + 6, n.length);
	for (let e = i; e < a; e++) {
		let i = e + 1;
		r.push(`${i === t ? ">" : " "} ${i}: ${n[e]}`);
	}
	return r.join("\n");
}
var Zs = /*@__PURE__*/ new Y();
function Qs(e) {
	hn._getMatrix(Zs, hn.workingColorSpace, e);
	let t = `mat3( ${Zs.elements.map((e) => e.toFixed(4))} )`;
	switch (hn.getTransfer(e)) {
		case _t: return [t, "LinearTransferOETF"];
		case vt: return [t, "sRGBTransferOETF"];
		default: return W("WebGLProgram: Unsupported color space: ", e), [t, "LinearTransferOETF"];
	}
}
function $s(e, t, n) {
	let r = e.getShaderParameter(t, e.COMPILE_STATUS), i = (e.getShaderInfoLog(t) || "").trim();
	if (r && i === "") return "";
	let a = /ERROR: 0:(\d+)/.exec(i);
	if (a) {
		let r = parseInt(a[1]);
		return n.toUpperCase() + "\n\n" + i + "\n\n" + Xs(e.getShaderSource(t), r);
	}
	return i;
}
function ec(e, t) {
	let n = Qs(t);
	return [
		`vec4 ${e}( vec4 value ) {`,
		`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,
		"}"
	].join("\n");
}
var tc = {
	1: "Linear",
	2: "Reinhard",
	3: "Cineon",
	4: "ACESFilmic",
	6: "AgX",
	7: "Neutral",
	5: "Custom"
};
function nc(e, t) {
	let n = tc[t];
	return n === void 0 ? (W("WebGLProgram: Unsupported toneMapping:", t), "vec3 " + e + "( vec3 color ) { return LinearToneMapping( color ); }") : "vec3 " + e + "( vec3 color ) { return " + n + "ToneMapping( color ); }";
}
var rc = /*@__PURE__*/ new J();
function ic() {
	return hn.getLuminanceCoefficients(rc), [
		"float luminance( const in vec3 rgb ) {",
		`	const vec3 weights = vec3( ${rc.x.toFixed(4)}, ${rc.y.toFixed(4)}, ${rc.z.toFixed(4)} );`,
		"	return dot( weights, rgb );",
		"}"
	].join("\n");
}
function ac(e) {
	return [e.extensionClipCullDistance ? "#extension GL_ANGLE_clip_cull_distance : require" : "", e.extensionMultiDraw ? "#extension GL_ANGLE_multi_draw : require" : ""].filter(cc).join("\n");
}
function oc(e) {
	let t = [];
	for (let n in e) {
		let r = e[n];
		r !== !1 && t.push("#define " + n + " " + r);
	}
	return t.join("\n");
}
function sc(e, t) {
	let n = {}, r = e.getProgramParameter(t, e.ACTIVE_ATTRIBUTES);
	for (let i = 0; i < r; i++) {
		let r = e.getActiveAttrib(t, i), a = r.name, o = 1;
		r.type === e.FLOAT_MAT2 && (o = 2), r.type === e.FLOAT_MAT3 && (o = 3), r.type === e.FLOAT_MAT4 && (o = 4), n[a] = {
			type: r.type,
			location: e.getAttribLocation(t, a),
			locationSize: o
		};
	}
	return n;
}
function cc(e) {
	return e !== "";
}
function lc(e, t) {
	let n = t.numSpotLightShadows + t.numSpotLightMaps - t.numSpotLightShadowsWithMaps;
	return e.replace(/NUM_SUN_LIGHTS/g, t.numSunLights).replace(/NUM_DIR_LIGHTS/g, t.numDirLights).replace(/NUM_SPOT_LIGHTS/g, t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g, t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g, n).replace(/NUM_RECT_AREA_LIGHTS/g, t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g, t.numPointLights).replace(/NUM_HEMI_LIGHTS/g, t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g, t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g, t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g, t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g, t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g, t.numLightProbeGrids);
}
function uc(e, t) {
	return e.replace(/NUM_CLIPPING_PLANES/g, t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g, t.numClippingPlanes - t.numClipIntersection);
}
var dc = /^[ \t]*#include +<([\w\d./]+)>/gm;
function fc(e) {
	return e.replace(dc, pc);
}
function pc(e, t) {
	let n = X[t];
	if (n === void 0) throw Error("THREE.WebGLProgram: Can not resolve #include <" + t + ">");
	return fc(n);
}
var mc = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
function hc(e) {
	return e.replace(mc, gc);
}
function gc(e, t, n, r) {
	let i = "";
	for (let e = parseInt(t); e < parseInt(n); e++) i += r.replace(/\[\s*i\s*\]/g, "[ " + e + " ]").replace(/UNROLLED_LOOP_INDEX/g, e);
	return i;
}
function _c(e) {
	let t = `precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;
	return e.precision === "highp" ? t += "\n#define HIGH_PRECISION" : e.precision === "mediump" ? t += "\n#define MEDIUM_PRECISION" : e.precision === "lowp" && (t += "\n#define LOW_PRECISION"), t;
}
var vc = {
	1: "SHADOWMAP_TYPE_PCF",
	3: "SHADOWMAP_TYPE_VSM"
};
function yc(e) {
	return vc[e.shadowMapType] || "SHADOWMAP_TYPE_BASIC";
}
var bc = { 302: "ENVMAP_MODE_REFRACTION" };
function xc(e) {
	return e.envMap === !1 ? "ENVMAP_MODE_REFLECTION" : bc[e.envMapMode] || "ENVMAP_MODE_REFLECTION";
}
var Sc = {
	0: "ENVMAP_BLENDING_MULTIPLY",
	1: "ENVMAP_BLENDING_MIX",
	2: "ENVMAP_BLENDING_ADD"
};
function Cc(e) {
	return e.envMap === !1 ? "ENVMAP_BLENDING_NONE" : Sc[e.combine] || "ENVMAP_BLENDING_NONE";
}
function wc(e, t, n, r) {
	let i = e.getContext(), a = n.defines, o = n.vertexShader, s = n.fragmentShader, c = yc(n), l = n.envMapPMREM === !0 ? "ENVMAP_TYPE_PMREM" : "ENVMAP_TYPE_CUBE", u = xc(n), d = Cc(n), f = ac(n), p = oc(a), m = i.createProgram(), h, g, _ = n.glslVersion ? "#version " + n.glslVersion + "\n" : "";
	n.isRawShaderMaterial ? (h = [
		"#define SHADER_TYPE " + n.shaderType,
		"#define SHADER_NAME " + n.shaderName,
		p
	].filter(cc).join("\n"), h.length > 0 && (h += "\n"), g = [
		"#define SHADER_TYPE " + n.shaderType,
		"#define SHADER_NAME " + n.shaderName,
		p
	].filter(cc).join("\n"), g.length > 0 && (g += "\n")) : (h = [
		_c(n),
		"#define SHADER_TYPE " + n.shaderType,
		"#define SHADER_NAME " + n.shaderName,
		p,
		n.extensionClipCullDistance ? "#define USE_CLIP_DISTANCE" : "",
		n.batching ? "#define USE_BATCHING" : "",
		n.batchingColor ? "#define USE_BATCHING_COLOR" : "",
		n.instancing ? "#define USE_INSTANCING" : "",
		n.instancingColor ? "#define USE_INSTANCING_COLOR" : "",
		n.instancingMorph ? "#define USE_INSTANCING_MORPH" : "",
		n.useFog && n.fog ? "#define USE_FOG" : "",
		n.useFog && n.fogExp2 ? "#define FOG_EXP2" : "",
		n.map ? "#define USE_MAP" : "",
		n.envMap ? "#define USE_ENVMAP" : "",
		n.envMap ? "#define " + u : "",
		n.lightMap ? "#define USE_LIGHTMAP" : "",
		n.aoMap ? "#define USE_AOMAP" : "",
		n.bumpMap ? "#define USE_BUMPMAP" : "",
		n.normalMap ? "#define USE_NORMALMAP" : "",
		n.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "",
		n.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "",
		n.displacementMap ? "#define USE_DISPLACEMENTMAP" : "",
		n.emissiveMap ? "#define USE_EMISSIVEMAP" : "",
		n.anisotropy ? "#define USE_ANISOTROPY" : "",
		n.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "",
		n.clearcoatMap ? "#define USE_CLEARCOATMAP" : "",
		n.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "",
		n.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "",
		n.diffuseRoughnessMap ? "#define USE_DIFFUSE_ROUGHNESSMAP" : "",
		n.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "",
		n.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "",
		n.specularMap ? "#define USE_SPECULARMAP" : "",
		n.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "",
		n.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "",
		n.roughnessMap ? "#define USE_ROUGHNESSMAP" : "",
		n.metalnessMap ? "#define USE_METALNESSMAP" : "",
		n.alphaMap ? "#define USE_ALPHAMAP" : "",
		n.alphaHash ? "#define USE_ALPHAHASH" : "",
		n.transmission ? "#define USE_TRANSMISSION" : "",
		n.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "",
		n.thicknessMap ? "#define USE_THICKNESSMAP" : "",
		n.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "",
		n.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "",
		n.mapUv ? "#define MAP_UV " + n.mapUv : "",
		n.alphaMapUv ? "#define ALPHAMAP_UV " + n.alphaMapUv : "",
		n.lightMapUv ? "#define LIGHTMAP_UV " + n.lightMapUv : "",
		n.aoMapUv ? "#define AOMAP_UV " + n.aoMapUv : "",
		n.emissiveMapUv ? "#define EMISSIVEMAP_UV " + n.emissiveMapUv : "",
		n.bumpMapUv ? "#define BUMPMAP_UV " + n.bumpMapUv : "",
		n.normalMapUv ? "#define NORMALMAP_UV " + n.normalMapUv : "",
		n.displacementMapUv ? "#define DISPLACEMENTMAP_UV " + n.displacementMapUv : "",
		n.metalnessMapUv ? "#define METALNESSMAP_UV " + n.metalnessMapUv : "",
		n.roughnessMapUv ? "#define ROUGHNESSMAP_UV " + n.roughnessMapUv : "",
		n.anisotropyMapUv ? "#define ANISOTROPYMAP_UV " + n.anisotropyMapUv : "",
		n.clearcoatMapUv ? "#define CLEARCOATMAP_UV " + n.clearcoatMapUv : "",
		n.clearcoatNormalMapUv ? "#define CLEARCOAT_NORMALMAP_UV " + n.clearcoatNormalMapUv : "",
		n.clearcoatRoughnessMapUv ? "#define CLEARCOAT_ROUGHNESSMAP_UV " + n.clearcoatRoughnessMapUv : "",
		n.diffuseRoughnessMapUv ? "#define DIFFUSE_ROUGHNESSMAP_UV " + n.diffuseRoughnessMapUv : "",
		n.iridescenceMapUv ? "#define IRIDESCENCEMAP_UV " + n.iridescenceMapUv : "",
		n.iridescenceThicknessMapUv ? "#define IRIDESCENCE_THICKNESSMAP_UV " + n.iridescenceThicknessMapUv : "",
		n.sheenColorMapUv ? "#define SHEEN_COLORMAP_UV " + n.sheenColorMapUv : "",
		n.sheenRoughnessMapUv ? "#define SHEEN_ROUGHNESSMAP_UV " + n.sheenRoughnessMapUv : "",
		n.specularMapUv ? "#define SPECULARMAP_UV " + n.specularMapUv : "",
		n.specularColorMapUv ? "#define SPECULAR_COLORMAP_UV " + n.specularColorMapUv : "",
		n.specularIntensityMapUv ? "#define SPECULAR_INTENSITYMAP_UV " + n.specularIntensityMapUv : "",
		n.transmissionMapUv ? "#define TRANSMISSIONMAP_UV " + n.transmissionMapUv : "",
		n.thicknessMapUv ? "#define THICKNESSMAP_UV " + n.thicknessMapUv : "",
		n.vertexTangents && n.flatShading === !1 ? "#define USE_TANGENT" : "",
		n.vertexNormals ? "#define HAS_NORMAL" : "",
		n.vertexColors ? "#define USE_COLOR" : "",
		n.vertexAlphas ? "#define USE_COLOR_ALPHA" : "",
		n.vertexUv1s ? "#define USE_UV1" : "",
		n.vertexUv2s ? "#define USE_UV2" : "",
		n.vertexUv3s ? "#define USE_UV3" : "",
		n.pointsUvs ? "#define USE_POINTS_UV" : "",
		n.flatShading ? "#define FLAT_SHADED" : "",
		n.skinning ? "#define USE_SKINNING" : "",
		n.morphTargets ? "#define USE_MORPHTARGETS" : "",
		n.morphNormals && n.flatShading === !1 ? "#define USE_MORPHNORMALS" : "",
		n.morphColors ? "#define USE_MORPHCOLORS" : "",
		n.morphTargetsCount > 0 ? "#define MORPHTARGETS_TEXTURE_STRIDE " + n.morphTextureStride : "",
		n.morphTargetsCount > 0 ? "#define MORPHTARGETS_COUNT " + n.morphTargetsCount : "",
		n.doubleSided ? "#define DOUBLE_SIDED" : "",
		n.flipSided ? "#define FLIP_SIDED" : "",
		n.shadowMapEnabled ? "#define USE_SHADOWMAP" : "",
		n.shadowMapEnabled ? "#define " + c : "",
		n.sizeAttenuation ? "#define USE_SIZEATTENUATION" : "",
		n.numLightProbes > 0 ? "#define USE_LIGHT_PROBES" : "",
		n.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "",
		n.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "",
		"uniform mat4 modelMatrix;",
		"uniform mat4 modelViewMatrix;",
		"uniform mat4 projectionMatrix;",
		"uniform mat4 viewMatrix;",
		"uniform mat3 normalMatrix;",
		"uniform vec3 cameraPosition;",
		"uniform bool isOrthographic;",
		"#ifdef USE_INSTANCING",
		"	attribute mat4 instanceMatrix;",
		"#endif",
		"#ifdef USE_INSTANCING_COLOR",
		"	attribute vec3 instanceColor;",
		"#endif",
		"#ifdef USE_INSTANCING_MORPH",
		"	uniform sampler2D morphTexture;",
		"#endif",
		"attribute vec3 position;",
		"attribute vec3 normal;",
		"attribute vec2 uv;",
		"#ifdef USE_UV1",
		"	attribute vec2 uv1;",
		"#endif",
		"#ifdef USE_UV2",
		"	attribute vec2 uv2;",
		"#endif",
		"#ifdef USE_UV3",
		"	attribute vec2 uv3;",
		"#endif",
		"#ifdef USE_TANGENT",
		"	attribute vec4 tangent;",
		"#endif",
		"#if defined( USE_COLOR_ALPHA )",
		"	attribute vec4 color;",
		"#elif defined( USE_COLOR )",
		"	attribute vec3 color;",
		"#endif",
		"#ifdef USE_SKINNING",
		"	attribute vec4 skinIndex;",
		"	attribute vec4 skinWeight;",
		"#endif",
		"\n"
	].filter(cc).join("\n"), g = [
		_c(n),
		"#define SHADER_TYPE " + n.shaderType,
		"#define SHADER_NAME " + n.shaderName,
		p,
		n.useFog && n.fog ? "#define USE_FOG" : "",
		n.useFog && n.fogExp2 ? "#define FOG_EXP2" : "",
		n.alphaToCoverage ? "#define ALPHA_TO_COVERAGE" : "",
		n.map ? "#define USE_MAP" : "",
		n.matcap ? "#define USE_MATCAP" : "",
		n.envMap ? "#define USE_ENVMAP" : "",
		n.envMap ? "#define " + l : "",
		n.envMap ? "#define " + u : "",
		n.envMap ? "#define " + d : "",
		n.envMapPMREM ? "#define ENVMAP_MAX_LOD " + n.envMapMaxLod + ".0" : "",
		n.envMapPMREM ? "#define ENVMAP_SIZE " + n.envMapSize + ".0" : "",
		n.lightMap ? "#define USE_LIGHTMAP" : "",
		n.aoMap ? "#define USE_AOMAP" : "",
		n.bumpMap ? "#define USE_BUMPMAP" : "",
		n.normalMap ? "#define USE_NORMALMAP" : "",
		n.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "",
		n.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "",
		n.packedNormalMap ? "#define USE_PACKED_NORMALMAP" : "",
		n.emissiveMap ? "#define USE_EMISSIVEMAP" : "",
		n.anisotropy ? "#define USE_ANISOTROPY" : "",
		n.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "",
		n.clearcoat ? "#define USE_CLEARCOAT" : "",
		n.clearcoatMap ? "#define USE_CLEARCOATMAP" : "",
		n.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "",
		n.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "",
		n.diffuseRoughness ? "#define USE_DIFFUSE_ROUGHNESS" : "",
		n.diffuseRoughnessMap ? "#define USE_DIFFUSE_ROUGHNESSMAP" : "",
		n.dispersion ? "#define USE_DISPERSION" : "",
		n.retroreflection ? "#define USE_RETROREFLECTION" : "",
		n.iridescence ? "#define USE_IRIDESCENCE" : "",
		n.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "",
		n.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "",
		n.specularMap ? "#define USE_SPECULARMAP" : "",
		n.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "",
		n.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "",
		n.roughnessMap ? "#define USE_ROUGHNESSMAP" : "",
		n.metalnessMap ? "#define USE_METALNESSMAP" : "",
		n.alphaMap ? "#define USE_ALPHAMAP" : "",
		n.alphaTest ? "#define USE_ALPHATEST" : "",
		n.alphaHash ? "#define USE_ALPHAHASH" : "",
		n.sheen ? "#define USE_SHEEN" : "",
		n.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "",
		n.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "",
		n.transmission ? "#define USE_TRANSMISSION" : "",
		n.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "",
		n.thicknessMap ? "#define USE_THICKNESSMAP" : "",
		n.vertexTangents && n.flatShading === !1 ? "#define USE_TANGENT" : "",
		n.vertexColors || n.instancingColor ? "#define USE_COLOR" : "",
		n.vertexAlphas || n.batchingColor ? "#define USE_COLOR_ALPHA" : "",
		n.vertexUv1s ? "#define USE_UV1" : "",
		n.vertexUv2s ? "#define USE_UV2" : "",
		n.vertexUv3s ? "#define USE_UV3" : "",
		n.pointsUvs ? "#define USE_POINTS_UV" : "",
		n.gradientMap ? "#define USE_GRADIENTMAP" : "",
		n.flatShading ? "#define FLAT_SHADED" : "",
		n.doubleSided ? "#define DOUBLE_SIDED" : "",
		n.flipSided ? "#define FLIP_SIDED" : "",
		n.shadowMapEnabled ? "#define USE_SHADOWMAP" : "",
		n.shadowMapEnabled ? "#define " + c : "",
		n.premultipliedAlpha ? "#define PREMULTIPLIED_ALPHA" : "",
		n.numLightProbes > 0 ? "#define USE_LIGHT_PROBES" : "",
		n.decodeVideoTexture ? "#define DECODE_VIDEO_TEXTURE" : "",
		n.decodeVideoTextureEmissive ? "#define DECODE_VIDEO_TEXTURE_EMISSIVE" : "",
		n.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "",
		n.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "",
		"uniform mat4 viewMatrix;",
		"uniform vec3 cameraPosition;",
		"uniform bool isOrthographic;",
		n.toneMapping === 0 ? "" : "#define TONE_MAPPING",
		n.toneMapping === 0 ? "" : X.tonemapping_pars_fragment,
		n.toneMapping === 0 ? "" : nc("toneMapping", n.toneMapping),
		n.dithering ? "#define DITHERING" : "",
		n.opaque ? "#define OPAQUE" : "",
		X.colorspace_pars_fragment,
		ec("linearToOutputTexel", n.outputColorSpace),
		ic(),
		n.useDepthPacking ? "#define DEPTH_PACKING " + n.depthPacking : "",
		"\n"
	].filter(cc).join("\n")), o = fc(o), o = lc(o, n), o = uc(o, n), s = fc(s), s = lc(s, n), s = uc(s, n), o = hc(o), s = hc(s), n.isRawShaderMaterial !== !0 && (_ = "#version 300 es\n", h = [
		f,
		"#define attribute in",
		"#define varying out",
		"#define texture2D texture"
	].join("\n") + "\n" + h, g = [
		"#define varying in",
		n.glslVersion === "300 es" ? "" : "layout(location = 0) out highp vec4 pc_fragColor;",
		n.glslVersion === "300 es" ? "" : "#define gl_FragColor pc_fragColor",
		"#define gl_FragDepthEXT gl_FragDepth",
		"#define texture2D texture",
		"#define textureCube texture",
		"#define texture2DProj textureProj",
		"#define texture2DLodEXT textureLod",
		"#define texture2DProjLodEXT textureProjLod",
		"#define textureCubeLodEXT textureLod",
		"#define texture2DGradEXT textureGrad",
		"#define texture2DProjGradEXT textureProjGrad",
		"#define textureCubeGradEXT textureGrad"
	].join("\n") + "\n" + g);
	let v = _ + h + o, y = _ + g + s, b = qs(i, i.VERTEX_SHADER, v), x = qs(i, i.FRAGMENT_SHADER, y);
	i.attachShader(m, b), i.attachShader(m, x), n.index0AttributeName === void 0 ? n.hasPositionAttribute === !0 && i.bindAttribLocation(m, 0, "position") : i.bindAttribLocation(m, 0, n.index0AttributeName), i.linkProgram(m);
	function S(t) {
		if (e.debug.checkShaderErrors) {
			let n = i.getProgramInfoLog(m) || "", r = i.getShaderInfoLog(b) || "", a = i.getShaderInfoLog(x) || "", o = n.trim(), s = r.trim(), c = a.trim(), l = !0, u = !0;
			if (i.getProgramParameter(m, i.LINK_STATUS) === !1) {
				if (l = !1, typeof e.debug.onShaderError == "function") e.debug.onShaderError(i, m, b, x);
				else {
					let e = $s(i, b, "vertex"), n = $s(i, x, "fragment");
					G("WebGLProgram: Shader Error " + i.getError() + " - VALIDATE_STATUS " + i.getProgramParameter(m, i.VALIDATE_STATUS) + "\n\nMaterial Name: " + t.name + "\nMaterial Type: " + t.type + "\n\nProgram Info Log: " + o + "\n" + e + "\n" + n);
				}
			} else o === "" ? (s === "" || c === "") && (u = !1) : W("WebGLProgram: Program Info Log:", o);
			u && (t.diagnostics = {
				runnable: l,
				programLog: o,
				vertexShader: {
					log: s,
					prefix: h
				},
				fragmentShader: {
					log: c,
					prefix: g
				}
			});
		}
		i.deleteShader(b), i.deleteShader(x), C = new Ks(i, m), w = sc(i, m);
	}
	let C;
	this.getUniforms = function() {
		return C === void 0 && S(this), C;
	};
	let w;
	this.getAttributes = function() {
		return w === void 0 && S(this), w;
	};
	let T = n.rendererExtensionParallelShaderCompile === !1;
	return this.isReady = function() {
		return T === !1 && (T = i.getProgramParameter(m, Js)), T;
	}, this.destroy = function() {
		r.releaseStatesOfProgram(this), i.deleteProgram(m), this.program = void 0;
	}, this.type = n.shaderType, this.name = n.shaderName, this.id = Ys++, this.cacheKey = t, this.usedTimes = 1, this.program = m, this.vertexShader = b, this.fragmentShader = x, this;
}
var Tc = 0, Ec = class {
	constructor() {
		this.shaderCache = /* @__PURE__ */ new Map(), this.materialCache = /* @__PURE__ */ new Map();
	}
	update(e, t, n) {
		let r = this._getShaderCacheForMaterial(e);
		return r.has(t) === !1 && (r.add(t), t.usedTimes++), r.has(n) === !1 && (r.add(n), n.usedTimes++), this;
	}
	remove(e) {
		let t = this.materialCache.get(e);
		for (let e of t) e.usedTimes--, e.usedTimes === 0 && this.shaderCache.delete(e.code);
		return this.materialCache.delete(e), this;
	}
	getVertexShaderStage(e) {
		return this._getShaderStage(e.vertexShader);
	}
	getFragmentShaderStage(e) {
		return this._getShaderStage(e.fragmentShader);
	}
	dispose() {
		this.shaderCache.clear(), this.materialCache.clear();
	}
	_getShaderCacheForMaterial(e) {
		let t = this.materialCache, n = t.get(e);
		return n === void 0 && (n = /* @__PURE__ */ new Set(), t.set(e, n)), n;
	}
	_getShaderStage(e) {
		let t = this.shaderCache, n = t.get(e);
		return n === void 0 && (n = new Dc(e), t.set(e, n)), n;
	}
}, Dc = class {
	constructor(e) {
		this.id = Tc++, this.code = e, this.usedTimes = 0;
	}
};
function Oc(e) {
	return e === 1030 || e === 37490 || e === 36285;
}
function kc(e, t, n, r, i, a) {
	let o = new Hn(), s = new Ec(), c = /* @__PURE__ */ new Set(), l = [], u = /* @__PURE__ */ new Map(), d = r.logarithmicDepthBuffer, f = {
		MeshDepthMaterial: "depth",
		MeshDistanceMaterial: "distance",
		MeshNormalMaterial: "normal",
		MeshBasicMaterial: "basic",
		MeshLambertMaterial: "lambert",
		MeshPhongMaterial: "phong",
		MeshToonMaterial: "toon",
		MeshStandardMaterial: "physical",
		MeshPhysicalMaterial: "physical",
		MeshMatcapMaterial: "matcap",
		LineBasicMaterial: "basic",
		LineDashedMaterial: "dashed",
		PointsMaterial: "points",
		ShadowMaterial: "shadow",
		SpriteMaterial: "sprite"
	};
	function p(e) {
		return c.add(e), e === 0 ? "uv" : `uv${e}`;
	}
	function m(i, o, l, u, m, h) {
		let g = u.fog, _ = m.geometry, v = i.isMeshStandardMaterial || i.isMeshLambertMaterial || i.isMeshPhongMaterial ? u.environment : null, y = i.isMeshStandardMaterial || i.isMeshLambertMaterial && !i.envMap || i.isMeshPhongMaterial && !i.envMap, b = t.get(i.envMap || v, y), x = f[i.type], S = r.precision;
		i.precision !== null && (S = r.getMaxPrecision(i.precision), S !== i.precision && W("WebGLProgram.getParameters:", i.precision, "not supported, using", S, "instead."));
		let C = _.morphAttributes.position || _.morphAttributes.normal || _.morphAttributes.color, w = C === void 0 ? 0 : C.length, T = 0;
		_.morphAttributes.position !== void 0 && (T = 1), _.morphAttributes.normal !== void 0 && (T = 2), _.morphAttributes.color !== void 0 && (T = 3);
		let E, D, O, k;
		if (x) {
			let e = no[x];
			E = e.vertexShader, D = e.fragmentShader;
		} else {
			E = i.vertexShader, D = i.fragmentShader;
			let e = s.getVertexShaderStage(i), t = s.getFragmentShaderStage(i);
			s.update(i, e, t), O = e.id, k = t.id;
		}
		let A = e.getRenderTarget(), j = e.state.buffers.depth.getReversed(), M = m.isInstancedMesh === !0, N = m.isBatchedMesh === !0, P = !!i.map, F = !!i.matcap, I = !!b, L = I && b.isPMREMTexture === !0, ee = !!i.aoMap, te = !!i.lightMap, R = !!i.bumpMap && i.wireframe === !1, ne = !!i.normalMap, re = !!i.displacementMap, z = !!i.emissiveMap, ie = !!i.metalnessMap, ae = !!i.roughnessMap, oe = i.anisotropy > 0, se = i.clearcoat > 0, ce = i.diffuseRoughness > 0, le = i.dispersion > 0, ue = i.retroreflectivity > 0, de = i.iridescence > 0, fe = i.sheen > 0, pe = i.transmission > 0, me = oe && !!i.anisotropyMap, he = se && !!i.clearcoatMap, ge = se && !!i.clearcoatNormalMap, _e = se && !!i.clearcoatRoughnessMap, ve = ce && !!i.diffuseRoughnessMap, ye = de && !!i.iridescenceMap, be = de && !!i.iridescenceThicknessMap, xe = fe && !!i.sheenColorMap, Se = fe && !!i.sheenRoughnessMap, Ce = !!i.specularMap, we = !!i.specularColorMap, Te = !!i.specularIntensityMap, Ee = pe && !!i.transmissionMap, De = pe && !!i.thicknessMap, Oe = !!i.gradientMap, ke = !!i.alphaMap, B = i.alphaTest > 0, Ae = !!i.alphaHash, je = !!i.extensions, Me = 0;
		i.toneMapped && (A === null || A.isXRRenderTarget === !0) && (Me = e.toneMapping);
		let V = L ? b.isCompressedCubeTexture ? b.image[0].mipmaps : b.mipmaps : null, Ne = {
			shaderID: x,
			shaderType: i.type,
			shaderName: i.name,
			vertexShader: E,
			fragmentShader: D,
			defines: i.defines,
			customVertexShaderID: O,
			customFragmentShaderID: k,
			isRawShaderMaterial: i.isRawShaderMaterial === !0,
			glslVersion: i.glslVersion,
			precision: S,
			batching: N,
			batchingColor: N && m._colorsTexture !== null,
			instancing: M,
			instancingColor: M && m.instanceColor !== null,
			instancingMorph: M && m.morphTexture !== null,
			outputColorSpace: A === null ? e.outputColorSpace : A.isXRRenderTarget === !0 ? A.texture.colorSpace : hn.workingColorSpace,
			alphaToCoverage: !!i.alphaToCoverage,
			map: P,
			matcap: F,
			envMap: I,
			envMapMode: I && b.mapping,
			envMapPMREM: L,
			envMapMaxLod: L ? V.length - 1 : null,
			envMapSize: L ? V[0].width : null,
			aoMap: ee,
			lightMap: te,
			bumpMap: R,
			normalMap: ne,
			displacementMap: re,
			emissiveMap: z,
			normalMapObjectSpace: ne && i.normalMapType === 1,
			normalMapTangentSpace: ne && i.normalMapType === 0,
			packedNormalMap: ne && i.normalMapType === 0 && Oc(i.normalMap.format),
			metalnessMap: ie,
			roughnessMap: ae,
			anisotropy: oe,
			anisotropyMap: me,
			clearcoat: se,
			clearcoatMap: he,
			clearcoatNormalMap: ge,
			clearcoatRoughnessMap: _e,
			diffuseRoughness: ce,
			diffuseRoughnessMap: ve,
			dispersion: le,
			retroreflection: ue,
			iridescence: de,
			iridescenceMap: ye,
			iridescenceThicknessMap: be,
			sheen: fe,
			sheenColorMap: xe,
			sheenRoughnessMap: Se,
			specularMap: Ce,
			specularColorMap: we,
			specularIntensityMap: Te,
			transmission: pe,
			transmissionMap: Ee,
			thicknessMap: De,
			gradientMap: Oe,
			opaque: i.transparent === !1 && i.blending === 1 && i.alphaToCoverage === !1,
			alphaMap: ke,
			alphaTest: B,
			alphaHash: Ae,
			combine: i.combine,
			mapUv: P && p(i.map.channel),
			aoMapUv: ee && p(i.aoMap.channel),
			lightMapUv: te && p(i.lightMap.channel),
			bumpMapUv: R && p(i.bumpMap.channel),
			normalMapUv: ne && p(i.normalMap.channel),
			displacementMapUv: re && p(i.displacementMap.channel),
			emissiveMapUv: z && p(i.emissiveMap.channel),
			metalnessMapUv: ie && p(i.metalnessMap.channel),
			roughnessMapUv: ae && p(i.roughnessMap.channel),
			anisotropyMapUv: me && p(i.anisotropyMap.channel),
			clearcoatMapUv: he && p(i.clearcoatMap.channel),
			clearcoatNormalMapUv: ge && p(i.clearcoatNormalMap.channel),
			clearcoatRoughnessMapUv: _e && p(i.clearcoatRoughnessMap.channel),
			diffuseRoughnessMapUv: ve && p(i.diffuseRoughnessMap.channel),
			iridescenceMapUv: ye && p(i.iridescenceMap.channel),
			iridescenceThicknessMapUv: be && p(i.iridescenceThicknessMap.channel),
			sheenColorMapUv: xe && p(i.sheenColorMap.channel),
			sheenRoughnessMapUv: Se && p(i.sheenRoughnessMap.channel),
			specularMapUv: Ce && p(i.specularMap.channel),
			specularColorMapUv: we && p(i.specularColorMap.channel),
			specularIntensityMapUv: Te && p(i.specularIntensityMap.channel),
			transmissionMapUv: Ee && p(i.transmissionMap.channel),
			thicknessMapUv: De && p(i.thicknessMap.channel),
			alphaMapUv: ke && p(i.alphaMap.channel),
			vertexTangents: !!_.attributes.tangent && (ne || oe),
			vertexNormals: !!_.attributes.normal,
			vertexColors: i.vertexColors,
			vertexAlphas: i.vertexColors === !0 && !!_.attributes.color && _.attributes.color.itemSize === 4,
			pointsUvs: m.isPoints === !0 && !!_.attributes.uv && (P || ke),
			fog: !!g,
			useFog: i.fog === !0,
			fogExp2: !!g && g.isFogExp2,
			flatShading: i.wireframe === !1 && (i.flatShading === !0 || _.attributes.normal === void 0 && ne === !1 && (i.isMeshLambertMaterial || i.isMeshPhongMaterial || i.isMeshStandardMaterial || i.isMeshPhysicalMaterial)),
			sizeAttenuation: i.sizeAttenuation === !0,
			logarithmicDepthBuffer: d,
			reversedDepthBuffer: j,
			skinning: m.isSkinnedMesh === !0,
			hasPositionAttribute: _.attributes.position !== void 0,
			morphTargets: _.morphAttributes.position !== void 0,
			morphNormals: _.morphAttributes.normal !== void 0,
			morphColors: _.morphAttributes.color !== void 0,
			morphTargetsCount: w,
			morphTextureStride: T,
			numSunLights: o.sun.length,
			numDirLights: o.directional.length,
			numPointLights: o.point.length,
			numSpotLights: o.spot.length,
			numSpotLightMaps: o.spotLightMap.length,
			numRectAreaLights: o.rectArea.length,
			numHemiLights: o.hemi.length,
			numSunLightShadows: o.sunShadowMap.length,
			numDirLightShadows: o.directionalShadowMap.length,
			numPointLightShadows: o.pointShadowMap.length,
			numSpotLightShadows: o.spotShadowMap.length,
			numSpotLightShadowsWithMaps: o.numSpotLightShadowsWithMaps,
			numLightProbes: o.numLightProbes,
			numLightProbeGrids: h.filter((e) => e.texture !== null).length,
			numClippingPlanes: a.numPlanes,
			numClipIntersection: a.numIntersection,
			dithering: i.dithering,
			shadowMapEnabled: e.shadowMap.enabled && l.length > 0,
			shadowMapType: e.shadowMap.type,
			toneMapping: Me,
			decodeVideoTexture: P && i.map.isVideoTexture === !0 && hn.getTransfer(i.map.colorSpace) === "srgb",
			decodeVideoTextureEmissive: z && i.emissiveMap.isVideoTexture === !0 && hn.getTransfer(i.emissiveMap.colorSpace) === "srgb",
			premultipliedAlpha: i.premultipliedAlpha,
			doubleSided: i.side === 2,
			flipSided: i.side === 1,
			useDepthPacking: i.depthPacking >= 0,
			depthPacking: i.depthPacking || 0,
			index0AttributeName: i.index0AttributeName,
			extensionClipCullDistance: je && i.extensions.clipCullDistance === !0 && n.has("WEBGL_clip_cull_distance"),
			extensionMultiDraw: (je && i.extensions.multiDraw === !0 || N) && n.has("WEBGL_multi_draw"),
			rendererExtensionParallelShaderCompile: n.has("KHR_parallel_shader_compile"),
			customProgramCacheKey: i.customProgramCacheKey()
		};
		return Ne.vertexUv1s = c.has(1), Ne.vertexUv2s = c.has(2), Ne.vertexUv3s = c.has(3), c.clear(), Ne;
	}
	function h(t) {
		let n = [];
		if (t.shaderID ? n.push(t.shaderID) : (n.push(t.customVertexShaderID), n.push(t.customFragmentShaderID)), t.defines !== void 0) for (let e in t.defines) n.push(e), n.push(t.defines[e]);
		return t.isRawShaderMaterial === !1 && (g(n, t), _(n, t), n.push(e.outputColorSpace)), n.push(t.customProgramCacheKey), n.join();
	}
	function g(e, t) {
		e.push(t.precision), e.push(t.outputColorSpace), e.push(t.envMapMode), e.push(t.envMapPMREM), e.push(t.envMapMaxLod), e.push(t.envMapSize), e.push(t.mapUv), e.push(t.alphaMapUv), e.push(t.lightMapUv), e.push(t.aoMapUv), e.push(t.bumpMapUv), e.push(t.normalMapUv), e.push(t.displacementMapUv), e.push(t.emissiveMapUv), e.push(t.metalnessMapUv), e.push(t.roughnessMapUv), e.push(t.anisotropyMapUv), e.push(t.clearcoatMapUv), e.push(t.clearcoatNormalMapUv), e.push(t.clearcoatRoughnessMapUv), e.push(t.diffuseRoughnessMapUv), e.push(t.iridescenceMapUv), e.push(t.iridescenceThicknessMapUv), e.push(t.sheenColorMapUv), e.push(t.sheenRoughnessMapUv), e.push(t.specularMapUv), e.push(t.specularColorMapUv), e.push(t.specularIntensityMapUv), e.push(t.transmissionMapUv), e.push(t.thicknessMapUv), e.push(t.combine), e.push(t.fogExp2), e.push(t.sizeAttenuation), e.push(t.morphTargetsCount), e.push(t.numSunLights), e.push(t.numDirLights), e.push(t.numPointLights), e.push(t.numSpotLights), e.push(t.numSpotLightMaps), e.push(t.numHemiLights), e.push(t.numRectAreaLights), e.push(t.numSunLightShadows), e.push(t.numDirLightShadows), e.push(t.numPointLightShadows), e.push(t.numSpotLightShadows), e.push(t.numSpotLightShadowsWithMaps), e.push(t.numLightProbes), e.push(t.numLightProbeGrids), e.push(t.shadowMapType), e.push(t.toneMapping), e.push(t.numClippingPlanes), e.push(t.numClipIntersection), e.push(t.depthPacking);
	}
	function _(e, t) {
		o.disableAll(), t.instancing && o.enable(0), t.instancingColor && o.enable(1), t.instancingMorph && o.enable(2), t.matcap && o.enable(3), t.envMap && o.enable(4), t.normalMapObjectSpace && o.enable(5), t.normalMapTangentSpace && o.enable(6), t.clearcoat && o.enable(7), t.iridescence && o.enable(8), t.alphaTest && o.enable(9), t.vertexColors && o.enable(10), t.vertexAlphas && o.enable(11), t.vertexUv1s && o.enable(12), t.vertexUv2s && o.enable(13), t.vertexUv3s && o.enable(14), t.vertexTangents && o.enable(15), t.anisotropy && o.enable(16), t.alphaHash && o.enable(17), t.batching && o.enable(18), t.dispersion && o.enable(19), t.retroreflection && o.enable(24), t.diffuseRoughness && o.enable(25), t.batchingColor && o.enable(20), t.gradientMap && o.enable(21), t.packedNormalMap && o.enable(22), t.vertexNormals && o.enable(23), e.push(o.mask), o.disableAll(), t.fog && o.enable(0), t.useFog && o.enable(1), t.flatShading && o.enable(2), t.logarithmicDepthBuffer && o.enable(3), t.reversedDepthBuffer && o.enable(4), t.skinning && o.enable(5), t.morphTargets && o.enable(6), t.morphNormals && o.enable(7), t.morphColors && o.enable(8), t.premultipliedAlpha && o.enable(9), t.shadowMapEnabled && o.enable(10), t.doubleSided && o.enable(11), t.flipSided && o.enable(12), t.useDepthPacking && o.enable(13), t.dithering && o.enable(14), t.transmission && o.enable(15), t.sheen && o.enable(16), t.opaque && o.enable(17), t.pointsUvs && o.enable(18), t.decodeVideoTexture && o.enable(19), t.decodeVideoTextureEmissive && o.enable(20), t.alphaToCoverage && o.enable(21), t.numLightProbeGrids > 0 && o.enable(22), t.hasPositionAttribute && o.enable(23), e.push(o.mask);
	}
	function v(e) {
		let t = f[e.type], n;
		if (t) {
			let e = no[t];
			n = $i.clone(e.uniforms);
		} else n = e.uniforms;
		return n;
	}
	function y(t, n) {
		let r = u.get(n);
		return r === void 0 ? (r = new wc(e, n, t, i), l.push(r), u.set(n, r)) : ++r.usedTimes, r;
	}
	function b(e) {
		if (--e.usedTimes === 0) {
			let t = l.indexOf(e);
			l[t] = l[l.length - 1], l.pop(), u.delete(e.cacheKey), e.destroy();
		}
	}
	function x(e) {
		s.remove(e);
	}
	function S() {
		s.dispose();
	}
	return {
		getParameters: m,
		getProgramCacheKey: h,
		getUniforms: v,
		acquireProgram: y,
		releaseProgram: b,
		releaseShaderCache: x,
		programs: l,
		dispose: S
	};
}
function Ac() {
	let e = /* @__PURE__ */ new WeakMap();
	function t(t) {
		return e.has(t);
	}
	function n(t) {
		let n = e.get(t);
		return n === void 0 && (n = {}, e.set(t, n)), n;
	}
	function r(t) {
		e.delete(t);
	}
	function i(t, n, r) {
		e.get(t)[n] = r;
	}
	function a() {
		e = /* @__PURE__ */ new WeakMap();
	}
	return {
		has: t,
		get: n,
		remove: r,
		update: i,
		dispose: a
	};
}
function jc(e, t) {
	return e.groupOrder === t.groupOrder ? e.renderOrder === t.renderOrder ? e.material.id === t.material.id ? e.materialVariant === t.materialVariant ? e.z === t.z ? e.id - t.id : e.z - t.z : e.materialVariant - t.materialVariant : e.material.id - t.material.id : e.renderOrder - t.renderOrder : e.groupOrder - t.groupOrder;
}
function Mc(e, t) {
	return e.groupOrder === t.groupOrder ? e.renderOrder === t.renderOrder ? e.z === t.z ? e.id - t.id : t.z - e.z : e.renderOrder - t.renderOrder : e.groupOrder - t.groupOrder;
}
function Nc() {
	let e = [], t = 0, n = [], r = [], i = [];
	function a() {
		t = 0, n.length = 0, r.length = 0, i.length = 0;
	}
	function o(e) {
		let t = 0;
		return e.isInstancedMesh && (t += 2), e.isSkinnedMesh && (t += 1), t;
	}
	function s(n, r, i, a, s, c) {
		let l = e[t];
		return l === void 0 ? (l = {
			id: n.id,
			object: n,
			geometry: r,
			material: i,
			materialVariant: o(n),
			groupOrder: a,
			renderOrder: n.renderOrder,
			z: s,
			group: c
		}, e[t] = l) : (l.id = n.id, l.object = n, l.geometry = r, l.material = i, l.materialVariant = o(n), l.groupOrder = a, l.renderOrder = n.renderOrder, l.z = s, l.group = c), t++, l;
	}
	function c(e, t, a, o, c, l, u) {
		u.reversedDepth === !0 && (c = -c);
		let d = s(e, t, a, o, c, l);
		a.transmission > 0 ? r.push(d) : a.transparent === !0 ? i.push(d) : n.push(d);
	}
	function l(e, t, a, o, c, l) {
		let u = s(e, t, a, o, c, l);
		a.transmission > 0 ? r.unshift(u) : a.transparent === !0 ? i.unshift(u) : n.unshift(u);
	}
	function u(e, t) {
		n.length > 1 && n.sort(e || jc), r.length > 1 && r.sort(t || Mc), i.length > 1 && i.sort(t || Mc);
	}
	function d() {
		for (let n = t, r = e.length; n < r; n++) {
			let t = e[n];
			if (t.id === null) break;
			t.id = null, t.object = null, t.geometry = null, t.material = null, t.group = null;
		}
	}
	return {
		opaque: n,
		transmissive: r,
		transparent: i,
		init: a,
		push: c,
		unshift: l,
		finish: d,
		sort: u
	};
}
function Pc() {
	let e = /* @__PURE__ */ new WeakMap();
	function t(t, n) {
		let r = e.get(t), i;
		return r === void 0 ? (i = new Nc(), e.set(t, [i])) : n >= r.length ? (i = new Nc(), r.push(i)) : i = r[n], i;
	}
	function n() {
		e = /* @__PURE__ */ new WeakMap();
	}
	return {
		get: t,
		dispose: n
	};
}
function Fc() {
	let e = {};
	return { get: function(t) {
		if (e[t.id] !== void 0) return e[t.id];
		let n;
		switch (t.type) {
			case "SunLight":
			case "DirectionalLight":
				n = {
					direction: new J(),
					color: new fr()
				};
				break;
			case "SpotLight":
				n = {
					position: new J(),
					direction: new J(),
					color: new fr(),
					distance: 0,
					coneCos: 0,
					penumbraCos: 0,
					decay: 0
				};
				break;
			case "PointLight":
				n = {
					position: new J(),
					color: new fr(),
					distance: 0,
					decay: 0
				};
				break;
			case "HemisphereLight":
				n = {
					direction: new J(),
					skyColor: new fr(),
					groundColor: new fr()
				};
				break;
			case "RectAreaLight": n = {
				color: new fr(),
				position: new J(),
				halfWidth: new J(),
				halfHeight: new J()
			};
		}
		return e[t.id] = n, n;
	} };
}
function Ic() {
	let e = {};
	return { get: function(t) {
		if (e[t.id] !== void 0) return e[t.id];
		let n;
		switch (t.type) {
			case "SunLight":
			case "DirectionalLight":
				n = {
					shadowIntensity: 1,
					shadowBias: 0,
					shadowNormalBias: 0,
					shadowRadius: 1,
					shadowMapSize: new q()
				};
				break;
			case "SpotLight":
				n = {
					shadowIntensity: 1,
					shadowBias: 0,
					shadowNormalBias: 0,
					shadowRadius: 1,
					shadowMapSize: new q()
				};
				break;
			case "PointLight": n = {
				shadowIntensity: 1,
				shadowBias: 0,
				shadowNormalBias: 0,
				shadowRadius: 1,
				shadowMapSize: new q(),
				shadowCameraNear: 1,
				shadowCameraFar: 1e3
			};
		}
		return e[t.id] = n, n;
	} };
}
var Lc = 0;
function Rc(e, t) {
	return (t.castShadow ? 2 : 0) - (e.castShadow ? 2 : 0) + +!!t.map - !!e.map;
}
function zc(e) {
	let t = new Fc(), n = Ic(), r = {
		version: 0,
		hash: {
			sunLength: -1,
			directionalLength: -1,
			pointLength: -1,
			spotLength: -1,
			rectAreaLength: -1,
			hemiLength: -1,
			numSunShadows: -1,
			numDirectionalShadows: -1,
			numPointShadows: -1,
			numSpotShadows: -1,
			numSpotMaps: -1,
			numLightProbes: -1
		},
		ambient: [
			0,
			0,
			0
		],
		probe: [],
		sun: [],
		sunShadow: [],
		sunShadowMap: [],
		sunShadowMatrix: [],
		sunShadowCascade: [],
		directional: [],
		directionalShadow: [],
		directionalShadowMap: [],
		directionalShadowMatrix: [],
		spot: [],
		spotLightMap: [],
		spotShadow: [],
		spotShadowMap: [],
		spotLightMatrix: [],
		rectArea: [],
		rectAreaLTC1: null,
		rectAreaLTC2: null,
		point: [],
		pointShadow: [],
		pointShadowMap: [],
		pointShadowMatrix: [],
		hemi: [],
		numSpotLightShadowsWithMaps: 0,
		numLightProbes: 0
	};
	for (let e = 0; e < 9; e++) r.probe.push(new J());
	let i = new J(), a = new jn(), o = new jn();
	function s(i) {
		let a = 0, o = 0, s = 0;
		for (let e = 0; e < 9; e++) r.probe[e].set(0, 0, 0);
		let c = 0, l = 0, u = 0, d = 0, f = 0, p = 0, m = 0, h = 0, g = 0, _ = 0, v = 0, y = 0, b = 0, x = 0;
		i.sort(Rc);
		for (let e = 0, S = i.length; e < S; e++) {
			let S = i[e], C = S.color, w = S.intensity, T = S.distance, E = null;
			if (S.shadow && S.shadow.map && (E = S.shadow.map.texture.format === 1030 ? S.shadow.map.texture : S.shadow.map.depthTexture || S.shadow.map.texture), S.isAmbientLight) a += C.r * w, o += C.g * w, s += C.b * w;
			else if (S.isLightProbe) {
				for (let e = 0; e < 9; e++) r.probe[e].addScaledVector(S.sh.coefficients[e], w);
				x++;
			} else if (S.isSunLight) {
				let e = t.get(S);
				if (e.color.copy(S.color).multiplyScalar(S.intensity), S.castShadow) {
					let e = S.shadow, t = n.get(S);
					t.shadowIntensity = e.intensity, t.shadowBias = e.bias, t.shadowNormalBias = e.normalBias, t.shadowRadius = e.radius, t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()), r.sunShadow[l] = t, r.sunShadowMap[l] = E;
					let i = e.getViewportCount();
					for (let t = 0; t < i; t++) r.sunShadowMatrix[u + t] = e.getMatrix(t), r.sunShadowCascade[u + t] = e._cascadeData[t];
					u += i, l++;
				}
				r.sun[c] = e, c++;
			} else if (S.isDirectionalLight) {
				let e = t.get(S);
				if (e.color.copy(S.color).multiplyScalar(S.intensity), S.castShadow) {
					let e = S.shadow, t = n.get(S);
					t.shadowIntensity = e.intensity, t.shadowBias = e.bias, t.shadowNormalBias = e.normalBias, t.shadowRadius = e.radius, t.shadowMapSize = e.mapSize, r.directionalShadow[d] = t, r.directionalShadowMap[d] = E, r.directionalShadowMatrix[d] = S.shadow.matrix, g++;
				}
				r.directional[d] = e, d++;
			} else if (S.isSpotLight) {
				let e = t.get(S);
				e.position.setFromMatrixPosition(S.matrixWorld), e.color.copy(C).multiplyScalar(w), e.distance = T, e.coneCos = Math.cos(S.angle), e.penumbraCos = Math.cos(S.angle * (1 - S.penumbra)), e.decay = S.decay, r.spot[p] = e;
				let i = S.shadow;
				if (S.map && (r.spotLightMap[y] = S.map, y++, i.updateMatrices(S), S.castShadow && b++), r.spotLightMatrix[p] = i.matrix, S.castShadow) {
					let e = n.get(S);
					e.shadowIntensity = i.intensity, e.shadowBias = i.bias, e.shadowNormalBias = i.normalBias, e.shadowRadius = i.radius, e.shadowMapSize = i.mapSize, r.spotShadow[p] = e, r.spotShadowMap[p] = E, v++;
				}
				p++;
			} else if (S.isRectAreaLight) {
				let e = t.get(S);
				e.color.copy(C).multiplyScalar(w), e.halfWidth.set(S.width * .5, 0, 0), e.halfHeight.set(0, S.height * .5, 0), r.rectArea[m] = e, m++;
			} else if (S.isPointLight) {
				let e = t.get(S);
				if (e.color.copy(S.color).multiplyScalar(S.intensity), e.distance = S.distance, e.decay = S.decay, S.castShadow) {
					let e = S.shadow, t = n.get(S);
					t.shadowIntensity = e.intensity, t.shadowBias = e.bias, t.shadowNormalBias = e.normalBias, t.shadowRadius = e.radius, t.shadowMapSize = e.mapSize, t.shadowCameraNear = e.camera.near, t.shadowCameraFar = e.camera.far, r.pointShadow[f] = t, r.pointShadowMap[f] = E, r.pointShadowMatrix[f] = S.shadow.matrix, _++;
				}
				r.point[f] = e, f++;
			} else if (S.isHemisphereLight) {
				let e = t.get(S);
				e.skyColor.copy(S.color).multiplyScalar(w), e.groundColor.copy(S.groundColor).multiplyScalar(w), r.hemi[h] = e, h++;
			}
		}
		m > 0 && (e.has("OES_texture_float_linear") === !0 ? (r.rectAreaLTC1 = Z.LTC_FLOAT_1, r.rectAreaLTC2 = Z.LTC_FLOAT_2) : (r.rectAreaLTC1 = Z.LTC_HALF_1, r.rectAreaLTC2 = Z.LTC_HALF_2)), r.ambient[0] = a, r.ambient[1] = o, r.ambient[2] = s;
		let S = r.hash;
		(S.sunLength !== c || S.directionalLength !== d || S.pointLength !== f || S.spotLength !== p || S.rectAreaLength !== m || S.hemiLength !== h || S.numSunShadows !== l || S.numDirectionalShadows !== g || S.numPointShadows !== _ || S.numSpotShadows !== v || S.numSpotMaps !== y || S.numLightProbes !== x) && (r.sun.length = c, r.directional.length = d, r.spot.length = p, r.rectArea.length = m, r.point.length = f, r.hemi.length = h, r.sunShadow.length = l, r.sunShadowMap.length = l, r.sunShadowMatrix.length = u, r.sunShadowCascade.length = u, r.directionalShadow.length = g, r.directionalShadowMap.length = g, r.directionalShadowMatrix.length = g, r.pointShadow.length = _, r.pointShadowMap.length = _, r.pointShadowMatrix.length = _, r.spotShadow.length = v, r.spotShadowMap.length = v, r.spotLightMatrix.length = v + y - b, r.spotLightMap.length = y, r.numSpotLightShadowsWithMaps = b, r.numLightProbes = x, S.sunLength = c, S.directionalLength = d, S.pointLength = f, S.spotLength = p, S.rectAreaLength = m, S.hemiLength = h, S.numSunShadows = l, S.numDirectionalShadows = g, S.numPointShadows = _, S.numSpotShadows = v, S.numSpotMaps = y, S.numLightProbes = x, r.version = Lc++);
	}
	function c(e, t) {
		let n = 0, s = 0, c = 0, l = 0, u = 0, d = 0, f = t.matrixWorldInverse;
		for (let t = 0, p = e.length; t < p; t++) {
			let p = e[t];
			if (p.isSunLight) {
				let e = r.sun[n];
				e.direction.setFromMatrixPosition(p.matrixWorld), e.direction.transformDirection(f), n++;
			} else if (p.isDirectionalLight) {
				let e = r.directional[s];
				e.direction.setFromMatrixPosition(p.matrixWorld), i.setFromMatrixPosition(p.target.matrixWorld), e.direction.sub(i), e.direction.transformDirection(f), s++;
			} else if (p.isSpotLight) {
				let e = r.spot[l];
				e.position.setFromMatrixPosition(p.matrixWorld), e.position.applyMatrix4(f), e.direction.setFromMatrixPosition(p.matrixWorld), i.setFromMatrixPosition(p.target.matrixWorld), e.direction.sub(i), e.direction.transformDirection(f), l++;
			} else if (p.isRectAreaLight) {
				let e = r.rectArea[u];
				e.position.setFromMatrixPosition(p.matrixWorld), e.position.applyMatrix4(f), o.identity(), a.copy(p.matrixWorld), a.premultiply(f), o.extractRotation(a), e.halfWidth.set(p.width * .5, 0, 0), e.halfHeight.set(0, p.height * .5, 0), e.halfWidth.applyMatrix4(o), e.halfHeight.applyMatrix4(o), u++;
			} else if (p.isPointLight) {
				let e = r.point[c];
				e.position.setFromMatrixPosition(p.matrixWorld), e.position.applyMatrix4(f), c++;
			} else if (p.isHemisphereLight) {
				let e = r.hemi[d];
				e.direction.setFromMatrixPosition(p.matrixWorld), e.direction.transformDirection(f), d++;
			}
		}
	}
	return {
		setup: s,
		setupView: c,
		state: r
	};
}
function Bc(e) {
	let t = new zc(e), n = [], r = [], i = [];
	function a(e) {
		u.camera = e, n.length = 0, r.length = 0, i.length = 0;
	}
	function o(e) {
		e.isLightProbeGrid ? i.push(e) : n.push(e);
	}
	function s(e) {
		r.push(e);
	}
	function c() {
		t.setup(n), i.sort((e, t) => e.priority - t.priority || e.id - t.id);
	}
	function l(e) {
		t.setupView(n, e);
	}
	let u = {
		lightsArray: n,
		shadowsArray: r,
		lightProbeGridArray: i,
		camera: null,
		lights: t,
		transmissionRenderTarget: {},
		textureUnits: 0
	};
	return {
		init: a,
		state: u,
		setupLights: c,
		setupLightsView: l,
		pushLight: o,
		pushShadow: s
	};
}
function Vc(e) {
	let t = /* @__PURE__ */ new WeakMap();
	function n(n, r = 0) {
		let i = t.get(n), a;
		return i === void 0 ? (a = new Bc(e), t.set(n, [a])) : r >= i.length ? (a = new Bc(e), i.push(a)) : a = i[r], a;
	}
	function r() {
		t = /* @__PURE__ */ new WeakMap();
	}
	return {
		get: n,
		dispose: r
	};
}
var Hc = "void main() {\n	gl_Position = vec4( position, 1.0 );\n}", Uc = "uniform sampler2D shadow_pass;\nuniform vec2 resolution;\nuniform float radius;\nvoid main() {\n	const float samples = float( VSM_SAMPLES );\n	float mean = 0.0;\n	float squared_mean = 0.0;\n	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );\n	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;\n	for ( float i = 0.0; i < samples; i ++ ) {\n		float uvOffset = uvStart + i * uvStride;\n		#ifdef HORIZONTAL_PASS\n			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;\n			mean += distribution.x;\n			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;\n		#else\n			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;\n			mean += depth;\n			squared_mean += depth * depth;\n		#endif\n	}\n	mean = mean / samples;\n	squared_mean = squared_mean / samples;\n	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );\n	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );\n}", Wc = [
	/*@__PURE__*/ new J(1, 0, 0),
	/*@__PURE__*/ new J(-1, 0, 0),
	/*@__PURE__*/ new J(0, 1, 0),
	/*@__PURE__*/ new J(0, -1, 0),
	/*@__PURE__*/ new J(0, 0, 1),
	/*@__PURE__*/ new J(0, 0, -1)
], Gc = [
	/*@__PURE__*/ new J(0, -1, 0),
	/*@__PURE__*/ new J(0, -1, 0),
	/*@__PURE__*/ new J(0, 0, 1),
	/*@__PURE__*/ new J(0, 0, -1),
	/*@__PURE__*/ new J(0, -1, 0),
	/*@__PURE__*/ new J(0, -1, 0)
], Kc = /*@__PURE__*/ new jn(), qc = /*@__PURE__*/ new J(), Jc = /*@__PURE__*/ new J();
function Yc(e, t, n) {
	let r = new zi(), i = new q(), a = new q(), o = new En(), s = new ia(), c = new aa(), l = {}, u = n.maxTextureSize, d = {
		0: 1,
		1: 0,
		2: 2
	}, f = new na({
		defines: { VSM_SAMPLES: 8 },
		uniforms: {
			shadow_pass: { value: null },
			resolution: { value: new q() },
			radius: { value: 4 }
		},
		vertexShader: Hc,
		fragmentShader: Uc
	}), p = f.clone();
	p.defines.HORIZONTAL_PASS = 1;
	let m = new ci();
	m.setAttribute("position", new qr(new Float32Array([
		-1,
		-1,
		.5,
		3,
		-1,
		.5,
		-1,
		3,
		.5
	]), 3));
	let h = new Mi(m, f), g = this;
	this.enabled = !1, this.autoUpdate = !0, this.needsUpdate = !1, this.type = 1;
	let _ = this.type;
	this.render = function(t, n, s) {
		if (g.enabled === !1 || g.autoUpdate === !1 && g.needsUpdate === !1 || t.length === 0) return;
		this.type === 2 && (W("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."), this.type = 1);
		let c = e.getRenderTarget(), l = e.getActiveCubeFace(), d = e.getActiveMipmapLevel(), f = e.state;
		f.setBlending(0), f.buffers.depth.getReversed() === !0 ? f.buffers.color.setClear(0, 0, 0, 0) : f.buffers.color.setClear(1, 1, 1, 1), f.buffers.depth.setTest(!0), f.setScissorTest(!1);
		let p = _ !== this.type;
		p && n.traverse(function(e) {
			e.material && (Array.isArray(e.material) ? e.material.forEach((e) => e.needsUpdate = !0) : e.material.needsUpdate = !0);
		});
		for (let c = 0, l = t.length; c < l; c++) {
			let l = t[c], d = l.shadow;
			if (d === void 0) {
				W("WebGLShadowMap:", l, "has no shadow.");
				continue;
			}
			if (d.autoUpdate === !1 && d.needsUpdate === !1) continue;
			i.copy(d.mapSize);
			let m = d.getFrameExtents();
			i.multiply(m), a.copy(d.mapSize), (i.x > u || i.y > u) && (i.x > u && (a.x = Math.floor(u / m.x), i.x = a.x * m.x, d.mapSize.x = a.x), i.y > u && (a.y = Math.floor(u / m.y), i.y = a.y * m.y, d.mapSize.y = a.y));
			let h = e.state.buffers.depth.getReversed();
			if (d.camera._reversedDepth = h, d.map === null || p === !0) {
				if (d.map !== null && (d.map.depthTexture !== null && (d.map.depthTexture.dispose(), d.map.depthTexture = null), d.map.dispose()), this.type === 3) {
					if (l.isPointLight) {
						W("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");
						continue;
					}
					d.map = new On(i.x, i.y, {
						format: Ee,
						type: pe,
						minFilter: z,
						magFilter: z,
						generateMipmaps: !1
					}), d.map.texture.name = l.name + ".shadowMap", d.map.depthTexture = new Ui(i.x, i.y, fe), d.map.depthTexture.name = l.name + ".shadowMapDepth", d.map.depthTexture.format = Se, d.map.depthTexture.compareFunction = null, d.map.depthTexture.minFilter = R, d.map.depthTexture.magFilter = R;
				} else l.isPointLight ? (d.map = new fo(i.x), d.map.depthTexture = new Wi(i.x, de)) : (d.map = new On(i.x, i.y), d.map.depthTexture = new Ui(i.x, i.y, de)), d.map.depthTexture.name = l.name + ".shadowMap", d.map.depthTexture.format = Se, this.type === 1 ? (d.map.depthTexture.compareFunction = h ? 518 : 515, d.map.depthTexture.minFilter = z, d.map.depthTexture.magFilter = z) : (d.map.depthTexture.compareFunction = null, d.map.depthTexture.minFilter = R, d.map.depthTexture.magFilter = R);
				d.camera.updateProjectionMatrix();
			}
			d.map.isWebGLCubeRenderTarget !== !0 && (d.map.width !== i.x || d.map.height !== i.y) && d.map.setSize(i.x, i.y);
			let g = d.map.isWebGLCubeRenderTarget ? 6 : d.getViewportCount();
			l.isPointLight !== !0 && d.updateMatrices(l, s);
			let _ = d.camera.layers.mask & 4294967294 ? d.camera.layers : s.layers;
			for (let t = 0; t < g; t++) {
				let i = d.getCamera(t);
				if (l.isPointLight) {
					let e = d.camera, n = d.matrix, r = l.distance || e.far;
					r !== e.far && (e.far = r, e.updateProjectionMatrix()), qc.setFromMatrixPosition(l.matrixWorld), e.position.copy(qc), Jc.copy(e.position), Jc.add(Wc[t]), e.up.copy(Gc[t]), e.lookAt(Jc), e.updateMatrixWorld(), n.makeTranslation(-qc.x, -qc.y, -qc.z), Kc.multiplyMatrices(e.projectionMatrix, e.matrixWorldInverse), d._frustum.setFromProjectionMatrix(Kc, e.coordinateSystem, e.reversedDepth);
				}
				if (d.map.isWebGLCubeRenderTarget) e.setRenderTarget(d.map, t), e.clear();
				else {
					t === 0 && (e.setRenderTarget(d.map), e.clear());
					let n = d.getViewport(t);
					o.set(a.x * n.x, a.y * n.y, a.x * n.z, a.y * n.w), f.viewport(o);
				}
				r = d.getFrustum(t), b(n, s, i, l, _, this.type);
			}
			d.isPointLightShadow !== !0 && this.type === 3 && v(d, s), d.needsUpdate = !1;
		}
		_ = this.type, g.needsUpdate = !1, e.setRenderTarget(c, l, d);
	};
	function v(n, r) {
		let a = t.update(h);
		f.defines.VSM_SAMPLES !== n.blurSamples && (f.defines.VSM_SAMPLES = n.blurSamples, p.defines.VSM_SAMPLES = n.blurSamples, f.needsUpdate = !0, p.needsUpdate = !0), n.mapPass === null ? n.mapPass = new On(i.x, i.y, {
			format: Ee,
			type: pe
		}) : (n.mapPass.width !== n.map.width || n.mapPass.height !== n.map.height) && n.mapPass.setSize(n.map.width, n.map.height), f.uniforms.shadow_pass.value = n.map.depthTexture, f.uniforms.resolution.value.set(n.map.width, n.map.height), f.uniforms.radius.value = n.radius, e.setRenderTarget(n.mapPass), e.clear(), e.renderBufferDirect(r, null, a, f, h, null), p.uniforms.shadow_pass.value = n.mapPass.texture, p.uniforms.resolution.value.set(n.map.width, n.map.height), p.uniforms.radius.value = n.radius, e.setRenderTarget(n.map), e.clear(), e.renderBufferDirect(r, null, a, p, h, null);
	}
	function y(t, n, r, i) {
		let a = null, o = r.isPointLight === !0 ? t.customDistanceMaterial : t.customDepthMaterial;
		if (o !== void 0) a = o;
		else if (a = r.isPointLight === !0 ? c : s, e.localClippingEnabled && n.clipShadows === !0 && Array.isArray(n.clippingPlanes) && n.clippingPlanes.length !== 0 || n.displacementMap && n.displacementScale !== 0 || n.alphaMap && n.alphaTest > 0 || n.map && n.alphaTest > 0 || n.alphaToCoverage === !0) {
			let e = a.uuid, t = n.uuid, r = l[e];
			r === void 0 && (r = {}, l[e] = r);
			let i = r[t];
			i === void 0 && (i = a.clone(), r[t] = i, n.addEventListener("dispose", x)), a = i;
		}
		if (a.visible = n.visible, a.wireframe = n.wireframe, i === 3 ? a.side = n.shadowSide === null ? n.side : n.shadowSide : a.side = n.shadowSide === null ? d[n.side] : n.shadowSide, a.alphaMap = n.alphaMap, a.alphaTest = n.alphaToCoverage === !0 ? .5 : n.alphaTest, a.map = n.map, a.clipShadows = n.clipShadows, a.clippingPlanes = n.clippingPlanes, a.clipIntersection = n.clipIntersection, a.displacementMap = n.displacementMap, a.displacementScale = n.displacementScale, a.displacementBias = n.displacementBias, a.wireframeLinewidth = n.wireframeLinewidth, a.linewidth = n.linewidth, r.isPointLight === !0 && a.isMeshDistanceMaterial === !0) {
			let t = e.properties.get(a);
			t.light = r;
		}
		return a;
	}
	function b(n, i, a, o, s, c) {
		if (n.visible === !1) return;
		if (n.layers.test(s) && (n.isMesh || n.isLine || n.isPoints) && (n.castShadow || n.receiveShadow && c === 3) && (!n.frustumCulled || n.intersectsFrustum(r))) {
			n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse, n.matrixWorld);
			let r = t.update(n), s = n.material;
			if (Array.isArray(s)) {
				let t = r.groups;
				for (let l = 0, u = t.length; l < u; l++) {
					let u = t[l], d = s[u.materialIndex];
					if (d && d.visible) {
						let t = y(n, d, o, c);
						n.onBeforeShadow(e, n, i, a, r, t, u), e.renderBufferDirect(a, null, r, t, n, u), n.onAfterShadow(e, n, i, a, r, t, u);
					}
				}
			} else if (s.visible) {
				let t = y(n, s, o, c);
				n.onBeforeShadow(e, n, i, a, r, t, null), e.renderBufferDirect(a, null, r, t, n, null), n.onAfterShadow(e, n, i, a, r, t, null);
			}
		}
		let l = n.children;
		for (let e = 0, t = l.length; e < t; e++) b(l[e], i, a, o, s, c);
	}
	function x(e) {
		e.target.removeEventListener("dispose", x);
		for (let t in l) {
			let n = l[t], r = e.target.uuid;
			r in n && (n[r].dispose(), delete n[r]);
		}
	}
}
function Xc(e, t) {
	function n() {
		let t = !1, n = new En(), r = null, i = new En(0, 0, 0, 0);
		return {
			setMask: function(n) {
				r !== n && !t && (e.colorMask(n, n, n, n), r = n);
			},
			setLocked: function(e) {
				t = e;
			},
			setClear: function(t, r, a, o, s) {
				s === !0 && (t *= o, r *= o, a *= o), n.set(t, r, a, o), i.equals(n) === !1 && (e.clearColor(t, r, a, o), i.copy(n));
			},
			reset: function() {
				t = !1, r = null, i.set(-1, 0, 0, 0);
			}
		};
	}
	function r() {
		let n = !1, r = !1, i = null, a = null, o = null;
		return {
			setReversed: function(e) {
				if (r !== e) {
					let n = t.get("EXT_clip_control");
					e ? n.clipControlEXT(n.LOWER_LEFT_EXT, n.ZERO_TO_ONE_EXT) : n.clipControlEXT(n.LOWER_LEFT_EXT, n.NEGATIVE_ONE_TO_ONE_EXT), r = e;
					let i = o;
					o = null, this.setClear(i);
				}
			},
			getReversed: function() {
				return r;
			},
			setTest: function(t) {
				t ? ie(e.DEPTH_TEST) : ae(e.DEPTH_TEST);
			},
			setMask: function(t) {
				i !== t && !n && (e.depthMask(t), i = t);
			},
			setFunc: function(t) {
				if (r && (t = Mt[t]), a !== t) {
					switch (t) {
						case 0:
							e.depthFunc(e.NEVER);
							break;
						case 1:
							e.depthFunc(e.ALWAYS);
							break;
						case 2:
							e.depthFunc(e.LESS);
							break;
						case 3:
							e.depthFunc(e.LEQUAL);
							break;
						case 4:
							e.depthFunc(e.EQUAL);
							break;
						case 5:
							e.depthFunc(e.GEQUAL);
							break;
						case 6:
							e.depthFunc(e.GREATER);
							break;
						case 7:
							e.depthFunc(e.NOTEQUAL);
							break;
						default: e.depthFunc(e.LEQUAL);
					}
					a = t;
				}
			},
			setLocked: function(e) {
				n = e;
			},
			setClear: function(t) {
				o !== t && (o = t, r && (t = 1 - t), e.clearDepth(t));
			},
			reset: function() {
				n = !1, i = null, a = null, o = null, r = !1;
			}
		};
	}
	function i() {
		let t = !1, n = null, r = null, i = null, a = null, o = null, s = null, c = null, l = null;
		return {
			setTest: function(n) {
				t || (n ? ie(e.STENCIL_TEST) : ae(e.STENCIL_TEST));
			},
			setMask: function(r) {
				n !== r && !t && (e.stencilMask(r), n = r);
			},
			setFunc: function(t, n, o) {
				(r !== t || i !== n || a !== o) && (e.stencilFunc(t, n, o), r = t, i = n, a = o);
			},
			setOp: function(t, n, r) {
				(o !== t || s !== n || c !== r) && (e.stencilOp(t, n, r), o = t, s = n, c = r);
			},
			setLocked: function(e) {
				t = e;
			},
			setClear: function(t) {
				l !== t && (e.clearStencil(t), l = t);
			},
			reset: function() {
				t = !1, n = null, r = null, i = null, a = null, o = null, s = null, c = null, l = null;
			}
		};
	}
	let a = new n(), o = new r(), s = new i(), c = {}, l = /* @__PURE__ */ new WeakMap(), u = {}, d = {}, f = {}, p = /* @__PURE__ */ new WeakMap(), m = [], h = null, g = !1, _ = null, v = null, y = null, b = null, x = null, S = null, C = null, w = new fr(0, 0, 0), T = 0, E = !1, D = null, O = null, k = null, A = null, j = null, M = e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS), N = !1, P = 0, F = e.getParameter(e.VERSION);
	F.indexOf("WebGL") === -1 ? F.indexOf("OpenGL ES") !== -1 && (P = parseFloat(/^OpenGL ES (\d)/.exec(F)[1]), N = P >= 2) : (P = parseFloat(/^WebGL (\d)/.exec(F)[1]), N = P >= 1);
	let I = null, L = {}, ee = e.getParameter(e.SCISSOR_BOX), te = e.getParameter(e.VIEWPORT), R = new En().fromArray(ee), ne = new En().fromArray(te);
	function re(t, n, r, i) {
		let a = /* @__PURE__ */ new Uint8Array(4), o = e.createTexture();
		e.bindTexture(t, o), e.texParameteri(t, e.TEXTURE_MIN_FILTER, e.NEAREST), e.texParameteri(t, e.TEXTURE_MAG_FILTER, e.NEAREST);
		for (let o = 0; o < r; o++) t === e.TEXTURE_3D || t === e.TEXTURE_2D_ARRAY ? e.texImage3D(n, 0, e.RGBA, 1, 1, i, 0, e.RGBA, e.UNSIGNED_BYTE, a) : e.texImage2D(n + o, 0, e.RGBA, 1, 1, 0, e.RGBA, e.UNSIGNED_BYTE, a);
		return o;
	}
	let z = {};
	z[e.TEXTURE_2D] = re(e.TEXTURE_2D, e.TEXTURE_2D, 1), z[e.TEXTURE_CUBE_MAP] = re(e.TEXTURE_CUBE_MAP, e.TEXTURE_CUBE_MAP_POSITIVE_X, 6), z[e.TEXTURE_2D_ARRAY] = re(e.TEXTURE_2D_ARRAY, e.TEXTURE_2D_ARRAY, 1, 1), z[e.TEXTURE_3D] = re(e.TEXTURE_3D, e.TEXTURE_3D, 1, 1), a.setClear(0, 0, 0, 1), o.setClear(1), s.setClear(0), ie(e.DEPTH_TEST), o.setFunc(3), pe(!1), me(1), ie(e.CULL_FACE), de(0);
	function ie(t) {
		u[t] !== !0 && (e.enable(t), u[t] = !0);
	}
	function ae(t) {
		u[t] !== !1 && (e.disable(t), u[t] = !1);
	}
	function oe(t, n) {
		return f[t] !== n && (e.bindFramebuffer(t, n), f[t] = n, t === e.DRAW_FRAMEBUFFER && (f[e.FRAMEBUFFER] = n), t === e.FRAMEBUFFER && (f[e.DRAW_FRAMEBUFFER] = n), !0);
	}
	function se(t, n) {
		let r = m, i = !1;
		if (t) {
			r = p.get(n), r === void 0 && (r = [], p.set(n, r));
			let a = t.textures;
			if (r.length !== a.length || r[0] !== e.COLOR_ATTACHMENT0) {
				for (let t = 0, n = a.length; t < n; t++) r[t] = e.COLOR_ATTACHMENT0 + t;
				r.length = a.length, i = !0;
			}
		} else r[0] !== e.BACK && (r[0] = e.BACK, i = !0);
		i && e.drawBuffers(r);
	}
	function ce(t) {
		return h !== t && (e.useProgram(t), h = t, !0);
	}
	let le = {
		100: e.FUNC_ADD,
		101: e.FUNC_SUBTRACT,
		102: e.FUNC_REVERSE_SUBTRACT
	};
	le[103] = e.MIN, le[104] = e.MAX;
	let ue = {
		200: e.ZERO,
		201: e.ONE,
		202: e.SRC_COLOR,
		204: e.SRC_ALPHA,
		210: e.SRC_ALPHA_SATURATE,
		208: e.DST_COLOR,
		206: e.DST_ALPHA,
		203: e.ONE_MINUS_SRC_COLOR,
		205: e.ONE_MINUS_SRC_ALPHA,
		209: e.ONE_MINUS_DST_COLOR,
		207: e.ONE_MINUS_DST_ALPHA,
		211: e.CONSTANT_COLOR,
		212: e.ONE_MINUS_CONSTANT_COLOR,
		213: e.CONSTANT_ALPHA,
		214: e.ONE_MINUS_CONSTANT_ALPHA
	};
	function de(t, n, r, i, a, o, s, c, l, u) {
		if (t === 0) g === !0 && (ae(e.BLEND), g = !1);
		else if (g === !1 && (ie(e.BLEND), g = !0), t !== 5) {
			if (t !== _ || u !== E) {
				if ((v !== 100 || x !== 100) && (e.blendEquation(e.FUNC_ADD), v = 100, x = 100), u) switch (t) {
					case 1:
						e.blendFuncSeparate(e.ONE, e.ONE_MINUS_SRC_ALPHA, e.ONE, e.ONE_MINUS_SRC_ALPHA);
						break;
					case 2:
						e.blendFunc(e.ONE, e.ONE);
						break;
					case 3:
						e.blendFuncSeparate(e.ZERO, e.ONE_MINUS_SRC_COLOR, e.ZERO, e.ONE);
						break;
					case 4:
						e.blendFuncSeparate(e.DST_COLOR, e.ONE_MINUS_SRC_ALPHA, e.ZERO, e.ONE);
						break;
					default: G("WebGLState: Invalid blending: ", t);
				}
				else switch (t) {
					case 1:
						e.blendFuncSeparate(e.SRC_ALPHA, e.ONE_MINUS_SRC_ALPHA, e.ONE, e.ONE_MINUS_SRC_ALPHA);
						break;
					case 2:
						e.blendFuncSeparate(e.SRC_ALPHA, e.ONE, e.ONE, e.ONE);
						break;
					case 3:
						G("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");
						break;
					case 4:
						G("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");
						break;
					default: G("WebGLState: Invalid blending: ", t);
				}
				y = null, b = null, S = null, C = null, w.set(0, 0, 0), T = 0, _ = t, E = u;
			}
		} else a = a || n, o = o || r, s = s || i, (n !== v || a !== x) && (e.blendEquationSeparate(le[n], le[a]), v = n, x = a), (r !== y || i !== b || o !== S || s !== C) && (e.blendFuncSeparate(ue[r], ue[i], ue[o], ue[s]), y = r, b = i, S = o, C = s), (c.equals(w) === !1 || l !== T) && (e.blendColor(c.r, c.g, c.b, l), w.copy(c), T = l), _ = t, E = !1;
	}
	function fe(t, n) {
		t.side === 2 ? ae(e.CULL_FACE) : ie(e.CULL_FACE);
		let r = t.side === 1;
		n && (r = !r), pe(r), t.blending === 1 && t.transparent === !1 ? de(0) : de(t.blending, t.blendEquation, t.blendSrc, t.blendDst, t.blendEquationAlpha, t.blendSrcAlpha, t.blendDstAlpha, t.blendColor, t.blendAlpha, t.premultipliedAlpha), o.setFunc(t.depthFunc), o.setTest(t.depthTest), o.setMask(t.depthWrite), a.setMask(t.colorWrite);
		let i = t.stencilWrite;
		s.setTest(i), i && (s.setMask(t.stencilWriteMask), s.setFunc(t.stencilFunc, t.stencilRef, t.stencilFuncMask), s.setOp(t.stencilFail, t.stencilZFail, t.stencilZPass)), ge(t.polygonOffset, t.polygonOffsetFactor, t.polygonOffsetUnits), t.alphaToCoverage === !0 ? ie(e.SAMPLE_ALPHA_TO_COVERAGE) : ae(e.SAMPLE_ALPHA_TO_COVERAGE);
	}
	function pe(t) {
		D !== t && (t ? e.frontFace(e.CW) : e.frontFace(e.CCW), D = t);
	}
	function me(t) {
		t === 0 ? ae(e.CULL_FACE) : (ie(e.CULL_FACE), t !== O && (t === 1 ? e.cullFace(e.BACK) : t === 2 ? e.cullFace(e.FRONT) : e.cullFace(e.FRONT_AND_BACK))), O = t;
	}
	function he(t) {
		t !== k && (N && e.lineWidth(t), k = t);
	}
	function ge(t, n, r) {
		t ? (ie(e.POLYGON_OFFSET_FILL), (A !== n || j !== r) && (A = n, j = r, o.getReversed() && (n = -n, r = -r), e.polygonOffset(n, r))) : ae(e.POLYGON_OFFSET_FILL);
	}
	function _e(t) {
		t ? ie(e.SCISSOR_TEST) : ae(e.SCISSOR_TEST);
	}
	function ve(t) {
		t === void 0 && (t = e.TEXTURE0 + M - 1), I !== t && (e.activeTexture(t), I = t);
	}
	function ye(t, n, r) {
		r === void 0 && (r = I === null ? e.TEXTURE0 + M - 1 : I);
		let i = L[r];
		i === void 0 && (i = {
			type: void 0,
			texture: void 0
		}, L[r] = i), (i.type !== t || i.texture !== n) && (I !== r && (e.activeTexture(r), I = r), e.bindTexture(t, n || z[t]), i.type = t, i.texture = n);
	}
	function be() {
		let t = L[I];
		t !== void 0 && t.type !== void 0 && (e.bindTexture(t.type, null), t.type = void 0, t.texture = void 0);
	}
	function xe() {
		try {
			e.compressedTexImage2D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function Se() {
		try {
			e.compressedTexImage3D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function Ce() {
		try {
			e.texSubImage2D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function we() {
		try {
			e.texSubImage3D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function Te() {
		try {
			e.compressedTexSubImage2D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function Ee() {
		try {
			e.compressedTexSubImage3D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function De() {
		try {
			e.texStorage2D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function Oe() {
		try {
			e.texStorage3D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function ke() {
		try {
			e.texImage2D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function B() {
		try {
			e.texImage3D(...arguments);
		} catch (e) {
			G("WebGLState:", e);
		}
	}
	function Ae(t) {
		return d[t] === void 0 ? e.getParameter(t) : d[t];
	}
	function je(t, n) {
		d[t] !== n && (e.pixelStorei(t, n), d[t] = n);
	}
	function Me(t) {
		R.equals(t) === !1 && (e.scissor(t.x, t.y, t.z, t.w), R.copy(t));
	}
	function V(t) {
		ne.equals(t) === !1 && (e.viewport(t.x, t.y, t.z, t.w), ne.copy(t));
	}
	function Ne(t, n) {
		let r = l.get(n);
		r === void 0 && (r = /* @__PURE__ */ new WeakMap(), l.set(n, r));
		let i = r.get(t);
		i === void 0 && (i = e.getUniformBlockIndex(n, t.name), e.uniformBlockBinding(n, i, i), r.set(t, i));
	}
	function H(t, n, r) {
		let i = l.get(n).get(t);
		c[i] !== r && (e.bindBufferBase(e.UNIFORM_BUFFER, i, r), c[i] = r);
	}
	function U() {
		e.disable(e.BLEND), e.disable(e.CULL_FACE), e.disable(e.DEPTH_TEST), e.disable(e.POLYGON_OFFSET_FILL), e.disable(e.SCISSOR_TEST), e.disable(e.STENCIL_TEST), e.disable(e.SAMPLE_ALPHA_TO_COVERAGE), e.blendEquation(e.FUNC_ADD), e.blendFunc(e.ONE, e.ZERO), e.blendFuncSeparate(e.ONE, e.ZERO, e.ONE, e.ZERO), e.blendColor(0, 0, 0, 0), e.colorMask(!0, !0, !0, !0), e.clearColor(0, 0, 0, 0), e.depthMask(!0), e.depthFunc(e.LESS), o.setReversed(!1), e.clearDepth(1), e.stencilMask(4294967295), e.stencilFunc(e.ALWAYS, 0, 4294967295), e.stencilOp(e.KEEP, e.KEEP, e.KEEP), e.clearStencil(0), e.cullFace(e.BACK), e.frontFace(e.CCW), e.polygonOffset(0, 0), e.activeTexture(e.TEXTURE0), e.bindFramebuffer(e.FRAMEBUFFER, null), e.bindFramebuffer(e.DRAW_FRAMEBUFFER, null), e.bindFramebuffer(e.READ_FRAMEBUFFER, null), e.useProgram(null), e.lineWidth(1), e.scissor(0, 0, e.canvas.width, e.canvas.height), e.viewport(0, 0, e.canvas.width, e.canvas.height), e.pixelStorei(e.PACK_ALIGNMENT, 4), e.pixelStorei(e.UNPACK_ALIGNMENT, 4), e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL, !1), e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL, e.BROWSER_DEFAULT_WEBGL), e.pixelStorei(e.PACK_ROW_LENGTH, 0), e.pixelStorei(e.PACK_SKIP_PIXELS, 0), e.pixelStorei(e.PACK_SKIP_ROWS, 0), e.pixelStorei(e.UNPACK_ROW_LENGTH, 0), e.pixelStorei(e.UNPACK_IMAGE_HEIGHT, 0), e.pixelStorei(e.UNPACK_SKIP_PIXELS, 0), e.pixelStorei(e.UNPACK_SKIP_ROWS, 0), e.pixelStorei(e.UNPACK_SKIP_IMAGES, 0), u = {}, d = {}, I = null, L = {}, f = {}, c = {}, p = /* @__PURE__ */ new WeakMap(), m = [], h = null, g = !1, _ = null, v = null, y = null, b = null, x = null, S = null, C = null, w = new fr(0, 0, 0), T = 0, E = !1, D = null, O = null, k = null, A = null, j = null, R.set(0, 0, e.canvas.width, e.canvas.height), ne.set(0, 0, e.canvas.width, e.canvas.height), a.reset(), o.reset(), s.reset();
	}
	return {
		buffers: {
			color: a,
			depth: o,
			stencil: s
		},
		enable: ie,
		disable: ae,
		bindFramebuffer: oe,
		drawBuffers: se,
		useProgram: ce,
		setBlending: de,
		setMaterial: fe,
		setFlipSided: pe,
		setCullFace: me,
		setLineWidth: he,
		setPolygonOffset: ge,
		setScissorTest: _e,
		activeTexture: ve,
		bindTexture: ye,
		unbindTexture: be,
		compressedTexImage2D: xe,
		compressedTexImage3D: Se,
		texImage2D: ke,
		texImage3D: B,
		pixelStorei: je,
		getParameter: Ae,
		updateUBOMapping: Ne,
		uniformBlockBinding: H,
		texStorage2D: De,
		texStorage3D: Oe,
		texSubImage2D: Ce,
		texSubImage3D: we,
		compressedTexSubImage2D: Te,
		compressedTexSubImage3D: Ee,
		scissor: Me,
		viewport: V,
		reset: U
	};
}
function Zc(e, t, n, r, i, a, o) {
	let s = t.has("WEBGL_multisampled_render_to_texture") ? t.get("WEBGL_multisampled_render_to_texture") : null, c = typeof navigator > "u" ? !1 : /OculusBrowser/g.test(navigator.userAgent), l = new q(), u = /* @__PURE__ */ new WeakMap(), d = /* @__PURE__ */ new Set(), f, p = /* @__PURE__ */ new WeakMap(), m = /* @__PURE__ */ new Set(), h = new FinalizationRegistry((e) => m.delete(e)), g = !1;
	try {
		g = typeof OffscreenCanvas < "u" && new OffscreenCanvas(1, 1).getContext("2d") !== null;
	} catch {}
	function _(e, t) {
		return g ? new OffscreenCanvas(e, t) : Tt("canvas");
	}
	function v(e, t, n) {
		let r = 1, i = U(e);
		if ((i.width > n || i.height > n) && (r = n / Math.max(i.width, i.height)), r < 1) {
			if (typeof HTMLImageElement < "u" && e instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && e instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && e instanceof ImageBitmap || typeof VideoFrame < "u" && e instanceof VideoFrame) {
				let n = Math.floor(r * i.width), a = Math.floor(r * i.height);
				f === void 0 && (f = _(n, a));
				let o = t ? _(n, a) : f;
				return o.width = n, o.height = a, o.getContext("2d").drawImage(e, 0, 0, n, a), W("WebGLRenderer: Texture has been resized from (" + i.width + "x" + i.height + ") to (" + n + "x" + a + ")."), o;
			}
			return "data" in e && W("WebGLRenderer: Image in DataTexture is too big (" + i.width + "x" + i.height + ")."), e;
		}
		return e;
	}
	function y(e) {
		return e.generateMipmaps;
	}
	function b(t) {
		e.generateMipmap(t);
	}
	function x(t) {
		return t.isWebGLCubeRenderTarget ? e.TEXTURE_CUBE_MAP : t.isWebGL3DRenderTarget ? e.TEXTURE_3D : t.isWebGLArrayRenderTarget || t.isCompressedArrayTexture ? e.TEXTURE_2D_ARRAY : e.TEXTURE_2D;
	}
	function S(n, r, i, a, o, s = !1) {
		if (n !== null) {
			if (e[n] !== void 0) return e[n];
			W("WebGLRenderer: Attempt to use non-existing WebGL internal format '" + n + "'");
		}
		let c;
		a && (c = t.get("EXT_texture_norm16"), c || W("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));
		let l = r;
		if (r === e.RED && (i === e.FLOAT && (l = e.R32F), i === e.HALF_FLOAT && (l = e.R16F), i === e.UNSIGNED_BYTE && (l = e.R8), i === e.UNSIGNED_SHORT && c && (l = c.R16_EXT), i === e.SHORT && c && (l = c.R16_SNORM_EXT)), r === e.RED_INTEGER && (i === e.UNSIGNED_BYTE && (l = e.R8UI), i === e.UNSIGNED_SHORT && (l = e.R16UI), i === e.UNSIGNED_INT && (l = e.R32UI), i === e.BYTE && (l = e.R8I), i === e.SHORT && (l = e.R16I), i === e.INT && (l = e.R32I)), r === e.RG && (i === e.FLOAT && (l = e.RG32F), i === e.HALF_FLOAT && (l = e.RG16F), i === e.UNSIGNED_BYTE && (l = e.RG8), i === e.UNSIGNED_SHORT && c && (l = c.RG16_EXT), i === e.SHORT && c && (l = c.RG16_SNORM_EXT)), r === e.RG_INTEGER && (i === e.UNSIGNED_BYTE && (l = e.RG8UI), i === e.UNSIGNED_SHORT && (l = e.RG16UI), i === e.UNSIGNED_INT && (l = e.RG32UI), i === e.BYTE && (l = e.RG8I), i === e.SHORT && (l = e.RG16I), i === e.INT && (l = e.RG32I)), r === e.RGB_INTEGER && (i === e.UNSIGNED_BYTE && (l = e.RGB8UI), i === e.UNSIGNED_SHORT && (l = e.RGB16UI), i === e.UNSIGNED_INT && (l = e.RGB32UI), i === e.BYTE && (l = e.RGB8I), i === e.SHORT && (l = e.RGB16I), i === e.INT && (l = e.RGB32I)), r === e.RGBA_INTEGER && (i === e.UNSIGNED_BYTE && (l = e.RGBA8UI), i === e.UNSIGNED_SHORT && (l = e.RGBA16UI), i === e.UNSIGNED_INT && (l = e.RGBA32UI), i === e.BYTE && (l = e.RGBA8I), i === e.SHORT && (l = e.RGBA16I), i === e.INT && (l = e.RGBA32I)), r === e.RGB && (i === e.UNSIGNED_SHORT && c && (l = c.RGB16_EXT), i === e.SHORT && c && (l = c.RGB16_SNORM_EXT), i === e.UNSIGNED_INT_5_9_9_9_REV && (l = e.RGB9_E5), i === e.UNSIGNED_INT_10F_11F_11F_REV && (l = e.R11F_G11F_B10F)), r === e.RGBA) {
			let t = s ? _t : hn.getTransfer(o);
			i === e.FLOAT && (l = e.RGBA32F), i === e.HALF_FLOAT && (l = e.RGBA16F), i === e.UNSIGNED_BYTE && (l = t === "srgb" ? e.SRGB8_ALPHA8 : e.RGBA8), i === e.UNSIGNED_SHORT && c && (l = c.RGBA16_EXT), i === e.SHORT && c && (l = c.RGBA16_SNORM_EXT), i === e.UNSIGNED_SHORT_4_4_4_4 && (l = e.RGBA4), i === e.UNSIGNED_SHORT_5_5_5_1 && (l = e.RGB5_A1);
		}
		return (l === e.R16F || l === e.R32F || l === e.RG16F || l === e.RG32F || l === e.RGBA16F || l === e.RGBA32F) && t.get("EXT_color_buffer_float"), l;
	}
	function C(t, n) {
		let r;
		return t ? n === null || n === 1014 || n === 1020 ? r = e.DEPTH24_STENCIL8 : n === 1015 ? r = e.DEPTH32F_STENCIL8 : n === 1012 && (r = e.DEPTH24_STENCIL8, W("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")) : n === null || n === 1014 || n === 1020 ? r = e.DEPTH_COMPONENT24 : n === 1015 ? r = e.DEPTH_COMPONENT32F : n === 1012 && (r = e.DEPTH_COMPONENT16), r;
	}
	function w(e, t) {
		return y(e) === !0 || e.isFramebufferTexture && e.minFilter !== 1003 && e.minFilter !== 1006 ? Math.log2(Math.max(t.width, t.height)) + 1 : e.mipmaps.length > 0 ? e.mipmaps.length : e.isCompressedTexture && Array.isArray(e.image) ? t.mipmaps.length : 1;
	}
	function T(e) {
		let t = new WeakRef(e);
		r.get(e).__ref = t, m.add(t), h.register(e, t, t);
	}
	function E(e) {
		let t = r.get(e).__ref;
		t !== void 0 && (m.delete(t), h.unregister(t));
	}
	function D(e) {
		k(e.target);
	}
	function O(e) {
		A(e.target);
	}
	function k(e) {
		e.removeEventListener("dispose", D), E(e), M(e), e.isVideoTexture && u.delete(e), e.isHTMLTexture && d.delete(e);
	}
	function A(e) {
		e.removeEventListener("dispose", O), E(e), P(e);
	}
	function j() {
		for (let e of m) {
			let t = e.deref();
			t !== void 0 && (t.isRenderTarget === !0 ? A(t) : k(t));
		}
		m.clear(), d.clear();
	}
	function M(e) {
		let t = r.get(e);
		if (t.__webglInit === void 0) return;
		let n = e.source, i = p.get(n);
		if (i) {
			let r = i[t.__cacheKey];
			r.usedTimes--, r.usedTimes === 0 && N(e), Object.keys(i).length === 0 && p.delete(n);
		}
		r.remove(e);
	}
	function N(t) {
		let n = r.get(t);
		e.deleteTexture(n.__webglTexture);
		let i = t.source, a = p.get(i);
		delete a[n.__cacheKey], o.memory.textures--;
	}
	function P(t) {
		let n = r.get(t);
		n.__depthDisposeCallback && n.__depthDisposeCallback();
		let i = t.depthTexture;
		if (i && i.renderTarget === t && k(i), t.isWebGLCubeRenderTarget) for (let t = 0; t < 6; t++) {
			if (Array.isArray(n.__webglFramebuffer[t])) for (let r = 0; r < n.__webglFramebuffer[t].length; r++) e.deleteFramebuffer(n.__webglFramebuffer[t][r]);
			else e.deleteFramebuffer(n.__webglFramebuffer[t]);
			n.__webglDepthbuffer && e.deleteRenderbuffer(n.__webglDepthbuffer[t]);
		}
		else {
			if (Array.isArray(n.__webglFramebuffer)) for (let t = 0; t < n.__webglFramebuffer.length; t++) e.deleteFramebuffer(n.__webglFramebuffer[t]);
			else e.deleteFramebuffer(n.__webglFramebuffer);
			if (n.__webglDepthbuffer && e.deleteRenderbuffer(n.__webglDepthbuffer), n.__webglMultisampledFramebuffer && e.deleteFramebuffer(n.__webglMultisampledFramebuffer), n.__webglColorRenderbuffer) for (let t = 0; t < n.__webglColorRenderbuffer.length; t++) n.__webglColorRenderbuffer[t] && e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);
			n.__webglDepthRenderbuffer && e.deleteRenderbuffer(n.__webglDepthRenderbuffer);
		}
		let a = t.textures;
		for (let t = 0, n = a.length; t < n; t++) {
			let n = r.get(a[t]);
			n.__webglTexture && (e.deleteTexture(n.__webglTexture), o.memory.textures--), r.remove(a[t]);
		}
		r.remove(t);
	}
	let F = 0;
	function I() {
		F = 0;
	}
	function oe() {
		return F;
	}
	function se(e) {
		F = e;
	}
	function ce() {
		let e = F;
		return e >= i.maxTextures && W("WebGLTextures: Trying to use " + (e + 1) + " texture units while this GPU supports only " + i.maxTextures), F += 1, e;
	}
	function le(e) {
		let t = [];
		return t.push(e.wrapS), t.push(e.wrapT), t.push(e.wrapR || 0), t.push(e.magFilter), t.push(e.minFilter), t.push(e.anisotropy), t.push(e.internalFormat), t.push(e.format), t.push(e.type), t.push(e.generateMipmaps), t.push(e.mipmapsAutoUpdate), t.push(e.premultiplyAlpha), t.push(e.flipY), t.push(e.unpackAlignment), t.push(e.colorSpace), t.join();
	}
	function ue(t, i) {
		let a = r.get(t);
		if (t.isVideoTexture && Ne(t), t.isRenderTargetTexture === !1 && t.isExternalTexture !== !0 && t.version > 0 && a.__version !== t.version) {
			let e = t.image;
			if (e === null) W("WebGLRenderer: Texture marked for update but no image data found.");
			else if (e.complete === !1) W("WebGLRenderer: Texture marked for update but image is incomplete");
			else {
				xe(a, t, i);
				return;
			}
		} else t.isExternalTexture && (a.__webglTexture = t.sourceTexture ? t.sourceTexture : null);
		n.bindTexture(e.TEXTURE_2D, a.__webglTexture, e.TEXTURE0 + i);
	}
	function de(t, i) {
		let a = r.get(t);
		t.isRenderTargetTexture === !1 && t.version > 0 && a.__version !== t.version ? xe(a, t, i) : (t.isExternalTexture && (a.__webglTexture = t.sourceTexture ? t.sourceTexture : null), n.bindTexture(e.TEXTURE_2D_ARRAY, a.__webglTexture, e.TEXTURE0 + i));
	}
	function fe(t, i) {
		let a = r.get(t);
		t.isRenderTargetTexture === !1 && t.version > 0 && a.__version !== t.version ? xe(a, t, i) : n.bindTexture(e.TEXTURE_3D, a.__webglTexture, e.TEXTURE0 + i);
	}
	function pe(t, i) {
		let a = r.get(t);
		t.version > 0 && a.__version !== t.version ? Se(a, t, i) : n.bindTexture(e.TEXTURE_CUBE_MAP, a.__webglTexture, e.TEXTURE0 + i);
	}
	let me = {
		[L]: e.REPEAT,
		[ee]: e.CLAMP_TO_EDGE,
		[te]: e.MIRRORED_REPEAT
	}, he = {
		[R]: e.NEAREST,
		[ne]: e.NEAREST_MIPMAP_NEAREST,
		[re]: e.NEAREST_MIPMAP_LINEAR,
		[z]: e.LINEAR,
		[ie]: e.LINEAR_MIPMAP_NEAREST,
		[ae]: e.LINEAR_MIPMAP_LINEAR
	}, ge = {
		512: e.NEVER,
		519: e.ALWAYS,
		513: e.LESS,
		515: e.LEQUAL,
		514: e.EQUAL,
		518: e.GEQUAL,
		516: e.GREATER,
		517: e.NOTEQUAL
	};
	function _e(n, a) {
		if (a.type === 1015 && t.has("OES_texture_float_linear") === !1 && (a.magFilter === 1006 || a.magFilter === 1007 || a.magFilter === 1005 || a.magFilter === 1008 || a.minFilter === 1006 || a.minFilter === 1007 || a.minFilter === 1005 || a.minFilter === 1008) && W("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."), e.texParameteri(n, e.TEXTURE_WRAP_S, me[a.wrapS]), e.texParameteri(n, e.TEXTURE_WRAP_T, me[a.wrapT]), (n === e.TEXTURE_3D || n === e.TEXTURE_2D_ARRAY) && e.texParameteri(n, e.TEXTURE_WRAP_R, me[a.wrapR]), e.texParameteri(n, e.TEXTURE_MAG_FILTER, he[a.magFilter]), e.texParameteri(n, e.TEXTURE_MIN_FILTER, he[a.minFilter]), a.compareFunction && (e.texParameteri(n, e.TEXTURE_COMPARE_MODE, e.COMPARE_REF_TO_TEXTURE), e.texParameteri(n, e.TEXTURE_COMPARE_FUNC, ge[a.compareFunction])), t.has("EXT_texture_filter_anisotropic") === !0) {
			if (a.magFilter === 1003 || a.minFilter !== 1005 && a.minFilter !== 1008 || a.type === 1015 && t.has("OES_texture_float_linear") === !1) return;
			if (a.anisotropy > 1 || r.get(a).__currentAnisotropy) {
				let o = t.get("EXT_texture_filter_anisotropic");
				e.texParameterf(n, o.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(a.anisotropy, i.getMaxAnisotropy())), r.get(a).__currentAnisotropy = a.anisotropy;
			}
		}
	}
	function ve(t, n) {
		let r = !1;
		t.__webglInit === void 0 && (t.__webglInit = !0, n.addEventListener("dispose", D), T(n));
		let i = n.source, a = p.get(i);
		a === void 0 && (a = {}, p.set(i, a));
		let s = le(n);
		if (s !== t.__cacheKey) {
			a[s] === void 0 && (a[s] = {
				texture: e.createTexture(),
				usedTimes: 0
			}, o.memory.textures++, r = !0), a[s].usedTimes++;
			let i = a[t.__cacheKey];
			i !== void 0 && (a[t.__cacheKey].usedTimes--, i.usedTimes === 0 && N(n)), t.__cacheKey = s, t.__webglTexture = a[s].texture;
		}
		return r;
	}
	function ye(e, t, n) {
		return Math.floor(Math.floor(e / n) / t);
	}
	function be(t, r, i, a) {
		let o = t.updateRanges;
		if (o.length === 0) n.texSubImage2D(e.TEXTURE_2D, 0, 0, 0, r.width, r.height, i, a, r.data);
		else {
			o.sort((e, t) => e.start - t.start);
			let s = 0;
			for (let e = 1; e < o.length; e++) {
				let t = o[s], n = o[e], i = t.start + t.count, a = ye(n.start, r.width, 4), c = ye(t.start, r.width, 4);
				n.start <= i + 1 && a === c && ye(n.start + n.count - 1, r.width, 4) === a ? t.count = Math.max(t.count, n.start + n.count - t.start) : (++s, o[s] = n);
			}
			o.length = s + 1;
			let c = n.getParameter(e.UNPACK_ROW_LENGTH), l = n.getParameter(e.UNPACK_SKIP_PIXELS), u = n.getParameter(e.UNPACK_SKIP_ROWS);
			n.pixelStorei(e.UNPACK_ROW_LENGTH, r.width);
			for (let t = 0, s = o.length; t < s; t++) {
				let s = o[t], c = Math.floor(s.start / 4), l = Math.ceil(s.count / 4), u = c % r.width, d = Math.floor(c / r.width), f = l;
				n.pixelStorei(e.UNPACK_SKIP_PIXELS, u), n.pixelStorei(e.UNPACK_SKIP_ROWS, d), n.texSubImage2D(e.TEXTURE_2D, 0, u, d, f, 1, i, a, r.data);
			}
			t.clearUpdateRanges(), n.pixelStorei(e.UNPACK_ROW_LENGTH, c), n.pixelStorei(e.UNPACK_SKIP_PIXELS, l), n.pixelStorei(e.UNPACK_SKIP_ROWS, u);
		}
	}
	function xe(t, o, s) {
		let c = e.TEXTURE_2D;
		(o.isDataArrayTexture || o.isCompressedArrayTexture) && (c = e.TEXTURE_2D_ARRAY), o.isData3DTexture && (c = e.TEXTURE_3D);
		let l = ve(t, o), u = o.source;
		n.bindTexture(c, t.__webglTexture, e.TEXTURE0 + s);
		let f = r.get(u);
		if (u.version !== f.__version || l === !0) {
			if (n.activeTexture(e.TEXTURE0 + s), !(typeof ImageBitmap < "u" && o.image instanceof ImageBitmap)) {
				let t = hn.getPrimaries(hn.workingColorSpace), r = o.colorSpace === "" ? null : hn.getPrimaries(o.colorSpace), i = o.colorSpace === "" || t === r ? e.NONE : e.BROWSER_DEFAULT_WEBGL;
				n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL, o.flipY), n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, o.premultiplyAlpha), n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL, i);
			}
			n.pixelStorei(e.UNPACK_ALIGNMENT, o.unpackAlignment);
			let t = v(o.image, !1, i.maxTextureSize);
			t = H(o, t);
			let r = a.convert(o.format, o.colorSpace), p = a.convert(o.type), m = S(o.internalFormat, r, p, o.normalized, o.colorSpace, o.isVideoTexture);
			_e(c, o);
			let h, g = o.mipmaps, _ = o.isVideoTexture !== !0, x = f.__version === void 0 || l === !0, T = u.dataReady, E = w(o, t);
			if (o.isDepthTexture) m = C(o.format === Ce, o.type), x && (_ ? n.texStorage2D(e.TEXTURE_2D, 1, m, t.width, t.height) : n.texImage2D(e.TEXTURE_2D, 0, m, t.width, t.height, 0, r, p, null));
			else if (o.isDataTexture) {
				if (g.length > 0) {
					_ && x && n.texStorage2D(e.TEXTURE_2D, E, m, g[0].width, g[0].height);
					for (let t = 0, i = g.length; t < i; t++) h = g[t], _ ? T && n.texSubImage2D(e.TEXTURE_2D, t, 0, 0, h.width, h.height, r, p, h.data) : n.texImage2D(e.TEXTURE_2D, t, m, h.width, h.height, 0, r, p, h.data);
					o.generateMipmaps = !1;
				} else _ ? (x && n.texStorage2D(e.TEXTURE_2D, E, m, t.width, t.height), T && be(o, t, r, p)) : n.texImage2D(e.TEXTURE_2D, 0, m, t.width, t.height, 0, r, p, t.data);
			} else if (o.isCompressedTexture) {
				if (o.isCompressedArrayTexture) {
					_ && x && n.texStorage3D(e.TEXTURE_2D_ARRAY, E, m, g[0].width, g[0].height, t.depth);
					for (let i = 0, a = g.length; i < a; i++) if (h = g[i], o.format !== 1023) {
						if (r !== null) {
							if (_) {
								if (T) {
									if (o.layerUpdates.size > 0) {
										let t = Qa(h.width, h.height, o.format, o.type);
										for (let a of o.layerUpdates) {
											let o = h.data.subarray(a * t / h.data.BYTES_PER_ELEMENT, (a + 1) * t / h.data.BYTES_PER_ELEMENT);
											n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY, i, 0, 0, a, h.width, h.height, 1, r, o);
										}
									} else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY, i, 0, 0, 0, h.width, h.height, t.depth, r, h.data);
								}
							} else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY, i, m, h.width, h.height, t.depth, 0, h.data, 0, 0);
						} else W("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");
					} else _ ? T && n.texSubImage3D(e.TEXTURE_2D_ARRAY, i, 0, 0, 0, h.width, h.height, t.depth, r, p, h.data) : n.texImage3D(e.TEXTURE_2D_ARRAY, i, m, h.width, h.height, t.depth, 0, r, p, h.data);
					o.layerUpdates.size > 0 && o.clearLayerUpdates();
				} else {
					_ && x && n.texStorage2D(e.TEXTURE_2D, E, m, g[0].width, g[0].height);
					for (let t = 0, i = g.length; t < i; t++) h = g[t], o.format === 1023 ? _ ? T && n.texSubImage2D(e.TEXTURE_2D, t, 0, 0, h.width, h.height, r, p, h.data) : n.texImage2D(e.TEXTURE_2D, t, m, h.width, h.height, 0, r, p, h.data) : r === null ? W("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()") : _ ? T && n.compressedTexSubImage2D(e.TEXTURE_2D, t, 0, 0, h.width, h.height, r, h.data) : n.compressedTexImage2D(e.TEXTURE_2D, t, m, h.width, h.height, 0, h.data);
				}
			} else if (o.isDataArrayTexture) {
				if (_) {
					if (x && n.texStorage3D(e.TEXTURE_2D_ARRAY, E, m, t.width, t.height, t.depth), T) {
						if (o.layerUpdates.size > 0) {
							let i = Qa(t.width, t.height, o.format, o.type);
							for (let a of o.layerUpdates) {
								let o = t.data.subarray(a * i / t.data.BYTES_PER_ELEMENT, (a + 1) * i / t.data.BYTES_PER_ELEMENT);
								n.texSubImage3D(e.TEXTURE_2D_ARRAY, 0, 0, 0, a, t.width, t.height, 1, r, p, o);
							}
							o.clearLayerUpdates();
						} else n.texSubImage3D(e.TEXTURE_2D_ARRAY, 0, 0, 0, 0, t.width, t.height, t.depth, r, p, t.data);
					}
				} else n.texImage3D(e.TEXTURE_2D_ARRAY, 0, m, t.width, t.height, t.depth, 0, r, p, t.data);
			} else if (o.isData3DTexture) _ ? (x && n.texStorage3D(e.TEXTURE_3D, E, m, t.width, t.height, t.depth), T && n.texSubImage3D(e.TEXTURE_3D, 0, 0, 0, 0, t.width, t.height, t.depth, r, p, t.data)) : n.texImage3D(e.TEXTURE_3D, 0, m, t.width, t.height, t.depth, 0, r, p, t.data);
			else if (o.isFramebufferTexture) {
				if (x) {
					if (_) n.texStorage2D(e.TEXTURE_2D, E, m, t.width, t.height);
					else {
						let i = t.width, a = t.height;
						for (let t = 0; t < E; t++) n.texImage2D(e.TEXTURE_2D, t, m, i, a, 0, r, p, null), i >>= 1, a >>= 1;
					}
				}
			} else if (o.isHTMLTexture) {
				if ("texElementImage2D" in e) {
					let n = e.canvas;
					if (n.hasAttribute("layoutsubtree") || n.setAttribute("layoutsubtree", "true"), t.parentNode !== n) {
						n.appendChild(t), d.add(o), n.onpaint = (e) => {
							let t = e.changedElements;
							for (let e of d) t.includes(e.image) && (e.needsUpdate = !0);
						}, n.requestPaint();
						return;
					}
					if (e.texElementImage2D.length === 3) e.texElementImage2D(e.TEXTURE_2D, e.RGBA8, t);
					else {
						let n = e.RGBA, r = e.RGBA, i = e.UNSIGNED_BYTE;
						e.texElementImage2D(e.TEXTURE_2D, 0, n, r, i, t);
					}
					e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, e.LINEAR), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.CLAMP_TO_EDGE), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.CLAMP_TO_EDGE);
				}
			} else if (g.length > 0) {
				if (_ && x) {
					let t = U(g[0]);
					n.texStorage2D(e.TEXTURE_2D, E, m, t.width, t.height);
				}
				for (let t = 0, i = g.length; t < i; t++) h = g[t], _ ? T && n.texSubImage2D(e.TEXTURE_2D, t, 0, 0, r, p, h) : n.texImage2D(e.TEXTURE_2D, t, m, r, p, h);
				o.generateMipmaps = !1;
			} else if (_) {
				if (x) {
					let r = U(t);
					n.texStorage2D(e.TEXTURE_2D, E, m, r.width, r.height);
				}
				T && n.texSubImage2D(e.TEXTURE_2D, 0, 0, 0, r, p, t);
			} else n.texImage2D(e.TEXTURE_2D, 0, m, r, p, t);
			y(o) && o.mipmapsAutoUpdate === !0 && b(c), f.__version = u.version, o.onUpdate && o.onUpdate(o);
		}
		t.__version = o.version;
	}
	function Se(t, o, s) {
		if (o.image.length !== 6) return;
		let c = ve(t, o), l = o.source;
		n.bindTexture(e.TEXTURE_CUBE_MAP, t.__webglTexture, e.TEXTURE0 + s);
		let u = r.get(l);
		if (l.version !== u.__version || c === !0) {
			n.activeTexture(e.TEXTURE0 + s);
			let t = hn.getPrimaries(hn.workingColorSpace), r = o.colorSpace === "" ? null : hn.getPrimaries(o.colorSpace), d = o.colorSpace === "" || t === r ? e.NONE : e.BROWSER_DEFAULT_WEBGL;
			n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL, o.flipY), n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, o.premultiplyAlpha), n.pixelStorei(e.UNPACK_ALIGNMENT, o.unpackAlignment), n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL, d);
			let f = o.isCompressedTexture || o.image[0].isCompressedTexture, p = o.image[0] && o.image[0].isDataTexture, m = [];
			for (let e = 0; e < 6; e++) !f && !p ? m[e] = v(o.image[e], !0, i.maxCubemapSize) : m[e] = p ? o.image[e].image : o.image[e], m[e] = H(o, m[e]);
			let h = m[0], g = a.convert(o.format, o.colorSpace), _ = a.convert(o.type), x = S(o.internalFormat, g, _, o.normalized, o.colorSpace), T = o.isVideoTexture !== !0, E = u.__version === void 0 || c === !0, D = l.dataReady, O = w(o, h);
			_e(e.TEXTURE_CUBE_MAP, o);
			let k;
			if (o.isDepthTexture) {
				if (x = C(o.format === Ce, o.type), E) {
					if (T) n.texStorage2D(e.TEXTURE_CUBE_MAP, 1, x, h.width, h.height);
					else for (let t = 0; t < 6; t++) n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, 0, x, h.width, h.height, 0, g, _, null);
				}
			} else if (f) {
				T && E && n.texStorage2D(e.TEXTURE_CUBE_MAP, O, x, h.width, h.height);
				for (let t = 0; t < 6; t++) {
					k = m[t].mipmaps;
					for (let r = 0; r < k.length; r++) {
						let i = k[r];
						o.format === 1023 ? T ? D && n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r, 0, 0, i.width, i.height, g, _, i.data) : n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r, x, i.width, i.height, 0, g, _, i.data) : g === null ? W("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()") : T ? D && n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r, 0, 0, i.width, i.height, g, i.data) : n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r, x, i.width, i.height, 0, i.data);
					}
				}
			} else {
				if (k = o.mipmaps, T && E) {
					k.length > 0 && O++;
					let t = U(m[0]);
					n.texStorage2D(e.TEXTURE_CUBE_MAP, O, x, t.width, t.height);
				}
				for (let t = 0; t < 6; t++) if (p) {
					T ? D && n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, 0, 0, 0, m[t].width, m[t].height, g, _, m[t].data) : n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, 0, x, m[t].width, m[t].height, 0, g, _, m[t].data);
					for (let r = 0; r < k.length; r++) {
						let i = k[r].image[t].image;
						T ? D && n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r + 1, 0, 0, i.width, i.height, g, _, i.data) : n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r + 1, x, i.width, i.height, 0, g, _, i.data);
					}
				} else {
					T ? D && n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, 0, 0, 0, g, _, m[t]) : n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, 0, x, g, _, m[t]);
					for (let r = 0; r < k.length; r++) {
						let i = k[r];
						T ? D && n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r + 1, 0, 0, g, _, i.image[t]) : n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X + t, r + 1, x, g, _, i.image[t]);
					}
				}
			}
			y(o) && o.mipmapsAutoUpdate === !0 && b(e.TEXTURE_CUBE_MAP), u.__version = l.version, o.onUpdate && o.onUpdate(o);
		}
		t.__version = o.version;
	}
	function we(t, i, o, c, l, u) {
		let d = a.convert(o.format, o.colorSpace), f = a.convert(o.type), p = S(o.internalFormat, d, f, o.normalized, o.colorSpace), m = r.get(i), h = r.get(o);
		if (h.__renderTarget = i, !m.__hasExternalTextures) {
			let t = Math.max(1, i.width >> u), r = Math.max(1, i.height >> u);
			l === e.TEXTURE_3D || l === e.TEXTURE_2D_ARRAY ? n.texImage3D(l, u, p, t, r, i.depth, 0, d, f, null) : n.texImage2D(l, u, p, t, r, 0, d, f, null);
		}
		n.bindFramebuffer(e.FRAMEBUFFER, t), V(i) ? s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER, c, l, h.__webglTexture, 0, Me(i)) : (l === e.TEXTURE_2D || l >= e.TEXTURE_CUBE_MAP_POSITIVE_X && l <= e.TEXTURE_CUBE_MAP_NEGATIVE_Z) && e.framebufferTexture2D(e.FRAMEBUFFER, c, l, h.__webglTexture, u), n.bindFramebuffer(e.FRAMEBUFFER, null);
	}
	function Te(t, n, r) {
		if (e.bindRenderbuffer(e.RENDERBUFFER, t), n.depthBuffer) {
			let i = n.depthTexture, a = i && i.isDepthTexture ? i.type : null, o = C(n.stencilBuffer, a), c = n.stencilBuffer ? e.DEPTH_STENCIL_ATTACHMENT : e.DEPTH_ATTACHMENT;
			V(n) ? s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER, Me(n), o, n.width, n.height) : r ? e.renderbufferStorageMultisample(e.RENDERBUFFER, Me(n), o, n.width, n.height) : e.renderbufferStorage(e.RENDERBUFFER, o, n.width, n.height), e.framebufferRenderbuffer(e.FRAMEBUFFER, c, e.RENDERBUFFER, t);
		} else {
			let t = n.textures;
			for (let i = 0; i < t.length; i++) {
				let o = t[i], c = a.convert(o.format, o.colorSpace), l = a.convert(o.type), u = S(o.internalFormat, c, l, o.normalized, o.colorSpace);
				V(n) ? s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER, Me(n), u, n.width, n.height) : r ? e.renderbufferStorageMultisample(e.RENDERBUFFER, Me(n), u, n.width, n.height) : e.renderbufferStorage(e.RENDERBUFFER, u, n.width, n.height);
			}
		}
		e.bindRenderbuffer(e.RENDERBUFFER, null);
	}
	function Ee(t, i, a) {
		let o = i.isWebGLCubeRenderTarget === !0;
		if (n.bindFramebuffer(e.FRAMEBUFFER, t), !(i.depthTexture && i.depthTexture.isDepthTexture)) throw Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");
		let c = r.get(i.depthTexture);
		c.__renderTarget = i;
		let l = o ? i.depthTexture.image[0] : i.depthTexture.image;
		c.__webglTexture && l.width === i.width && l.height === i.height || (l.width = i.width, l.height = i.height, i.depthTexture.needsUpdate = !0), o ? pe(i.depthTexture, 0) : ue(i.depthTexture, 0);
		let u = c.__webglTexture, d = Me(i), f = o ? e.TEXTURE_CUBE_MAP_POSITIVE_X + a : e.TEXTURE_2D, p = i.depthTexture.format === 1027 ? e.DEPTH_STENCIL_ATTACHMENT : e.DEPTH_ATTACHMENT;
		if (i.depthTexture.format === 1026) V(i) ? s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER, p, f, u, 0, d) : e.framebufferTexture2D(e.FRAMEBUFFER, p, f, u, 0);
		else if (i.depthTexture.format === 1027) V(i) ? s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER, p, f, u, 0, d) : e.framebufferTexture2D(e.FRAMEBUFFER, p, f, u, 0);
		else throw Error("THREE.WebGLTextures: Unknown depthTexture format.");
	}
	function De(t) {
		let i = r.get(t), a = t.isWebGLCubeRenderTarget === !0;
		if (i.__boundDepthTexture !== t.depthTexture) {
			let e = t.depthTexture;
			if (i.__depthDisposeCallback && i.__depthDisposeCallback(), e) {
				let t = () => {
					delete i.__boundDepthTexture, delete i.__depthDisposeCallback, e.removeEventListener("dispose", t);
				};
				e.addEventListener("dispose", t), i.__depthDisposeCallback = t;
			}
			i.__boundDepthTexture = e;
		}
		if (t.depthTexture && !i.__autoAllocateDepthBuffer) {
			if (a) for (let e = 0; e < 6; e++) Ee(i.__webglFramebuffer[e], t, e);
			else t.texture.mipmaps.length > 0 ? Ee(i.__webglFramebuffer[0], t, 0) : Ee(i.__webglFramebuffer, t, 0);
		} else if (a) {
			i.__webglDepthbuffer = [];
			for (let r = 0; r < 6; r++) if (n.bindFramebuffer(e.FRAMEBUFFER, i.__webglFramebuffer[r]), i.__webglDepthbuffer[r] === void 0) i.__webglDepthbuffer[r] = e.createRenderbuffer(), Te(i.__webglDepthbuffer[r], t, !1);
			else {
				let n = t.stencilBuffer ? e.DEPTH_STENCIL_ATTACHMENT : e.DEPTH_ATTACHMENT, a = i.__webglDepthbuffer[r];
				e.bindRenderbuffer(e.RENDERBUFFER, a), e.framebufferRenderbuffer(e.FRAMEBUFFER, n, e.RENDERBUFFER, a);
			}
		} else if (t.texture.mipmaps.length > 0 ? n.bindFramebuffer(e.FRAMEBUFFER, i.__webglFramebuffer[0]) : n.bindFramebuffer(e.FRAMEBUFFER, i.__webglFramebuffer), i.__webglDepthbuffer === void 0) i.__webglDepthbuffer = e.createRenderbuffer(), Te(i.__webglDepthbuffer, t, !1);
		else {
			let n = t.stencilBuffer ? e.DEPTH_STENCIL_ATTACHMENT : e.DEPTH_ATTACHMENT, r = i.__webglDepthbuffer;
			e.bindRenderbuffer(e.RENDERBUFFER, r), e.framebufferRenderbuffer(e.FRAMEBUFFER, n, e.RENDERBUFFER, r);
		}
		n.bindFramebuffer(e.FRAMEBUFFER, null);
	}
	function Oe(t, n, i) {
		let a = r.get(t);
		n !== void 0 && we(a.__webglFramebuffer, t, t.texture, e.COLOR_ATTACHMENT0, e.TEXTURE_2D, 0), i !== void 0 && De(t);
	}
	function ke(t) {
		let i = t.texture, s = r.get(t), c = r.get(i);
		t.addEventListener("dispose", O), T(t);
		let l = t.textures, u = t.isWebGLCubeRenderTarget === !0, d = l.length > 1;
		if (d || (c.__webglTexture === void 0 && (c.__webglTexture = e.createTexture()), c.__version = i.version, o.memory.textures++), u) {
			s.__webglFramebuffer = [];
			for (let t = 0; t < 6; t++) if (i.mipmaps.length > 0) {
				s.__webglFramebuffer[t] = [];
				for (let n = 0; n < i.mipmaps.length; n++) s.__webglFramebuffer[t][n] = e.createFramebuffer();
			} else s.__webglFramebuffer[t] = e.createFramebuffer();
		} else {
			if (i.mipmaps.length > 0) {
				s.__webglFramebuffer = [];
				for (let t = 0; t < i.mipmaps.length; t++) s.__webglFramebuffer[t] = e.createFramebuffer();
			} else s.__webglFramebuffer = e.createFramebuffer();
			if (d) for (let t = 0, n = l.length; t < n; t++) {
				let n = r.get(l[t]);
				n.__webglTexture === void 0 && (n.__webglTexture = e.createTexture(), o.memory.textures++);
			}
			if (t.samples > 0 && V(t) === !1) {
				s.__webglMultisampledFramebuffer = e.createFramebuffer(), s.__webglColorRenderbuffer = [], n.bindFramebuffer(e.FRAMEBUFFER, s.__webglMultisampledFramebuffer);
				for (let n = 0; n < l.length; n++) {
					let r = l[n];
					s.__webglColorRenderbuffer[n] = e.createRenderbuffer(), e.bindRenderbuffer(e.RENDERBUFFER, s.__webglColorRenderbuffer[n]);
					let i = a.convert(r.format, r.colorSpace), o = a.convert(r.type), c = S(r.internalFormat, i, o, r.normalized, r.colorSpace, t.isXRRenderTarget === !0), u = Me(t);
					e.renderbufferStorageMultisample(e.RENDERBUFFER, u, c, t.width, t.height), e.framebufferRenderbuffer(e.FRAMEBUFFER, e.COLOR_ATTACHMENT0 + n, e.RENDERBUFFER, s.__webglColorRenderbuffer[n]);
				}
				e.bindRenderbuffer(e.RENDERBUFFER, null), t.depthBuffer && (s.__webglDepthRenderbuffer = e.createRenderbuffer(), Te(s.__webglDepthRenderbuffer, t, !0)), n.bindFramebuffer(e.FRAMEBUFFER, null);
			}
		}
		if (u) {
			n.bindTexture(e.TEXTURE_CUBE_MAP, c.__webglTexture), _e(e.TEXTURE_CUBE_MAP, i);
			for (let n = 0; n < 6; n++) if (i.mipmaps.length > 0) for (let r = 0; r < i.mipmaps.length; r++) we(s.__webglFramebuffer[n][r], t, i, e.COLOR_ATTACHMENT0, e.TEXTURE_CUBE_MAP_POSITIVE_X + n, r);
			else we(s.__webglFramebuffer[n], t, i, e.COLOR_ATTACHMENT0, e.TEXTURE_CUBE_MAP_POSITIVE_X + n, 0);
			y(i) ? b(e.TEXTURE_CUBE_MAP) : i.mipmaps.length > 0 && e.texParameteri(e.TEXTURE_CUBE_MAP, e.TEXTURE_MAX_LEVEL, i.mipmaps.length - 1), n.unbindTexture();
		} else if (d) {
			for (let i = 0, a = l.length; i < a; i++) {
				let a = l[i], o = r.get(a), c = e.TEXTURE_2D;
				(t.isWebGL3DRenderTarget || t.isWebGLArrayRenderTarget) && (c = t.isWebGL3DRenderTarget ? e.TEXTURE_3D : e.TEXTURE_2D_ARRAY), n.bindTexture(c, o.__webglTexture), _e(c, a), we(s.__webglFramebuffer, t, a, e.COLOR_ATTACHMENT0 + i, c, 0), y(a) && b(c);
			}
			n.unbindTexture();
		} else {
			let r = e.TEXTURE_2D;
			if ((t.isWebGL3DRenderTarget || t.isWebGLArrayRenderTarget) && (r = t.isWebGL3DRenderTarget ? e.TEXTURE_3D : e.TEXTURE_2D_ARRAY), n.bindTexture(r, c.__webglTexture), _e(r, i), i.mipmaps.length > 0) for (let n = 0; n < i.mipmaps.length; n++) we(s.__webglFramebuffer[n], t, i, e.COLOR_ATTACHMENT0, r, n);
			else we(s.__webglFramebuffer, t, i, e.COLOR_ATTACHMENT0, r, 0);
			y(i) ? b(r) : i.mipmaps.length > 0 && e.texParameteri(r, e.TEXTURE_MAX_LEVEL, i.mipmaps.length - 1), n.unbindTexture();
		}
		t.depthBuffer && De(t);
	}
	function B(e) {
		let t = e.textures;
		for (let i = 0, a = t.length; i < a; i++) {
			let a = t[i];
			if (y(a) && a.mipmapsAutoUpdate === !0) {
				let t = x(e), i = r.get(a).__webglTexture;
				n.bindTexture(t, i), b(t), n.unbindTexture();
			}
		}
	}
	let Ae = [];
	function je(t) {
		if (t.samples > 0) {
			if (V(t) === !1) {
				let i = t.textures, a = t.width, o = t.height, s = e.COLOR_BUFFER_BIT, l = t.stencilBuffer ? e.DEPTH_STENCIL_ATTACHMENT : e.DEPTH_ATTACHMENT, u = r.get(t), d = i.length > 1;
				if (d) for (let t = 0; t < i.length; t++) n.bindFramebuffer(e.FRAMEBUFFER, u.__webglMultisampledFramebuffer), e.framebufferRenderbuffer(e.FRAMEBUFFER, e.COLOR_ATTACHMENT0 + t, e.RENDERBUFFER, null), n.bindFramebuffer(e.FRAMEBUFFER, u.__webglFramebuffer), e.framebufferTexture2D(e.DRAW_FRAMEBUFFER, e.COLOR_ATTACHMENT0 + t, e.TEXTURE_2D, null, 0);
				n.bindFramebuffer(e.READ_FRAMEBUFFER, u.__webglMultisampledFramebuffer), t.texture.mipmaps.length > 0 ? n.bindFramebuffer(e.DRAW_FRAMEBUFFER, u.__webglFramebuffer[0]) : n.bindFramebuffer(e.DRAW_FRAMEBUFFER, u.__webglFramebuffer);
				for (let n = 0; n < i.length; n++) {
					if (t.resolveDepthBuffer && (t.depthBuffer && (s |= e.DEPTH_BUFFER_BIT), t.stencilBuffer && t.resolveStencilBuffer && (s |= e.STENCIL_BUFFER_BIT)), d) {
						e.framebufferRenderbuffer(e.READ_FRAMEBUFFER, e.COLOR_ATTACHMENT0, e.RENDERBUFFER, u.__webglColorRenderbuffer[n]);
						let t = r.get(i[n]).__webglTexture;
						e.framebufferTexture2D(e.DRAW_FRAMEBUFFER, e.COLOR_ATTACHMENT0, e.TEXTURE_2D, t, 0);
					}
					e.blitFramebuffer(0, 0, a, o, 0, 0, a, o, s, e.NEAREST), c === !0 && (Ae.length = 0, Ae.push(e.COLOR_ATTACHMENT0 + n), t.depthBuffer && t.storeMultisampledDepthBuffer === !1 && Ae.push(l), e.invalidateFramebuffer(e.READ_FRAMEBUFFER, Ae));
				}
				if (n.bindFramebuffer(e.READ_FRAMEBUFFER, null), n.bindFramebuffer(e.DRAW_FRAMEBUFFER, null), d) for (let t = 0; t < i.length; t++) {
					n.bindFramebuffer(e.FRAMEBUFFER, u.__webglMultisampledFramebuffer), e.framebufferRenderbuffer(e.FRAMEBUFFER, e.COLOR_ATTACHMENT0 + t, e.RENDERBUFFER, u.__webglColorRenderbuffer[t]);
					let a = r.get(i[t]).__webglTexture;
					n.bindFramebuffer(e.FRAMEBUFFER, u.__webglFramebuffer), e.framebufferTexture2D(e.DRAW_FRAMEBUFFER, e.COLOR_ATTACHMENT0 + t, e.TEXTURE_2D, a, 0);
				}
				n.bindFramebuffer(e.DRAW_FRAMEBUFFER, u.__webglMultisampledFramebuffer);
			} else if (t.depthBuffer && t.storeMultisampledDepthBuffer === !1 && c) {
				let n = t.stencilBuffer ? e.DEPTH_STENCIL_ATTACHMENT : e.DEPTH_ATTACHMENT;
				e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER, [n]);
			}
		}
	}
	function Me(e) {
		return Math.min(i.maxSamples, e.samples);
	}
	function V(e) {
		let n = r.get(e);
		return e.samples > 0 && t.has("WEBGL_multisampled_render_to_texture") === !0 && n.__useRenderToTexture !== !1;
	}
	function Ne(e) {
		let t = o.render.frame;
		u.get(e) !== t && (u.set(e, t), e.update());
	}
	function H(e, t) {
		let n = e.colorSpace, r = e.format, i = e.type;
		return e.isCompressedTexture === !0 || e.isVideoTexture === !0 || n !== "srgb-linear" && n !== "" && (hn.getTransfer(n) === "srgb" ? (r !== 1023 || i !== 1009) && W("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.") : G("WebGLTextures: Unsupported texture color space:", n)), t;
	}
	function U(e) {
		return typeof HTMLImageElement < "u" && e instanceof HTMLImageElement ? (l.width = e.naturalWidth || e.width, l.height = e.naturalHeight || e.height) : typeof VideoFrame < "u" && e instanceof VideoFrame ? (l.width = e.displayWidth, l.height = e.displayHeight) : (l.width = e.width, l.height = e.height), l;
	}
	this.allocateTextureUnit = ce, this.resetTextureUnits = I, this.getTextureUnits = oe, this.setTextureUnits = se, this.setTexture2D = ue, this.setTexture2DArray = de, this.setTexture3D = fe, this.setTextureCube = pe, this.rebindTextures = Oe, this.setupRenderTarget = ke, this.updateRenderTargetMipmap = B, this.updateMultisampleRenderTarget = je, this.setupDepthRenderbuffer = De, this.setupFrameBufferTexture = we, this.useMultisampledRTT = V, this.dispose = j;
}
function Qc(e, t) {
	function n(n, r = "") {
		let i, a = hn.getTransfer(r);
		if (n === 1009) return e.UNSIGNED_BYTE;
		if (n === 1017) return e.UNSIGNED_SHORT_4_4_4_4;
		if (n === 1018) return e.UNSIGNED_SHORT_5_5_5_1;
		if (n === 35902) return e.UNSIGNED_INT_5_9_9_9_REV;
		if (n === 35899) return e.UNSIGNED_INT_10F_11F_11F_REV;
		if (n === 1010) return e.BYTE;
		if (n === 1011) return e.SHORT;
		if (n === 1012) return e.UNSIGNED_SHORT;
		if (n === 1013) return e.INT;
		if (n === 1014) return e.UNSIGNED_INT;
		if (n === 1015) return e.FLOAT;
		if (n === 1016) return e.HALF_FLOAT;
		if (n === 1021) return e.ALPHA;
		if (n === 1022) return e.RGB;
		if (n === 1023) return e.RGBA;
		if (n === 1026) return e.DEPTH_COMPONENT;
		if (n === 1027) return e.DEPTH_STENCIL;
		if (n === 1028) return e.RED;
		if (n === 1029) return e.RED_INTEGER;
		if (n === 1030) return e.RG;
		if (n === 1031) return e.RG_INTEGER;
		if (n === 1033) return e.RGBA_INTEGER;
		if (n === 33776 || n === 33777 || n === 33778 || n === 33779) {
			if (a === "srgb") {
				if (i = t.get("WEBGL_compressed_texture_s3tc_srgb"), i !== null) {
					if (n === 33776) return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;
					if (n === 33777) return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;
					if (n === 33778) return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;
					if (n === 33779) return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
				} else return null;
			} else if (i = t.get("WEBGL_compressed_texture_s3tc"), i !== null) {
				if (n === 33776) return i.COMPRESSED_RGB_S3TC_DXT1_EXT;
				if (n === 33777) return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;
				if (n === 33778) return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;
				if (n === 33779) return i.COMPRESSED_RGBA_S3TC_DXT5_EXT;
			} else return null;
		}
		if (n === 35840 || n === 35841 || n === 35842 || n === 35843) {
			if (i = t.get("WEBGL_compressed_texture_pvrtc"), i !== null) {
				if (n === 35840) return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;
				if (n === 35841) return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;
				if (n === 35842) return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;
				if (n === 35843) return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG;
			} else return null;
		}
		if (n === 36196 || n === 37492 || n === 37496 || n === 37488 || n === 37489 || n === 37490 || n === 37491) {
			if (i = t.get("WEBGL_compressed_texture_etc"), i !== null) {
				if (n === 36196 || n === 37492) return a === "srgb" ? i.COMPRESSED_SRGB8_ETC2 : i.COMPRESSED_RGB8_ETC2;
				if (n === 37496) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC : i.COMPRESSED_RGBA8_ETC2_EAC;
				if (n === 37488) return i.COMPRESSED_R11_EAC;
				if (n === 37489) return i.COMPRESSED_SIGNED_R11_EAC;
				if (n === 37490) return i.COMPRESSED_RG11_EAC;
				if (n === 37491) return i.COMPRESSED_SIGNED_RG11_EAC;
			} else return null;
		}
		if (n === 37808 || n === 37809 || n === 37810 || n === 37811 || n === 37812 || n === 37813 || n === 37814 || n === 37815 || n === 37816 || n === 37817 || n === 37818 || n === 37819 || n === 37820 || n === 37821) {
			if (i = t.get("WEBGL_compressed_texture_astc"), i !== null) {
				if (n === 37808) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : i.COMPRESSED_RGBA_ASTC_4x4_KHR;
				if (n === 37809) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR : i.COMPRESSED_RGBA_ASTC_5x4_KHR;
				if (n === 37810) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR : i.COMPRESSED_RGBA_ASTC_5x5_KHR;
				if (n === 37811) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR : i.COMPRESSED_RGBA_ASTC_6x5_KHR;
				if (n === 37812) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR : i.COMPRESSED_RGBA_ASTC_6x6_KHR;
				if (n === 37813) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR : i.COMPRESSED_RGBA_ASTC_8x5_KHR;
				if (n === 37814) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR : i.COMPRESSED_RGBA_ASTC_8x6_KHR;
				if (n === 37815) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR : i.COMPRESSED_RGBA_ASTC_8x8_KHR;
				if (n === 37816) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR : i.COMPRESSED_RGBA_ASTC_10x5_KHR;
				if (n === 37817) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR : i.COMPRESSED_RGBA_ASTC_10x6_KHR;
				if (n === 37818) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR : i.COMPRESSED_RGBA_ASTC_10x8_KHR;
				if (n === 37819) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR : i.COMPRESSED_RGBA_ASTC_10x10_KHR;
				if (n === 37820) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR : i.COMPRESSED_RGBA_ASTC_12x10_KHR;
				if (n === 37821) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR : i.COMPRESSED_RGBA_ASTC_12x12_KHR;
			} else return null;
		}
		if (n === 36492 || n === 36494 || n === 36495) {
			if (i = t.get("EXT_texture_compression_bptc"), i !== null) {
				if (n === 36492) return a === "srgb" ? i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : i.COMPRESSED_RGBA_BPTC_UNORM_EXT;
				if (n === 36494) return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;
				if (n === 36495) return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT;
			} else return null;
		}
		if (n === 36283 || n === 36284 || n === 36285 || n === 36286) {
			if (i = t.get("EXT_texture_compression_rgtc"), i !== null) {
				if (n === 36283) return i.COMPRESSED_RED_RGTC1_EXT;
				if (n === 36284) return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;
				if (n === 36285) return i.COMPRESSED_RED_GREEN_RGTC2_EXT;
				if (n === 36286) return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT;
			} else return null;
		}
		return n === 1020 ? e.UNSIGNED_INT_24_8 : e[n] === void 0 ? null : e[n];
	}
	return { convert: n };
}
var $c = "\nvoid main() {\n\n	gl_Position = vec4( position, 1.0 );\n\n}", el = "\nuniform sampler2DArray depthColor;\nuniform float depthWidth;\nuniform float depthHeight;\n\nvoid main() {\n\n	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );\n\n	if ( coord.x >= 1.0 ) {\n\n		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;\n\n	} else {\n\n		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;\n\n	}\n\n}", tl = class {
	constructor() {
		this.texture = null, this.mesh = null, this.depthNear = 0, this.depthFar = 0;
	}
	init(e, t) {
		if (this.texture === null) {
			let n = new Gi(e.texture);
			(e.depthNear !== t.depthNear || e.depthFar !== t.depthFar) && (this.depthNear = e.depthNear, this.depthFar = e.depthFar), this.texture = n;
		}
	}
	getMesh(e) {
		if (this.texture !== null && this.mesh === null) {
			let t = e.cameras[0].viewport, n = new na({
				vertexShader: $c,
				fragmentShader: el,
				uniforms: {
					depthColor: { value: this.texture },
					depthWidth: { value: t.z },
					depthHeight: { value: t.w }
				}
			});
			this.mesh = new Mi(new qi(20, 20), n);
		}
		return this.mesh;
	}
	reset() {
		this.texture = null, this.mesh = null;
	}
	getDepthTexture() {
		return this.texture;
	}
}, nl = class extends Nt {
	constructor(e, t) {
		super();
		let n = this, r = null, i = 1, a = null, o = "local-floor", s = 1, c = null, l = null, u = null, d = null, f = null, p = null, m = typeof XRWebGLBinding < "u", h = new tl(), g = {}, _ = t.getContextAttributes(), v = null, y = null, b = [], x = [], S = new q(), C = null, w = null, T = new Na();
		T.viewport = new En();
		let E = new Na();
		E.viewport = new En();
		let D = [T, E], O = new Ra(), k = null, A = null;
		this.cameraAutoUpdate = !0, this.enabled = !1, this.isPresenting = !1, this.getController = function(e) {
			let t = b[e];
			return t === void 0 && (t = new sr(), b[e] = t), t.getTargetRaySpace();
		}, this.getControllerGrip = function(e) {
			let t = b[e];
			return t === void 0 && (t = new sr(), b[e] = t), t.getGripSpace();
		}, this.getHand = function(e) {
			let t = b[e];
			return t === void 0 && (t = new sr(), b[e] = t), t.getHandSpace();
		};
		function j(e) {
			let t = x.indexOf(e.inputSource);
			if (t === -1) return;
			let n = b[t];
			n !== void 0 && (n.update(e.inputSource, e.frame, c || a), n.dispatchEvent({
				type: e.type,
				data: e.inputSource
			}));
		}
		function M() {
			r.removeEventListener("select", j), r.removeEventListener("selectstart", j), r.removeEventListener("selectend", j), r.removeEventListener("squeeze", j), r.removeEventListener("squeezestart", j), r.removeEventListener("squeezeend", j), r.removeEventListener("end", M), r.removeEventListener("inputsourceschange", N);
			for (let e = 0; e < b.length; e++) {
				let t = x[e];
				t !== null && (x[e] = null, b[e].disconnect(t));
			}
			k = null, A = null, h.reset();
			for (let e in g) delete g[e];
			if (e.setRenderTarget(v), f = null, d = null, u = null, r = null, y = null, ee.stop(), n.isPresenting = !1, e.setPixelRatio(C), e.setSize(S.width, S.height, !1), w !== null) {
				let e = w.camera;
				e.fov = w.fov, e.zoom = w.zoom, e.updateProjectionMatrix(), w = null;
			}
			n.dispatchEvent({ type: "sessionend" });
		}
		this.setFramebufferScaleFactor = function(e) {
			i = e, n.isPresenting === !0 && W("WebXRManager: Cannot change framebuffer scale while presenting.");
		}, this.setReferenceSpaceType = function(e) {
			o = e, n.isPresenting === !0 && W("WebXRManager: Cannot change reference space type while presenting.");
		}, this.getReferenceSpace = function() {
			return c || a;
		}, this.setReferenceSpace = function(e) {
			c = e;
		}, this.getBaseLayer = function() {
			return d === null ? f : d;
		}, this.getBinding = function() {
			return u === null && m && (u = new XRWebGLBinding(r, t)), u;
		}, this.getFrame = function() {
			return p;
		}, this.getSession = function() {
			return r;
		}, this.setSession = async function(l) {
			if (r = l, r !== null) {
				if (v = e.getRenderTarget(), r.addEventListener("select", j), r.addEventListener("selectstart", j), r.addEventListener("selectend", j), r.addEventListener("squeeze", j), r.addEventListener("squeezestart", j), r.addEventListener("squeezeend", j), r.addEventListener("end", M), r.addEventListener("inputsourceschange", N), _.xrCompatible !== !0 && await t.makeXRCompatible(), C = e.getPixelRatio(), e.getSize(S), m && "createProjectionLayer" in XRWebGLBinding.prototype) {
					let n = null, a = null, o = null;
					_.depth && (o = _.stencil ? t.DEPTH24_STENCIL8 : t.DEPTH_COMPONENT24, n = _.stencil ? Ce : Se, a = _.stencil ? ge : de);
					let s = {
						colorFormat: t.RGBA8,
						depthFormat: o,
						scaleFactor: i
					};
					u = this.getBinding(), d = u.createProjectionLayer(s), r.updateRenderState({ layers: [d] }), e.setPixelRatio(1), e.setSize(d.textureWidth, d.textureHeight, !1), y = new On(d.textureWidth, d.textureHeight, {
						format: xe,
						type: oe,
						depthTexture: new Ui(d.textureWidth, d.textureHeight, a, void 0, void 0, void 0, void 0, void 0, void 0, n),
						stencilBuffer: _.stencil,
						colorSpace: e.outputColorSpace,
						samples: _.antialias ? 4 : 0,
						resolveDepthBuffer: d.ignoreDepthValues === !1,
						resolveStencilBuffer: d.ignoreDepthValues === !1,
						storeMultisampledDepthBuffer: d.ignoreDepthValues === !1,
						storeMultisampledStencilBuffer: d.ignoreDepthValues === !1
					});
				} else {
					let n = {
						antialias: _.antialias,
						alpha: !0,
						depth: _.depth,
						stencil: _.stencil,
						framebufferScaleFactor: i
					};
					f = new XRWebGLLayer(r, t, n), r.updateRenderState({ baseLayer: f }), e.setPixelRatio(1), e.setSize(f.framebufferWidth, f.framebufferHeight, !1), y = new On(f.framebufferWidth, f.framebufferHeight, {
						format: xe,
						type: oe,
						colorSpace: e.outputColorSpace,
						stencilBuffer: _.stencil,
						resolveDepthBuffer: f.ignoreDepthValues === !1,
						resolveStencilBuffer: f.ignoreDepthValues === !1,
						storeMultisampledDepthBuffer: f.ignoreDepthValues === !1,
						storeMultisampledStencilBuffer: f.ignoreDepthValues === !1
					});
				}
				y.isXRRenderTarget = !0, this.setFoveation(s), c = null, a = await r.requestReferenceSpace(o), ee.setContext(r), ee.start(), n.isPresenting = !0, n.dispatchEvent({ type: "sessionstart" });
			}
		}, this.getEnvironmentBlendMode = function() {
			if (r !== null) return r.environmentBlendMode;
		}, this.getDepthTexture = function() {
			return h.getDepthTexture();
		};
		function N(e) {
			for (let t = 0; t < e.removed.length; t++) {
				let n = e.removed[t], r = x.indexOf(n);
				r >= 0 && (x[r] = null, b[r].disconnect(n));
			}
			for (let t = 0; t < e.added.length; t++) {
				let n = e.added[t], r = x.indexOf(n);
				if (r === -1) {
					for (let e = 0; e < b.length; e++) if (e >= x.length) {
						x.push(n), r = e;
						break;
					} else if (x[e] === null) {
						x[e] = n, r = e;
						break;
					}
					if (r === -1) break;
				}
				let i = b[r];
				i && i.connect(n);
			}
		}
		function P(e, t) {
			t === null ? e.matrixWorld.copy(e.matrix) : e.matrixWorld.multiplyMatrices(t.matrixWorld, e.matrix), e.matrixWorldInverse.copy(e.matrixWorld).invert();
		}
		this.updateCamera = function(e) {
			if (r === null) return;
			let t = e.near, n = e.far;
			h.texture !== null && (h.depthNear > 0 && (t = h.depthNear), h.depthFar > 0 && (n = h.depthFar)), O.near = E.near = T.near = t, O.far = E.far = T.far = n, (k !== O.near || A !== O.far) && (r.updateRenderState({
				depthNear: O.near,
				depthFar: O.far
			}), k = O.near, A = O.far), O.layers.mask = e.layers.mask | 6, T.layers.mask = O.layers.mask & -5, E.layers.mask = O.layers.mask & -3;
			let i = e.parent, a = O.cameras;
			P(O, i);
			for (let e = 0; e < a.length; e++) P(a[e], i);
			O.projectionMatrix.copy(T.projectionMatrix), O.projectionMatrixInverse.copy(T.projectionMatrixInverse), w === null && e.isPerspectiveCamera && (w = {
				camera: e,
				fov: e.fov,
				zoom: e.zoom
			}), F(e, O, i);
		};
		function F(e, t, n) {
			n === null ? e.matrix.copy(t.matrixWorld) : (e.matrix.copy(n.matrixWorld), e.matrix.invert(), e.matrix.multiply(t.matrixWorld)), e.matrix.decompose(e.position, e.quaternion, e.scale), e.updateMatrixWorld(!0), e.projectionMatrix.copy(t.projectionMatrix), e.projectionMatrixInverse.copy(t.projectionMatrixInverse), e.isPerspectiveCamera && (e.fov = Lt * 2 * Math.atan(1 / e.projectionMatrix.elements[5]), e.zoom = 1);
		}
		this.getCamera = function() {
			return O;
		}, this.getFoveation = function() {
			if (d !== null || f !== null) return s;
		}, this.setFoveation = function(e) {
			s = e, d !== null && (d.fixedFoveation = e), f !== null && f.fixedFoveation !== void 0 && (f.fixedFoveation = e);
		}, this.hasDepthSensing = function() {
			return h.texture !== null;
		}, this.getDepthSensingMesh = function() {
			return h.getMesh(O);
		}, this.getCameraTexture = function(e) {
			return g[e];
		};
		let I = null;
		function L(t, i) {
			if (l = i.getViewerPose(c || a), p = i, l !== null) {
				let t = l.views;
				f !== null && (e.setRenderTargetFramebuffer(y, f.framebuffer), e.setRenderTarget(y));
				let i = !1;
				t.length !== O.cameras.length && (O.cameras.length = 0, i = !0);
				for (let n = 0; n < t.length; n++) {
					let r = t[n], a = null;
					if (f !== null) a = f.getViewport(r);
					else {
						let t = u.getViewSubImage(d, r);
						a = t.viewport, n === 0 && (e.setRenderTargetTextures(y, t.colorTexture, t.depthStencilTexture), e.setRenderTarget(y));
					}
					let o = D[n];
					o === void 0 && (o = new Na(), o.layers.enable(n), o.viewport = new En(), D[n] = o), o.matrix.fromArray(r.transform.matrix), o.matrix.decompose(o.position, o.quaternion, o.scale), o.projectionMatrix.fromArray(r.projectionMatrix), o.projectionMatrixInverse.copy(o.projectionMatrix).invert(), o.viewport.set(a.x, a.y, a.width, a.height), n === 0 && (O.matrix.copy(o.matrix), O.matrix.decompose(O.position, O.quaternion, O.scale)), i === !0 && O.cameras.push(o);
				}
				let a = r.enabledFeatures;
				if (a && a.includes("depth-sensing") && r.depthUsage == "gpu-optimized" && m) {
					u = n.getBinding();
					let e = u.getDepthInformation(t[0]);
					e && e.isValid && e.texture && h.init(e, r.renderState);
				}
				if (a && a.includes("camera-access") && m) {
					e.state.unbindTexture(), u = n.getBinding();
					for (let e = 0; e < t.length; e++) {
						let n = t[e].camera;
						if (n) {
							let e = g[n];
							e || (e = new Gi(), g[n] = e);
							let t = u.getCameraImage(n);
							e.sourceTexture = t;
						}
					}
				}
			}
			for (let e = 0; e < b.length; e++) {
				let t = x[e], n = b[e];
				t !== null && n !== void 0 && n.update(t, i, c || a);
			}
			I && I(t, i), i.detectedPlanes && n.dispatchEvent({
				type: "planesdetected",
				data: i
			}), p = null;
		}
		let ee = new eo();
		ee.setAnimationLoop(L), this.setAnimationLoop = function(e) {
			I = e;
		}, this.dispose = function() {};
	}
}, rl = /*@__PURE__*/ new jn(), il = /*@__PURE__*/ new Y();
il.set(-1, 0, 0, 0, 1, 0, 0, 0, 1);
function al(e, t) {
	function n(e, t) {
		e.matrixAutoUpdate === !0 && e.updateMatrix(), t.value.copy(e.matrix);
	}
	function r(t, n) {
		n.color.getRGB(t.fogColor.value, Qi(e)), n.isFog ? (t.fogNear.value = n.near, t.fogFar.value = n.far) : n.isFogExp2 && (t.fogDensity.value = n.density);
	}
	function i(e, t, n, r, i) {
		t.isNodeMaterial ? t.uniformsNeedUpdate = !1 : t.isMeshBasicMaterial ? a(e, t) : t.isMeshLambertMaterial ? (a(e, t), t.envMap && (e.envMapIntensity.value = t.envMapIntensity)) : t.isMeshToonMaterial ? (a(e, t), d(e, t)) : t.isMeshPhongMaterial ? (a(e, t), u(e, t), t.envMap && (e.envMapIntensity.value = t.envMapIntensity)) : t.isMeshStandardMaterial ? (a(e, t), f(e, t), t.isMeshPhysicalMaterial && p(e, t, i)) : t.isMeshMatcapMaterial ? (a(e, t), m(e, t)) : t.isMeshDepthMaterial ? a(e, t) : t.isMeshDistanceMaterial ? (a(e, t), h(e, t)) : t.isMeshNormalMaterial ? a(e, t) : t.isLineBasicMaterial ? (o(e, t), t.isLineDashedMaterial && s(e, t)) : t.isPointsMaterial ? c(e, t, n, r) : t.isSpriteMaterial ? l(e, t) : t.isShadowMaterial ? (e.color.value.copy(t.color), e.opacity.value = t.opacity) : t.isShaderMaterial && (t.uniformsNeedUpdate = !1);
	}
	function a(e, r) {
		e.opacity.value = r.opacity, r.color && e.diffuse.value.copy(r.color), r.emissive && e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity), r.map && (e.map.value = r.map, n(r.map, e.mapTransform)), r.alphaMap && (e.alphaMap.value = r.alphaMap, n(r.alphaMap, e.alphaMapTransform)), r.bumpMap && (e.bumpMap.value = r.bumpMap, n(r.bumpMap, e.bumpMapTransform), e.bumpScale.value = r.bumpScale, r.side === 1 && (e.bumpScale.value *= -1)), r.normalMap && (e.normalMap.value = r.normalMap, n(r.normalMap, e.normalMapTransform), e.normalScale.value.copy(r.normalScale), r.side === 1 && e.normalScale.value.negate()), r.displacementMap && (e.displacementMap.value = r.displacementMap, n(r.displacementMap, e.displacementMapTransform), e.displacementScale.value = r.displacementScale, e.displacementBias.value = r.displacementBias), r.emissiveMap && (e.emissiveMap.value = r.emissiveMap, n(r.emissiveMap, e.emissiveMapTransform)), r.specularMap && (e.specularMap.value = r.specularMap, n(r.specularMap, e.specularMapTransform)), r.alphaTest > 0 && (e.alphaTest.value = r.alphaTest);
		let i = t.get(r), a = i.envMap, o = i.envMapRotation;
		a && (e.envMap.value = a, e.envMapRotation.value.setFromMatrix4(rl.makeRotationFromEuler(o)).transpose(), a.isCubeTexture && a.isRenderTargetTexture === !1 && e.envMapRotation.value.premultiply(il), e.reflectivity.value = r.reflectivity, e.ior.value = r.ior, e.refractionRatio.value = r.refractionRatio), r.lightMap && (e.lightMap.value = r.lightMap, e.lightMapIntensity.value = r.lightMapIntensity, n(r.lightMap, e.lightMapTransform)), r.aoMap && (e.aoMap.value = r.aoMap, e.aoMapIntensity.value = r.aoMapIntensity, n(r.aoMap, e.aoMapTransform));
	}
	function o(e, t) {
		e.diffuse.value.copy(t.color), e.opacity.value = t.opacity, t.map && (e.map.value = t.map, n(t.map, e.mapTransform));
	}
	function s(e, t) {
		e.dashSize.value = t.dashSize, e.totalSize.value = t.dashSize + t.gapSize, e.scale.value = t.scale;
	}
	function c(e, t, r, i) {
		e.diffuse.value.copy(t.color), e.opacity.value = t.opacity, e.size.value = t.size * r, e.scale.value = i * .5, t.map && (e.map.value = t.map, n(t.map, e.uvTransform)), t.alphaMap && (e.alphaMap.value = t.alphaMap, n(t.alphaMap, e.alphaMapTransform)), t.alphaTest > 0 && (e.alphaTest.value = t.alphaTest);
	}
	function l(e, t) {
		e.diffuse.value.copy(t.color), e.opacity.value = t.opacity, e.rotation.value = t.rotation, t.map && (e.map.value = t.map, n(t.map, e.mapTransform)), t.alphaMap && (e.alphaMap.value = t.alphaMap, n(t.alphaMap, e.alphaMapTransform)), t.alphaTest > 0 && (e.alphaTest.value = t.alphaTest);
	}
	function u(e, t) {
		e.specular.value.copy(t.specular), e.shininess.value = Math.max(t.shininess, 1e-4);
	}
	function d(e, t) {
		t.gradientMap && (e.gradientMap.value = t.gradientMap);
	}
	function f(e, t) {
		e.metalness.value = t.metalness, t.metalnessMap && (e.metalnessMap.value = t.metalnessMap, n(t.metalnessMap, e.metalnessMapTransform)), e.roughness.value = t.roughness, t.roughnessMap && (e.roughnessMap.value = t.roughnessMap, n(t.roughnessMap, e.roughnessMapTransform)), t.envMap && (e.envMapIntensity.value = t.envMapIntensity);
	}
	function p(e, t, r) {
		e.ior.value = t.ior, t.diffuseRoughness > 0 && (e.diffuseRoughness.value = t.diffuseRoughness, t.diffuseRoughnessMap && (e.diffuseRoughnessMap.value = t.diffuseRoughnessMap, n(t.diffuseRoughnessMap, e.diffuseRoughnessMapTransform))), t.sheen > 0 && (e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen), e.sheenRoughness.value = t.sheenRoughness, t.sheenColorMap && (e.sheenColorMap.value = t.sheenColorMap, n(t.sheenColorMap, e.sheenColorMapTransform)), t.sheenRoughnessMap && (e.sheenRoughnessMap.value = t.sheenRoughnessMap, n(t.sheenRoughnessMap, e.sheenRoughnessMapTransform))), t.clearcoat > 0 && (e.clearcoat.value = t.clearcoat, e.clearcoatRoughness.value = t.clearcoatRoughness, t.clearcoatMap && (e.clearcoatMap.value = t.clearcoatMap, n(t.clearcoatMap, e.clearcoatMapTransform)), t.clearcoatRoughnessMap && (e.clearcoatRoughnessMap.value = t.clearcoatRoughnessMap, n(t.clearcoatRoughnessMap, e.clearcoatRoughnessMapTransform)), t.clearcoatNormalMap && (e.clearcoatNormalMap.value = t.clearcoatNormalMap, n(t.clearcoatNormalMap, e.clearcoatNormalMapTransform), e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale), t.side === 1 && e.clearcoatNormalScale.value.negate())), t.dispersion > 0 && (e.dispersion.value = t.dispersion), t.retroreflectivity > 0 && (e.retroreflectivity.value = t.retroreflectivity), t.iridescence > 0 && (e.iridescence.value = t.iridescence, e.iridescenceIOR.value = t.iridescenceIOR, e.iridescenceThicknessMinimum.value = t.iridescenceThicknessMinimum, e.iridescenceThicknessMaximum.value = t.iridescenceThicknessMaximum, t.iridescenceMap && (e.iridescenceMap.value = t.iridescenceMap, n(t.iridescenceMap, e.iridescenceMapTransform)), t.iridescenceThicknessMap && (e.iridescenceThicknessMap.value = t.iridescenceThicknessMap, n(t.iridescenceThicknessMap, e.iridescenceThicknessMapTransform))), t.transmission > 0 && (e.transmission.value = t.transmission, e.transmissionSamplerMap.value = r.texture, e.transmissionSamplerSize.value.set(r.width, r.height), t.transmissionMap && (e.transmissionMap.value = t.transmissionMap, n(t.transmissionMap, e.transmissionMapTransform)), e.thickness.value = t.thickness, t.thicknessMap && (e.thicknessMap.value = t.thicknessMap, n(t.thicknessMap, e.thicknessMapTransform)), e.attenuationDistance.value = t.attenuationDistance, e.attenuationColor.value.copy(t.attenuationColor)), t.anisotropy > 0 && (e.anisotropyVector.value.set(t.anisotropy * Math.cos(t.anisotropyRotation), t.anisotropy * Math.sin(t.anisotropyRotation)), t.anisotropyMap && (e.anisotropyMap.value = t.anisotropyMap, n(t.anisotropyMap, e.anisotropyMapTransform))), e.specularIntensity.value = t.specularIntensity, e.specularColor.value.copy(t.specularColor), t.specularColorMap && (e.specularColorMap.value = t.specularColorMap, n(t.specularColorMap, e.specularColorMapTransform)), t.specularIntensityMap && (e.specularIntensityMap.value = t.specularIntensityMap, n(t.specularIntensityMap, e.specularIntensityMapTransform));
	}
	function m(e, t) {
		t.matcap && (e.matcap.value = t.matcap);
	}
	function h(e, n) {
		let r = t.get(n).light;
		e.referencePosition.value.setFromMatrixPosition(r.matrixWorld), e.nearDistance.value = r.shadow.camera.near, e.farDistance.value = r.shadow.camera.far;
	}
	return {
		refreshFogUniforms: r,
		refreshMaterialUniforms: i
	};
}
function ol(e, t, n, r) {
	let i = {}, a = {};
	function o(e, t) {
		let n = t.program;
		r.uniformBlockBinding(e, n, i[e.id]);
	}
	function s(e, n) {
		let o = i[e.id];
		o === void 0 && (m(e), o = c(e), i[e.id] = o, e.addEventListener("dispose", g));
		let s = n.program;
		r.updateUBOMapping(e, s);
		let u = t.render.frame;
		a[e.id] !== u && (l(e), a[e.id] = u);
	}
	function c(t) {
		let n = e.createBuffer(), r = t.__size, i = t.usage;
		return e.bindBuffer(e.UNIFORM_BUFFER, n), e.bufferData(e.UNIFORM_BUFFER, r, i), e.bindBuffer(e.UNIFORM_BUFFER, null), n;
	}
	function l(t) {
		let n = i[t.id], r = t.uniforms, a = t.__cache;
		e.bindBuffer(e.UNIFORM_BUFFER, n);
		for (let e = 0, t = r.length; e < t; e++) {
			let t = r[e];
			if (Array.isArray(t)) for (let n = 0, r = t.length; n < r; n++) u(t[n], e, n, a);
			else u(t, e, 0, a);
		}
		e.bindBuffer(e.UNIFORM_BUFFER, null);
	}
	function u(t, n, r, i) {
		if (f(t, n, r, i) === !0) {
			let n = t.__offset, r = t.value;
			if (Array.isArray(r)) {
				let e = 0;
				for (let n = 0; n < r.length; n++) {
					let i = r[n], a = h(i, !0);
					d(i, t.__data, e), e += a.storage / Float32Array.BYTES_PER_ELEMENT;
				}
			} else d(r, t.__data, 0);
			e.bufferSubData(e.UNIFORM_BUFFER, n, t.__data);
		}
	}
	function d(e, t, n) {
		typeof e == "number" || typeof e == "boolean" ? t[n] = e : e.isMatrix3 ? (t[n] = e.elements[0], t[n + 1] = e.elements[1], t[n + 2] = e.elements[2], t[n + 3] = 0, t[n + 4] = e.elements[3], t[n + 5] = e.elements[4], t[n + 6] = e.elements[5], t[n + 7] = 0, t[n + 8] = e.elements[6], t[n + 9] = e.elements[7], t[n + 10] = e.elements[8], t[n + 11] = 0) : ArrayBuffer.isView(e) ? t.set(e.subarray(0, t.length - n), n) : e.toArray(t, n);
	}
	function f(e, t, n, r) {
		let i = e.value, a = t + "_" + n;
		if (Array.isArray(i)) {
			r[a] === void 0 && (r[a] = []);
			let e = r[a], t = !1;
			for (let n = 0; n < i.length; n++) p(i[n], e, n) === !0 && (t = !0);
			return t;
		}
		return p(i, r, a);
	}
	function p(e, t, n) {
		if (t[n] === void 0) return t[n] = typeof e == "number" || typeof e == "boolean" ? e : ArrayBuffer.isView(e) ? e.slice() : e.clone(), !0;
		{
			let r = t[n];
			if (typeof e == "number" || typeof e == "boolean") {
				if (r !== e) return t[n] = e, !0;
			} else if (ArrayBuffer.isView(e)) return !0;
			else if (r.equals(e) === !1) return r.copy(e), !0;
		}
		return !1;
	}
	function m(e) {
		let t = e.uniforms, n = 0;
		for (let e = 0, r = t.length; e < r; e++) {
			let r = Array.isArray(t[e]) ? t[e] : [t[e]];
			for (let i = 0, a = r.length; i < a; i++) {
				let a = r[i], o = Array.isArray(a.value) ? a.value : [a.value], s = Array.isArray(t[e]) || Array.isArray(a.value), c = n;
				for (let e = 0, t = o.length; e < t; e++) {
					let t = o[e], r = h(t, s), i = n % 16, a = i % r.boundary, l = i + a;
					n += a, l !== 0 && 16 - l < r.storage && (n += 16 - l), e === 0 && (c = n), n += r.storage;
				}
				a.__data = new (a.type === "int" ? Int32Array : a.type === "uint" ? Uint32Array : Float32Array)((n - c) / Float32Array.BYTES_PER_ELEMENT), a.__offset = c;
			}
		}
		let r = n % 16;
		return r > 0 && (n += 16 - r), e.__size = n, e.__cache = {}, this;
	}
	function h(e, t) {
		let n = {
			boundary: 0,
			storage: 0
		};
		return typeof e == "number" || typeof e == "boolean" ? (n.boundary = 4, n.storage = 4) : e.isVector2 ? (n.boundary = 8, n.storage = 8) : e.isVector3 || e.isColor ? (n.boundary = 16, n.storage = 12) : e.isVector4 ? (n.boundary = 16, n.storage = 16) : e.isMatrix3 ? (n.boundary = 16, n.storage = 48) : e.isMatrix4 ? (n.boundary = 16, n.storage = 64) : e.isTexture ? W("WebGLRenderer: Texture samplers can not be part of an uniforms group.") : ArrayBuffer.isView(e) ? (n.boundary = 16, n.storage = e.byteLength) : W("WebGLRenderer: Unsupported uniform value type.", e), t === !0 && (n.boundary = 16, n.storage = Math.ceil(n.storage / 16) * 16), n;
	}
	function g(t) {
		let n = t.target;
		n.removeEventListener("dispose", g), e.deleteBuffer(i[n.id]), delete i[n.id], delete a[n.id];
	}
	function _() {
		for (let t in i) e.deleteBuffer(i[t]);
		i = {}, a = {};
	}
	return {
		bind: o,
		update: s,
		dispose: _
	};
}
var sl = new Uint16Array([
	12469,
	15057,
	12620,
	14925,
	13266,
	14620,
	13807,
	14376,
	14323,
	13990,
	14545,
	13625,
	14713,
	13328,
	14840,
	12882,
	14931,
	12528,
	14996,
	12233,
	15039,
	11829,
	15066,
	11525,
	15080,
	11295,
	15085,
	10976,
	15082,
	10705,
	15073,
	10495,
	13880,
	14564,
	13898,
	14542,
	13977,
	14430,
	14158,
	14124,
	14393,
	13732,
	14556,
	13410,
	14702,
	12996,
	14814,
	12596,
	14891,
	12291,
	14937,
	11834,
	14957,
	11489,
	14958,
	11194,
	14943,
	10803,
	14921,
	10506,
	14893,
	10278,
	14858,
	9960,
	14484,
	14039,
	14487,
	14025,
	14499,
	13941,
	14524,
	13740,
	14574,
	13468,
	14654,
	13106,
	14743,
	12678,
	14818,
	12344,
	14867,
	11893,
	14889,
	11509,
	14893,
	11180,
	14881,
	10751,
	14852,
	10428,
	14812,
	10128,
	14765,
	9754,
	14712,
	9466,
	14764,
	13480,
	14764,
	13475,
	14766,
	13440,
	14766,
	13347,
	14769,
	13070,
	14786,
	12713,
	14816,
	12387,
	14844,
	11957,
	14860,
	11549,
	14868,
	11215,
	14855,
	10751,
	14825,
	10403,
	14782,
	10044,
	14729,
	9651,
	14666,
	9352,
	14599,
	9029,
	14967,
	12835,
	14966,
	12831,
	14963,
	12804,
	14954,
	12723,
	14936,
	12564,
	14917,
	12347,
	14900,
	11958,
	14886,
	11569,
	14878,
	11247,
	14859,
	10765,
	14828,
	10401,
	14784,
	10011,
	14727,
	9600,
	14660,
	9289,
	14586,
	8893,
	14508,
	8533,
	15111,
	12234,
	15110,
	12234,
	15104,
	12216,
	15092,
	12156,
	15067,
	12010,
	15028,
	11776,
	14981,
	11500,
	14942,
	11205,
	14902,
	10752,
	14861,
	10393,
	14812,
	9991,
	14752,
	9570,
	14682,
	9252,
	14603,
	8808,
	14519,
	8445,
	14431,
	8145,
	15209,
	11449,
	15208,
	11451,
	15202,
	11451,
	15190,
	11438,
	15163,
	11384,
	15117,
	11274,
	15055,
	10979,
	14994,
	10648,
	14932,
	10343,
	14871,
	9936,
	14803,
	9532,
	14729,
	9218,
	14645,
	8742,
	14556,
	8381,
	14461,
	8020,
	14365,
	7603,
	15273,
	10603,
	15272,
	10607,
	15267,
	10619,
	15256,
	10631,
	15231,
	10614,
	15182,
	10535,
	15118,
	10389,
	15042,
	10167,
	14963,
	9787,
	14883,
	9447,
	14800,
	9115,
	14710,
	8665,
	14615,
	8318,
	14514,
	7911,
	14411,
	7507,
	14279,
	7198,
	15314,
	9675,
	15313,
	9683,
	15309,
	9712,
	15298,
	9759,
	15277,
	9797,
	15229,
	9773,
	15166,
	9668,
	15084,
	9487,
	14995,
	9274,
	14898,
	8910,
	14800,
	8539,
	14697,
	8234,
	14590,
	7790,
	14479,
	7409,
	14367,
	7067,
	14178,
	6621,
	15337,
	8619,
	15337,
	8631,
	15333,
	8677,
	15325,
	8769,
	15305,
	8871,
	15264,
	8940,
	15202,
	8909,
	15119,
	8775,
	15022,
	8565,
	14916,
	8328,
	14804,
	8009,
	14688,
	7614,
	14569,
	7287,
	14448,
	6888,
	14321,
	6483,
	14088,
	6171,
	15350,
	7402,
	15350,
	7419,
	15347,
	7480,
	15340,
	7613,
	15322,
	7804,
	15287,
	7973,
	15229,
	8057,
	15148,
	8012,
	15046,
	7846,
	14933,
	7611,
	14810,
	7357,
	14682,
	7069,
	14552,
	6656,
	14421,
	6316,
	14251,
	5948,
	14007,
	5528,
	15356,
	5942,
	15356,
	5977,
	15353,
	6119,
	15348,
	6294,
	15332,
	6551,
	15302,
	6824,
	15249,
	7044,
	15171,
	7122,
	15070,
	7050,
	14949,
	6861,
	14818,
	6611,
	14679,
	6349,
	14538,
	6067,
	14398,
	5651,
	14189,
	5311,
	13935,
	4958,
	15359,
	4123,
	15359,
	4153,
	15356,
	4296,
	15353,
	4646,
	15338,
	5160,
	15311,
	5508,
	15263,
	5829,
	15188,
	6042,
	15088,
	6094,
	14966,
	6001,
	14826,
	5796,
	14678,
	5543,
	14527,
	5287,
	14377,
	4985,
	14133,
	4586,
	13869,
	4257,
	15360,
	1563,
	15360,
	1642,
	15358,
	2076,
	15354,
	2636,
	15341,
	3350,
	15317,
	4019,
	15273,
	4429,
	15203,
	4732,
	15105,
	4911,
	14981,
	4932,
	14836,
	4818,
	14679,
	4621,
	14517,
	4386,
	14359,
	4156,
	14083,
	3795,
	13808,
	3437,
	15360,
	122,
	15360,
	137,
	15358,
	285,
	15355,
	636,
	15344,
	1274,
	15322,
	2177,
	15281,
	2765,
	15215,
	3223,
	15120,
	3451,
	14995,
	3569,
	14846,
	3567,
	14681,
	3466,
	14511,
	3305,
	14344,
	3121,
	14037,
	2800,
	13753,
	2467,
	15360,
	0,
	15360,
	1,
	15359,
	21,
	15355,
	89,
	15346,
	253,
	15325,
	479,
	15287,
	796,
	15225,
	1148,
	15133,
	1492,
	15008,
	1749,
	14856,
	1882,
	14685,
	1886,
	14506,
	1783,
	14324,
	1608,
	13996,
	1398,
	13702,
	1183
]), cl = null;
function ll() {
	return cl === null && (cl = new Fi(sl, 16, 16, Ee, pe), cl.name = "DFG_LUT", cl.minFilter = z, cl.magFilter = z, cl.wrapS = ee, cl.wrapT = ee, cl.generateMipmaps = !1, cl.needsUpdate = !0), cl;
}
var ul = class {
	constructor(e = {}) {
		let { canvas: t = Et(), context: n = null, depth: r = !0, stencil: i = !1, alpha: a = !1, antialias: o = !1, premultipliedAlpha: s = !0, preserveDrawingBuffer: c = !1, powerPreference: l = "default", failIfMajorPerformanceCaveat: u = !1, reversedDepthBuffer: d = !1, outputBufferType: f = oe } = e;
		this.isWebGLRenderer = !0;
		let p;
		if (n !== null) {
			if (typeof WebGLRenderingContext < "u" && n instanceof WebGLRenderingContext) throw Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");
			p = n.getContextAttributes().alpha;
		} else p = a;
		let m = f, h = /* @__PURE__ */ new Set([
			Oe,
			De,
			Te
		]), g = /* @__PURE__ */ new Set([
			oe,
			de,
			le,
			ge,
			me,
			he
		]), _ = /* @__PURE__ */ new Uint32Array(4), v = /* @__PURE__ */ new Int32Array(4), y = {
			textures: [],
			min: [],
			max: [],
			resolution: []
		}, b = null, x = null, S = [], C = [], w = null;
		this.domElement = t, this.debug = {
			checkShaderErrors: !0,
			diagnostics: { keywords: !1 },
			onShaderError: null
		}, this.autoClear = !0, this.autoClearColor = !0, this.autoClearDepth = !0, this.autoClearStencil = !0, this.sortObjects = !0, this.clippingPlanes = [], this.localClippingEnabled = !1, this.toneMapping = 0, this.toneMappingExposure = 1, this.transmissionResolutionScale = 1;
		let T = this, E = !1, D = null, O = null, k = null, A = null;
		this._outputColorSpace = ht;
		let j = 0, M = 0, N = null, P = -1, F = null, I = new En(), L = new En(), ee = null, te = new fr(0), R = 0, ne = t.width, re = t.height, z = 1, ie = null, se = null, ce = new En(0, 0, ne, re), ue = new En(0, 0, ne, re), fe = !1, _e = new zi(), ve = new Vi(), ye = !1, be = !1, xe = new jn(), Se = new J(), Ce = new En(), we = {
			background: null,
			fog: null,
			environment: null,
			overrideMaterial: null,
			isScene: !0
		}, Ee = !1;
		function ke() {
			return N === null ? z : 1;
		}
		let B = n;
		function Ae(e, n) {
			return t.getContext(e, n);
		}
		let je, Me, V, Ne, H, U, Pe, Fe, Ie, Le, Re, ze, Be, Ve, He, Ue, We, Ge, Ke, qe, Je, Ye, Xe;
		try {
			let e = {
				alpha: !0,
				depth: r,
				stencil: i,
				antialias: o,
				premultipliedAlpha: s,
				preserveDrawingBuffer: c,
				powerPreference: l,
				failIfMajorPerformanceCaveat: u
			};
			if ("setAttribute" in t && t.setAttribute("data-engine", "three.js r187"), t.addEventListener("webglcontextlost", $e, !1), t.addEventListener("webglcontextrestored", et, !1), t.addEventListener("webglcontextcreationerror", tt, !1), B === null) {
				let t = "webgl2";
				if (B = Ae(t, e), B === null) throw Ae(t) ? Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.") : Error("THREE.WebGLRenderer: Error creating WebGL context.");
			}
			Ze();
		} catch (e) {
			throw t.removeEventListener("webglcontextlost", $e, !1), t.removeEventListener("webglcontextrestored", et, !1), t.removeEventListener("webglcontextcreationerror", tt, !1), G("WebGLRenderer: " + e.message), e;
		}
		function Ze() {
			je = new Ao(B), je.init(), Je = new Qc(B, je), Me = new lo(B, je, e, Je), V = new Xc(B, je), Me.reversedDepthBuffer && d && V.buffers.depth.setReversed(!0), O = B.createFramebuffer(), k = B.createFramebuffer(), A = B.createFramebuffer(), Ne = new No(B), H = new Ac(), U = new Zc(B, je, V, H, Me, Je, Ne), Pe = new ko(T), Fe = new to(B), Ye = new so(B, Fe), Ie = new jo(B, Fe, Ne, Ye), Le = new Fo(B, Ie, Fe, Ye, Ne), Ge = new Po(B, Me, U), He = new uo(H), Re = new kc(T, Pe, je, Me, Ye, He), ze = new al(T, H), Be = new Pc(), Ve = new Vc(je), We = new oo(T, Pe, V, Le, p, s), Ue = new Yc(T, Le, Me), Xe = new ol(B, Ne, Me, V), Ke = new co(B, je, Ne), qe = new Mo(B, je, Ne), Ne.programs = Re.programs, T.capabilities = Me, T.extensions = je, T.properties = H, T.renderLists = Be, T.shadowMap = Ue, T.state = V, T.info = Ne;
		}
		m !== 1009 && (w = new Lo(m, t.width, t.height, o, r, i));
		let Qe = new nl(T, B);
		this.xr = Qe, this.getContext = function() {
			return B;
		}, this.getContextAttributes = function() {
			return B.getContextAttributes();
		}, this.forceContextLoss = function() {
			let e = je.get("WEBGL_lose_context");
			e && e.loseContext();
		}, this.forceContextRestore = function() {
			let e = je.get("WEBGL_lose_context");
			e && e.restoreContext();
		}, this.getPixelRatio = function() {
			return z;
		}, this.setPixelRatio = function(e) {
			e !== void 0 && (z = e, this.setSize(ne, re, !1));
		}, this.getSize = function(e) {
			return e.set(ne, re);
		}, this.setSize = function(e, n, r = !0) {
			Qe.isPresenting ? W("WebGLRenderer: Can't change size while VR device is presenting.") : (ne = e, re = n, t.width = Math.floor(e * z), t.height = Math.floor(n * z), r === !0 && (t.style.width = e + "px", t.style.height = n + "px"), w !== null && w.setSize(t.width, t.height), this.setViewport(0, 0, e, n));
		}, this.getDrawingBufferSize = function(e) {
			return e.set(ne * z, re * z).floor();
		}, this.setDrawingBufferSize = function(e, n, r) {
			ne = e, re = n, z = r, t.width = Math.floor(e * r), t.height = Math.floor(n * r), this.setViewport(0, 0, e, n);
		}, this.setEffects = function(e) {
			if (m === 1009) G("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");
			else {
				if (e) {
					for (let t = 0; t < e.length; t++) if (e[t].isOutputPass === !0) {
						W("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");
						break;
					}
				}
				w.setEffects(e || []);
			}
		}, this.getCurrentViewport = function(e) {
			return e.copy(I);
		}, this.getViewport = function(e) {
			return e.copy(ce);
		}, this.setViewport = function(e, t, n, r) {
			e.isVector4 ? ce.set(e.x, e.y, e.z, e.w) : ce.set(e, t, n, r), V.viewport(I.copy(ce).multiplyScalar(ke()).round());
		}, this.getScissor = function(e) {
			return e.copy(ue);
		}, this.setScissor = function(e, t, n, r) {
			e.isVector4 ? ue.set(e.x, e.y, e.z, e.w) : ue.set(e, t, n, r), V.scissor(L.copy(ue).multiplyScalar(ke()).round());
		}, this.getScissorTest = function() {
			return fe;
		}, this.setScissorTest = function(e) {
			V.setScissorTest(fe = e);
		}, this.setOpaqueSort = function(e) {
			ie = e;
		}, this.setTransparentSort = function(e) {
			se = e;
		}, this.getClearColor = function(e) {
			return e.copy(We.getClearColor());
		}, this.setClearColor = function() {
			We.setClearColor(...arguments);
		}, this.getClearAlpha = function() {
			return We.getClearAlpha();
		}, this.setClearAlpha = function() {
			We.setClearAlpha(...arguments);
		}, this.clear = function(e = !0, t = !0, n = !0) {
			let r = 0;
			if (e) {
				let e = !1;
				if (N !== null) {
					let t = N.texture.format;
					e = h.has(t);
				}
				if (e) {
					let e = N.texture.type, t = g.has(e), n = We.getClearColor(), r = We.getClearAlpha(), i = n.r, a = n.g, o = n.b;
					t ? (_[0] = i, _[1] = a, _[2] = o, _[3] = r, B.clearBufferuiv(B.COLOR, 0, _)) : (v[0] = i, v[1] = a, v[2] = o, v[3] = r, B.clearBufferiv(B.COLOR, 0, v));
				} else r |= B.COLOR_BUFFER_BIT;
			}
			t && (r |= B.DEPTH_BUFFER_BIT, this.state.buffers.depth.setMask(!0)), n && (r |= B.STENCIL_BUFFER_BIT, this.state.buffers.stencil.setMask(4294967295)), r !== 0 && B.clear(r);
		}, this.clearColor = function() {
			this.clear(!0, !1, !1);
		}, this.clearDepth = function() {
			this.clear(!1, !0, !1);
		}, this.clearStencil = function() {
			this.clear(!1, !1, !0);
		}, this.setNodesHandler = function(e) {
			e.setRenderer(this), D = e;
		}, this.dispose = function() {
			t.removeEventListener("webglcontextlost", $e, !1), t.removeEventListener("webglcontextrestored", et, !1), t.removeEventListener("webglcontextcreationerror", tt, !1), We.dispose(), Be.dispose(), Ve.dispose(), U.dispose(), H.dispose(), Pe.dispose(), Le.dispose(), Ie.dispose(), Ye.dispose(), Xe.dispose(), Re.dispose(), Qe.dispose(), Qe.removeEventListener("sessionstart", ct), Qe.removeEventListener("sessionend", lt), ut.stop();
		};
		function $e(e) {
			e.preventDefault(), Ot("WebGLRenderer: Context Lost."), E = !0;
		}
		function et() {
			Ot("WebGLRenderer: Context Restored."), E = !1;
			let e = Ne.autoReset, t = Ue.enabled, n = Ue.autoUpdate, r = Ue.needsUpdate, i = Ue.type;
			Ze(), Ne.autoReset = e, Ue.enabled = t, Ue.autoUpdate = n, Ue.needsUpdate = r, Ue.type = i;
		}
		function tt(e) {
			G("WebGLRenderer: A WebGL context could not be created. Reason: ", e.statusMessage);
		}
		function nt(e) {
			let t = e.target;
			t.removeEventListener("dispose", nt), rt(t);
		}
		function rt(e) {
			it(e), H.remove(e);
		}
		function it(e) {
			let t = H.get(e).programs;
			t !== void 0 && (t.forEach(function(e) {
				Re.releaseProgram(e);
			}), e.isShaderMaterial && Re.releaseShaderCache(e));
		}
		this.renderBufferDirect = function(e, t, n, r, i, a) {
			t === null && (t = we);
			let o = i.isMesh && i.matrixWorld.determinantAffine() < 0, s = Ct(e, t, n, r, i);
			V.setMaterial(r, o);
			let c = n.index, l = 1;
			if (r.wireframe === !0) {
				if (c = Ie.getWireframeAttribute(n), c === void 0) return;
				l = 2;
			}
			let u = n.drawRange, d = n.attributes.position, f = u.start * l, p = (u.start + u.count) * l;
			a !== null && (f = Math.max(f, a.start * l), p = Math.min(p, (a.start + a.count) * l)), c === null ? d != null && (f = Math.max(f, 0), p = Math.min(p, d.count)) : (f = Math.max(f, 0), p = Math.min(p, c.count));
			let m = p - f;
			if (m < 0 || m === Infinity) return;
			Ye.setup(i, r, s, n, c);
			let h, g = Ke;
			if (c !== null && (h = Fe.get(c), g = qe, g.setIndex(h)), i.isMesh) r.wireframe === !0 ? (V.setLineWidth(r.wireframeLinewidth * ke()), g.setMode(B.LINES)) : g.setMode(B.TRIANGLES);
			else if (i.isLine) {
				let e = r.linewidth;
				e === void 0 && (e = 1), V.setLineWidth(e * ke()), i.isLineSegments ? g.setMode(B.LINES) : i.isLineLoop ? g.setMode(B.LINE_LOOP) : g.setMode(B.LINE_STRIP);
			} else i.isPoints ? g.setMode(B.POINTS) : i.isSprite && g.setMode(B.TRIANGLES);
			if (i.isBatchedMesh) {
				if (je.get("WEBGL_multi_draw")) g.renderMultiDraw(i._multiDrawStarts, i._multiDrawCounts, i._multiDrawCount);
				else {
					let e = i._multiDrawStarts, t = i._multiDrawCounts, n = i._multiDrawCount, a = c ? Fe.get(c).bytesPerElement : 1, o = H.get(r).currentProgram.getUniforms();
					for (let r = 0; r < n; r++) o.setValue(B, "_gl_DrawID", r), g.render(e[r] / a, t[r]);
				}
			} else if (i.isInstancedMesh) g.renderInstances(f, m, i.count);
			else if (n.isInstancedBufferGeometry) {
				let e = n._maxInstanceCount === void 0 ? Infinity : n._maxInstanceCount, t = Math.min(n.instanceCount, e);
				g.renderInstances(f, m, t);
			} else g.render(f, m);
		};
		function at(e, t, n, r) {
			D !== null && e.isNodeMaterial && D.setObject(r, e), ye === !0 && He.setState(e, n, !1), e.transparent === !0 && e.side === 2 && e.forceSinglePass === !1 ? (e.side = 1, e.needsUpdate = !0, vt(e, t, r), e.side = 0, e.needsUpdate = !0, vt(e, t, r), e.side = 2) : vt(e, t, r);
		}
		this.compile = function(e, t, n = null) {
			n === null && (n = e), D !== null && D.renderStart(e, t, n), x = Ve.get(n), x.init(t), C.push(x), n.traverseVisible(function(e) {
				e.isLight && e.layers.test(t.layers) && (x.pushLight(e), e.castShadow && x.pushShadow(e));
			}), e !== n && e.traverseVisible(function(e) {
				e.isLight && e.layers.test(t.layers) && (x.pushLight(e), e.castShadow && x.pushShadow(e));
			}), x.setupLights(), D !== null && D.updateLights(x.state.lightsArray), be = this.localClippingEnabled, ye = He.init(this.clippingPlanes, be), ye === !0 && He.setGlobalState(this.clippingPlanes, t), D !== null && Ue.render(x.state.shadowsArray, n, t);
			let r = /* @__PURE__ */ new Set();
			return e.traverse(function(e) {
				if (!(e.isMesh || e.isPoints || e.isLine || e.isSprite)) return;
				let i = e.material;
				if (i) {
					if (Array.isArray(i)) for (let a = 0; a < i.length; a++) {
						let o = i[a];
						at(o, n, t, e), r.add(o);
					}
					else at(i, n, t, e), r.add(i);
				}
			}), x = C.pop(), D !== null && D.renderEnd(), r;
		}, this.compileAsync = function(e, t, n = null) {
			let r = this.compile(e, t, n);
			return new Promise((t) => {
				function n() {
					r.forEach(function(e) {
						let t = H.get(e).currentProgram;
						(t === void 0 || t.isReady()) && r.delete(e);
					}), r.size === 0 ? t(e) : setTimeout(n, 10);
				}
				je.get("KHR_parallel_shader_compile") === null ? setTimeout(n, 10) : n();
			});
		};
		let ot = null;
		function st(e) {
			ot && ot(e);
		}
		function ct() {
			ut.stop();
		}
		function lt() {
			ut.start();
		}
		let ut = new eo();
		ut.setAnimationLoop(st), typeof self < "u" && ut.setContext(self), this.setAnimationLoop = function(e) {
			ot = e, Qe.setAnimationLoop(e), e === null ? ut.stop() : ut.start();
		}, Qe.addEventListener("sessionstart", ct), Qe.addEventListener("sessionend", lt), this.render = function(e, t) {
			if (t !== void 0 && t.isCamera !== !0) {
				G("WebGLRenderer.render: camera is not an instance of THREE.Camera.");
				return;
			}
			if (E === !0) return;
			D !== null && D.renderStart(e, t);
			let n = Qe.enabled === !0 && Qe.isPresenting === !0, r = w !== null && (N === null || n) && w.begin(T, N);
			if (e.matrixWorldAutoUpdate === !0 && e.updateMatrixWorld(), t.parent === null && t.matrixWorldAutoUpdate === !0 && t.updateMatrixWorld(), Qe.enabled === !0 && Qe.isPresenting === !0 && (w === null || w.isCompositing() === !1) && (Qe.cameraAutoUpdate === !0 && Qe.updateCamera(t), t = Qe.getCamera()), e.isScene === !0 && e.onBeforeRender(T, e, t, N), x = Ve.get(e, C.length), x.init(t), x.state.textureUnits = U.getTextureUnits(), C.push(x), xe.multiplyMatrices(t.projectionMatrix, t.matrixWorldInverse), t.isArrayCamera ? ve.setFromArrayCamera(t) : _e.setFromProjectionMatrix(xe, St, t.reversedDepth), be = this.localClippingEnabled, ye = He.init(this.clippingPlanes, be), b = Be.get(e, S.length), b.init(), S.push(b), this.info.render.frame++, Qe.enabled === !0 && Qe.isPresenting === !0) {
				let e = T.xr.getDepthSensingMesh();
				e !== null && dt(e, t, -Infinity, T.sortObjects);
			}
			dt(e, t, 0, T.sortObjects), b.finish(), D !== null && D.updateLights(x.state.lightsArray), T.sortObjects === !0 && b.sort(ie, se), Ee = Qe.enabled === !1 || Qe.isPresenting === !1 || Qe.hasDepthSensing() === !1, Ee && We.addToRenderList(b, e), this.info.autoReset === !0 && this.info.reset(), ye === !0 && He.beginShadows();
			let i = x.state.shadowsArray;
			if (Ue.render(i, e, t), ye === !0 && He.endShadows(), (r && w.hasRenderPass()) === !1) {
				let n = b.opaque, r = b.transmissive;
				if (x.setupLights(), t.isArrayCamera) {
					let i = t.cameras;
					if (r.length > 0) for (let t = 0, a = i.length; t < a; t++) {
						let a = i[t];
						pt(n, r, e, a);
					}
					Ee && We.render(e);
					for (let t = 0, n = i.length; t < n; t++) {
						let n = i[t];
						ft(b, e, n, n.viewport);
					}
				} else r.length > 0 && pt(n, r, e, t), Ee && We.render(e), ft(b, e, t);
			}
			N !== null && M === 0 && (U.updateMultisampleRenderTarget(N), U.updateRenderTargetMipmap(N)), r && w.end(T), e.isScene === !0 && e.onAfterRender(T, e, t), Ye.resetDefaultState(), P = -1, F = null, C.pop(), C.length > 0 ? (x = C[C.length - 1], U.setTextureUnits(x.state.textureUnits), ye === !0 && He.setGlobalState(T.clippingPlanes, x.state.camera)) : x = null, S.pop(), b = S.length > 0 ? S[S.length - 1] : null, D !== null && D.renderEnd();
		};
		function dt(e, t, n, r) {
			if (e.visible === !1) return;
			if (e.layers.test(t.layers)) {
				if (e.isGroup) n = e.renderOrder;
				else if (e.isLOD) e.autoUpdate === !0 && e.update(t);
				else if (e.isLight) x.pushLight(e), e.castShadow && x.pushShadow(e);
				else if (e.isSprite) {
					let i = t.isArrayCamera ? ve : _e;
					if (!e.frustumCulled || e.intersectsFrustum(i)) {
						r && Ce.setFromMatrixPosition(e.matrixWorld).applyMatrix4(xe);
						let i = Le.update(e), a = e.material;
						a.visible && b.push(e, i, a, n, Ce.z, null, t);
					}
				} else if (e.isMesh || e.isLine || e.isPoints) {
					let i = t.isArrayCamera ? ve : _e;
					if (!e.frustumCulled || e.intersectsFrustum(i)) {
						let i = Le.update(e), a = e.material;
						if (r && (e.boundingSphere === void 0 ? (i.boundingSphere === null && i.computeBoundingSphere(), Ce.copy(i.boundingSphere.center)) : (e.boundingSphere === null && e.computeBoundingSphere(), Ce.copy(e.boundingSphere.center)), Ce.applyMatrix4(e.matrixWorld).applyMatrix4(xe)), Array.isArray(a)) {
							let r = i.groups;
							for (let o = 0, s = r.length; o < s; o++) {
								let s = r[o], c = a[s.materialIndex];
								c && c.visible && b.push(e, i, c, n, Ce.z, s, t);
							}
						} else a.visible && b.push(e, i, a, n, Ce.z, null, t);
					}
				}
			}
			let i = e.children;
			for (let e = 0, a = i.length; e < a; e++) dt(i[e], t, n, r);
		}
		function ft(e, t, n, r) {
			let { opaque: i, transmissive: a, transparent: o } = e;
			x.setupLightsView(n), ye === !0 && He.setGlobalState(T.clippingPlanes, n), r && V.viewport(I.copy(r)), i.length > 0 && mt(i, t, n), a.length > 0 && mt(a, t, n), o.length > 0 && mt(o, t, n), V.buffers.depth.setTest(!0), V.buffers.depth.setMask(!0), V.buffers.color.setMask(!0), V.setPolygonOffset(!1);
		}
		function pt(e, t, n, r) {
			if ((n.isScene === !0 ? n.overrideMaterial : null) !== null) return;
			if (x.state.transmissionRenderTarget[r.id] === void 0) {
				let e = je.has("EXT_color_buffer_half_float") || je.has("EXT_color_buffer_float");
				x.state.transmissionRenderTarget[r.id] = new On(1, 1, {
					generateMipmaps: !0,
					type: e ? pe : oe,
					minFilter: ae,
					samples: Math.max(4, Me.samples),
					stencilBuffer: i,
					resolveDepthBuffer: !1,
					resolveStencilBuffer: !1,
					storeMultisampledDepthBuffer: !1,
					storeMultisampledStencilBuffer: !1,
					colorSpace: hn.workingColorSpace
				});
			}
			let a = x.state.transmissionRenderTarget[r.id], o = r.viewport || I;
			a.setSize(o.z * T.transmissionResolutionScale, o.w * T.transmissionResolutionScale);
			let s = T.getRenderTarget(), c = T.getActiveCubeFace(), l = T.getActiveMipmapLevel();
			T.setRenderTarget(a), T.getClearColor(te), R = T.getClearAlpha(), R < 1 && T.setClearColor(16777215, .5), T.clear(), Ee && We.render(n);
			let u = T.toneMapping;
			T.toneMapping = 0;
			let d = r.viewport;
			if (r.viewport !== void 0 && (r.viewport = void 0), x.setupLightsView(r), ye === !0 && He.setGlobalState(T.clippingPlanes, r), mt(e, n, r), U.updateMultisampleRenderTarget(a), U.updateRenderTargetMipmap(a), je.has("WEBGL_multisampled_render_to_texture") === !1) {
				let e = !1;
				for (let i = 0, a = t.length; i < a; i++) {
					let { object: a, geometry: o, material: s, group: c } = t[i];
					if (s.side === 2 && a.layers.test(r.layers)) {
						let t = s.side;
						s.side = 1, s.needsUpdate = !0, gt(a, n, r, o, s, c), s.side = t, s.needsUpdate = !0, e = !0;
					}
				}
				e === !0 && (U.updateMultisampleRenderTarget(a), U.updateRenderTargetMipmap(a));
			}
			T.setRenderTarget(s, c, l), T.setClearColor(te, R), d !== void 0 && (r.viewport = d), T.toneMapping = u;
		}
		function mt(e, t, n) {
			let r = t.isScene === !0 ? t.overrideMaterial : null;
			for (let i = 0, a = e.length; i < a; i++) {
				let a = e[i], { object: o, geometry: s, group: c } = a, l = a.material;
				l.allowOverride === !0 && r !== null && (l = r), o.layers.test(n.layers) && gt(o, t, n, s, l, c);
			}
		}
		function gt(e, t, n, r, i, a) {
			D !== null && i.isNodeMaterial && D.setObject(e, i), e.onBeforeRender(T, t, n, r, i, a), e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse, e.matrixWorld), e.normalMatrix.getNormalMatrix(e.modelViewMatrix), i.onBeforeRender(T, t, n, r, e, a), i.transparent === !0 && i.side === 2 && i.forceSinglePass === !1 ? (i.side = 1, i.needsUpdate = !0, T.renderBufferDirect(n, t, r, i, e, a), i.side = 0, i.needsUpdate = !0, T.renderBufferDirect(n, t, r, i, e, a), i.side = 2) : T.renderBufferDirect(n, t, r, i, e, a), e.onAfterRender(T, t, n, r, i, a);
		}
		function _t(e) {
			let t = 0;
			for (let n of e) n.texture !== null && t++;
			return t;
		}
		function vt(e, t, n) {
			t.isScene !== !0 && (t = we);
			let r = H.get(e), i = x.state.lights, a = x.state.shadowsArray, o = i.state.version, s = Re.getParameters(e, i.state, a, t, n, x.state.lightProbeGridArray), c = Re.getProgramCacheKey(s), l = r.programs;
			r.environment = e.isMeshStandardMaterial || e.isMeshLambertMaterial || e.isMeshPhongMaterial ? t.environment : null, r.fog = t.fog;
			let u = e.isMeshStandardMaterial || e.isMeshLambertMaterial && !e.envMap || e.isMeshPhongMaterial && !e.envMap;
			r.envMap = Pe.get(e.envMap || r.environment, u), r.envMapRotation = r.environment !== null && e.envMap === null ? t.environmentRotation : e.envMapRotation, l === void 0 && (e.addEventListener("dispose", nt), l = /* @__PURE__ */ new Map(), r.programs = l, r.programVariants = /* @__PURE__ */ new Map());
			let d = l.get(c);
			if (d !== void 0) {
				if (r.currentProgram === d && r.lightsStateVersion === o) return xt(e, s), d;
			} else s.uniforms = Re.getUniforms(e), D !== null && e.isNodeMaterial && D.build(e, n, s), e.onBeforeCompile(s, T), d = Re.acquireProgram(s, c), l.set(c, d), r.uniforms = s.uniforms;
			let f = r.uniforms;
			return (!e.isShaderMaterial && !e.isRawShaderMaterial || e.clipping === !0) && (f.clippingPlanes = He.uniform), xt(e, s), r.needsLights = Tt(e), r.lightsStateVersion = o, r.needsLights && (f.ambientLightColor.value = i.state.ambient, f.lightProbe.value = i.state.probe, f.sunLights.value = i.state.sun, f.sunLightShadows.value = i.state.sunShadow, f.directionalLights.value = i.state.directional, f.directionalLightShadows.value = i.state.directionalShadow, f.spotLights.value = i.state.spot, f.spotLightShadows.value = i.state.spotShadow, f.rectAreaLights.value = i.state.rectArea, f.ltc_1.value = i.state.rectAreaLTC1, f.ltc_2.value = i.state.rectAreaLTC2, f.pointLights.value = i.state.point, f.pointLightShadows.value = i.state.pointShadow, f.hemisphereLights.value = i.state.hemi, f.sunShadowMatrix.value = i.state.sunShadowMatrix, f.sunShadowCascade.value = i.state.sunShadowCascade, f.directionalShadowMatrix.value = i.state.directionalShadowMatrix, f.spotLightMatrix.value = i.state.spotLightMatrix, f.spotLightMap.value = i.state.spotLightMap, f.pointShadowMatrix.value = i.state.pointShadowMatrix), r.numLightProbeGrids = _t(x.state.lightProbeGridArray), r.currentProgram = d, r.uniformsList = null, d;
		}
		function yt(e, t, n, r, i) {
			let a = H.get(e), o = a.currentProgram.id + "," + r + "," + i, s = a.programVariants.get(o);
			return s === void 0 ? (s = vt(e, t, n), a.programVariants.set(o, s)) : (a.currentProgram = s, a.uniformsList = null, a.outputColorSpace = r, a.toneMapping = i), s;
		}
		function bt(e) {
			if (e.uniformsList === null) {
				let t = e.currentProgram.getUniforms();
				e.uniformsList = Ks.seqWithValue(t.seq, e.uniforms);
			}
			return e.uniformsList;
		}
		function xt(e, t) {
			let n = H.get(e);
			n.outputColorSpace = t.outputColorSpace, n.batching = t.batching, n.batchingColor = t.batchingColor, n.instancing = t.instancing, n.instancingColor = t.instancingColor, n.instancingMorph = t.instancingMorph, n.skinning = t.skinning, n.morphTargets = t.morphTargets, n.morphNormals = t.morphNormals, n.morphColors = t.morphColors, n.morphTargetsCount = t.morphTargetsCount, n.numClippingPlanes = t.numClippingPlanes, n.numIntersection = t.numClipIntersection, n.vertexAlphas = t.vertexAlphas, n.vertexTangents = t.vertexTangents, n.toneMapping = t.toneMapping;
		}
		function Ct(e, t, n, r, i) {
			t.isScene !== !0 && (t = we), U.resetTextureUnits();
			let a = t.fog, o = r.isMeshStandardMaterial || r.isMeshLambertMaterial || r.isMeshPhongMaterial ? t.environment : null, s = N === null ? T.outputColorSpace : N.isXRRenderTarget === !0 ? N.texture.colorSpace : hn.workingColorSpace, c = r.isMeshStandardMaterial || r.isMeshLambertMaterial && !r.envMap || r.isMeshPhongMaterial && !r.envMap, l = Pe.get(r.envMap || o, c), u = r.vertexColors === !0 && !!n.attributes.color && n.attributes.color.itemSize === 4, d = !!n.attributes.tangent && (!!r.normalMap || r.anisotropy > 0), f = !!n.morphAttributes.position, p = !!n.morphAttributes.normal, m = !!n.morphAttributes.color, h = 0;
			r.toneMapped && (N === null || N.isXRRenderTarget === !0) && (h = T.toneMapping);
			let g = n.morphAttributes.position || n.morphAttributes.normal || n.morphAttributes.color, _ = g === void 0 ? 0 : g.length, v = H.get(r), b = x.state.lights;
			if (ye === !0 && (be === !0 || e !== F)) {
				let t = e === F && r.id === P;
				He.setState(r, e, t);
			}
			let S = !1, C = !1;
			r.version === v.__version ? v.needsLights && v.lightsStateVersion !== b.state.version || i.isBatchedMesh && v.batching === !1 || !i.isBatchedMesh && v.batching === !0 || i.isBatchedMesh && v.batchingColor === !0 && i._colorsTexture === null || i.isBatchedMesh && v.batchingColor === !1 && i._colorsTexture !== null || i.isInstancedMesh && v.instancing === !1 || !i.isInstancedMesh && v.instancing === !0 || i.isSkinnedMesh && v.skinning === !1 || !i.isSkinnedMesh && v.skinning === !0 || i.isInstancedMesh && v.instancingColor === !0 && i.instanceColor === null || i.isInstancedMesh && v.instancingColor === !1 && i.instanceColor !== null || i.isInstancedMesh && v.instancingMorph === !0 && i.morphTexture === null || i.isInstancedMesh && v.instancingMorph === !1 && i.morphTexture !== null ? S = !0 : v.envMap === l ? r.fog === !0 && v.fog !== a || v.numClippingPlanes !== void 0 && (v.numClippingPlanes !== He.numPlanes || v.numIntersection !== He.numIntersection) ? S = !0 : v.vertexAlphas === u && v.vertexTangents === d && v.morphTargets === f && v.morphNormals === p && v.morphColors === m && v.morphTargetsCount === _ && v.numLightProbeGrids === _t(x.state.lightProbeGridArray) ? (v.outputColorSpace !== s || v.toneMapping !== h) && (C = !0) : S = !0 : S = !0 : (S = !0, v.__version = r.version);
			let w = v.currentProgram;
			(S === !0 || C === !0) && (w = C === !0 ? yt(r, t, i, s, h) : vt(r, t, i), D && r.isNodeMaterial && D.onUpdateProgram(r, w, v));
			let E = !1, O = !1, k = !1, A = w.getUniforms(), j = v.uniforms;
			if (V.useProgram(w.program) && (E = !0, O = !0, k = !0), r.id !== P && (P = r.id, O = !0), E || F !== e) {
				V.buffers.depth.getReversed() && e.reversedDepth !== !0 && (e._reversedDepth = !0, e.updateProjectionMatrix()), A.setValue(B, "projectionMatrix", e.projectionMatrix), A.setValue(B, "viewMatrix", e.matrixWorldInverse);
				let t = A.map.cameraPosition;
				t !== void 0 && t.setValue(B, Se.setFromMatrixPosition(e.matrixWorld)), Me.logarithmicDepthBuffer && A.setValue(B, "logDepthBufFC", 2 / (Math.log(e.far + 1) / Math.LN2)), (r.isMeshPhongMaterial || r.isMeshToonMaterial || r.isMeshLambertMaterial || r.isMeshBasicMaterial || r.isMeshStandardMaterial || r.isShaderMaterial) && A.setValue(B, "isOrthographic", e.isOrthographicCamera === !0), F !== e && (F = e, O = !0, k = !0);
			}
			if (v.needsLights && (b.state.sunShadowMap.length > 0 && A.setValue(B, "sunShadowMap", b.state.sunShadowMap, U), b.state.directionalShadowMap.length > 0 && A.setValue(B, "directionalShadowMap", b.state.directionalShadowMap, U), b.state.spotShadowMap.length > 0 && A.setValue(B, "spotShadowMap", b.state.spotShadowMap, U), b.state.pointShadowMap.length > 0 && A.setValue(B, "pointShadowMap", b.state.pointShadowMap, U)), i.isSkinnedMesh) {
				A.setOptional(B, i, "bindMatrix"), A.setOptional(B, i, "bindMatrixInverse");
				let e = i.skeleton;
				e && (e.boneTexture === null && e.computeBoneTexture(), A.setValue(B, "boneTexture", e.boneTexture, U));
			}
			i.isBatchedMesh && (A.setOptional(B, i, "batchingTexture"), A.setValue(B, "batchingTexture", i._matricesTexture, U), A.setOptional(B, i, "batchingIdTexture"), A.setValue(B, "batchingIdTexture", i._indirectTexture, U), A.setOptional(B, i, "batchingColorTexture"), i._colorsTexture !== null && A.setValue(B, "batchingColorTexture", i._colorsTexture, U));
			let M = n.morphAttributes;
			if ((M.position !== void 0 || M.normal !== void 0 || M.color !== void 0) && Ge.update(i, n, w), (O || v.receiveShadow !== i.receiveShadow) && (v.receiveShadow = i.receiveShadow, A.setValue(B, "receiveShadow", i.receiveShadow)), (r.isMeshStandardMaterial || r.isMeshLambertMaterial || r.isMeshPhongMaterial) && r.envMap === null && t.environment !== null && (j.envMapIntensity.value = t.environmentIntensity), j.dfgLUT !== void 0 && (j.dfgLUT.value = ll()), O) {
				if (A.setValue(B, "toneMappingExposure", T.toneMappingExposure), v.needsLights && wt(j, k), a && r.fog === !0 && ze.refreshFogUniforms(j, a), ze.refreshMaterialUniforms(j, r, z, re, x.state.transmissionRenderTarget[e.id]), v.needsLights && v.numLightProbeGrids > 0) {
					let e = y, t = 0;
					for (let n of x.state.lightProbeGridArray) n.texture !== null && (e.textures[t] = n.texture, e.min[t] = n.boundingBox.min, e.max[t] = n.boundingBox.max, e.resolution[t] = n.resolution, t++);
					for (let n in e) e[n].length = t;
					j.probesSH.value = e.textures, j.probesMin.value = e.min, j.probesMax.value = e.max, j.probesResolution.value = e.resolution;
				}
				Ks.upload(B, bt(v), j, U);
			}
			if (r.isShaderMaterial && r.uniformsNeedUpdate === !0 && (Ks.upload(B, bt(v), j, U), r.uniformsNeedUpdate = !1), r.isSpriteMaterial && A.setValue(B, "center", i.center), A.setValue(B, "modelViewMatrix", i.modelViewMatrix), A.setValue(B, "normalMatrix", i.normalMatrix), A.setValue(B, "modelMatrix", i.matrixWorld), r.uniformsGroups !== void 0) {
				let e = r.uniformsGroups;
				for (let t = 0, n = e.length; t < n; t++) {
					let n = e[t];
					Xe.update(n, w), Xe.bind(n, w);
				}
			}
			return w;
		}
		function wt(e, t) {
			e.ambientLightColor.needsUpdate = t, e.lightProbe.needsUpdate = t, e.sunLights.needsUpdate = t, e.sunLightShadows.needsUpdate = t, e.directionalLights.needsUpdate = t, e.directionalLightShadows.needsUpdate = t, e.pointLights.needsUpdate = t, e.pointLightShadows.needsUpdate = t, e.spotLights.needsUpdate = t, e.spotLightShadows.needsUpdate = t, e.rectAreaLights.needsUpdate = t, e.hemisphereLights.needsUpdate = t;
		}
		function Tt(e) {
			return e.isMeshLambertMaterial || e.isMeshToonMaterial || e.isMeshPhongMaterial || e.isMeshStandardMaterial || e.isShadowMaterial || e.isShaderMaterial && e.lights === !0;
		}
		this.getActiveCubeFace = function() {
			return j;
		}, this.getActiveMipmapLevel = function() {
			return M;
		}, this.getRenderTarget = function() {
			return N;
		}, this.setRenderTargetTextures = function(e, t, n) {
			let r = H.get(e);
			r.__autoAllocateDepthBuffer = e.resolveDepthBuffer === !1, r.__autoAllocateDepthBuffer === !1 && (r.__useRenderToTexture = !1), H.get(e.texture).__webglTexture = t, H.get(e.depthTexture).__webglTexture = r.__autoAllocateDepthBuffer ? void 0 : n, r.__hasExternalTextures = !0;
		}, this.setRenderTargetFramebuffer = function(e, t) {
			let n = H.get(e);
			n.__webglFramebuffer = t, n.__useDefaultFramebuffer = t === void 0;
		}, this.setRenderTarget = function(e, t = 0, n = 0) {
			N = e, j = t, M = n;
			let r = null, i = !1, a = !1;
			if (e) {
				let o = H.get(e);
				if (o.__useDefaultFramebuffer !== void 0) {
					V.bindFramebuffer(B.FRAMEBUFFER, o.__webglFramebuffer), I.copy(e.viewport), L.copy(e.scissor), ee = e.scissorTest, V.viewport(I), V.scissor(L), V.setScissorTest(ee), P = -1;
					return;
				}
				if (o.__webglFramebuffer === void 0) U.setupRenderTarget(e);
				else if (o.__hasExternalTextures) U.rebindTextures(e, H.get(e.texture).__webglTexture, H.get(e.depthTexture).__webglTexture);
				else if (e.depthBuffer) {
					let t = e.depthTexture;
					if (o.__boundDepthTexture !== t) {
						if (t !== null && H.has(t) && (e.width !== t.image.width || e.height !== t.image.height)) throw Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");
						U.setupDepthRenderbuffer(e);
					}
				}
				let s = e.texture;
				(s.isData3DTexture || s.isDataArrayTexture || s.isCompressedArrayTexture) && (a = !0);
				let c = H.get(e).__webglFramebuffer;
				e.isWebGLCubeRenderTarget ? (r = Array.isArray(c[t]) ? c[t][n] : c[t], i = !0) : r = e.samples > 0 && U.useMultisampledRTT(e) === !1 ? H.get(e).__webglMultisampledFramebuffer : Array.isArray(c) ? c[n] : c, I.copy(e.viewport), L.copy(e.scissor), ee = e.scissorTest;
			} else I.copy(ce).multiplyScalar(z).floor(), L.copy(ue).multiplyScalar(z).floor(), ee = fe;
			if (n !== 0 && (r = O), V.bindFramebuffer(B.FRAMEBUFFER, r) && V.drawBuffers(e, r), V.viewport(I), V.scissor(L), V.setScissorTest(ee), i) {
				let r = H.get(e.texture);
				B.framebufferTexture2D(B.FRAMEBUFFER, B.COLOR_ATTACHMENT0, B.TEXTURE_CUBE_MAP_POSITIVE_X + t, r.__webglTexture, n);
			} else if (a) {
				let r = t;
				for (let t = 0; t < e.textures.length; t++) {
					let i = H.get(e.textures[t]);
					B.framebufferTextureLayer(B.FRAMEBUFFER, B.COLOR_ATTACHMENT0 + t, i.__webglTexture, n, r);
				}
			} else if (e !== null && n !== 0) {
				let t = H.get(e.texture);
				B.framebufferTexture2D(B.FRAMEBUFFER, B.COLOR_ATTACHMENT0, B.TEXTURE_2D, t.__webglTexture, n);
			}
			P = -1;
		};
		function Dt(e) {
			let t = H.get(e);
			return (t.__readFormat !== e.format || t.__readType !== e.type) && (t.__readFormat = e.format, t.__readType = e.type, t.__formatReadable = Me.textureFormatReadable(e.format), t.__typeReadable = Me.textureTypeReadable(e.type)), t;
		}
		this.readRenderTargetPixels = function(e, t, n, r, i, a, o, s = 0) {
			if (!(e && e.isWebGLRenderTarget)) {
				G("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
				return;
			}
			let c = H.get(e).__webglFramebuffer;
			if (e.isWebGLCubeRenderTarget && o !== void 0 && (c = c[o], Array.isArray(c) && (c = c[0])), c) {
				V.bindFramebuffer(B.FRAMEBUFFER, c);
				try {
					let o = e.textures[s], c = o.format, l = o.type;
					e.textures.length > 1 && B.readBuffer(B.COLOR_ATTACHMENT0 + s);
					let u = Dt(o);
					if (u.__formatReadable === !1) {
						G("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");
						return;
					}
					if (u.__typeReadable === !1) {
						G("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");
						return;
					}
					t >= 0 && t <= e.width - r && n >= 0 && n <= e.height - i && B.readPixels(t, n, r, i, Je.convert(c), Je.convert(l), a);
				} finally {
					let e = N === null ? null : H.get(N).__webglFramebuffer;
					V.bindFramebuffer(B.FRAMEBUFFER, e);
				}
			}
		}, this.readRenderTargetPixelsAsync = async function(e, t, n, r, i, a, o, s = 0) {
			if (!(e && e.isWebGLRenderTarget)) throw Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
			let c = H.get(e).__webglFramebuffer;
			if (e.isWebGLCubeRenderTarget && o !== void 0 && (c = c[o], Array.isArray(c) && (c = c[0])), c) {
				if (t >= 0 && t <= e.width - r && n >= 0 && n <= e.height - i) {
					V.bindFramebuffer(B.FRAMEBUFFER, c);
					let o = e.textures[s], l = o.format, u = o.type;
					e.textures.length > 1 && B.readBuffer(B.COLOR_ATTACHMENT0 + s);
					let d = Dt(o);
					if (d.__formatReadable === !1) throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");
					if (d.__typeReadable === !1) throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");
					let f = B.createBuffer();
					B.bindBuffer(B.PIXEL_PACK_BUFFER, f), B.bufferData(B.PIXEL_PACK_BUFFER, a.byteLength, B.STREAM_READ), B.readPixels(t, n, r, i, Je.convert(l), Je.convert(u), 0), B.bindBuffer(B.PIXEL_PACK_BUFFER, null);
					let p = N === null ? null : H.get(N).__webglFramebuffer;
					V.bindFramebuffer(B.FRAMEBUFFER, p);
					let m = B.fenceSync(B.SYNC_GPU_COMMANDS_COMPLETE, 0);
					return B.flush(), await jt(B, m, 4), B.bindBuffer(B.PIXEL_PACK_BUFFER, f), B.getBufferSubData(B.PIXEL_PACK_BUFFER, 0, a), B.bindBuffer(B.PIXEL_PACK_BUFFER, null), B.deleteBuffer(f), B.deleteSync(m), a;
				}
				throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.");
			}
		}, this.copyFramebufferToTexture = function(e, t = null, n = 0) {
			let r = 2 ** -n, i = Math.floor(e.image.width * r), a = Math.floor(e.image.height * r), o = t === null ? 0 : t.x, s = t === null ? 0 : t.y;
			U.setTexture2D(e, 0), B.copyTexSubImage2D(B.TEXTURE_2D, n, 0, 0, o, s, i, a), V.unbindTexture();
		}, this.copyTextureToTexture = function(e, t, n = null, r = null, i = 0, a = 0) {
			let o, s, c, l, u, d, f, p, m, h = e.isCompressedTexture ? e.mipmaps[a] : e.image;
			if (n !== null) o = n.max.x - n.min.x, s = n.max.y - n.min.y, c = n.isBox3 ? n.max.z - n.min.z : 1, l = n.min.x, u = n.min.y, d = n.isBox3 ? n.min.z : 0;
			else {
				let t = 2 ** -i;
				o = Math.floor(h.width * t), s = Math.floor(h.height * t), c = e.isDataArrayTexture ? h.depth : e.isData3DTexture ? Math.floor(h.depth * t) : 1, l = 0, u = 0, d = 0;
			}
			r === null ? (f = 0, p = 0, m = 0) : (f = r.x, p = r.y, m = r.z);
			let g = Je.convert(t.format), _ = Je.convert(t.type), v;
			t.isData3DTexture ? (U.setTexture3D(t, 0), v = B.TEXTURE_3D) : t.isDataArrayTexture || t.isCompressedArrayTexture ? (U.setTexture2DArray(t, 0), v = B.TEXTURE_2D_ARRAY) : (U.setTexture2D(t, 0), v = B.TEXTURE_2D), V.activeTexture(B.TEXTURE0), V.pixelStorei(B.UNPACK_FLIP_Y_WEBGL, t.flipY), V.pixelStorei(B.UNPACK_PREMULTIPLY_ALPHA_WEBGL, t.premultiplyAlpha), V.pixelStorei(B.UNPACK_ALIGNMENT, t.unpackAlignment);
			let y = V.getParameter(B.UNPACK_ROW_LENGTH), b = V.getParameter(B.UNPACK_IMAGE_HEIGHT), x = V.getParameter(B.UNPACK_SKIP_PIXELS), S = V.getParameter(B.UNPACK_SKIP_ROWS), C = V.getParameter(B.UNPACK_SKIP_IMAGES);
			V.pixelStorei(B.UNPACK_ROW_LENGTH, h.width), V.pixelStorei(B.UNPACK_IMAGE_HEIGHT, h.height), V.pixelStorei(B.UNPACK_SKIP_PIXELS, l), V.pixelStorei(B.UNPACK_SKIP_ROWS, u), V.pixelStorei(B.UNPACK_SKIP_IMAGES, d);
			let w = e.isDataArrayTexture || e.isData3DTexture, T = t.isDataArrayTexture || t.isData3DTexture;
			if (e.isDepthTexture) {
				let n = H.get(e), r = H.get(t), h = H.get(n.__renderTarget), g = H.get(r.__renderTarget);
				V.bindFramebuffer(B.READ_FRAMEBUFFER, h.__webglFramebuffer), V.bindFramebuffer(B.DRAW_FRAMEBUFFER, g.__webglFramebuffer);
				for (let n = 0; n < c; n++) w && (B.framebufferTextureLayer(B.READ_FRAMEBUFFER, B.COLOR_ATTACHMENT0, H.get(e).__webglTexture, i, d + n), B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER, B.COLOR_ATTACHMENT0, H.get(t).__webglTexture, a, m + n)), B.blitFramebuffer(l, u, l + o, u + s, f, p, f + o, p + s, B.DEPTH_BUFFER_BIT, B.NEAREST);
				V.bindFramebuffer(B.READ_FRAMEBUFFER, null), V.bindFramebuffer(B.DRAW_FRAMEBUFFER, null);
			} else if (i !== 0 || e.isRenderTargetTexture || H.has(e)) {
				let n = H.get(e), r = H.get(t);
				V.bindFramebuffer(B.READ_FRAMEBUFFER, k), V.bindFramebuffer(B.DRAW_FRAMEBUFFER, A);
				for (let e = 0; e < c; e++) w ? B.framebufferTextureLayer(B.READ_FRAMEBUFFER, B.COLOR_ATTACHMENT0, n.__webglTexture, i, d + e) : B.framebufferTexture2D(B.READ_FRAMEBUFFER, B.COLOR_ATTACHMENT0, B.TEXTURE_2D, n.__webglTexture, i), T ? B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER, B.COLOR_ATTACHMENT0, r.__webglTexture, a, m + e) : B.framebufferTexture2D(B.DRAW_FRAMEBUFFER, B.COLOR_ATTACHMENT0, B.TEXTURE_2D, r.__webglTexture, a), i === 0 ? T ? B.copyTexSubImage3D(v, a, f, p, m + e, l, u, o, s) : B.copyTexSubImage2D(v, a, f, p, l, u, o, s) : B.blitFramebuffer(l, u, l + o, u + s, f, p, f + o, p + s, B.COLOR_BUFFER_BIT, B.NEAREST);
				V.bindFramebuffer(B.READ_FRAMEBUFFER, null), V.bindFramebuffer(B.DRAW_FRAMEBUFFER, null);
			} else T ? e.isDataTexture || e.isData3DTexture ? B.texSubImage3D(v, a, f, p, m, o, s, c, g, _, h.data) : t.isCompressedArrayTexture ? B.compressedTexSubImage3D(v, a, f, p, m, o, s, c, g, h.data) : B.texSubImage3D(v, a, f, p, m, o, s, c, g, _, h) : e.isDataTexture ? B.texSubImage2D(B.TEXTURE_2D, a, f, p, o, s, g, _, h.data) : e.isCompressedTexture ? B.compressedTexSubImage2D(B.TEXTURE_2D, a, f, p, h.width, h.height, g, h.data) : B.texSubImage2D(B.TEXTURE_2D, a, f, p, o, s, g, _, h);
			V.pixelStorei(B.UNPACK_ROW_LENGTH, y), V.pixelStorei(B.UNPACK_IMAGE_HEIGHT, b), V.pixelStorei(B.UNPACK_SKIP_PIXELS, x), V.pixelStorei(B.UNPACK_SKIP_ROWS, S), V.pixelStorei(B.UNPACK_SKIP_IMAGES, C), a === 0 && t.generateMipmaps === !0 && t.mipmapsAutoUpdate === !0 && B.generateMipmap(v), V.unbindTexture();
		}, this.initRenderTarget = function(e) {
			H.get(e).__webglFramebuffer === void 0 && U.setupRenderTarget(e);
		}, this.initTexture = function(e) {
			e.isCubeTexture ? U.setTextureCube(e, 0) : e.isData3DTexture ? U.setTexture3D(e, 0) : e.isDataArrayTexture || e.isCompressedArrayTexture ? U.setTexture2DArray(e, 0) : U.setTexture2D(e, 0), V.unbindTexture();
		}, this.resetState = function() {
			j = 0, M = 0, N = null, V.reset(), Ye.reset();
		}, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
	}
	get coordinateSystem() {
		return St;
	}
	get outputColorSpace() {
		return this._outputColorSpace;
	}
	set outputColorSpace(e) {
		this._outputColorSpace = e;
		let t = this.getContext();
		t.drawingBufferColorSpace = hn._getDrawingBufferColorSpace(e), t.unpackColorSpace = hn._getUnpackColorSpace();
	}
};
// src/geometry/cubist.ts
function dl(e, t) {
	let n = Math.sin(e * 127.1 + t * 311.7 + .5) * 43758.5453;
	return n - Math.floor(n);
}
function fl(e, t) {
	let n = Math.max(0, Math.min(1, t.amount));
	if (n <= 0) return e;
	let r = e.vertexCount, i = /* @__PURE__ */ new Map(), a = (t) => Math.round(e.info[4 * t]) * 1e5 + Math.round(e.surf[4 * t]);
	for (let t = 0; t < r; t++) {
		let n = a(t);
		i.has(n) || i.set(n, Math.round(e.surf[4 * t + 3]));
	}
	let o = [...i.keys()].sort((e, t) => e - t), s = [];
	for (let e = 0; e < o.length;) {
		let t = i.get(o[e]), n = e;
		for (; n + 1 < o.length && o[n + 1] === o[n] + 1 && i.get(o[n + 1]) === t;) n++;
		t > 0 && n - e >= 2 && s.push({
			chain: Math.floor(o[e] / 1e5),
			first: o[e] % 1e5,
			last: o[n] % 1e5,
			c: [
				0,
				0,
				0
			],
			cnt: 0,
			R: []
		}), e = n + 1;
	}
	if (!s.length) return e;
	let c = (e, t) => s.findIndex((n) => n.chain === e && t >= n.first - .5 && t <= n.last + .5), l = new Int32Array(r).fill(-1);
	for (let t = 0; t < r; t++) {
		let n = c(Math.round(e.info[4 * t]), e.surf[4 * t]);
		if (l[t] = n, n >= 0) {
			let r = s[n];
			r.c[0] += e.centers[3 * t], r.c[1] += e.centers[3 * t + 1], r.c[2] += e.centers[3 * t + 2], r.cnt++;
		}
	}
	s.forEach((e, r) => {
		e.c = [
			e.c[0] / e.cnt,
			e.c[1] / e.cnt,
			e.c[2] / e.cnt
		];
		let i = dl(r * 3 + 1, t.seed) * 2 - 1, a = dl(r * 3 + 2, t.seed) * Math.PI * 2, o = Math.sqrt(1 - i * i), s = [
			o * Math.cos(a),
			o * Math.sin(a),
			i
		], c = dl(r * 3 + 3, t.seed) * 2 - 1, l = n * .5 * (c < 0 ? -1 : 1) * (.5 + .5 * Math.abs(c)), u = Math.cos(l), d = Math.sin(l), f = 1 - u, [p, m, h] = s;
		e.R = [
			f * p * p + u,
			f * p * m - d * h,
			f * p * h + d * m,
			f * p * m + d * h,
			f * m * m + u,
			f * m * h - d * p,
			f * p * h - d * m,
			f * m * h + d * p,
			f * h * h + u
		];
	});
	let u = (e, t, n, r) => {
		let i = t[n] - e.c[0], a = t[n + 1] - e.c[1], o = t[n + 2] - e.c[2], s = e.R;
		r[0] = e.c[0] + s[0] * i + s[1] * a + s[2] * o, r[1] = e.c[1] + s[3] * i + s[4] * a + s[5] * o, r[2] = e.c[2] + s[6] * i + s[7] * a + s[8] * o;
	}, d = new Float32Array(e.positions), f = new Float32Array(e.centers), p = [
		0,
		0,
		0
	], m = [
		0,
		0,
		0
	], h = (e, t, n, r, i, a) => {
		if (!(r < 0 && i < 0)) {
			r >= 0 ? u(s[r], e, 3 * n, p) : (p[0] = e[3 * n], p[1] = e[3 * n + 1], p[2] = e[3 * n + 2]), i >= 0 ? u(s[i], e, 3 * n, m) : (m[0] = e[3 * n], m[1] = e[3 * n + 1], m[2] = e[3 * n + 2]);
			for (let e = 0; e < 3; e++) t[3 * n + e] = p[e] + (m[e] - p[e]) * a;
		}
	};
	for (let t = 0; t < r; t++) {
		let n = l[t], r = l[t], i = 0;
		if (n < 0) {
			let a = Math.round(e.info[4 * t]), o = e.surf[4 * t], c = -1, l = -1;
			for (let e = 0; e < s.length; e++) s[e].chain === a && (s[e].last < o && (c < 0 || s[e].last > s[c].last) && (c = e), s[e].first > o && (l < 0 || s[e].first < s[l].first) && (l = e));
			if (c >= 0 && l >= 0) {
				let e = s[c].last + .5, t = s[l].first - .5, a = Math.max(0, Math.min(1, (o - e) / Math.max(1e-6, t - e)));
				n = c, r = l, i = a * a * (3 - 2 * a);
			} else n = r = c >= 0 ? c : l;
		}
		h(e.positions, d, t, n, r, i), h(e.centers, f, t, n, r, i);
	}
	return {
		...e,
		positions: d,
		centers: f
	};
}
// node_modules/three/examples/jsm/controls/TrackballControls.js
var pl = { type: "change" }, ml = { type: "start" }, hl = { type: "end" }, gl = 1e-6, _l = {
	NONE: -1,
	ROTATE: 0,
	ZOOM: 1,
	PAN: 2,
	TOUCH_ROTATE: 3,
	TOUCH_ZOOM_PAN: 4
}, vl = new q(), yl = new q(), bl = new J(), xl = new J(), Sl = new J(), Cl = new cn(), wl = new J(), Tl = new J(), El = new J(), Dl = new J(), Ol = class extends Za {
	constructor(e, t = null) {
		super(e, t), this.screen = {
			left: 0,
			top: 0,
			width: 0,
			height: 0
		}, this.rotateSpeed = 1, this.zoomSpeed = 1.2, this.panSpeed = .3, this.rollSpeed = 1, this.noRotate = !1, this.noZoom = !1, this.noPan = !1, this.multiTouchRoll = !1, this.staticMoving = !1, this.dynamicDampingFactor = .2, this.minDistance = 0, this.maxDistance = Infinity, this.minZoom = 0, this.maxZoom = Infinity, this.keys = [
			"KeyA",
			"KeyS",
			"KeyD"
		], this.mouseButtons = {
			LEFT: I.ROTATE,
			MIDDLE: I.DOLLY,
			RIGHT: I.PAN
		}, this.target = new J(), this.state = _l.NONE, this.keyState = _l.NONE, this._lastPosition = new J(), this._lastUp = new J(), this._lastZoom = 1, this._touchZoomDistanceStart = 0, this._touchZoomDistanceEnd = 0, this._touchRollAngle = 0, this._touchRollPointerIds = "", this._lastAngle = 0, this._lastRollAngle = 0, this._eye = new J(), this._movePrev = new q(), this._moveCurr = new q(), this._lastAxis = new J(), this._zoomStart = new q(), this._zoomEnd = new q(), this._panStart = new q(), this._panEnd = new q(), this._pointers = [], this._pointerPositions = {}, this._onPointerMove = Al.bind(this), this._onPointerDown = kl.bind(this), this._onPointerUp = jl.bind(this), this._onPointerCancel = Ml.bind(this), this._onContextMenu = zl.bind(this), this._onMouseWheel = Rl.bind(this), this._onKeyDown = Pl.bind(this), this._onKeyUp = Nl.bind(this), this._onTouchStart = Bl.bind(this), this._onTouchMove = Vl.bind(this), this._onTouchEnd = Hl.bind(this), this._onMouseDown = Fl.bind(this), this._onMouseMove = Il.bind(this), this._onMouseUp = Ll.bind(this), this._target0 = this.target.clone(), this._position0 = this.object.position.clone(), this._up0 = this.object.up.clone(), this._zoom0 = this.object.zoom, t !== null && (this.connect(t), this.handleResize()), this.update();
	}
	connect(e) {
		super.connect(e), window.addEventListener("keydown", this._onKeyDown), window.addEventListener("keyup", this._onKeyUp), this.domElement.addEventListener("pointerdown", this._onPointerDown), this.domElement.addEventListener("pointercancel", this._onPointerCancel), this.domElement.addEventListener("wheel", this._onMouseWheel, { passive: !1 }), this.domElement.addEventListener("contextmenu", this._onContextMenu), this.domElement.style.touchAction = "none";
	}
	disconnect() {
		window.removeEventListener("keydown", this._onKeyDown), window.removeEventListener("keyup", this._onKeyUp), this.domElement.removeEventListener("pointerdown", this._onPointerDown), this.domElement.ownerDocument.removeEventListener("pointermove", this._onPointerMove), this.domElement.ownerDocument.removeEventListener("pointerup", this._onPointerUp), this.domElement.removeEventListener("pointercancel", this._onPointerCancel), this.domElement.removeEventListener("wheel", this._onMouseWheel), this.domElement.removeEventListener("contextmenu", this._onContextMenu), this.domElement.style.touchAction = "";
	}
	dispose() {
		this.disconnect();
	}
	handleResize() {
		let e = this.domElement.getBoundingClientRect(), t = this.domElement.ownerDocument.documentElement;
		this.screen.left = e.left + window.pageXOffset - t.clientLeft, this.screen.top = e.top + window.pageYOffset - t.clientTop, this.screen.width = e.width, this.screen.height = e.height;
	}
	update() {
		if (this._eye.subVectors(this.object.position, this.target), this.noRotate || (this._rotateCamera(), this.multiTouchRoll === !0 && this._rollCamera()), this.noZoom || this._zoomCamera(), this.noPan || this._panCamera(), this.object.position.addVectors(this.target, this._eye), this.object.isPerspectiveCamera) {
			this._checkDistances(), this.object.lookAt(this.target);
			let e = this._lastPosition.distanceToSquared(this.object.position) > gl, t = this._lastUp.distanceToSquared(this.object.up) > gl;
			(e || t) && (this.dispatchEvent(pl), this._lastPosition.copy(this.object.position), this._lastUp.copy(this.object.up));
		} else if (this.object.isOrthographicCamera) {
			this.object.lookAt(this.target);
			let e = this._lastPosition.distanceToSquared(this.object.position) > gl, t = this._lastUp.distanceToSquared(this.object.up) > gl, n = this._lastZoom !== this.object.zoom;
			(e || t || n) && (this.dispatchEvent(pl), this._lastPosition.copy(this.object.position), this._lastUp.copy(this.object.up), this._lastZoom = this.object.zoom);
		} else console.warn("THREE.TrackballControls: Unsupported camera type.");
	}
	reset() {
		this.state = _l.NONE, this.keyState = _l.NONE, this.target.copy(this._target0), this.object.position.copy(this._position0), this.object.up.copy(this._up0), this.object.zoom = this._zoom0, this.object.updateProjectionMatrix(), this._eye.subVectors(this.object.position, this.target), this.object.lookAt(this.target), this.dispatchEvent(pl), this._lastPosition.copy(this.object.position), this._lastUp.copy(this.object.up), this._lastZoom = this.object.zoom;
	}
	_panCamera() {
		if (yl.copy(this._panEnd).sub(this._panStart), yl.lengthSq()) {
			if (this.object.isOrthographicCamera) {
				let e = (this.object.right - this.object.left) / this.object.zoom / this.domElement.clientWidth, t = (this.object.top - this.object.bottom) / this.object.zoom / this.domElement.clientWidth;
				yl.x *= e, yl.y *= t;
			}
			yl.multiplyScalar(this._eye.length() * this.panSpeed), xl.copy(this._eye).cross(this.object.up).setLength(yl.x), xl.add(bl.copy(this.object.up).setLength(yl.y)), this.object.position.add(xl), this.target.add(xl), this.staticMoving ? this._panStart.copy(this._panEnd) : this._panStart.add(yl.subVectors(this._panEnd, this._panStart).multiplyScalar(this.dynamicDampingFactor));
		}
	}
	_rotateCamera() {
		Dl.set(this._moveCurr.x - this._movePrev.x, this._moveCurr.y - this._movePrev.y, 0);
		let e = Dl.length();
		e ? (this._eye.copy(this.object.position).sub(this.target), wl.copy(this._eye).normalize(), Tl.copy(this.object.up).normalize(), El.crossVectors(Tl, wl).normalize(), Tl.setLength(this._moveCurr.y - this._movePrev.y), El.setLength(this._moveCurr.x - this._movePrev.x), Dl.copy(Tl.add(El)), Sl.crossVectors(Dl, this._eye).normalize(), e *= this.rotateSpeed, Cl.setFromAxisAngle(Sl, e), this._eye.applyQuaternion(Cl), this.object.up.applyQuaternion(Cl), this._lastAxis.copy(Sl), this._lastAngle = e) : !this.staticMoving && this._lastAngle && (this._lastAngle *= Math.sqrt(1 - this.dynamicDampingFactor), this._eye.copy(this.object.position).sub(this.target), Cl.setFromAxisAngle(this._lastAxis, this._lastAngle), this._eye.applyQuaternion(Cl), this.object.up.applyQuaternion(Cl)), this._movePrev.copy(this._moveCurr);
	}
	_rollCamera() {
		let e = this._getTouchRollAngle();
		if (e) this._lastRollAngle = e * this.rollSpeed;
		else if (!this.staticMoving && this._lastRollAngle) this._lastRollAngle *= Math.sqrt(1 - this.dynamicDampingFactor);
		else return;
		wl.copy(this._eye).normalize(), Cl.setFromAxisAngle(wl, this._lastRollAngle), this.object.up.applyQuaternion(Cl);
	}
	_getTouchRollAngle() {
		let e = this._pointers[0], t = this._pointers[1];
		if (t === void 0 || e.pointerType !== "touch" || t.pointerType !== "touch") return this._touchRollPointerIds = "", 0;
		let n = `${e.pointerId},${t.pointerId}`, r = this._pointerPositions[e.pointerId], i = this._pointerPositions[t.pointerId], a = Math.atan2(i.y - r.y, i.x - r.x);
		if (n !== this._touchRollPointerIds) return this._touchRollPointerIds = n, this._touchRollAngle = a, 0;
		let o = a - this._touchRollAngle;
		return this._touchRollAngle = a, o > Math.PI ? o -= 2 * Math.PI : o < -Math.PI && (o += 2 * Math.PI), o;
	}
	_zoomCamera() {
		let e;
		this.state === _l.TOUCH_ZOOM_PAN ? (e = this._touchZoomDistanceStart / this._touchZoomDistanceEnd, this._touchZoomDistanceStart = this._touchZoomDistanceEnd, this.object.isPerspectiveCamera ? this._eye.multiplyScalar(e) : this.object.isOrthographicCamera ? (this.object.zoom = sn.clamp(this.object.zoom / e, this.minZoom, this.maxZoom), this._lastZoom !== this.object.zoom && this.object.updateProjectionMatrix()) : console.warn("THREE.TrackballControls: Unsupported camera type")) : (e = 1 + (this._zoomEnd.y - this._zoomStart.y) * this.zoomSpeed, e !== 1 && e > 0 && (this.object.isPerspectiveCamera ? this._eye.multiplyScalar(e) : this.object.isOrthographicCamera ? (this.object.zoom = sn.clamp(this.object.zoom / e, this.minZoom, this.maxZoom), this._lastZoom !== this.object.zoom && this.object.updateProjectionMatrix()) : console.warn("THREE.TrackballControls: Unsupported camera type")), this.staticMoving ? this._zoomStart.copy(this._zoomEnd) : this._zoomStart.y += (this._zoomEnd.y - this._zoomStart.y) * this.dynamicDampingFactor);
	}
	_getMouseOnScreen(e, t) {
		return vl.set((e - this.screen.left) / this.screen.width, (t - this.screen.top) / this.screen.height), vl;
	}
	_getMouseOnCircle(e, t) {
		return vl.set((e - this.screen.width * .5 - this.screen.left) / (this.screen.width * .5), (this.screen.height + 2 * (this.screen.top - t)) / this.screen.width), vl;
	}
	_addPointer(e) {
		this._pointers.push(e);
	}
	_removePointer(e) {
		delete this._pointerPositions[e.pointerId];
		for (let t = 0; t < this._pointers.length; t++) if (this._pointers[t].pointerId == e.pointerId) {
			this._pointers.splice(t, 1);
			return;
		}
	}
	_trackPointer(e) {
		let t = this._pointerPositions[e.pointerId];
		t === void 0 && (t = new q(), this._pointerPositions[e.pointerId] = t), t.set(e.pageX, e.pageY);
	}
	_getSecondPointerPosition(e) {
		let t = e.pointerId === this._pointers[0].pointerId ? this._pointers[1] : this._pointers[0];
		return this._pointerPositions[t.pointerId];
	}
	_checkDistances() {
		this.noZoom && this.noPan || (this._eye.lengthSq() > this.maxDistance * this.maxDistance && (this.object.position.addVectors(this.target, this._eye.setLength(this.maxDistance)), this._zoomStart.copy(this._zoomEnd)), this._eye.lengthSq() < this.minDistance * this.minDistance && (this.object.position.addVectors(this.target, this._eye.setLength(this.minDistance)), this._zoomStart.copy(this._zoomEnd)));
	}
};
function kl(e) {
	this.enabled !== !1 && (this._pointers.length === 0 && (this.domElement.setPointerCapture(e.pointerId), this.domElement.ownerDocument.addEventListener("pointermove", this._onPointerMove), this.domElement.ownerDocument.addEventListener("pointerup", this._onPointerUp)), this._addPointer(e), e.pointerType === "touch" ? this._onTouchStart(e) : this._onMouseDown(e));
}
function Al(e) {
	this.enabled !== !1 && (e.pointerType === "touch" ? this._onTouchMove(e) : this._onMouseMove(e));
}
function jl(e) {
	this.enabled !== !1 && (e.pointerType === "touch" ? this._onTouchEnd(e) : this._onMouseUp(), this._removePointer(e), this._pointers.length === 0 && (this.domElement.releasePointerCapture(e.pointerId), this.domElement.ownerDocument.removeEventListener("pointermove", this._onPointerMove), this.domElement.ownerDocument.removeEventListener("pointerup", this._onPointerUp)));
}
function Ml(e) {
	this._removePointer(e);
}
function Nl() {
	this.enabled !== !1 && (this.keyState = _l.NONE, window.addEventListener("keydown", this._onKeyDown));
}
function Pl(e) {
	this.enabled !== !1 && (window.removeEventListener("keydown", this._onKeyDown), this.keyState === _l.NONE && (e.code === this.keys[_l.ROTATE] && !this.noRotate ? this.keyState = _l.ROTATE : e.code === this.keys[_l.ZOOM] && !this.noZoom ? this.keyState = _l.ZOOM : e.code === this.keys[_l.PAN] && !this.noPan && (this.keyState = _l.PAN)));
}
function Fl(e) {
	let t;
	switch (e.button) {
		case 0:
			t = this.mouseButtons.LEFT;
			break;
		case 1:
			t = this.mouseButtons.MIDDLE;
			break;
		case 2:
			t = this.mouseButtons.RIGHT;
			break;
		default: t = -1;
	}
	switch (t) {
		case I.DOLLY:
			this.state = _l.ZOOM;
			break;
		case I.ROTATE:
			this.state = _l.ROTATE;
			break;
		case I.PAN:
			this.state = _l.PAN;
			break;
		default: this.state = _l.NONE;
	}
	let n = this.keyState === _l.NONE ? this.state : this.keyState;
	n === _l.ROTATE && !this.noRotate ? (this._moveCurr.copy(this._getMouseOnCircle(e.pageX, e.pageY)), this._movePrev.copy(this._moveCurr)) : n === _l.ZOOM && !this.noZoom ? (this._zoomStart.copy(this._getMouseOnScreen(e.pageX, e.pageY)), this._zoomEnd.copy(this._zoomStart)) : n === _l.PAN && !this.noPan && (this._panStart.copy(this._getMouseOnScreen(e.pageX, e.pageY)), this._panEnd.copy(this._panStart)), this.dispatchEvent(ml);
}
function Il(e) {
	let t = this.keyState === _l.NONE ? this.state : this.keyState;
	t === _l.ROTATE && !this.noRotate ? this._moveCurr.copy(this._getMouseOnCircle(e.pageX, e.pageY)) : t === _l.ZOOM && !this.noZoom ? this._zoomEnd.copy(this._getMouseOnScreen(e.pageX, e.pageY)) : t === _l.PAN && !this.noPan && this._panEnd.copy(this._getMouseOnScreen(e.pageX, e.pageY));
}
function Ll() {
	this.state = _l.NONE, this.dispatchEvent(hl);
}
function Rl(e) {
	if (this.enabled !== !1 && this.noZoom !== !0) {
		switch (e.preventDefault(), e.deltaMode) {
			case 2:
				this._zoomStart.y -= e.deltaY * .025;
				break;
			case 1:
				this._zoomStart.y -= e.deltaY * .01;
				break;
			default: this._zoomStart.y -= e.deltaY * 25e-5;
		}
		this.dispatchEvent(ml), this.dispatchEvent(hl);
	}
}
function zl(e) {
	this.enabled !== !1 && e.preventDefault();
}
function Bl(e) {
	switch (this._trackPointer(e), this._pointers.length) {
		case 1:
			this.state = _l.TOUCH_ROTATE, this._moveCurr.copy(this._getMouseOnCircle(this._pointers[0].pageX, this._pointers[0].pageY)), this._movePrev.copy(this._moveCurr);
			break;
		default:
			this.state = _l.TOUCH_ZOOM_PAN;
			let e = this._pointers[0].pageX - this._pointers[1].pageX, t = this._pointers[0].pageY - this._pointers[1].pageY;
			this._touchZoomDistanceEnd = this._touchZoomDistanceStart = Math.sqrt(e * e + t * t);
			let n = (this._pointers[0].pageX + this._pointers[1].pageX) / 2, r = (this._pointers[0].pageY + this._pointers[1].pageY) / 2;
			this._panStart.copy(this._getMouseOnScreen(n, r)), this._panEnd.copy(this._panStart);
	}
	this.dispatchEvent(ml);
}
function Vl(e) {
	switch (this._trackPointer(e), this._pointers.length) {
		case 1:
			this._moveCurr.copy(this._getMouseOnCircle(e.pageX, e.pageY));
			break;
		default:
			let t = this._getSecondPointerPosition(e), n = e.pageX - t.x, r = e.pageY - t.y;
			this._touchZoomDistanceEnd = Math.sqrt(n * n + r * r);
			let i = (e.pageX + t.x) / 2, a = (e.pageY + t.y) / 2;
			this._panEnd.copy(this._getMouseOnScreen(i, a));
	}
}
function Hl(e) {
	switch (this._pointers.length) {
		case 0:
			this.state = _l.NONE;
			break;
		case 1:
			this.state = _l.TOUCH_ROTATE, this._moveCurr.copy(this._getMouseOnCircle(e.pageX, e.pageY)), this._movePrev.copy(this._moveCurr);
			break;
		case 2:
			this.state = _l.TOUCH_ZOOM_PAN;
			for (let t = 0; t < this._pointers.length; t++) if (this._pointers[t].pointerId !== e.pointerId) {
				let e = this._pointerPositions[this._pointers[t].pointerId];
				this._moveCurr.copy(this._getMouseOnCircle(e.x, e.y)), this._movePrev.copy(this._moveCurr);
				break;
			}
	}
	this.dispatchEvent(hl);
}
// src/geometry/ribbon.ts
var Ul = (e, t) => [
	e[0] - t[0],
	e[1] - t[1],
	e[2] - t[2]
], Wl = (e, t) => [
	e[0] + t[0],
	e[1] + t[1],
	e[2] + t[2]
], Q = (e, t) => [
	e[0] * t,
	e[1] * t,
	e[2] * t
], Gl = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Kl = (e, t) => [
	e[1] * t[2] - e[2] * t[1],
	e[2] * t[0] - e[0] * t[2],
	e[0] * t[1] - e[1] * t[0]
], ql = (e) => Math.hypot(e[0], e[1], e[2]), Jl = (e) => {
	let t = ql(e) || 1;
	return [
		e[0] / t,
		e[1] / t,
		e[2] / t
	];
}, Yl = (e, t, n) => [
	e[0] + (t[0] - e[0]) * n,
	e[1] + (t[1] - e[1]) * n,
	e[2] + (t[2] - e[2]) * n
], Xl = (e) => e * e * (3 - 2 * e), Zl = {
	C: 0,
	H: 1,
	E: 2
}, Ql = {
	samplesPerResidue: 8,
	profileSegments: 16,
	helixWidth: 2.3,
	helixThickness: .42,
	strandWidth: 2,
	strandThickness: .5,
	arrowWidth: 3.4,
	coilRadius: .32,
	flatness: 6,
	helixFlatness: void 0,
	coilWidth: 0,
	coilThickness: 0,
	coilFlatness: 2,
	cornerProfile: !1,
	blockEnds: !1,
	bulges: [],
	smooth: {},
	exaggerate: 0,
	outline: {},
	path: void 0,
	curl: void 0,
	wave: void 0,
	frame: void 0,
	face: "helix",
	faceDir: [
		0,
		0,
		0
	],
	sharp: !1,
	runs: !1,
	gap: 0,
	nucleicWidth: 0,
	nucleicThickness: 0,
	baseWidth: 1.7
};
function $l(e, t) {
	if (t === 1) return e;
	let n = { ...e };
	for (let r of [
		"helixWidth",
		"strandWidth",
		"arrowWidth"
	]) n[r] = (e[r] ?? Ql[r]) * t;
	if (e.coilWidth && (n.coilWidth = e.coilWidth * (.5 + .5 * t)), e.outline) {
		let r = (e) => e && {
			...e,
			max: (e.max ?? 14) * t
		};
		n.outline = {
			helix: r(e.outline.helix),
			strand: r(e.outline.strand),
			coil: r(e.outline.coil)
		};
	}
	return e.curl && (n.curl = {
		...e.curl,
		radius: e.curl.radius * t
	}), e.wave && (n.wave = {
		...e.wave,
		amp: e.wave.amp * t
	}), n;
}
function eu(e) {
	let t = [], n = e.coords;
	for (let r of e.chains) {
		let i = r.residueStart;
		for (let a = r.residueStart; a < r.residueEnd; a++) {
			let o = a + 1, s = o >= r.residueEnd;
			if (!s) {
				let t = e.residues[a].ca, r = e.residues[o].ca, i = e.residues[a].kind === "nucleic";
				s = e.residues[o].kind !== e.residues[a].kind || Math.hypot(n[3 * t] - n[3 * r], n[3 * t + 1] - n[3 * r + 1], n[3 * t + 2] - n[3 * r + 2]) > (i ? 8.5 : 4.3);
			}
			s && (t.push({
				chainIndex: r.index,
				first: i,
				last: a
			}), i = o);
		}
	}
	return t;
}
function tu(e, t = {}) {
	let n = {
		...Ql,
		...t
	}, r = Math.max(2, Math.round(n.samplesPerResidue / 2) * 2), i = n.profileSegments, a = [], o = [], s = [], c = [], l = [], u = [], d = [], f = [], p = [], m = [0, 0], h = eu(e), g = 0, _ = (t) => [
		e.coords[3 * t],
		e.coords[3 * t + 1],
		e.coords[3 * t + 2]
	], v = [
		0,
		0,
		0,
		0
	], y = [
		0,
		0,
		0
	], b = (e) => {
		v = [
			d[4 * e],
			d[4 * e + 1],
			d[4 * e + 2],
			d[4 * e + 3]
		], m = [p[2 * e], p[2 * e + 1]], y = [
			f[3 * e],
			f[3 * e + 1],
			f[3 * e + 2]
		];
	}, x = (e, t, n, r, i) => (d.push(...v), p.push(m[0], m[1]), f.push(y[0], y[1], y[2]), a.push(e[0], e[1], e[2]), o.push(t[0], t[1], t[2]), s.push(...n), c.push(...r), l.push(i[0], i[1], i[2]), a.length / 3 - 1);
	for (let t = 0; t < h.length; t++) {
		let o = h[t];
		t > 0 && h[t - 1].chainIndex === o.chainIndex && g++;
		let d = o.last - o.first + 1, p = e.residues.slice(o.first, o.last + 1);
		if (d < 2) continue;
		let S = p.map((e) => e.ss), C = p.map((e) => _(e.ca)), w = p[0].kind === "nucleic", T = C.map((e, t) => S[t] === "E" && t > 0 && t < d - 1 && S[t - 1] === "E" && S[t + 1] === "E" ? Q(Wl(Wl(C[t - 1], C[t + 1]), Q(e, 2)), .25) : e), E = w ? {} : n.smooth ?? {}, D = S.map((e) => e === "H" ? E.helix ?? 0 : e === "E" ? E.strand ?? 0 : E.coil ?? 0), O = Math.max(E.helix ?? 0, E.strand ?? 0, E.coil ?? 0);
		for (let e = 0; e < O; e++) {
			let t = T.map((e) => [
				e[0],
				e[1],
				e[2]
			]);
			for (let n = 1; n < d - 1; n++) e < D[n] && (T[n] = Q(Wl(Wl(t[n - 1], t[n + 1]), Q(t[n], 2)), .25));
		}
		if (n.exaggerate > 0 && !w) {
			let e = T.map((e) => [
				e[0],
				e[1],
				e[2]
			]);
			for (let t = 0; t < 5; t++) {
				let t = e.map((e) => [
					e[0],
					e[1],
					e[2]
				]);
				for (let n = 1; n < d - 1; n++) e[n] = Q(Wl(Wl(t[n - 1], t[n + 1]), Q(t[n], 2)), .25);
			}
			for (let t = 1; t < d - 1; t++) T[t] = Wl(T[t], Q(Ul(T[t], e[t]), n.exaggerate));
		}
		let k = Array(d), A = Array(d);
		for (let e = 0; e < d;) {
			let t = e;
			for (; t + 1 < d && S[t + 1] === S[e];) t++;
			for (let n = e; n <= t; n++) k[n] = e, A[n] = t;
			e = t + 1;
		}
		let j = Array(d).fill(!1), M = n.frame;
		if (M && !w && (n.path || n.curl || n.wave)) {
			let e = T.map((e) => [
				Gl(e, M[0]),
				Gl(e, M[1]),
				Gl(e, M[2])
			]), t = (e, t, n) => [
				e[0] + (t[0] - e[0]) * n,
				e[1] + (t[1] - e[1]) * n,
				e[2] + (t[2] - e[2]) * n
			], r = (e) => S[e] !== "C" && A[e] - k[e] >= 2;
			if (n.path) {
				for (let i = 0; i < d; i = A[i] + 1) {
					if (!r(i) || n.path !== "manhattan" && S[i] === "H" && (E.helix ?? 0) < 4) continue;
					let a = k[i], o = A[i], s = [...e[a]], c = [...e[o]];
					if (n.path === "manhattan") {
						let e = [
							(s[0] + c[0]) / 2,
							(s[1] + c[1]) / 2,
							0
						];
						Math.abs(c[0] - s[0]) >= Math.abs(c[1] - s[1]) ? (s[1] = e[1], c[1] = e[1]) : (s[0] = e[0], c[0] = e[0]);
					}
					for (let n = a; n <= o; n++) e[n] = t(s, c, (n - a) / (o - a));
					for (let e = a; e < o; e++) j[e] = !0;
				}
				for (let i = 0; i < d; i = A[i] + 1) {
					if (r(i)) continue;
					let a = k[i], o = A[i];
					for (; a > 0 && !r(a - 1);) a--;
					for (; o < d - 1 && !r(o + 1);) o++;
					i = o;
					let s = Math.max(0, a - 1), c = Math.min(d - 1, o + 1);
					if (c - s < 2) continue;
					let l = e[s], u = e[c], f = Math.round((s + c) / 2), p = -1;
					for (let n = a; n <= o; n++) {
						let r = t(l, u, (n - s) / (c - s)), i = Math.hypot(e[n][0] - r[0], e[n][1] - r[1], e[n][2] - r[2]);
						i > p && (p = i, f = n);
					}
					let m = [...e[f]], h = Math.min(c - 1, Math.max(s + 1, Math.round((s + c) / 2)));
					for (let e = s; e < c; e++) j[e] = !0;
					for (let r = a; r <= o; r++) if (n.path === "manhattan") {
						let t = (r - s) / (c - s);
						e[r] = r <= h ? [
							l[0] + (u[0] - l[0]) * (r - s) / (h - s),
							l[1],
							l[2] + (u[2] - l[2]) * t
						] : [
							u[0],
							l[1] + (u[1] - l[1]) * (r - h) / (c - h),
							l[2] + (u[2] - l[2]) * t
						];
					} else e[r] = r <= f ? t(l, m, (r - s) / Math.max(1, f - s)) : t(m, u, (r - f) / Math.max(1, c - f));
				}
			}
			if (n.curl) for (let t = 0; t < d; t = A[t] + 1) {
				if (S[t] !== "C") continue;
				let r = k[t], i = A[t], a = i - r + 1;
				if (a < 5) continue;
				let o = Math.min(n.curl.radius, a * .45), s = n.curl.turns ?? 1, c = (r * 7 + a) % 2 == 0 ? 1 : -1;
				for (let e = Math.max(0, r - 1); e <= Math.min(d - 2, i); e++) j[e] = !1;
				for (let t = r; t <= i; t++) {
					let n = (t - r + .5) / a, i = o * Math.sin(Math.PI * n), l = c * 2 * Math.PI * s * n;
					e[t] = [
						e[t][0] + i * Math.cos(l) - i * 0,
						e[t][1] + i * Math.sin(l),
						e[t][2] + .6 * i * (n - .5)
					];
				}
			}
			if (n.wave) {
				let t = e.map((t, r) => {
					let i = Ul(e[Math.min(d - 1, r + 1)], e[Math.max(0, r - 1)]), a = Math.hypot(i[0], i[1]) || 1, s = n.wave.amp * Math.sin(2 * Math.PI * (o.first + r) / n.wave.period) * Math.min(1, Math.min(r, d - 1 - r) / 2);
					return [
						t[0] - i[1] / a * s,
						t[1] + i[0] / a * s,
						t[2]
					];
				});
				for (let n = 0; n < d; n++) e[n] = t[n];
				j.fill(!1);
			}
			for (let t = 0; t < d; t++) T[t] = Wl(Wl(Q(M[0], e[t][0]), Q(M[1], e[t][1])), Q(M[2], e[t][2]));
		}
		let N = Array(d).fill(0);
		for (let e = 0; e < d; e = A[e] + 1) {
			let t = 3;
			for (let n = k[e]; n < A[e]; n++) t += ql(Ul(T[n + 1], T[n]));
			for (let n = k[e]; n <= A[e]; n++) N[n] = t;
		}
		let P = p.map((t, n) => {
			let r = C[Math.max(0, n - 1)], i = C[Math.min(d - 1, n + 1)], a = Jl(Ul(i, r)), o;
			if (!e.caOnly && t.c >= 0 && t.o >= 0) o = Ul(_(t.o), _(t.c));
			else {
				let e = Ul(i, C[n]);
				o = Kl(Ul(C[n], r), e), ql(o) < .001 && (o = Kl(a, [
					0,
					0,
					1
				]));
			}
			return o = Ul(o, Q(a, Gl(o, a))), ql(o) < 1e-4 && (o = Kl(a, Math.abs(a[0]) < .9 ? [
				1,
				0,
				0
			] : [
				0,
				1,
				0
			])), Jl(o);
		});
		for (let e = 0; e < d;) {
			if (S[e] !== "H") {
				e++;
				continue;
			}
			let t = e;
			for (; t + 1 < d && S[t + 1] === "H";) t++;
			let n = 0;
			for (let r = Math.max(1, e); r <= Math.min(d - 2, t); r++) {
				let e = Ul(Q(Wl(C[r - 1], C[r + 1]), .5), C[r]), t = Jl(Ul(C[r + 1], C[r - 1]));
				n += Gl(Kl(t, P[r]), e) > 0 ? 1 : -1;
			}
			for (let r = e; r <= t; r++) r > e && Gl(P[r], P[r - 1]) < 0 && (P[r] = Q(P[r], -1)), n > 0 && (P[r] = Q(P[r], -1));
			e = t + 1;
		}
		if (w) {
			d > 2 && (P[0] = P[1], P[d - 1] = P[d - 2]);
			for (let e = 1; e < d; e++) Gl(P[e], P[e - 1]) < 0 && (P[e] = Q(P[e], -1));
			for (let e = 0; e < 2; e++) {
				let e = P.map((e) => [
					e[0],
					e[1],
					e[2]
				]);
				for (let t = 1; t < d - 1; t++) P[t] = Jl(Wl(Wl(e[t - 1], e[t + 1]), Q(e[t], 2)));
			}
			let e = 0;
			for (let t = 1; t < d - 1; t++) {
				let n = Ul(Q(Wl(C[t - 1], C[t + 1]), .5), C[t]);
				e += Gl(Kl(Jl(Ul(C[t + 1], C[t - 1])), P[t]), n);
			}
			if (e > 0) for (let e = 0; e < d; e++) P[e] = Q(P[e], -1);
		}
		for (let e = 1; e < d; e++) S[e] !== "H" && Gl(P[e], P[e - 1]) < 0 && (P[e] = Q(P[e], -1));
		let F = n.coilWidth > 0, I = P.map((e, t) => (S[t] === "E" || F && S[t] === "C") && t > 0 && t < d - 1 ? Jl(Wl(Wl(P[t - 1], P[t + 1]), Q(e, 2))) : e), L = n.faceDir;
		if (!w && (O > 0 || n.face === "all") && ql(L) > .5) {
			let e = I.map((e, t) => {
				if (!(n.face === "all" || S[t] === "H" && (E.helix ?? 0) >= 4)) return e;
				let r = Jl(Ul(T[Math.min(d - 1, t + 1)], T[Math.max(0, t - 1)])), i = Kl(L, r);
				return ql(i) > .25 ? Jl(i) : e;
			});
			for (let t = 1; t < d; t++) Gl(e[t], e[t - 1]) < 0 && (e[t] = Q(e[t], -1));
			I = e.map((t, n) => n > 0 && n < d - 1 ? Jl(Wl(Wl(e[n - 1], e[n + 1]), Q(t, 2))) : t);
		}
		let ee = (e) => T[Math.max(0, Math.min(d - 1, e))], te = (e) => e < 0 ? Ul(Q(T[0], 2), T[1]) : e > d - 1 ? Ul(Q(T[d - 1], 2), T[d - 2]) : ee(e), R = (e) => n.sharp && e >= 0 && e < d - 1 && j[e], ne = (e) => {
			let t = Math.min(d - 2, Math.max(0, Math.floor(e))), n = e - t;
			if (R(t)) {
				let e = Ul(T[t + 1], T[t]), r = Yl(T[t], T[t + 1], n);
				if (n < 1e-9 && R(t - 1)) {
					let n = Jl(Ul(T[t], T[t - 1])), i = Jl(e), a = Wl(n, i), o = ql(a);
					if (o > .3 && o < 1.999) return {
						p: r,
						d: a,
						mit: {
							dir: Jl(Ul(n, i)),
							m: Math.min(2.6, 2 / o)
						}
					};
				}
				return {
					p: r,
					d: e
				};
			}
			let r = te(t - 1), i = te(t), a = te(t + 1), o = te(t + 2), s = n * n, c = s * n;
			return {
				p: [
					0,
					1,
					2
				].map((e) => .5 * (2 * i[e] + (-r[e] + a[e]) * n + (2 * r[e] - 5 * i[e] + 4 * a[e] - o[e]) * s + (-r[e] + 3 * i[e] - 3 * a[e] + o[e]) * c)),
				d: [
					0,
					1,
					2
				].map((e) => .5 * (-r[e] + a[e] + 2 * (2 * r[e] - 5 * i[e] + 4 * a[e] - o[e]) * n + 3 * (-r[e] + 3 * i[e] - 3 * a[e] + o[e]) * s))
			};
		}, re = n.coilWidth > 0 ? {
			w: n.coilWidth,
			h: n.coilThickness || n.coilWidth * .35,
			p: n.coilFlatness
		} : {
			w: n.coilRadius * 2,
			h: n.coilRadius * 2,
			p: 2
		}, z = {
			w: n.nucleicWidth || n.helixWidth * .8,
			h: n.nucleicThickness || n.helixThickness,
			p: n.helixFlatness ?? n.flatness
		}, ie = (e) => {
			if (w) return z;
			let t = S[Math.max(0, Math.min(d - 1, e))];
			return t === "H" ? {
				w: n.helixWidth,
				h: n.helixThickness,
				p: n.helixFlatness ?? n.flatness
			} : t === "E" ? {
				w: n.strandWidth,
				h: n.strandThickness,
				p: n.flatness
			} : re;
		}, ae = (e) => !n.blockEnds && !n.outline?.strand && S[e] === "E" && (e === d - 1 || S[e + 1] !== "E"), oe = (e) => n.blockEnds && e >= 0 && e < d - 1 && S[e] !== S[e + 1], se = (e, t) => {
			if (n.blockEnds) {
				let n = Math.floor(e - .5 + 1e-9), r = Math.abs(e - (n + .5)) < 1e-9;
				return {
					...ie(r && !t ? n : n + 1),
					arrow: 0
				};
			}
			let r = Math.floor(e + 1e-9), i = Math.round(e);
			if (ae(i) && e >= i - .5 - 1e-9 && (e > i - .5 + 1e-9 || t)) {
				let t = Math.min(1, (e - (i - .5)) / 1);
				return {
					w: n.arrowWidth + (re.w - n.arrowWidth) * t,
					h: n.strandThickness,
					p: n.flatness,
					arrow: 1
				};
			}
			if (r >= 0 && ae(r) && e > r + .5) {
				let t = ie(r + 1), n = Xl((e - (r + .5)) / .5);
				return {
					w: re.w + (t.w - re.w) * n,
					h: re.h + (t.h - re.h) * n,
					p: re.p + (t.p - re.p) * n,
					arrow: 0
				};
			}
			let a = ie(r), o = ie(r + 1), s = Xl(e - r);
			return {
				w: a.w + (o.w - a.w) * s,
				h: a.h + (o.h - a.h) * s,
				p: a.p + (o.p - a.p) * s,
				arrow: 0
			};
		}, ce = [], le = d - 1;
		for (let e = 0; e <= (le - 0) * r; e++) {
			let t = 0 + e / r;
			ce.push({
				t,
				step: !1
			});
			let n = Math.round(t);
			Math.abs(t - (n - .5)) < 1e-9 && (ae(n) || oe(n - 1)) && ce.push({
				t,
				step: !0
			});
		}
		if (n.gap > 0) {
			let e = -10;
			for (let t = 0; t < d - 1; t++) {
				if (S[t] === S[t + 1] || t + .5 - e < 1.5) continue;
				e = t + .5;
				let r = Math.min(.45, n.gap / 2 / (ql(Ul(T[t + 1], T[t])) || 1)), i = t + .5 - r, a = t + .5 + r;
				ce = ce.filter((e) => e.t < i - 1e-6 || e.t > a + 1e-6), ce.push({
					t: i,
					step: !1
				}, {
					t: a,
					step: !1,
					brk: !0
				});
			}
			ce.sort((e, t) => e.t - t.t);
		}
		let ue = [], de = -1, fe = 0, pe = o.first * 3.8, me = null, he = null, ge = null, _e = [], ve = Array(d).fill(pe);
		for (let t = 0; t < ce.length; t++) {
			let { t: r, step: l, brk: f } = ce[t], { p, d: h, mit: g } = ne(r), _ = Jl(h);
			ql(h) < 1e-6 && he && (_ = he);
			let C = Math.min(d - 2, Math.floor(r)), T = Math.min(1, Math.max(0, r - C)), E = Yl(I[C], I[Math.min(d - 1, C + 1)], T);
			E = Ul(E, Q(_, Gl(E, _))), ql(E) < 1e-4 && (E = ge ?? Kl(_, [
				0,
				0,
				1
			])), E = Jl(E), ge && Gl(E, ge) < 0 && (E = Q(E, -1));
			let D = Kl(_, E), O = { ...se(r, l) };
			{
				let e = Math.min(d - 1, Math.max(0, Math.round(r))), t = S[e] === "H" ? n.outline?.helix : S[e] === "E" ? n.outline?.strand : n.outline?.coil;
				if (t && !w && !O.arrow && A[e] - k[e] >= 2) {
					let n = k[e] - .5, i = A[e] + .5, a = Math.min(1, Math.max(0, (r - n) / (i - n))), o = t.min ?? re.w * .8, s = 1;
					t.kind === "disc" ? O.w = Math.max(o, Math.min(N[e], t.max ?? 14) * Math.sqrt(Math.max(0, 1 - (2 * a - 1) * (2 * a - 1)))) : t.kind === "petal" ? s = .1 + .9 * Math.sin(Math.PI * a) ** +(t.amount ?? .7) : t.kind === "taper" ? s = .06 + .94 * (1 - a) : t.kind === "brush" ? s = (.2 + .8 * (1 - a) ** (t.amount ?? .8)) * Math.min(1, .5 + a * 7) : t.kind === "scallop" ? s = (.3 + .7 * Math.sin(Math.PI * a) ** .5) * (1 + (t.amount ?? .3) * Math.sin(2 * Math.PI * (t.lobes ?? 3) * a)) : t.kind === "flame" && (s = (.1 + .9 * (1 - a) ** .8) * (1 + .22 * Math.sin(2 * Math.PI * (t.lobes ?? 3) * a))), t.kind !== "disc" && (O.w = Math.max(o, O.w * s)), t.min !== void 0 && (O.h = Math.min(O.h, Math.max(O.w, t.min)));
				}
			}
			if (n.bulges.length && !O.arrow && !w) {
				let e = 0;
				for (let t of n.bulges) {
					let n = Math.abs((o.first + r - t.t) / t.span);
					if (n >= 1) continue;
					let i = t.flat ? Xl(Math.min(1, (1 - n) / .3)) : (1 - n * n) * (1 - n * n);
					t.to ? (O.w += (t.to.w - O.w) * i, O.h += (t.to.h - O.h) * i, O.p += (t.to.p - O.p) * i) : e = Math.max(e, (t.widen ?? 0) * i);
				}
				O.w *= 1 + e;
			}
			g && (O.w *= 1 + (g.m - 1) * Math.abs(Gl(E, g.dir)), O.h *= 1 + (g.m - 1) * Math.abs(Gl(D, g.dir)));
			let j = o.first + Math.min(d - 1, Math.max(0, Math.round(r))), M = w ? 1 : Zl[e.residues[j].ss], P = a.length / 3;
			{
				let e = j - o.first;
				m = [Math.min(1, Math.max(0, (r - (k[e] - .5)) / (A[e] - k[e] + 1))), o.first + k[e] + 1];
			}
			let F = O.w / 2, L = O.h / 2, ee = O.p;
			me && (pe += ql(Ul(p, me))), me = p, Math.abs(r - Math.round(r)) < 1e-9 && (ve[Math.round(r)] = pe), y = p;
			let te = 0, R = null;
			for (let e = 0; e < i; e++) {
				let t = 2 * Math.PI * (e + (n.cornerProfile ? .5 : 0)) / i, a = Math.cos(t), s = Math.sin(t), c = F * Math.sign(a) * Math.abs(a) ** (2 / ee), l = L * Math.sign(s) * Math.abs(s) ** (2 / ee), u = Math.sign(c) * Math.abs(c / F) ** (ee - 1) / F, d = Math.sign(l) * Math.abs(l / L) ** (ee - 1) / L, f = Math.hypot(u, d) || 1;
				u /= f, d /= f, R && (te += Math.hypot(c - R[0], l - R[1])), R = [c, l], v = [
					pe,
					c,
					l,
					te
				], x(Wl(p, Wl(Q(E, c), Q(D, l))), Jl(Wl(Q(E, u), Q(D, d))), [
					o.first + r,
					e / i,
					c / Math.max(F, 1e-6),
					M
				], [
					o.chainIndex,
					j,
					d,
					O.arrow
				], _);
			}
			if (_e.push(P), f && de >= 0 && (ue.push([de, 1], [P, -1]), de = -1), de >= 0) {
				if (l) {
					let e = n.blockEnds && O.w * O.h < fe, t = Q(_, e ? 1 : -1), r = a.length / 3;
					for (let e = 0; e < i; e++) for (let n of [de, P]) {
						let r = n + e;
						b(r), x([
							a[3 * r],
							a[3 * r + 1],
							a[3 * r + 2]
						], t, [
							s[4 * r],
							s[4 * r + 1],
							s[4 * r + 2],
							s[4 * r + 3]
						], [
							c[4 * r],
							c[4 * r + 1],
							0,
							1
						], _);
					}
					for (let t = 0; t < i; t++) {
						let n = (t + 1) % i, a = r + 2 * t, o = r + 2 * t + 1, s = r + 2 * n, c = r + 2 * n + 1;
						e ? u.push(a, o, s, o, c, s) : u.push(a, s, o, o, s, c);
					}
				} else for (let e = 0; e < i; e++) {
					let t = (e + 1) % i, n = de + e, r = de + t, a = P + e, o = P + t;
					u.push(n, r, a, r, o, a);
				}
			}
			de = P, fe = O.w * O.h, he = _, ge = E;
		}
		ue.push([_e[0], -1], [_e[_e.length - 1], 1]);
		for (let [e, t] of ue) {
			let n = [
				l[3 * e] * t,
				l[3 * e + 1] * t,
				l[3 * e + 2] * t
			], r = [
				0,
				0,
				0
			];
			for (let t = 0; t < i; t++) r = Wl(r, [
				a[3 * (e + t)],
				a[3 * (e + t) + 1],
				a[3 * (e + t) + 2]
			]);
			r = Q(r, 1 / i);
			let o = e;
			b(o), v = [
				v[0],
				0,
				0,
				0
			];
			let d = x(r, n, [
				s[4 * o],
				0,
				0,
				s[4 * o + 3]
			], [
				c[4 * o],
				c[4 * o + 1],
				0,
				0
			], n), f = a.length / 3;
			for (let t = 0; t < i; t++) {
				let r = e + t;
				b(r), x([
					a[3 * r],
					a[3 * r + 1],
					a[3 * r + 2]
				], n, [
					s[4 * r],
					s[4 * r + 1],
					s[4 * r + 2],
					s[4 * r + 3]
				], [
					c[4 * r],
					c[4 * r + 1],
					0,
					0
				], n);
			}
			for (let e = 0; e < i; e++) {
				let n = (e + 1) % i;
				t > 0 ? u.push(d, f + e, f + n) : u.push(d, f + n, f + e);
			}
		}
		if (w && n.baseWidth > 0) for (let t = 0; t < d; t++) {
			let r = p[t], c = (t) => {
				for (let n = r.atomStart; n < r.atomEnd; n++) if (e.atomNames[n] === t) return n;
				return -1;
			}, l = c(c("N9") >= 0 ? "N1" : "N3");
			if (l < 0) continue;
			let h = T[t], g = Ul(_(l), h), S = ql(g);
			if (S < 1.5 || S > 16) continue;
			let C = Jl(g), w = c("C2"), E = c("C4"), D = c("C6"), O = w >= 0 && E >= 0 && D >= 0 ? Kl(Kl(Ul(_(E), _(w)), Ul(_(D), _(w))), C) : [
				0,
				0,
				0
			];
			ql(O) < .001 && (O = Kl(C, Math.abs(C[0]) < .9 ? [
				1,
				0,
				0
			] : [
				0,
				1,
				0
			])), O = Jl(O);
			let k = Kl(C, O), A = n.baseWidth / 2, j = Math.max(z.h, .3) / 2, M = Math.max(4, z.p), N = o.first + t;
			m = [Math.min(1, Math.max(0, (t + .5) / d)), o.first + 1];
			let P = [];
			for (let e = 0; e < 2; e++) {
				let r = Wl(h, Q(g, e));
				y = r, P.push(a.length / 3);
				let s = 0, c = null;
				for (let a = 0; a < i; a++) {
					let l = 2 * Math.PI * (a + (n.cornerProfile ? .5 : 0)) / i, u = Math.cos(l), d = Math.sin(l), f = A * Math.sign(u) * Math.abs(u) ** (2 / M), p = j * Math.sign(d) * Math.abs(d) ** (2 / M), m = Math.sign(f) * Math.abs(f / A) ** (M - 1) / A, h = Math.sign(p) * Math.abs(p / j) ** (M - 1) / j, g = Math.hypot(m, h) || 1;
					m /= g, h /= g, c && (s += Math.hypot(f - c[0], p - c[1])), c = [f, p], v = [
						ve[t] + S * e,
						f,
						p,
						s
					], x(Wl(r, Wl(Q(O, f), Q(k, p))), Jl(Wl(Q(O, m), Q(k, h))), [
						N + .26 + .01 * e,
						a / i,
						f / A,
						2
					], [
						o.chainIndex,
						N,
						h,
						0
					], C);
				}
			}
			for (let e = 0; e < i; e++) {
				let t = (e + 1) % i, n = P[0] + e, r = P[0] + t, a = P[1] + e, o = P[1] + t;
				u.push(n, r, a, r, o, a);
			}
			for (let [e, t] of [[P[0], -1], [P[1], 1]]) {
				let n = Q(C, t);
				b(e), v = [
					v[0],
					0,
					0,
					0
				];
				let r = x([
					f[3 * e],
					f[3 * e + 1],
					f[3 * e + 2]
				], n, [
					s[4 * e],
					0,
					0,
					2
				], [
					o.chainIndex,
					N,
					0,
					0
				], C), c = a.length / 3;
				for (let t = 0; t < i; t++) {
					let r = e + t;
					b(r), x([
						a[3 * r],
						a[3 * r + 1],
						a[3 * r + 2]
					], n, [
						s[4 * r],
						s[4 * r + 1],
						s[4 * r + 2],
						2
					], [
						o.chainIndex,
						N,
						0,
						0
					], C);
				}
				for (let e = 0; e < i; e++) {
					let n = (e + 1) % i;
					t > 0 ? u.push(r, c + e, c + n) : u.push(r, c + n, c + e);
				}
			}
		}
	}
	return {
		positions: new Float32Array(a),
		normals: new Float32Array(o),
		surf: new Float32Array(s),
		info: new Float32Array(c),
		tangents: new Float32Array(l),
		phys: new Float32Array(d),
		...n.runs ? { run: new Float32Array(p) } : {},
		centers: new Float32Array(f),
		indices: new Uint32Array(u),
		vertexCount: a.length / 3,
		segments: h,
		gaps: g
	};
}
function nu(e) {
	let t = e.indices.length / 3, n = new Float32Array(t * 9), r = new Float32Array(t * 9), i = new Float32Array(t * 9), a = new Float32Array(t * 12), o = new Float32Array(t * 12), s = new Float32Array(t * 3), c = new Float32Array(t * 12), l = new Float32Array(t * 9), u = e.run ? new Float32Array(t * 6) : void 0;
	for (let d = 0; d < t; d++) {
		let f = [
			e.indices[3 * d],
			e.indices[3 * d + 1],
			e.indices[3 * d + 2]
		], p = f.map((t) => [
			e.positions[3 * t],
			e.positions[3 * t + 1],
			e.positions[3 * t + 2]
		]), m = Kl(Ul(p[1], p[0]), Ul(p[2], p[0]));
		if (ql(m) < 1e-12 && (m = [
			e.normals[3 * f[0]],
			e.normals[3 * f[0] + 1],
			e.normals[3 * f[0] + 2]
		]), m = Jl(m), Math.round(e.surf[4 * f[0] + 3]) !== 1) {
			let n = d ^ 1;
			if (n < t) {
				let t = [
					e.indices[3 * n],
					e.indices[3 * n + 1],
					e.indices[3 * n + 2]
				].map((t) => [
					e.positions[3 * t],
					e.positions[3 * t + 1],
					e.positions[3 * t + 2]
				]), r = Kl(Ul(t[1], t[0]), Ul(t[2], t[0]));
				ql(r) > 1e-12 && Gl(Jl(r), m) > .2 && (m = Jl(Wl(m, Jl(r))));
			}
		}
		let h = [
			e.tangents[3 * f[0]],
			e.tangents[3 * f[0] + 1],
			e.tangents[3 * f[0] + 2]
		], g = Math.abs(Gl(m, Jl(h))) > .9 ? 4e6 + Math.round(e.surf[4 * f[0]]) * 8 : Math.floor(d / 2);
		for (let t = 0; t < 3; t++) {
			let h = f[t], _ = 3 * d + t;
			n.set(p[t], 3 * _), r.set(m, 3 * _), i.set([
				e.tangents[3 * h],
				e.tangents[3 * h + 1],
				e.tangents[3 * h + 2]
			], 3 * _), a.set(e.surf.subarray(4 * h, 4 * h + 4), 4 * _), o.set(e.info.subarray(4 * h, 4 * h + 4), 4 * _), c.set(e.phys.subarray(4 * h, 4 * h + 4), 4 * _), u && u.set(e.run.subarray(2 * h, 2 * h + 2), 2 * _), l.set(e.centers.subarray(3 * h, 3 * h + 3), 3 * _), s[_] = g;
		}
	}
	let d = new Uint32Array(t * 3);
	for (let e = 0; e < d.length; e++) d[e] = e;
	return {
		...e,
		positions: n,
		normals: r,
		tangents: i,
		surf: a,
		info: o,
		phys: c,
		...u ? { run: u } : {},
		centers: l,
		indices: d,
		vertexCount: t * 3,
		facet: s
	};
}
// src/geometry/dali.ts
function ru(e) {
	let t = Math.imul((e | 0) ^ 2654435769, 2246822507);
	return t = Math.imul(t ^ t >>> 13, 3266489909), t ^= t >>> 16, (t >>> 0) / 4294967296;
}
var iu = (e, t) => {
	let n = Math.floor(e), r = e - n, i = r * r * (3 - 2 * r);
	return ru(n * 7919 + t * 104729) * (1 - i) + ru((n + 1) * 7919 + t * 104729) * i;
};
function au(e, t) {
	let n = Math.max(0, Math.min(1, t.amount)), r = t.gravity, i = t.seed | 0, a = new Float32Array(e.positions), o = e.vertexCount;
	for (let t = 0; t < o; t++) {
		let o = e.surf[4 * t], s = e.centers[3 * t], c = e.centers[3 * t + 1], l = e.centers[3 * t + 2], u = a[3 * t] - s, d = a[3 * t + 1] - c, f = a[3 * t + 2] - l, p = Math.hypot(u, d, f) || 1, m = Math.max(0, (u * r[0] + d * r[1] + f * r[2]) / p), h = n * (.6 + 2.6 * iu(o * .18, i) ** 1.5), g = Math.min(1.5, n * (.5 + 2.4 * iu(o * .55 + 31.7, i)) * m * m * m), _ = e.surf[4 * t + 3] > 1.5 && e.surf[4 * t + 3] < 2.5 ? n * 1.1 * Math.sqrt(m) * Math.max(0, Math.sin(e.phys[4 * t] * 1.7 + iu(o * .9, i) * 4)) ** 2 : 0, v = h + g + 0 * _;
		a[3 * t] += r[0] * v, a[3 * t + 1] += r[1] * v, a[3 * t + 2] += r[2] * v;
	}
	let s = {
		...e,
		positions: a,
		normals: new Float32Array(e.normals),
		indices: new Uint32Array(e.indices)
	};
	return ou(s), n <= 0 ? s : su(s, n, r, i, t.drips ?? 1);
}
function ou(e) {
	let t = new Float32Array(e.vertexCount * 3), n = e.positions, r = e.indices;
	for (let e = 0; e < r.length; e += 3) {
		let i = r[e], a = r[e + 1], o = r[e + 2], s = [
			n[3 * a] - n[3 * i],
			n[3 * a + 1] - n[3 * i + 1],
			n[3 * a + 2] - n[3 * i + 2]
		], c = [
			n[3 * o] - n[3 * i],
			n[3 * o + 1] - n[3 * i + 1],
			n[3 * o + 2] - n[3 * i + 2]
		], l = s[1] * c[2] - s[2] * c[1], u = s[2] * c[0] - s[0] * c[2], d = s[0] * c[1] - s[1] * c[0];
		for (let e of [
			i,
			a,
			o
		]) t[3 * e] += l, t[3 * e + 1] += u, t[3 * e + 2] += d;
	}
	for (let n = 0; n < e.vertexCount; n++) {
		let r = Math.hypot(t[3 * n], t[3 * n + 1], t[3 * n + 2]);
		if (r > 1e-12) {
			let i = t[3 * n] * e.normals[3 * n] + t[3 * n + 1] * e.normals[3 * n + 1] + t[3 * n + 2] * e.normals[3 * n + 2] < 0 ? -1 : 1;
			e.normals[3 * n] = i * t[3 * n] / r, e.normals[3 * n + 1] = i * t[3 * n + 1] / r, e.normals[3 * n + 2] = i * t[3 * n + 2] / r;
		}
	}
}
function su(e, t, n, r, i) {
	let a = /* @__PURE__ */ new Map();
	for (let t = 0; t < e.vertexCount; t++) {
		let r = e.surf[4 * t];
		if (Math.abs(r - Math.round(r)) > 1e-4 || e.info[4 * t + 3] > 0) continue;
		let i = Math.round(r), o = e.positions[3 * t] - e.centers[3 * t], s = e.positions[3 * t + 1] - e.centers[3 * t + 1], c = e.positions[3 * t + 2] - e.centers[3 * t + 2], l = o * n[0] + s * n[1] + c * n[2] + (e.positions[3 * t] * n[0] + e.positions[3 * t + 1] * n[1] + e.positions[3 * t + 2] * n[2]) * .02, u = a.get(i);
		(o * n[0] + s * n[1] + c * n[2]) / (Math.hypot(o, s, c) || 1) < .35 || (!u || l > u.score) && a.set(i, {
			vi: t,
			score: l
		});
	}
	let o = Math.abs(n[0]) < .9 ? [
		1,
		0,
		0
	] : [
		0,
		1,
		0
	], s = [
		n[1] * o[2] - n[2] * o[1],
		n[2] * o[0] - n[0] * o[2],
		n[0] * o[1] - n[1] * o[0]
	], c = Math.hypot(...s);
	s = [
		s[0] / c,
		s[1] / c,
		s[2] / c
	];
	let l = [
		n[1] * s[2] - n[2] * s[1],
		n[2] * s[0] - n[0] * s[2],
		n[0] * s[1] - n[1] * s[0]
	], u = Array.from(e.positions), d = Array.from(e.normals), f = Array.from(e.surf), p = Array.from(e.info), m = Array.from(e.tangents), h = Array.from(e.phys), g = Array.from(e.centers), _ = Array.from(e.indices), v = [...a.keys()].sort((e, t) => e - t), y = -99;
	for (let o of v) {
		if (ru(o * 31 + r * 977) > .24 * i * (.5 + t) || o - y < 5) continue;
		y = o;
		let { vi: c } = a.get(o), v = [
			e.positions[3 * c],
			e.positions[3 * c + 1],
			e.positions[3 * c + 2]
		], b = t * (4 + 3 * ru(o * 17 + r * 13 + 5) ** 1.5), x = .2 + .05 * ru(o * 3 + r), S = .5 + .12 * ru(o * 11 + r), C = u.length / 3;
		for (let t = 0; t <= 72; t++) {
			let i = 1 - (1 - t / 72) ** 1.6, a = i * b, _ = a / b, y = t === 72 ? 0 : _ < .7 ? x + (S - x) * (_ / .7) ** 1.4 : S * Math.sqrt(Math.max(0, 1 - ((_ - .7) / .3) ** 2)), C = t === 72 ? 0 : Math.max(y, .42 * Math.exp(-a * 3.5)), w = (.18 + .2 * ru(o * 7 + r)) * (ru(o * 13 + r) < .5 ? -1 : 1) * a * a / b, T = [
				v[0] + n[0] * (a - .25) + s[0] * w,
				v[1] + n[1] * (a - .25) + s[1] * w,
				v[2] + n[2] * (a - .25) + s[2] * w
			];
			for (let t = 0; t < 16; t++) {
				let r = 2 * Math.PI * t / 16, a = [
					s[0] * Math.cos(r) + l[0] * Math.sin(r),
					s[1] * Math.cos(r) + l[1] * Math.sin(r),
					s[2] * Math.cos(r) + l[2] * Math.sin(r)
				];
				u.push(T[0] + a[0] * C, T[1] + a[1] * C, T[2] + a[2] * C), d.push(...a), f.push(o, t / 16, Math.cos(r), 3), p.push(e.info[4 * c], e.info[4 * c + 1], 0, 0), m.push(...n), h.push(e.phys[4 * c] + b * i, Math.cos(r) * C, Math.sin(r) * C, t / 16 * 2 * Math.PI * C), g.push(...T);
			}
		}
		for (let e = 0; e < 72; e++) for (let t = 0; t < 16; t++) {
			let n = (t + 1) % 16, r = C + e * 16 + t, i = C + e * 16 + n, a = C + (e + 1) * 16 + t, o = C + (e + 1) * 16 + n;
			_.push(r, i, a, i, o, a);
		}
	}
	let b = {
		...e,
		positions: new Float32Array(u),
		normals: new Float32Array(d),
		surf: new Float32Array(f),
		info: new Float32Array(p),
		tangents: new Float32Array(m),
		phys: new Float32Array(h),
		centers: new Float32Array(g),
		indices: new Uint32Array(_),
		vertexCount: u.length / 3
	};
	return ou(b), b;
}
// src/geometry/splatter.ts
function cu(e) {
	let t = Math.imul((e | 0) ^ 625341585, 2654435761);
	return t = Math.imul(t ^ t >>> 15, 2246822519), t ^= t >>> 13, (t >>> 0) / 4294967296;
}
var lu = (e, t) => {
	let n = Math.floor(e), r = e - n, i = r * r * (3 - 2 * r);
	return cu(n * 7919 + t * 104729) * (1 - i) + cu((n + 1) * 7919 + t * 104729) * i;
}, uu = 9e3, du = 2, fu = 5;
function pu(e, t) {
	let n = t.seed | 0, r = t.layers ?? 5, i = t.density ?? 1, a = /* @__PURE__ */ new Map();
	for (let t = 0; t < e.vertexCount; t++) {
		let n = e.surf[4 * t];
		if (Math.abs(n - Math.round(n)) > 1e-4 || e.surf[4 * t + 1] !== 0) continue;
		let r = Math.round(n);
		a.has(r) || a.set(r, {
			p: [
				e.centers[3 * t],
				e.centers[3 * t + 1],
				e.centers[3 * t + 2]
			],
			chain: e.info[4 * t]
		});
	}
	let o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
	if (t.sketch) for (let t = 0; t < e.vertexCount; t++) {
		let n = e.surf[4 * t];
		if (Math.abs(n - Math.round(n)) > 1e-4) continue;
		let r = Math.round(n), i = e.surf[4 * t + 1], a = [
			e.positions[3 * t],
			e.positions[3 * t + 1],
			e.positions[3 * t + 2]
		];
		i === 0 && !o.has(r) && o.set(r, a), Math.abs(i - .5) < 1e-4 && !s.has(r) && s.set(r, a);
	}
	let c = [...a.keys()].sort((e, t) => e - t), l = Array.from(e.positions), u = Array.from(e.normals), d = Array.from(e.surf), f = Array.from(e.info), p = Array.from(e.tangents), m = Array.from(e.phys), h = Array.from(e.centers), g = Array.from(e.indices), _ = (e, t, n, r, i, a, o) => (l.push(...e), u.push(...t), d.push(n, 0, 0, r), f.push(i, Math.round(n), 0, 0), p.push(...a), m.push(o, 0, 0, 0), h.push(...e), l.length / 3 - 1), v = (e, t, n, r, i) => {
		let a = l.length / 3;
		for (let a = 0; a <= 6; a++) for (let o = 0; o < 10; o++) {
			let s = Math.PI * a / 6, c = 2 * Math.PI * o / 10, l = [
				Math.sin(s) * Math.cos(c),
				Math.cos(s),
				Math.sin(s) * Math.sin(c)
			];
			_([
				e[0] + l[0] * t,
				e[1] + l[1] * t,
				e[2] + l[2] * t
			], l, n, r, i, [
				1,
				0,
				0
			], 0);
		}
		for (let e = 0; e < 6; e++) for (let t = 0; t < 10; t++) {
			let n = (t + 1) % 10, r = a + e * 10 + t, i = a + e * 10 + n, o = a + (e + 1) * 10 + t, s = a + (e + 1) * 10 + n;
			g.push(r, i, o, i, s, o);
		}
	}, y = (e, t) => [
		e[0] - t[0],
		e[1] - t[1],
		e[2] - t[2]
	], b = (e) => Math.hypot(e[0], e[1], e[2]) || 1, x = (e) => {
		let t = b(e);
		return [
			e[0] / t,
			e[1] / t,
			e[2] / t
		];
	}, S = (e, t) => [
		e[1] * t[2] - e[2] * t[1],
		e[2] * t[0] - e[0] * t[2],
		e[0] * t[1] - e[1] * t[0]
	], C = t.skeins === !1 ? 0 : Math.max(2, Math.round(c.length / 40 * i));
	for (let e = 0; e < C * r; e++) {
		let t = e % r, i = e * 131 + n * 977, o = Math.floor(cu(i) * c.length), s = 8 + Math.floor(cu(i + 1) * 30), u = [];
		for (let t = 0; t < s; t++) {
			let r = c[o + t];
			if (r === void 0) break;
			let s = a.get(r);
			if (u.length && (s.chain !== u[u.length - 1].chain || b(y(s.p, u[u.length - 1].p)) > 7)) break;
			let l = .6 + 2.4 * lu(t * .3 + e * 1.7, n + 11), d = x([
				lu(t * .45, i + 3) - .5,
				lu(t * .45, i + 5) - .5,
				lu(t * .45, i + 7) - .5
			]);
			u.push({
				p: [
					s.p[0] + d[0] * l,
					s.p[1] + d[1] * l,
					s.p[2] + d[2] * l
				],
				t: r,
				chain: s.chain
			});
		}
		if (u.length < 4) continue;
		let d = .03 + .035 * cu(i + 9), f = -1, p = 0, m = null, h = [
			0,
			0,
			1
		];
		for (let e = 0; e < u.length - 1; e++) for (let n = 0; n < 4; n++) {
			let r = n / 4, a = u[Math.max(0, e - 1)].p, o = u[e].p, s = u[e + 1].p, c = u[Math.min(u.length - 1, e + 2)].p, v = (e, t, n, i) => .5 * (2 * t + (-e + n) * r + (2 * e - 5 * t + 4 * n - i) * r * r + (-e + 3 * t - 3 * n + i) * r * r * r), C = [
				v(a[0], o[0], s[0], c[0]),
				v(a[1], o[1], s[1], c[1]),
				v(a[2], o[2], s[2], c[2])
			], w = x(y(s, o));
			Math.abs(w[0] * h[0] + w[1] * h[1] + w[2] * h[2]) > .9 && (h = [
				1,
				0,
				0
			]);
			let T = x(S(w, h)), E = S(w, T);
			m && (p += b(y(C, m))), m = C;
			let D = u[e].t + r, O = d * (.25 + 5 * lu(p * .5, i + 13) ** 3), k = l.length / 3;
			for (let n = 0; n < 5; n++) {
				let r = 2 * Math.PI * n / 5, i = [
					T[0] * Math.cos(r) + E[0] * Math.sin(r),
					T[1] * Math.cos(r) + E[1] * Math.sin(r),
					T[2] * Math.cos(r) + E[2] * Math.sin(r)
				];
				_([
					C[0] + i[0] * O,
					C[1] + i[1] * O,
					C[2] + i[2] * O
				], i, D, 3 + t, u[e].chain, w, p);
			}
			if (f >= 0) for (let e = 0; e < 5; e++) {
				let t = (e + 1) % 5;
				g.push(f + e, f + t, k + e, f + t, k + t, k + e);
			}
			f = k;
		}
	}
	let w = t.flicks === !1 ? 0 : Math.round(c.length / 10 * i);
	for (let e = 0; e < w; e++) {
		let r = e * 613 + n * 71 + 3, i = c[Math.floor(cu(r) * c.length)], o = c[Math.floor(cu(r + 1) * c.length)], s = a.get(i).p, u = a.get(o).p;
		if (b(y(s, u)) > (t.flickReach ?? 26) || b(y(s, u)) < 6) continue;
		let d = t.flickDots ? .15 + .25 * cu(r + 12) : 0, f = y(u, s), p = [
			s[0] - f[0] * d,
			s[1] - f[1] * d,
			s[2] - f[2] * d
		], m = [
			u[0] + f[0] * d,
			u[1] + f[1] * d,
			u[2] + f[2] * d
		], h = x(y(m, p)), C = x(S(h, Math.abs(h[0]) < .9 ? [
			1,
			0,
			0
		] : [
			0,
			1,
			0
		])), w = S(h, C), T = (cu(r + 2) < .5 ? -1 : 1) * (t.flickDots ? .5 + 2.5 * cu(r + 9) : 3 + 7 * cu(r + 9)), E = -1, D = cu(r + 3), O = t.flickDots ? D < .5 ? 0 : D < .8 ? 2 : 1 : D < .75 ? 0 : 4, k = t.flickDots && cu(r + 14) < .5;
		for (let e = 0; e <= 12; e++) {
			let n = e / 12, s = [
				p[0] + (m[0] - p[0]) * n + C[0] * T * Math.sin(Math.PI * n),
				p[1] + (m[1] - p[1]) * n + C[1] * T * Math.sin(Math.PI * n),
				p[2] + (m[2] - p[2]) * n + C[2] * T * Math.sin(Math.PI * n)
			], c = t.flickDots ? .025 + .09 * lu(n * 4, r) ** 2 : .02 + .12 * lu(n * 5, r) ** 3;
			if (k) {
				cu(r + e * 3) < .55 && v(s, .04 + .1 * cu(r + e) ** 2, i + (o - i) * n, 3 + O, a.get(i).chain);
				continue;
			}
			let u = l.length / 3;
			for (let e = 0; e < 4; e++) {
				let t = 2 * Math.PI * e / 4, r = [
					C[0] * Math.cos(t) + w[0] * Math.sin(t),
					C[1] * Math.cos(t) + w[1] * Math.sin(t),
					C[2] * Math.cos(t) + w[2] * Math.sin(t)
				];
				_([
					s[0] + r[0] * c,
					s[1] + r[1] * c,
					s[2] + r[2] * c
				], r, i + (o - i) * n, 3 + O, a.get(i).chain, h, n * 10);
			}
			if (E >= 0) for (let e = 0; e < 4; e++) {
				let t = (e + 1) % 4;
				g.push(E + e, E + t, u + e, E + t, u + t, u + e);
			}
			E = u;
		}
		t.flickDots && !k && (v(p, .2 + .15 * cu(r + 20), i, 3 + O, a.get(i).chain), v(m, .2 + .15 * cu(r + 21), o, 3 + O, a.get(o).chain));
	}
	if (t.sketch) {
		let e = t.sketch, r = [], i = [];
		for (let e of c) {
			let t = i[i.length - 1];
			i.length && (e !== t + 1 || a.get(e).chain !== a.get(t).chain) && (r.push(i), i = []), i.push(e);
		}
		i.length && r.push(i);
		for (let t of r) if (!(t.length < 3)) for (let r of [o, s]) for (let i = 0; i < e.passes; i++) {
			let s = t[0] * 31 + i * 7 + (r === o ? 0 : 3) + n * 101, c = [];
			for (let e of t) {
				let t = r.get(e);
				t && c.push({
					p: t,
					t: e
				});
			}
			if (c.length < 3) continue;
			let u = (e, t, n) => {
				let r = x(y(e, t));
				return [
					e[0] + r[0] * n,
					e[1] + r[1] * n,
					e[2] + r[2] * n
				];
			}, d = e.overshoot * (.4 + cu(s + 1));
			c.unshift({
				p: u(c[0].p, c[1].p, d),
				t: c[0].t
			}), c.push({
				p: u(c[c.length - 1].p, c[c.length - 2].p, d * (.4 + cu(s + 2))),
				t: c[c.length - 1].t
			});
			let f = c.map((t, n) => ({
				t: t.t,
				p: [
					t.p[0] + (lu(n * .7, s + 11) - .5) * 2 * e.jitter,
					t.p[1] + (lu(n * .7, s + 13) - .5) * 2 * e.jitter,
					t.p[2] + (lu(n * .7, s + 17) - .5) * 2 * e.jitter
				]
			})), p = -1, m = [
				0,
				0,
				1
			];
			for (let n = 0; n < f.length - 1; n++) for (let r = 0; r < 3; r++) {
				let i = r / 3, o = f[Math.max(0, n - 1)].p, c = f[n].p, u = f[n + 1].p, d = f[Math.min(f.length - 1, n + 2)].p, h = (e, t, n, r) => .5 * (2 * t + (-e + n) * i + (2 * e - 5 * t + 4 * n - r) * i * i + (-e + 3 * t - 3 * n + r) * i * i * i), v = [
					h(o[0], c[0], u[0], d[0]),
					h(o[1], c[1], u[1], d[1]),
					h(o[2], c[2], u[2], d[2])
				];
				if (lu((n + i) * .5, s + 23) < .18) {
					p = -1;
					continue;
				}
				let b = x(y(u, c));
				Math.abs(b[0] * m[0] + b[1] * m[1] + b[2] * m[2]) > .9 && (m = [
					1,
					0,
					0
				]);
				let C = x(S(b, m)), w = S(b, C), T = e.radius * (.6 + .8 * lu((n + i) * .8, s + 29)), E = l.length / 3;
				for (let e = 0; e < 4; e++) {
					let r = 2 * Math.PI * e / 4, o = [
						C[0] * Math.cos(r) + w[0] * Math.sin(r),
						C[1] * Math.cos(r) + w[1] * Math.sin(r),
						C[2] * Math.cos(r) + w[2] * Math.sin(r)
					];
					_([
						v[0] + o[0] * T,
						v[1] + o[1] * T,
						v[2] + o[2] * T
					], o, f[n].t + i, 3, a.get(t[0]).chain, b, n);
				}
				if (p >= 0) for (let e = 0; e < 4; e++) {
					let t = (e + 1) % 4;
					g.push(p + e, p + t, E + e, p + t, E + t, E + e);
				}
				p = E;
			}
		}
	}
	let T = Math.min(uu, Math.round(c.length * (t.drops ?? 3) * i));
	for (let e = 0; e < T; e++) {
		let i = e * 977 + n * 31 + 7, o = c[Math.floor(cu(i) * c.length)], s = a.get(o), u = x([
			cu(i + 1) - .5,
			cu(i + 2) - .5,
			cu(i + 3) - .5
		]), d = .9 + (t.dropReach ?? 4.1) * cu(i + 4) ** 1.5, f = (.06 + .32 * cu(i + 5) ** 3) * (t.dropSize ?? 1), p = [
			s.p[0] + u[0] * d,
			s.p[1] + u[1] * d,
			s.p[2] + u[2] * d
		], m = Math.floor(cu(i + 6) * r), h = Math.floor(cu(i + 8) * 4), v = f < .05 ? 3 : f < .11 ? 4 : f < .25 ? 6 : 9, y = f < .05 ? 6 : f < .11 ? 8 : f < .25 ? 12 : 16;
		for (let e = 0; e < h; e++) {
			let t = x([
				cu(i + 20 + e) - .5,
				cu(i + 30 + e) - .5,
				cu(i + 40 + e) - .5
			]), n = f * (.15 + .3 * cu(i + 50 + e)), r = [
				p[0] + t[0] * f * 2.5,
				p[1] + t[1] * f * 2.5,
				p[2] + t[2] * f * 2.5
			], a = l.length / 3;
			for (let e = 0; e <= du; e++) for (let t = 0; t < fu; t++) {
				let i = Math.PI * e / du, a = 2 * Math.PI * t / fu, c = [
					Math.sin(i) * Math.cos(a),
					Math.cos(i),
					Math.sin(i) * Math.sin(a)
				];
				_([
					r[0] + c[0] * n,
					r[1] + c[1] * n,
					r[2] + c[2] * n
				], c, o, 3 + m, s.chain, [
					1,
					0,
					0
				], 0);
			}
			for (let e = 0; e < du; e++) for (let t = 0; t < fu; t++) {
				let n = (t + 1) % fu, r = a + e * fu + t, i = a + e * fu + n, o = a + (e + 1) * fu + t, s = a + (e + 1) * fu + n;
				g.push(r, i, o, i, s, o);
			}
		}
		let b = l.length / 3;
		for (let e = 0; e <= v; e++) for (let n = 0; n < y; n++) {
			let r = Math.PI * e / v, a = 2 * Math.PI * n / y, c = [
				Math.sin(r) * Math.cos(a),
				Math.cos(r),
				Math.sin(r) * Math.sin(a)
			], l = 1 + (t.flickDots ? .05 : cu(i + 91) < .3 ? .55 : .2) * Math.sin(a * 3 + i) * Math.sin(r * 2 + i * .3), u = t.flickDots ? 1 : 1 + 1.6 * cu(i + 77);
			_([
				p[0] + c[0] * f * l * u,
				p[1] + c[1] * f * .7 * l,
				p[2] + c[2] * f * l
			], c, o, 3 + m, s.chain, [
				1,
				0,
				0
			], 0);
		}
		for (let e = 0; e < v; e++) for (let t = 0; t < y; t++) {
			let n = (t + 1) % y, r = b + e * y + t, i = b + e * y + n, a = b + (e + 1) * y + t, o = b + (e + 1) * y + n;
			g.push(r, i, a, i, o, a);
		}
	}
	return {
		...e,
		positions: new Float32Array(l),
		normals: new Float32Array(u),
		surf: new Float32Array(d),
		info: new Float32Array(f),
		tangents: new Float32Array(p),
		phys: new Float32Array(m),
		centers: new Float32Array(h),
		indices: new Uint32Array(g),
		vertexCount: l.length / 3
	};
}
// src/geometry/faces.ts
function mu(e, t, n, r, i, a, o = 1.7) {
	let s = t.residues.length, c = new Int32Array(s), l = [], u = [], d = [];
	for (let e = 0; e < s; e++) {
		let n = t.residues[e], r = e > 0 ? t.residues[e - 1] : null;
		r && r.chainIndex === n.chainIndex && r.ss === n.ss || (l.push(e), u.push(0), d.push(n.ss)), c[e] = l.length - 1, u[l.length - 1]++;
	}
	let f = new Int32Array(l.length).fill(-1), p = new Float64Array(l.length).fill(-2), m = (t) => Math.round(e.surf[4 * t + 3]), h = (t) => Math.max(0, Math.min(s - 1, Math.round(e.info[4 * t + 1])));
	for (let t = 0; t < e.vertexCount; t++) {
		let r = m(t);
		if (r !== 1 && r !== 2) continue;
		let a = c[h(t)];
		if (d[a] !== (r === 1 ? "H" : "E") || u[a] < (r === 1 ? 6 : 4) || Math.abs(e.info[4 * t + 2]) < .9 || Math.abs(e.surf[4 * t + 2]) > .3 || e.info[4 * t + 3] > .05 || r === 1 && e.info[4 * t + 2] < 0) continue;
		let o = (e.surf[4 * t] - l[a] + .5) / u[a];
		if (o < .25 || o > .72 || i && (!i.has(a) || Math.abs(e.surf[4 * t] - i.get(a)) > .3)) continue;
		let s = e.normals[3 * t] * n[0] + e.normals[3 * t + 1] * n[1] + e.normals[3 * t + 2] * n[2];
		s > p[a] && (p[a] = s, f[a] = t);
	}
	if (!i) {
		let t = [], r = Math.max(1, Math.floor(e.vertexCount / 2e4));
		for (let i = 0; i < l.length; i++) {
			let a = f[i];
			if (a < 0) continue;
			let o = [
				e.positions[3 * a],
				e.positions[3 * a + 1],
				e.positions[3 * a + 2]
			], s = p[i] < (d[i] === "H" ? .72 : .45);
			for (let t = 0; t < e.vertexCount && !s; t += r) {
				let r = e.positions[3 * t] - o[0], i = e.positions[3 * t + 1] - o[1], a = e.positions[3 * t + 2] - o[2], c = r * n[0] + i * n[1] + a * n[2];
				c > 2.5 && r * r + i * i + a * a - c * c < 2.6 && (s = !0);
			}
			f[i] = -1, s ? t.push({
				e: i,
				rank: p[i] - 10,
				p: o
			}) : t.push({
				e: i,
				rank: p[i] * (.6 + .4 * Math.min(1, u[i] / 10)),
				p: o
			}), t[t.length - 1].v = a;
		}
		t.sort((e, t) => t.rank - e.rank);
		let i = Math.max(1, Math.min(7, Math.ceil(t.length / 2))), a = [];
		for (let e of t) {
			if (a.length >= i || e.rank < 0 && a.length > 0) break;
			a.some((t) => Math.hypot(t[0] - e.p[0], t[1] - e.p[1], t[2] - e.p[2]) < 7.5) || (a.push(e.p), f[e.e] = e.v);
		}
	}
	let g = new Float32Array(l.length * 3), _ = [];
	for (let t = 0; t < l.length; t++) {
		let n = f[t];
		if (n < 0) continue;
		let i = e.surf[4 * n], a = 0, o = null;
		for (let t = Math.max(0, n - 64); t < Math.min(e.vertexCount, n + 64); t++) {
			if (Math.abs(e.surf[4 * t] - i) > 1e-5 || m(t) !== m(n)) continue;
			a = Math.max(a, Math.abs(e.phys[4 * t + 1]));
			let r = e.phys[4 * t + 1] - e.phys[4 * n + 1];
			if (!o && Math.abs(r) > .2 && Math.abs(t - n) <= 3) {
				let i = Math.sign(r);
				o = [
					(e.positions[3 * t] - e.positions[3 * n]) * i,
					(e.positions[3 * t + 1] - e.positions[3 * n + 1]) * i,
					(e.positions[3 * t + 2] - e.positions[3 * n + 2]) * i
				];
			}
		}
		if (a < .3) continue;
		let s = (e) => {
			let t = Math.hypot(e[0], e[1], e[2]) || 1;
			return (e[0] * r[0] + e[1] * r[1] + e[2] * r[2]) / t;
		}, c = s([
			e.tangents[3 * n],
			e.tangents[3 * n + 1],
			e.tangents[3 * n + 2]
		]), l = o ? s(o) : 0, u = Math.abs(l) > Math.abs(c);
		_.push({
			element: t,
			t: i,
			helix: m(n) === 1
		}), g[3 * t] = e.phys[4 * n], g[3 * t + 1] = Math.sign(e.info[4 * n + 2]) * a * (u ? .92 : 1.3), g[3 * t + 2] = ((u ? l : c) >= 0 ? 1 : -1) * (u ? 2 : 1);
	}
	let v = a ?? [];
	if (!a) {
		let e = new Set(_.map((e) => e.element)), n = [];
		for (let r = 1; r < l.length - 1; r++) {
			if (d[r] !== "C" || u[r] < 2 || u[r] > 6 || d[r - 1] === "C" || d[r + 1] === "C") continue;
			let i = l[r], a = l[r] + u[r] - 1;
			t.residues[i - 1].chainIndex === t.residues[i].chainIndex && t.residues[a + 1].chainIndex === t.residues[a].chainIndex && n.push({
				element: r,
				first: i,
				last: a,
				mid: (i + a) / 2,
				near: Number(e.has(r - 1)) + Number(e.has(r + 1))
			});
		}
		n.sort((e, t) => t.near - e.near || e.element - t.element), v = n.slice(0, Math.max(1, Math.min(4, _.length))).map(({ element: e, first: t, last: n, mid: r }) => ({
			element: e,
			first: t,
			last: n,
			mid: r
		}));
	}
	let y = new Map(v.map((e) => [e.element, e])), b = /* @__PURE__ */ new Map(), x = /* @__PURE__ */ new Map();
	for (let t = 0; t < e.vertexCount; t++) {
		if (m(t) !== 0) continue;
		let n = y.get(c[h(t)]);
		if (!n) continue;
		let r = Math.abs(e.surf[4 * t] - n.mid);
		r < (x.get(n.element) ?? 1e9) && (x.set(n.element, r), b.set(n.element, e.phys[4 * t]));
	}
	let S = new Float32Array(e.vertexCount * 4);
	for (let t = 0; t < e.vertexCount; t++) {
		let e = m(t);
		if (e === 0 && y.has(c[h(t)])) {
			S[4 * t] = b.get(c[h(t)]) ?? -1e6, S[4 * t + 1] = o, S[4 * t + 3] = .5;
			continue;
		}
		if (e !== 1 && e !== 2) continue;
		let n = c[h(t)], r = Math.sin((n + 1) * 12.9898) * 43758.5453;
		S[4 * t + 3] = e + Math.min(.999, r - Math.floor(r)), d[n] === (e === 1 ? "H" : "E") && (S[4 * t] = g[3 * n], S[4 * t + 1] = g[3 * n + 1], S[4 * t + 2] = g[3 * n + 2]);
	}
	return {
		attr: S,
		sites: _,
		arms: v
	};
}
// src/geometry/surface.ts
var hu = {
	C: 0,
	H: 1,
	E: 2
};
function gu(e, t = {}) {
	let n = {
		sigma: 1.9,
		iso: 1,
		spacing: 1.1,
		maxPoints: 14e5,
		irregular: 0,
		softProbe: !1,
		adaptSmall: !1,
		...t
	}, r = (e) => {
		let t = Math.sin(e * 127.1 + 311.7) * 43758.5453;
		return t - Math.floor(t);
	}, i = (e, t, n) => r(e * 157.31 + t * 113.97 + n * 71.13), a = (e, t, n) => {
		let r = Math.floor(e), a = Math.floor(t), o = Math.floor(n), s = e - r, c = t - a, l = n - o;
		s = s * s * (3 - 2 * s), c = c * c * (3 - 2 * c), l = l * l * (3 - 2 * l);
		let u = (e, t, n) => i(r + e, a + t, o + n), d = u(0, 0, 0) * (1 - s) + u(1, 0, 0) * s, f = u(0, 1, 0) * (1 - s) + u(1, 1, 0) * s, p = u(0, 0, 1) * (1 - s) + u(1, 0, 1) * s, m = u(0, 1, 1) * (1 - s) + u(1, 1, 1) * s;
		return (d * (1 - c) + f * c) * (1 - l) + (p * (1 - c) + m * c) * l;
	}, o = [], s = [], c = [], l = [], u = [], d = [], f = 1 - .36 * (n.adaptSmall && !e.caOnly ? Math.max(0, Math.min(1, (300 - e.residues.length) / 200)) : 0), p = e.caOnly ? Math.max(n.sigma, 3.3) : n.sigma * f;
	n.iso *= f ** 2.2;
	for (let t of e.chains) {
		let i = [], f = [];
		for (let n = t.residueStart; n < t.residueEnd; n++) {
			let t = e.residues[n];
			for (let r = t.atomStart; r < t.atomEnd; r++) {
				let t = e.atomElements[r];
				t !== "H" && t !== "D" && (i.push(e.coords[3 * r], e.coords[3 * r + 1], e.coords[3 * r + 2]), f.push(n));
			}
		}
		let m = f.length;
		if (m === 0) continue;
		let h = [
			Infinity,
			Infinity,
			Infinity
		], g = [
			-Infinity,
			-Infinity,
			-Infinity
		];
		for (let e = 0; e < m; e++) for (let t = 0; t < 3; t++) h[t] = Math.min(h[t], i[3 * e + t]), g[t] = Math.max(g[t], i[3 * e + t]);
		let _ = 3.5 * p, v = n.spacing, y = (e) => [
			0,
			1,
			2
		].map((t) => Math.ceil((g[t] - h[t] + 2 * (_ + 2 * e)) / e) + 1);
		for (; y(v).reduce((e, t) => e * t, 1) > n.maxPoints;) v *= 1.15;
		let [b, x, S] = y(v), C = [
			h[0] - _ - 2 * v,
			h[1] - _ - 2 * v,
			h[2] - _ - 2 * v
		], w = new Float32Array(b * x * S), T = new Float32Array(b * x * S), E = new Int32Array(b * x * S).fill(-1), D = (e, t, n) => e + b * (t + x * n), O = 1 / (2 * p * p), k = Math.ceil(_ / v);
		for (let e = 0; e < m; e++) {
			let t = i[3 * e], a = i[3 * e + 1], o = i[3 * e + 2], s = Math.round((t - C[0]) / v), c = Math.round((a - C[1]) / v), l = Math.round((o - C[2]) / v), u = n.irregular > 0 ? Math.exp(n.irregular * 1.4 * (r(t * 3.1 + a * 5.7 + o * 7.3) * 2 - 1)) : 1;
			for (let n = Math.max(0, l - k); n <= Math.min(S - 1, l + k); n++) {
				let r = C[2] + n * v - o;
				for (let i = Math.max(0, c - k); i <= Math.min(x - 1, c + k); i++) {
					let o = C[1] + i * v - a;
					for (let a = Math.max(0, s - k); a <= Math.min(b - 1, s + k); a++) {
						let s = C[0] + a * v - t, c = s * s + o * o + r * r;
						if (c > _ * _) continue;
						let l = u * Math.exp(-c * O), d = D(a, i, n);
						w[d] += l, l > T[d] && (T[d] = l, E[d] = f[e]);
					}
				}
			}
		}
		let A = [
			0,
			1,
			2
		].map((e) => Math.ceil((g[e] - h[e] + 26) / 3) + 2), j = [
			h[0] - 10 - 3,
			h[1] - 10 - 3,
			h[2] - 10 - 3
		], M = new Float32Array(A[0] * A[1] * A[2]);
		for (let e = 0; e < m; e++) {
			let t = i[3 * e], n = i[3 * e + 1], r = i[3 * e + 2], a = Math.round((t - j[0]) / 3), o = Math.round((n - j[1]) / 3), s = Math.round((r - j[2]) / 3);
			for (let e = Math.max(0, s - 4); e <= Math.min(A[2] - 1, s + 4); e++) for (let i = Math.max(0, o - 4); i <= Math.min(A[1] - 1, o + 4); i++) for (let o = Math.max(0, a - 4); o <= Math.min(A[0] - 1, a + 4); o++) {
				let a = j[0] + o * 3 - t, s = j[1] + i * 3 - n, c = j[2] + e * 3 - r;
				M[o + A[0] * (i + A[1] * e)] += Math.exp(-(a * a + s * s + c * c) * .03125);
			}
		}
		let N = (e, t, n) => {
			let r = Math.min(A[0] - 1.001, Math.max(0, (e - j[0]) / 3)), i = Math.min(A[1] - 1.001, Math.max(0, (t - j[1]) / 3)), a = Math.min(A[2] - 1.001, Math.max(0, (n - j[2]) / 3)), o = Math.floor(r), s = Math.floor(i), c = Math.floor(a), l = r - o, u = i - s, d = a - c, f = o + A[0] * (s + A[1] * c), p = A[0], m = A[0] * A[1], h = M[f] * (1 - l) + M[f + 1] * l, g = M[f + p] * (1 - l) + M[f + p + 1] * l, _ = M[f + m] * (1 - l) + M[f + m + 1] * l, v = M[f + m + p] * (1 - l) + M[f + m + p + 1] * l;
			return (h * (1 - u) + g * u) * (1 - d) + (_ * (1 - u) + v * u) * d;
		}, P = .09 * (2 * Math.PI * 4 * 4) ** 1.5;
		if (n.irregular > 0) for (let e = 0; e < S; e++) for (let t = 0; t < x; t++) for (let r = 0; r < b; r++) {
			let i = C[0] + r * v, o = C[1] + t * v, s = C[2] + e * v, c = .65 * a(i * .28, o * .28, s * .28) + .35 * a(i * .75 + 9.1, o * .75 + 3.3, s * .75 + 5.7);
			w[D(r, t, e)] *= Math.exp(n.irregular * 1.6 * (c - .5));
		}
		let F = (e, t, n) => {
			let r = Math.min(b - 1.001, Math.max(0, (e - C[0]) / v)), i = Math.min(x - 1.001, Math.max(0, (t - C[1]) / v)), a = Math.min(S - 1.001, Math.max(0, (n - C[2]) / v)), o = Math.floor(r), s = Math.floor(i), c = Math.floor(a), l = r - o, u = i - s, d = a - c, f = D(o, s, c), p = w[f] * (1 - l) + w[f + 1] * l, m = w[f + b] * (1 - l) + w[f + b + 1] * l, h = w[f + b * x] * (1 - l) + w[f + b * x + 1] * l, g = w[f + b * x + b] * (1 - l) + w[f + b * x + b + 1] * l;
			return (p * (1 - u) + m * u) * (1 - d) + (h * (1 - u) + g * u) * d;
		}, I = new Int32Array((b - 1) * (x - 1) * (S - 1)).fill(-1), L = (e, t, n) => e + (b - 1) * (t + (x - 1) * n), ee = o.length / 3, te = [
			[
				0,
				0,
				0
			],
			[
				1,
				0,
				0
			],
			[
				0,
				1,
				0
			],
			[
				1,
				1,
				0
			],
			[
				0,
				0,
				1
			],
			[
				1,
				0,
				1
			],
			[
				0,
				1,
				1
			],
			[
				1,
				1,
				1
			]
		], R = [
			[0, 1],
			[2, 3],
			[4, 5],
			[6, 7],
			[0, 2],
			[1, 3],
			[4, 6],
			[5, 7],
			[0, 4],
			[1, 5],
			[2, 6],
			[3, 7]
		], ne = /* @__PURE__ */ new Float64Array(8);
		for (let r = 0; r < S - 1; r++) for (let i = 0; i < x - 1; i++) for (let a = 0; a < b - 1; a++) {
			let d = 0;
			for (let e = 0; e < 8; e++) ne[e] = w[D(a + te[e][0], i + te[e][1], r + te[e][2])] - n.iso, ne[e] > 0 && d++;
			if (d === 0 || d === 8) continue;
			let f = 0, m = 0, h = 0, g = 0;
			for (let [e, t] of R) {
				if (ne[e] > 0 == ne[t] > 0) continue;
				let n = ne[e] / (ne[e] - ne[t]);
				f += te[e][0] + (te[t][0] - te[e][0]) * n, m += te[e][1] + (te[t][1] - te[e][1]) * n, h += te[e][2] + (te[t][2] - te[e][2]) * n, g++;
			}
			let _ = C[0] + (a + f / g) * v, y = C[1] + (i + m / g) * v, b = C[2] + (r + h / g) * v, x = v * .75, S = F(_ - x, y, b) - F(_ + x, y, b), T = F(_, y - x, b) - F(_, y + x, b), O = F(_, y, b - x) - F(_, y, b + x), k = Math.hypot(S, T, O) || 1;
			S /= k, T /= k, O /= k;
			let A = Math.max(1.3, 1.257 * p), j = Math.max(3, 2.571 * p), M = F(_ + S * A, y + T * A, b + O * A) / n.iso, re = F(_ + S * j, y + T * j, b + O * j) / n.iso;
			if (n.softProbe) {
				let e = T, t = -S, r = 0;
				Math.abs(O) > .9 && (e = 0, t = O, r = -T);
				let i = Math.hypot(e, t, r) || 1;
				e /= i, t /= i, r /= i;
				let a = T * r - O * t, o = O * e - S * r, s = S * t - T * e, c = (i, c, l, u) => {
					let d = Math.min(1, F(_ + S * i, y + T * i, b + O * i) / n.iso), f = Math.cos(c), p = Math.sin(c);
					for (let c = 0; c < l; c++) {
						let m = u + c * 2 * Math.PI / l, h = Math.cos(m) * p, g = Math.sin(m) * p, v = S * f + e * h + a * g, x = T * f + t * h + o * g, C = O * f + r * h + s * g;
						d += Math.min(1, F(_ + v * i, y + x * i, b + C * i) / n.iso);
					}
					return d / (l + 1);
				};
				M = .5 * (c(1.2, .5, 5, 0) + c(1.8, .7, 5, .6)), re = (c(2.6, .45, 5, .3) + c(3.6, .6, 6, .9) + c(4.8, .5, 6, .1)) / 3;
			}
			let z = Math.max(0, E[D(Math.round(a + f / g), Math.round(i + m / g), Math.round(r + h / g))]);
			I[L(a, i, r)] = o.length / 3 - ee, o.push(_, y, b), s.push(S, T, O), c.push(t.index * 10, 0, 0, hu[e.residues[z].ss]), l.push(t.index, z, 1, 0);
			let ie = Math.min(1, N(_ + S * 5, y + T * 5, b + O * 5) / P);
			u.push(Math.min(2, M), Math.min(2, re), ie, 0);
		}
		let re = (e, t, n, r, i) => {
			e < 0 || t < 0 || n < 0 || r < 0 || (e += ee, t += ee, n += ee, r += ee, i ? d.push(e, n, t, e, r, n) : d.push(e, t, n, e, n, r));
		};
		for (let e = 1; e < S - 1; e++) for (let t = 1; t < x - 1; t++) for (let r = 1; r < b - 1; r++) {
			let i = w[D(r, t, e)] > n.iso;
			i !== w[D(r + 1, t, e)] > n.iso && re(I[L(r, t - 1, e - 1)], I[L(r, t, e - 1)], I[L(r, t, e)], I[L(r, t - 1, e)], !i), i !== w[D(r, t + 1, e)] > n.iso && re(I[L(r - 1, t, e - 1)], I[L(r, t, e - 1)], I[L(r, t, e)], I[L(r - 1, t, e)], i), i !== w[D(r, t, e + 1)] > n.iso && re(I[L(r - 1, t - 1, e)], I[L(r, t - 1, e)], I[L(r, t, e)], I[L(r - 1, t, e)], !i);
		}
	}
	let m = o.length / 3;
	for (let e = 0; e < d.length; e += 3) {
		let t = d[e], n = d[e + 1], r = d[e + 2], i = o[3 * n] - o[3 * t], a = o[3 * n + 1] - o[3 * t + 1], c = o[3 * n + 2] - o[3 * t + 2], l = o[3 * r] - o[3 * t], u = o[3 * r + 1] - o[3 * t + 1], f = o[3 * r + 2] - o[3 * t + 2], p = a * f - c * u, m = c * l - i * f, h = i * u - a * l;
		p * (s[3 * t] + s[3 * n] + s[3 * r]) + m * (s[3 * t + 1] + s[3 * n + 1] + s[3 * r + 1]) + h * (s[3 * t + 2] + s[3 * n + 2] + s[3 * r + 2]) < 0 && (d[e + 1] = r, d[e + 2] = n);
	}
	let h = new Float32Array(m * 3);
	for (let e = 0; e < m; e++) h[3 * e] = 1;
	return {
		positions: new Float32Array(o),
		normals: new Float32Array(s),
		surf: new Float32Array(c),
		info: new Float32Array(l),
		tangents: h,
		phys: new Float32Array(u),
		centers: new Float32Array(o),
		indices: new Uint32Array(d),
		vertexCount: m,
		segments: [],
		gaps: 0
	};
}
// src/geometry/frame.ts
function _u(e, t) {
	let n = t && t.length ? e.residues.filter((e) => t.includes(e.chainId)) : e.residues, r = (n.length ? n : e.residues).map((t) => [
		e.coords[3 * t.ca],
		e.coords[3 * t.ca + 1],
		e.coords[3 * t.ca + 2]
	]), i = r.length, a = [
		0,
		0,
		0
	];
	for (let e of r) for (let t = 0; t < 3; t++) a[t] += e[t] / i;
	let o = [
		[
			0,
			0,
			0
		],
		[
			0,
			0,
			0
		],
		[
			0,
			0,
			0
		]
	];
	for (let e of r) for (let t = 0; t < 3; t++) for (let n = 0; n < 3; n++) o[t][n] += (e[t] - a[t]) * (e[n] - a[n]) / i;
	let { vectors: s } = vu(o), c = s[0], l = s[1], u = (e) => {
		let t = 0;
		for (let n = 1; n < 3; n++) Math.abs(e[n]) > Math.abs(e[t]) && (t = n);
		return e[t] < 0 ? e.map((e) => -e) : e;
	};
	c = u(c), l = u(l);
	let d = [
		c[1] * l[2] - c[2] * l[1],
		c[2] * l[0] - c[0] * l[2],
		c[0] * l[1] - c[1] * l[0]
	], f = 0, p = [
		0,
		0,
		0
	];
	for (let e of r) {
		let t = [
			e[0] - a[0],
			e[1] - a[1],
			e[2] - a[2]
		];
		f = Math.max(f, Math.hypot(t[0], t[1], t[2]));
		let n = [
			c,
			l,
			d
		].map((e) => Math.abs(e[0] * t[0] + e[1] * t[1] + e[2] * t[2]));
		for (let e = 0; e < 3; e++) p[e] = Math.max(p[e], n[e]);
	}
	return {
		centre: a,
		axes: [
			c,
			l,
			d
		],
		radius: f + 3,
		extent: p.map((e) => e + 3)
	};
}
function vu(e) {
	let t = e.map((e) => [...e]), n = [
		[
			1,
			0,
			0
		],
		[
			0,
			1,
			0
		],
		[
			0,
			0,
			1
		]
	];
	for (let e = 0; e < 50; e++) {
		let e = 0;
		for (let n = 0; n < 3; n++) for (let r = n + 1; r < 3; r++) e += t[n][r] ** 2;
		if (e < 1e-18) break;
		for (let e = 0; e < 3; e++) for (let r = e + 1; r < 3; r++) {
			if (Math.abs(t[e][r]) < 1e-15) continue;
			let i = (t[r][r] - t[e][e]) / (2 * t[e][r]), a = Math.sign(i || 1) / (Math.abs(i) + Math.sqrt(i * i + 1)), o = 1 / Math.sqrt(a * a + 1), s = a * o;
			for (let n = 0; n < 3; n++) {
				let i = t[n][e], a = t[n][r];
				t[n][e] = o * i - s * a, t[n][r] = s * i + o * a;
			}
			for (let n = 0; n < 3; n++) {
				let i = t[e][n], a = t[r][n];
				t[e][n] = o * i - s * a, t[r][n] = s * i + o * a;
			}
			for (let t = 0; t < 3; t++) {
				let i = n[t][e], a = n[t][r];
				n[t][e] = o * i - s * a, n[t][r] = s * i + o * a;
			}
		}
	}
	let r = [
		0,
		1,
		2
	].sort((e, n) => t[n][n] - t[e][e]);
	return {
		values: r.map((e) => t[e][e]),
		vectors: r.map((e) => [
			n[0][e],
			n[1][e],
			n[2][e]
		])
	};
}
// src/art/asciifold/glyphs.ts
var yu = ".,:;-=+*x#%@", bu = .6, xu = .08, Su = .047, Cu = (e, t, n = .078) => ({
	k: "dot",
	x: e,
	y: t,
	r: n
}), wu = (e, t, n, r) => ({
	k: "seg",
	x1: e,
	y1: t,
	x2: n,
	y2: r
}), Tu = (e, t, n, r) => ({
	k: "ring",
	x: e,
	y: t,
	rx: n,
	ry: r
}), Eu = {
	".": [Cu(.5, .27)],
	",": [Cu(.5, .27), wu(.5, .25, .4, .11)],
	":": [Cu(.5, .28), Cu(.5, .58)],
	";": [
		Cu(.5, .58),
		Cu(.5, .28),
		wu(.5, .26, .4, .12)
	],
	"-": [wu(.22, .44, .78, .44)],
	"=": [wu(.2, .35, .8, .35), wu(.2, .55, .8, .55)],
	"+": [wu(.17, .44, .83, .44), wu(.5, .22, .5, .66)],
	"*": ((e, t, n) => [
		90,
		30,
		150
	].map((r) => {
		let i = r * Math.PI / 180, a = n * Math.cos(i) / bu, o = n * Math.sin(i);
		return wu(e - a, t - o, e + a, t + o);
	}))(.5, .5, .2),
	x: [wu(.2, .22, .8, .62), wu(.2, .62, .8, .22)],
	"#": [
		wu(.34, .2, .41, .76),
		wu(.59, .2, .66, .76),
		wu(.13, .38, .87, .38),
		wu(.13, .58, .87, .58)
	],
	"%": [
		wu(.2, .2, .8, .76),
		Tu(.25, .66, .15, .09),
		Tu(.75, .3, .15, .09)
	],
	"@": [
		Tu(.5, .46, .37, .31),
		Tu(.55, .46, .14, .1),
		wu(.72, .36, .72, .56)
	]
};
function Du(e, t, n) {
	let r = bu;
	if (e.k === "dot") return Math.hypot((t - e.x) * r, n - e.y) - e.r;
	if (e.k === "seg") {
		let i = e.x1 * r, a = e.x2 * r, o = t * r, s = a - i, c = e.y2 - e.y1, l = Math.max(0, Math.min(1, ((o - i) * s + (n - e.y1) * c) / (s * s + c * c || 1)));
		return Math.hypot(o - i - l * s, n - e.y1 - l * c) - Su;
	}
	let i = e.rx * r, a = e.ry, o = Math.hypot((t - e.x) * r / i, (n - e.y) / a);
	return Math.abs(o - 1) * Math.min(i, a) - Su * .9;
}
function Ou(e = 48, t = 80) {
	let n = e * 12, r = new Uint8Array(n * t);
	for (let i = 0; i < 12; i++) {
		let a = Eu[yu[i]];
		for (let o = 0; o < t; o++) for (let s = 0; s < e; s++) {
			let c = (s + .5) / e, l = (o + .5) / t, u = 1e9;
			for (let e of a) u = Math.min(u, Du(e, c, l));
			r[o * n + i * e + s] = Math.round(255 * Math.max(0, Math.min(1, .5 - u / (2 * xu))));
		}
	}
	return {
		data: r,
		width: n,
		height: t,
		count: 12
	};
}
// src/art/glsl.ts
var ku = "\n// portable smoothstep: GLSL leaves smoothstep undefined when edge0 >= edge1 (Apple/Metal returns garbage);\n// this form is well defined for reversed edges too\nfloat sstep(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }\nvec2 sstep(float a, float b, vec2 x){ vec2 t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }\nvec3 sstep(float a, float b, vec3 x){ vec3 t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }\nfloat hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }\nfloat hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\nvec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }\nfloat vnoise1(float x){ float i = floor(x), f = fract(x); float u = f*f*(3.0-2.0*f); return mix(hash11(i), hash11(i+1.0), u); }\nfloat vnoise2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);\n  float a = hash12(i), b = hash12(i+vec2(1,0)), c = hash12(i+vec2(0,1)), d = hash12(i+vec2(1,1));\n  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y); }\nfloat fbm2(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*vnoise2(p); p = p*2.03 + 17.1; a *= 0.5; } return s/0.9375; }\nvec3 lin(vec3 c){ return pow(c, vec3(2.2)); }\n", Au = "\nstruct Surface {\n  float t;        // residue parameter along the chain (global residue index units)\n  float around;   // 0..1 around the cross-section\n  float across;   // -1..1 across the ribbon width\n  float ss;       // 0 coil, 1 helix, 2 strand, 3 decoration (e.g. drip)\n  float chain;\n  float res;\n  float faceY;    // +1 top (outer face of helices), -1 bottom\n  float arrow;    // 1 on strand arrow heads\n  float facet;    // facet id (faceted meshes) else 0\n  vec4 phys;      // (arc length Å, across Å, thickness Å, perimeter Å)\n  vec2 run;       // art mode: (0..1 along this helix / strand / loop, piece id + 1); y = 0 when there is no piece information\n  vec3 n;         // view-space normal\n  vec3 v;         // view vector (to eye)\n  vec3 tangent;   // view-space chain tangent\n  vec3 bin;       // view-space across direction\n  float seed;\n  vec3 on;        // object-space normal (moves with the protein)\n  vec3 objKey;    // key light fixed to the protein (= view key light at the default camera)\n  vec2 canvas;    // protein-anchored 2D canvas coordinate (Å) on the principal plane\n  vec4 face;      // face anchor of this helix/strand: (centre arc Å, side x radius Å (0 = none), up code, kind + random: 0 loop, 1.x helix, 2.x strand); constant per triangle\n};\nuniform vec3 uKey;   // key light direction in view space (default (-0.42, 0.62, 0.66); the user may turn it)\nuniform vec3 uSun;   // key light colour, linear rgb (white = no tint)\n#define KEY uKey\nfloat lambert(vec3 n){ return max(dot(n, normalize(KEY)), 0.0); }\nfloat halfLambert(vec3 n){ return dot(n, normalize(KEY)) * 0.5 + 0.5; }\nfloat blinn(vec3 n, vec3 v, float p){ return pow(max(dot(n, normalize(normalize(KEY) + v)), 0.0), p); }\n", ju = "\nprecision highp float;\nin vec3 position;\nin vec3 normal;\nin vec4 aSurf;\nin vec4 aInfo;\nin vec3 aTangent;\nin vec4 aPhys;\nin vec2 aRun;\nin float aFacet;\nin vec4 aFace;\nuniform mat4 modelViewMatrix;\nuniform mat4 projectionMatrix;\nuniform mat3 normalMatrix;\nuniform sampler2D tChainGroup;   // chain index -> layer index (x 255)\nuniform float uGroup;            // layer being drawn; negative = draw every chain\nout vec4 vSurf;\nout vec4 vInfo;\nout vec4 vPhys;\nout vec2 vRun;\nout vec3 vN;\nout vec3 vObjN;\nout vec3 vObjPos;\nout vec3 vT;\nout vec3 vViewPos;\nflat out vec4 vFace;\nflat out float vFacet;\nvoid main(){\n  vSurf = aSurf; vInfo = aInfo; vPhys = aPhys; vRun = aRun; vFacet = aFacet; vFace = aFace;\n  vN = normalMatrix * normal;\n  vObjN = normal;\n  vObjPos = position;\n  vT = normalMatrix * aTangent;\n  vec4 mv = modelViewMatrix * vec4(position, 1.0);\n  vViewPos = mv.xyz;\n  gl_Position = projectionMatrix * mv;\n  // chains that belong to another layer are moved outside the clip volume (whole triangles share a chain)\n  float grp = texelFetch(tChainGroup, ivec2(int(clamp(aInfo.x, 0.0, 1023.0) + 0.5), 0), 0).r * 255.0;\n  float hide = step(0.0, uGroup) * step(0.5, abs(grp - uGroup));\n  gl_Position = mix(gl_Position, vec4(2.0, 2.0, 2.0, 1.0), hide);\n}", Mu = "\nprecision highp float;\nlayout(location = 0) out vec4 gColor;\nlayout(location = 1) out vec4 gSurf;\nlayout(location = 2) out vec4 gNormal;\n// Same values as the cleared background, except a tiny negative depth that marks \"hidden by another layer\".\nvoid main(){ gColor = vec4(0.0); gSurf = vec4(0.0, 0.0, 0.0, -1e-6); gNormal = vec4(0.0); }", Nu = (e, t = !1) => `
${t ? "#define PEEL 1" : ""}
precision highp float;
in vec4 vSurf;
in vec4 vInfo;
in vec4 vPhys;
in vec2 vRun;
in vec3 vN;
in vec3 vObjN;
in vec3 vObjPos;
in vec3 vT;
in vec3 vViewPos;
flat in vec4 vFace;
flat in float vFacet;
uniform float uSeed;
uniform vec3 uObjKey;
uniform vec3 uFrameX;
uniform vec3 uFrameY;
uniform vec3 uFrameC;
uniform vec3 uColA;   // user-selectable style colours (sRGB); used by styles that offer a colour choice
uniform vec3 uColB;
// sun: cast shadows from the key light (a depth picture taken from the light), off unless the user turns the sun on
uniform sampler2D tShadow;
uniform mat4 uShadowMat[4]; // object space -> each light's clip space
uniform vec3 uShadowTile[4]; // each light's tile in the depth picture: offset.xy, scale
uniform vec3 uLightDir[4];  // towards each light, view space
uniform vec3 uLightCol[4];  // each light's colour, linear rgb
uniform float uLightN;      // how many lights are on
uniform float uShadowOn;
uniform float uShadowTexel; // one shadow-map texel in uv
uniform float uSunAmt;      // how much of the sun's light and shade this material takes (glass: little, its light is in the reflections)
#ifdef PEEL
uniform sampler2D tPrev;
uniform vec2 uRes;
#endif
layout(location = 0) out vec4 gColor;
layout(location = 1) out vec4 gSurf;
layout(location = 2) out vec4 gNormal;
${ku}
${Au}
float gCreaseId = -1.0;   // a style may set this in shadeSurface: crease lines then follow its own planes, not mesh facets
${e}
void main(){
#ifdef PEEL
  float d0 = texture(tPrev, gl_FragCoord.xy / uRes).w;
  if (d0 > 0.0 && -vViewPos.z <= d0 + 0.08) discard;
#endif
  Surface s;
  s.t = vSurf.x; s.around = vSurf.y; s.across = vSurf.z; s.ss = floor(vSurf.w + 0.5);
  s.chain = vInfo.x; s.res = vInfo.y; s.faceY = vInfo.z; s.arrow = vInfo.w;
  s.facet = floor(vFacet + 0.5); s.phys = vPhys; s.face = vFace; s.run = vec2(vRun.x, floor(vRun.y + 0.5));
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  s.n = n;
  s.v = normalize(-vViewPos);
  vec3 t = vT - n * dot(vT, n);
  s.tangent = length(t) > 1e-5 ? normalize(t) : vec3(1.0, 0.0, 0.0);
  s.bin = normalize(cross(n, s.tangent));
  s.seed = uSeed;
  s.on = normalize(vObjN) * (gl_FrontFacing ? 1.0 : -1.0);
  s.objKey = normalize(uObjKey);
  // canvas coordinates: object position projected on the protein's principal plane (Å), anchored to the protein
  s.canvas = vec2(dot(vObjPos - uFrameC, uFrameX), dot(vObjPos - uFrameC, uFrameY));
  vec3 c = shadeSurface(s);
  // coloured key light: faces turned to the light take its colour, faces turned away keep their own
  {
    // sunlight: what the sun reaches takes its colour; what it does not reach falls into a cool, darker shade
    vec3 on = normalize(vObjN) * (gl_FrontFacing ? 1.0 : -1.0);
    float ang = hash12(gl_FragCoord.xy) * 6.2831853, ca = cos(ang), sa = sin(ang);
    // several lights: each colours what it alone reaches, they mix where they meet, and only what none reaches is in shade
    float dark = 1.0, wsum = 0.0;
    vec3 sum = vec3(0.0);
    for (int j = 0; j < 4; j++) {
      vec4 sc = uShadowMat[j] * vec4(vObjPos + on * 0.35, 1.0);
      vec3 sp = sc.xyz / sc.w * 0.5 + 0.5;
      float lit = 0.0;
      for (int i = 0; i < 8; i++) {
        float fi = float(i) + 0.5;
        float rr = sqrt(fi / 8.0) * 2.0, th = fi * 2.3999632;
        vec2 o = vec2(cos(th), sin(th)) * rr;
        o = vec2(o.x * ca - o.y * sa, o.x * sa + o.y * ca) * uShadowTexel;
        lit += step(sp.z - 0.0012, texture(tShadow, clamp(sp.xy + o, 0.0, 1.0) * uShadowTile[j].z + uShadowTile[j].xy).r);
      }
      float direct = lit / 8.0 * sstep(-0.1, 0.55, dot(n, uLightDir[j])) * step(float(j) + 0.5, uLightN);
      dark *= 1.0 - direct; sum += uLightCol[j] * direct; wsum += direct;
    }
    vec3 shade = vec3(0.34, 0.38, 0.56);
    c *= mix(vec3(1.0), mix(shade, sum / max(wsum, 1e-4) * 1.12, 1.0 - dark), uShadowOn * uSunAmt);
  }
  gColor = vec4(max(c, vec3(0.0)), 1.0 + s.ss);
  gSurf = vec4(s.t, s.across, s.faceY, -vViewPos.z);
  gNormal = vec4(n, mod(mix(s.facet, gCreaseId, step(0.0, gCreaseId)), 2048.0)); // half-float safe id for crease detection
}`, Pu = "\nprecision highp float;\nin vec3 position;\nout vec2 vUv;\nvoid main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", Fu = `
precision highp float;
in vec2 vUv;
uniform sampler2D tColor;
uniform sampler2D tSurf;
uniform sampler2D tNormal;
uniform vec2 uTexel;
uniform float uPx;           // device pixels per reference pixel
uniform float uSeed;
uniform vec3 uInk;
uniform vec3 uInk2;
uniform float uWidth;
uniform float uWidthVar;
uniform float uBreaks;
uniform float uDouble;
uniform float uWobble;
uniform float uCrease;
uniform float uCreaseAll;   // 1 = draw a crease wherever the id changes, even between coplanar pieces
uniform vec2 uMisreg;
uniform float uPooling;
uniform float uOpacity;
uniform float uSoft;
uniform float uFreq;
uniform float uFast;
uniform float uDissolve;
uniform float uDissolveW;
uniform sampler2D tPeelColor;
uniform sampler2D tPeelSurf;
uniform float uTrans;
uniform sampler2D tPeelNormal;
uniform sampler2D tPeel2Color;
uniform sampler2D tPeel2Surf;
uniform sampler2D tPeel2Normal;
uniform float uWaxSoft;      // translucent body: radius (reference px) over which the lobe behind is blurred; 0 = sharp
uniform float uWaxBehind;    // translucent body: opacity of the lobe seen through the front one
uniform float uWaxFrost;     // translucent body: radius (reference px) over which shading is softened; 0 = off
uniform float uWaxCore;      // translucent body: 1 = what lies behind a lobe is the body's own dense interior, not a drawn layer
uniform float uWaxLayers;    // translucent body: strength of the outlines seen through the front layer
uniform vec2 uWax;           // translucent body: (absorption per Å, fade of thin parts towards paper); x = 0 disables
uniform float uGlass;        // 1 = resolve the layers as tinted glass
uniform float uGlassDensity;
uniform vec3 uGlassDeep;     // colour of deep glass (linear rgb): what the tint turns to where there is a lot of glass in the line of sight
uniform float uGlassRefr;
uniform float uGlassThick;   // nominal thickness (Å) of a piece whose back face is unknown
uniform vec2 uRig;           // the studio lights turn with the user's light: (cos, sin) of its angle
uniform vec3 uRigCol;        // colour of the studio lights (linear rgb)
out vec4 outColor;
${ku}

// a view-space direction as the studio sees it: the lights are fixed in the studio, the studio turns with the light
vec3 rig(vec3 v){ return vec3(v.x * uRig.x + v.y * uRig.y, -v.x * uRig.y + v.y * uRig.x, v.z); }
// highlights of a polished surface under the studio rig (view-space normal, viewer along +z)
float glassSpec(vec3 n){
  n = rig(n);
  vec3 h1 = normalize(normalize(vec3(-0.45, 0.65, 0.62)) + vec3(0.0, 0.0, 1.0));
  vec3 h2 = normalize(normalize(vec3(0.62, 0.12, 0.6)) + vec3(0.0, 0.0, 1.0));
  float a = max(dot(n, h1), 0.0), b = max(dot(n, h2), 0.0);
  return pow(a, 240.0) * 1.1 + pow(a, 26.0) * 0.05 + pow(b, 110.0) * 0.3;
}
// colour of light after crossing a glass piece seen through its surface with normal n
vec3 glassBody(vec3 tint, vec3 n, float thick){
  float nz = clamp(abs(n.z), 0.0, 1.0);
  float rim = pow(1.0 - nz, 3.0);
  // thin glass seen face-on is almost clear; the colour builds up faster than the thickness and turns to the deep colour
  float path = min(thick * sqrt(max(thick, 0.0)) * uGlassDensity + rim * 1.0, 2.4);
  vec3 t = mix(tint, uGlassDeep, sstep(0.8, 2.4, path) * 0.75);
  return pow(max(t, vec3(1e-3)), vec3(path));
}

float widthAt(float t){ return uWidth * (1.0 + uWidthVar * (vnoise1(t * uFreq * 1.7 + uSeed) * 2.0 - 1.0)); }
float brokenAt(float t){ return uBreaks > 0.0 ? step(vnoise1(t * uFreq * 2.3 + 41.0 + uSeed * 1.3), uBreaks) : 0.0; }
float wobbleAt(float t){ return uWobble * vnoise1(t * uFreq * 3.1 + 7.0 + uSeed); }

void main(){
  vec4 s0 = texture(tSurf, vUv);
  vec4 n0 = texture(tNormal, vUv);
  bool bg0 = s0.w <= 0.0;
  vec3 paper = vec3(1.0);

  // --- wash colour with optional misregistration ---
  vec2 mo = uMisreg * uPx * uTexel;
  vec4 cMis = texture(tColor, vUv + mo);
  vec4 c0 = texture(tColor, vUv);
  vec3 col;
  if (bg0) {
    col = paper;
  } else {
    col = cMis.a > 0.5 ? cMis.rgb : mix(c0.rgb, paper, 0.97); // paper gap where the wash missed
  }

  // translucent ribbons: the next surface behind shows through (one peeled layer)
  if (!bg0 && uTrans > 0.0) {
    vec4 ps = texture(tPeelSurf, vUv);
    if (ps.w > 0.0) col = mix(col, col * texture(tPeelColor, vUv).rgb * 1.15, uTrans);
  }

  // translucent body: each lobe is only as opaque as it is thick along the line of sight; behind it the next
  // lobe shows through, and where nothing lies behind, the paper does
  if (!bg0 && uWax.x > 0.0) {
    vec4 wp = texture(tPeelSurf, vUv);                       // far side of the front lobe
    float has1 = step(1e-4, wp.w);
    float t1 = mix(6.0, clamp(wp.w - s0.w, 0.0, 14.0), has1);
    float a1 = 1.0 - exp(-t1 * uWax.x);
    vec4 w2 = texture(tPeel2Surf, vUv);                      // the next lobe behind
    float has2 = step(1e-4, w2.w) * has1;
    // frosted: the surface scatters what it shows, so shading is softened over a small neighbourhood of the body
    vec3 fsum = col;
    float fn = 1.0;
    vec2 fr = uWaxFrost * uPx * uTexel;
    for (int k = 0; k < 8; k++) {
      float ang = 0.7854 * float(k);
      vec2 q = vUv + vec2(cos(ang), sin(ang)) * fr * (1.0 + 0.6 * mod(float(k), 2.0));
      float on = step(1e-4, texture(tSurf, q).w);
      fsum += texture(tColor, q).rgb * on;
      fn += on;
    }
    col = mix(col, fsum / fn, step(1e-4, uWaxFrost) * 0.85);
    vec3 own = col;
    // what lies behind is seen through scattering material: soft, never a crisp second drawing
    vec3 bsum = texture(tPeel2Color, vUv).rgb;
    float bn = 1.0;
    vec2 br = uWaxSoft * uPx * uTexel;
    for (int k = 0; k < 6; k++) {
      float ang = 1.0472 * float(k) + 0.4;
      vec2 q = vUv + vec2(cos(ang), sin(ang)) * br;
      float on = step(1e-4, texture(tPeel2Surf, q).w);
      bsum += texture(tPeel2Color, q).rgb * on;
      bn += on;
    }
    // scattering also takes the contrast out of what is seen through
    vec3 c2 = mix(mix(bsum / bn, own, 0.5 * step(1e-4, uWaxSoft)), own * vec3(0.86, 0.66, 0.5), uWaxCore);
    vec3 lightThrough = mix(paper, own, 1.0 - uWax.y);       // paper seen through a film of the material
    // the lobe behind is itself translucent: it lets some paper through, more so when the gap to it is wide
    float a2 = mix(uWaxBehind - 0.25 * sstep(2.0, 10.0, w2.w - wp.w), 1.0, uWaxCore);
    // in front of another lobe the thin part glows in a lighter tone of its own colour (light scattered inside);
    // in front of nothing it fades to the paper
    vec3 scatter = mix(lightThrough, mix(own, sqrt(own), 0.85), 0.75);
    vec3 behind = mix(lightThrough, mix(scatter, c2, a2), has2);
    // with a soft body the thin edge of a lobe stays luminous in front of another lobe (it scatters light,
    // it does not turn into a clear film); only towards the paper does it thin out fully
    float keep = 0.82 * step(1e-4, uWaxSoft) * has2;
    col = mix(behind, own, mix(a1, 1.0, keep));
    // edges of the layers behind read as soft lines inside the body
    vec2 we = 1.4 * uPx * uTexel;
    float wd = max(max(abs(texture(tPeelSurf, vUv + vec2(we.x, 0.0)).w - wp.w), abs(texture(tPeelSurf, vUv - vec2(we.x, 0.0)).w - wp.w)),
                   max(abs(texture(tPeelSurf, vUv + vec2(0.0, we.y)).w - wp.w), abs(texture(tPeelSurf, vUv - vec2(0.0, we.y)).w - wp.w)));
    col = mix(col, own * 0.9, has1 * sstep(0.5, 1.6, wd) * (1.0 - 0.5 * a1) * uWaxLayers);
  }

  // glass: absorb by measured thickness, refract what lies behind, add highlights and rim
  if (!bg0 && uGlass > 0.5) {
    vec3 n = normalize(n0.xyz + vec3(0.0, 0.0, 1e-4));
    float nz = clamp(n.z, 0.0, 1.0);
    vec4 p1 = texture(tPeelSurf, vUv);
    float has1 = step(1e-4, p1.w);
    float thick = mix(uGlassThick / max(nz, 0.3), clamp(p1.w - s0.w, 0.0, 4.5), has1);
    float dExit = s0.w + thick;
    // a thick round rod (a helix as glass cane) is drawn as blown glass, a clear tube with coloured walls: light crosses two
    // walls, not the full width, so the middle stays light and the colour gathers at the edges
    thick = mix(thick, 0.95 / max(nz, 0.3), sstep(3.3, 4.2, thick));
    // what is behind this piece, looked up along the refracted ray
    vec2 ruv = vUv - n.xy * uGlassRefr * uPx * uTexel * (0.4 + 0.3 * thick);
    vec4 b2s = texture(tPeel2Surf, ruv);
    vec4 b0s = texture(tSurf, ruv);
    vec4 d2s = texture(tPeel2Surf, vUv);
    float useB2 = step(dExit + 0.05, b2s.w);
    float useB0 = (1.0 - useB2) * step(dExit + 1.0, b0s.w);
    float useD2 = (1.0 - useB2) * (1.0 - useB0) * step(dExit + 0.05, d2s.w);
    vec3 bt = texture(tPeel2Color, ruv).rgb * useB2 + texture(tColor, ruv).rgb * useB0 + texture(tPeel2Color, vUv).rgb * useD2;
    vec3 bn = texture(tPeel2Normal, ruv).xyz * useB2 + texture(tNormal, ruv).xyz * useB0 + texture(tPeel2Normal, vUv).xyz * useD2;
    float found = clamp(useB2 + useB0 + useD2, 0.0, 1.0);
    bn = normalize(bn + vec3(0.0, 0.0, 1e-4));
    // glass seen through glass turns to the deep colour: overlaps read as depth, not as more of the same pink
    // ... except the far side of the same coil: a helix seen through its own turns stays light and reads as one piece
    float tb = b2s.x * useB2 + b0s.x * useB0 + d2s.x * useD2;
    float selfT = found * (1.0 - sstep(4.0, 7.5, abs(tb - s0.x)));
    bt = mix(bt, uGlassDeep, 0.55 * found * (1.0 - selfT));
    vec3 back = mix(paper, glassBody(max(bt, vec3(1e-3)), bn, mix(1.15, 0.45, selfT) * uGlassThick / max(abs(bn.z), 0.4)) + vec3(glassSpec(bn) * 0.2), found);
    back = mix(back, paper, 0.35 * selfT);
    col = back * glassBody(c0.rgb, n, thick);
    // the glass has body: part of the light is scattered in the tinted mass instead of passing through
    float wrap = dot(rig(n), normalize(vec3(-0.45, 0.65, 0.62))) * 0.5 + 0.5;
    vec3 solid = pow(max(c0.rgb, vec3(1e-3)), vec3(1.25)) * (0.66 + 0.4 * wrap);
    col = mix(col, solid, 0.05);
    // the far face of this piece: its own faint highlights, and its edges read as lines inside the glass
    vec3 n1 = normalize(texture(tPeelNormal, vUv).xyz + vec3(0.0, 0.0, 1e-4));
    col += uRigCol * (glassSpec(n1) * 0.25 * has1);
    vec2 e = 1.3 * uPx * uTexel;
    vec2 iuv = vUv - n.xy * uGlassRefr * 0.5 * uPx * uTexel;   // seen through the front face, so shifted
    float pc = texture(tPeelSurf, iuv).w;
    float dd = max(max(abs(texture(tPeelSurf, iuv + vec2(e.x, 0.0)).w - pc), abs(texture(tPeelSurf, iuv - vec2(e.x, 0.0)).w - pc)),
                   max(abs(texture(tPeelSurf, iuv + vec2(0.0, e.y)).w - pc), abs(texture(tPeelSurf, iuv - vec2(0.0, e.y)).w - pc)));
    col *= mix(vec3(1.0), mix(vec3(1.0), c0.rgb, 0.8), has1 * step(1e-4, pc) * sstep(0.45, 1.1, dd));
    // a slow wavy line inside the broad faces: the far edge seen bent through the bar (anchored to the ribbon)
    float isBar = step(1.5, c0.a) * sstep(0.6, 0.85, abs(s0.z));
    float wav = (vnoise1(s0.x * 0.55 + uSeed) - 0.5) * 1.1 + 0.25 * sin(s0.x * 1.3);
    float streak = 1.0 - sstep(0.03, 0.09, abs(s0.y - wav));
    col *= mix(vec3(1.0), mix(vec3(1.0), c0.rgb, 0.12), isBar * streak);
    // cut ends are dense: nearly opaque, in the deep tone of the glass
    float cut = 1.0 - step(0.16, max(c0.r, max(c0.g, c0.b)));
    col = mix(col, min(c0.rgb / 0.12, vec3(1.0)) * (0.62 + 0.38 * wrap), cut);
    // polished surface. Broad bar faces are treated as very slightly pillowed, so the studio lights
    // reflect as long streaks running along the bar instead of switching a whole flat face on or off.
    vec2 ag = vec2(dFdx(s0.y), dFdy(s0.y));
    float agl = length(ag);
    ag = ag / max(agl, 1e-6) * step(1e-6, agl) * (1.0 - step(0.5, agl));
    vec3 ng = normalize(n + vec3(ag * s0.y * 0.2 * isBar, 0.0));
    float gz = clamp(ng.z, 0.0, 1.0);
    float fres = 0.05 + 0.95 * pow(1.0 - gz, 5.0);
    vec3 rr = rig(2.0 * ng.z * ng - vec3(0.0, 0.0, 1.0));
    // hard-edged soft boxes: a big key window upper left, a thin strip on the right, a low fill bar
    // a soft-edged overhead light upper left (an even studio, no window frame), a thin strip on the right, a low fill bar
    float key = sstep(-0.95, -0.55, rr.x) * (1.0 - sstep(-0.3, 0.1, rr.x)) * sstep(0.0, 0.35, rr.y) * (1.0 - sstep(0.7, 0.95, rr.y));
    float mull = 1.0;
    float strip = sstep(0.40, 0.43, rr.x) * (1.0 - sstep(0.52, 0.55, rr.x)) * sstep(-0.7, -0.6, rr.y) * (1.0 - sstep(0.75, 0.85, rr.y));
    float fill = sstep(-0.62, -0.58, rr.y) * (1.0 - sstep(-0.44, -0.40, rr.y)) * (1.0 - sstep(0.5, 0.7, abs(rr.x)));
    float sky = sstep(0.1, 0.9, rr.y);
    // the dark side of the studio reflects too: it deepens the glass between the lights
    col *= 1.0 - 0.08 * (1.0 - sky) * (1.0 - cut);
    float refl = key * mull * 0.30 + strip * 0.25 + fill * 0.08 + sky * 0.08;
    col = mix(col, vec3(0.985, 0.975, 1.0) * uRigCol, clamp(refl * (0.3 + 0.7 * fres) + fres * 0.22, 0.0, 1.0) * (1.0 - 0.6 * cut));
    col += uRigCol * glassSpec(ng);
  }

  // --- contour search ---
  float maxW = (max(uWidth * (1.0 + uWidthVar) + uWobble + (uDouble > 0.0 ? uWidth * 2.5 : 0.0), uDissolveW) + 1.0) * uPx;
  float steps = clamp(ceil(maxW), 1.0, mix(24.0, 10.0, uFast));
  float ndir = mix(16.0, 8.0, uFast);   // fewer search directions while the view is moving
  float ink = 0.0;
  float inkT = 0.0;
  float poolD = 1e9;
  float soft = max(uSoft * uPx, 0.5);
  for (int d = 0; d < 16; d++) {
    if (float(d) >= ndir) break;
    float a = float(d) * 6.2831853 / ndir;
    vec2 dir = vec2(cos(a), sin(a));
    for (int k = 1; k <= 24; k++) {
      float r = float(k);
      if (r > steps) break;
      vec4 s1 = texture(tSurf, vUv + dir * r * uTexel);
      if (s1.w <= 0.0) { if (!bg0) poolD = min(poolD, r); continue; }
      bool edge = false;
      if (bg0) edge = true;                                         // silhouette against paper
      else if (s1.w < s0.w - max(0.6, 0.02 * s0.w)) edge = true;     // occluded by a nearer part
      else if (abs(s1.x - s0.x) > 2.5 && s1.w < s0.w) edge = true;   // different part of the chain crossing
      if (!edge) continue;
      float tq = s1.x;
      if (brokenAt(tq) > 0.5) continue;
      float w = widthAt(tq) * uPx;
      float off = wobbleAt(tq) * uPx;
      float cov = 1.0 - sstep(w - soft, w + soft, r - off);
      cov *= sstep(off - soft - 0.5, off + 0.5, r);
      if (uDouble > 0.0) {
        float on2 = step(1.0 - uDouble, vnoise1(tq * uFreq * 0.9 + 91.0 + uSeed));
        float o2 = off + w + (0.5 + 1.0 * vnoise1(tq * 2.9 + uSeed)) * uPx;
        float w2 = max(w * 0.6, 0.9 * uPx);
        float c2 = (1.0 - sstep(w2 * 0.5 - soft, w2 * 0.5 + soft, abs(r - (o2 + w2 * 0.5)))) * on2;
        cov = max(cov, c2);
      }
      if (cov > ink) { ink = cov; inkT = tq; }
    }
  }
  // fold contours: top/bottom face flip of a ribbon, or facet creases
  if (!bg0) {
    float fold = 0.0;
    float cw = max(uCrease, 0.0) * uPx;
    float fr = max(1.0, ceil(max(cw, uWidth * 0.6 * uPx)));
    for (int d = 0; d < 8; d++) {
      float a = float(d) * 0.78539816;
      vec2 dir = vec2(cos(a), sin(a));
      for (int k = 1; k <= 8; k++) {
        float r = float(k);
        if (r > fr) break;
        vec4 s1 = texture(tSurf, vUv + dir * r * uTexel);
        if (s1.w <= 0.0) continue;
        vec4 n1 = texture(tNormal, vUv + dir * r * uTexel);
        bool faceFlip = s0.z * s1.z < -0.25 && abs(s0.z) > 0.6 && abs(s1.z) > 0.6 && s1.w < s0.w + 0.3 && abs(s1.x - s0.x) < 1.5;
        bool crease = uCrease > 0.0 && abs(n1.w - n0.w) > 0.5 && (uCreaseAll > 0.5 || dot(n0.xyz, n1.xyz) < 0.985) && n1.w > n0.w && abs(s1.w - s0.w) < 1.2;
        if (faceFlip && s1.z > s0.z) {
          float w = widthAt(s1.x) * 0.75 * uPx;
          fold = max(fold, 1.0 - sstep(w - soft, w + soft, r));
          if (fold > ink) inkT = s1.x;
        }
        if (crease) fold = max(fold, (1.0 - sstep(cw - soft, cw + soft, r)) * 0.85);
      }
    }
    ink = max(ink, fold);
  }
  // watercolour pooling: darker pigment along the wash boundary
  if (!bg0 && uPooling > 0.0 && poolD < 1e8) {
    col *= 1.0 - uPooling * (1.0 - sstep(0.0, steps, poolD));
  }
  // dry / soft edge: the wash breaks up into paper near its silhouette (noise anchored to t, across)
  if (!bg0 && uDissolve > 0.0 && poolD < 1e8) {
    float edge = poolD / max(uDissolveW * uPx, 1.0);
    float nz = fbm2(vec2(s0.x * 2.3, s0.y * 3.1) + uSeed);
    if (edge < uDissolve * (0.25 + 1.5 * nz)) col = mix(col, paper, 0.85);
  }
  vec3 inkCol = mix(lin(uInk), lin(uInk2), vnoise1(inkT * 0.37 + uSeed * 2.0));
  col = mix(col, inkCol, clamp(ink * uOpacity, 0.0, 1.0));
  if (bg0 && ink <= 0.0 && cMis.a <= 0.5) col = paper;
  outColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`, Iu = "\nprecision highp float;\nin vec2 vUv;\nuniform sampler2D tSrc;\nuniform vec2 uSrcTexel;\nuniform float uAlpha;        // weight when a frame is folded into a running mean (1 = plain copy)\nout vec4 outColor;\nvoid main(){\n  // Source is 2x (or 1x) the output size. A bilinear tap at the output pixel centre averages the\n  // 2x2 source block exactly; four extra half-weight taps give a gentle tent filter.\n  vec3 c = texture(tSrc, vUv).rgb * 0.5;\n  c += texture(tSrc, vUv + vec2( 1.0,  1.0) * uSrcTexel).rgb * 0.125;\n  c += texture(tSrc, vUv + vec2(-1.0,  1.0) * uSrcTexel).rgb * 0.125;\n  c += texture(tSrc, vUv + vec2( 1.0, -1.0) * uSrcTexel).rgb * 0.125;\n  c += texture(tSrc, vUv + vec2(-1.0, -1.0) * uSrcTexel).rgb * 0.125;\n  outColor = vec4(c, uAlpha);\n}", Lu = "\nprecision highp float;\nin vec2 vUv;\nuniform sampler2D tSrc;      // finished image (display-encoded)\nuniform vec2 uSrcTexel;      // source texel for the tent filter (0 when the source is not supersampled)\nuniform sampler2D tSurf;     // G-buffer surface data; w > 0 where the protein is\nuniform sampler2D tGlyph;    // glyph distance atlas\nuniform float uGlyphN;       // glyphs in the atlas\nuniform float uGlyphRange;\nuniform vec2 uCell;          // cell size in uv\nuniform float uPxCell;       // one output pixel in cell heights\nuniform vec2 uBlend;\nout vec4 outColor;\nfloat hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\nvoid tap(vec2 q, inout vec3 acc, inout float cov){\n  float on = step(1e-4, texture(tSurf, q).w);\n  acc += texture(tSrc, q).rgb * on;\n  cov += on;\n}\nvoid main(){\n  vec3 pic = texture(tSrc, vUv).rgb * 0.5;\n  pic += texture(tSrc, vUv + vec2( 1.0,  1.0) * uSrcTexel).rgb * 0.125;\n  pic += texture(tSrc, vUv + vec2(-1.0,  1.0) * uSrcTexel).rgb * 0.125;\n  pic += texture(tSrc, vUv + vec2( 1.0, -1.0) * uSrcTexel).rgb * 0.125;\n  pic += texture(tSrc, vUv + vec2(-1.0, -1.0) * uSrcTexel).rgb * 0.125;\n  vec2 g = vUv / uCell;\n  vec2 cell = floor(g);\n  vec2 loc = g - cell;\n  vec2 cuv = (cell + 0.5) * uCell;\n  // text amount: 1 on the left, 0 on the right\n  float t = clamp((cuv.x - uBlend.x) / max(uBlend.y - uBlend.x, 1e-4), 0.0, 1.0);\n  float f = 1.0 - t * t * (3.0 - 2.0 * t);\n  float isText = step(hash12(cell + 17.0), f * 1.04) * step(0.001, f);\n  // what the picture shows under this cell: five taps, only those on the protein count\n  vec3 acc = vec3(0.0);\n  float cov = 0.0;\n  tap(cuv, acc, cov);\n  tap(cuv + vec2( 0.3,  0.3) * uCell, acc, cov);\n  tap(cuv + vec2(-0.3,  0.3) * uCell, acc, cov);\n  tap(cuv + vec2( 0.3, -0.3) * uCell, acc, cov);\n  tap(cuv + vec2(-0.3, -0.3) * uCell, acc, cov);\n  vec3 cc = acc / max(cov, 1.0);\n  float lum = dot(cc, vec3(0.299, 0.587, 0.114));\n  float v = clamp(0.30 + 1.25 * (0.75 - lum), 0.0, 1.0) * (0.45 + 0.55 * f);\n  float idx = clamp(floor(v * uGlyphN + 0.5), 1.0, uGlyphN) - 1.0;\n  float val = texture(tGlyph, vec2((idx + clamp(loc.x, 0.02, 0.98)) / uGlyphN, loc.y)).r;\n  float sd = (0.5 - val) * 2.0 * uGlyphRange;\n  float inkA = clamp(0.5 - sd / max(uPxCell, 1e-5), 0.0, 1.0) * step(0.5, cov);\n  inkA *= step(-1e-7, texture(tSurf, vUv).w);   // no text over a chain of another layer that lies in front\n  // text takes the hue under the cell at a fixed strength, so it reads on white\n  float onC = step(1e-4, texture(tSurf, cuv).w);\n  vec3 hc = mix(cc, texture(tSrc, cuv).rgb, onC);   // the cell centre decides the colour where it is covered\n  vec3 hue = hc / max(max(hc.r, max(hc.g, hc.b)), 1e-3);\n  vec3 tc = hue * hue * 0.84;\n  vec3 text = mix(vec3(1.0), tc, inkA);\n  outColor = vec4(mix(pic, text, isText), 1.0);\n}";
// \0@oxc-project+runtime@0.156.0/helpers/esm/typeof.js
function Ru(e) {
	"@babel/helpers - typeof";
	return Ru = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, Ru(e);
}
// \0@oxc-project+runtime@0.156.0/helpers/esm/toPrimitive.js
function zu(e, t) {
	if (Ru(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (Ru(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
// \0@oxc-project+runtime@0.156.0/helpers/esm/toPropertyKey.js
function Bu(e) {
	var t = zu(e, "string");
	return Ru(t) == "symbol" ? t : t + "";
}
// \0@oxc-project+runtime@0.156.0/helpers/esm/defineProperty.js
function $(e, t, n) {
	return (t = Bu(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function Vu(e, t) {
	let n = Math.hypot(e, t), r = n > .95 ? .95 / n : 1, i = e * r, a = t * r;
	return [
		i,
		a,
		Math.sqrt(Math.max(0, 1 - i * i - a * a))
	];
}
function Hu(e, t) {
	let n = 2166136261 ^ t;
	for (let r of `${e}:${t}`) n = Math.imul(n ^ r.charCodeAt(0), 16777619);
	return (n >>> 0) % 1e5 / 100;
}
function Uu(e) {
	let t = new ci();
	t.setAttribute("position", new qr(e.positions, 3)), t.setAttribute("normal", new qr(e.normals, 3)), t.setAttribute("aSurf", new qr(e.surf, 4)), t.setAttribute("aInfo", new qr(e.info, 4)), t.setAttribute("aTangent", new qr(e.tangents, 3)), t.setAttribute("aPhys", new qr(e.phys, 4));
	let n = new Float32Array(e.vertexCount * 2);
	return e.run && n.set(e.run.subarray(0, Math.min(e.run.length, n.length))), t.setAttribute("aRun", new qr(n, 2)), t.setAttribute("aFacet", new qr(e.facet ?? new Float32Array(e.vertexCount), 1)), t.setAttribute("aFace", new qr(e.face ?? new Float32Array(e.vertexCount * 4), 4)), t.setIndex(new qr(e.indices, 1)), t.computeBoundingSphere(), t;
}
var Wu = class e {
	lights() {
		return (this.params.light ?? []).slice(0, 4);
	}
	constructor(t) {
		$(this, "canvas", void 0), $(this, "renderer", void 0), $(this, "camera", new Na(22, 1, 1, 5e3)), $(this, "controls", void 0), $(this, "scene", new mr()), $(this, "quadScene", new mr()), $(this, "quadCam", new Pa(-1, 1, 1, -1, 0, 1)), $(this, "quad", void 0), $(this, "compositeMat", void 0), $(this, "downMat", void 0), $(this, "asciiMat", void 0), $(this, "layers", []), $(this, "chainStyles", /* @__PURE__ */ new Map()), $(this, "chainArt", /* @__PURE__ */ new Map()), $(this, "chainTex", new Fi(/* @__PURE__ */ new Uint8Array(1024), 1024, 1, we, oe)), $(this, "geomCache", /* @__PURE__ */ new Map()), $(this, "matCache", /* @__PURE__ */ new Map()), $(this, "sunU", {
			tShadow: { value: null },
			uShadowMat: { value: [
				0,
				1,
				2,
				3
			].map(() => new jn()) },
			uShadowTile: { value: [
				0,
				1,
				2,
				3
			].map(() => new J(0, 0, 1)) },
			uLightDir: { value: [
				0,
				1,
				2,
				3
			].map(() => new J(0, 0, 1)) },
			uLightCol: { value: [
				0,
				1,
				2,
				3
			].map(() => new J(1, 1, 1)) },
			uLightN: { value: 0 },
			uShadowOn: { value: 0 },
			uShadowTexel: { value: 1 / 2048 }
		}), $(this, "sunDirs", []), $(this, "sunCam", new Pa(-1, 1, 1, -1, .1, 10)), $(this, "sunTarget", null), $(this, "gbuf", null), $(this, "peelCache", /* @__PURE__ */ new Map()), $(this, "dummyTex", new Fi(/* @__PURE__ */ new Uint8Array(4), 1, 1)), $(this, "comp", null), $(this, "structure", null), $(this, "frame", null), $(this, "style", null), $(this, "params", {
			seed: 1,
			deform: 0
		}), $(this, "inkOverride", {}), $(this, "dirty", !0), $(this, "lastMove", -1e9), $(this, "interacting", !1), $(this, "lastGoodCamera", null), $(this, "fastOut", null), $(this, "aaMean", null), $(this, "aaFrame", null), $(this, "aaDone", 0), $(this, "maskOn", !1), $(this, "maskSS", null), $(this, "aaMask", null), $(this, "maskMat", new ra({
			glslVersion: xt,
			vertexShader: Pu,
			fragmentShader: "precision highp float; in vec2 vUv; uniform sampler2D tSurf; out vec4 outColor;\nvoid main(){ outColor = vec4(vec3(1.0 - step(1e-4, texture(tSurf, vUv).w)), 1.0); }",
			uniforms: { tSurf: { value: null } },
			depthTest: !1,
			depthWrite: !1,
			blending: 5,
			blendSrc: 208,
			blendDst: 200
		})), $(this, "aaJob", null), $(this, "needsRefine", !1), $(this, "quality", {
			fastPixels: 14e5,
			fullPixels: 45e5,
			maxSupersampledPixels: 9e6
		}), $(this, "raf", 0), $(this, "onAfterRender", null), $(this, "blended", []), $(this, "targetSets", /* @__PURE__ */ new Map()), this.canvas = t, this.renderer = new ul({
			canvas: t,
			antialias: !1,
			alpha: !1,
			preserveDrawingBuffer: !0,
			powerPreference: "high-performance"
		}), this.renderer.outputColorSpace = gt, this.renderer.autoClear = !1, this.quad = new Mi(new qi(2, 2)), this.quad.frustumCulled = !1, this.quadScene.add(this.quad), this.compositeMat = new ra({
			glslVersion: xt,
			vertexShader: Pu,
			fragmentShader: Fu,
			uniforms: {
				tColor: { value: null },
				tSurf: { value: null },
				tNormal: { value: null },
				uTexel: { value: new q() },
				uPx: { value: 1 },
				uSeed: { value: 0 },
				uInk: { value: new J() },
				uInk2: { value: new J() },
				uWidth: { value: 1 },
				uWidthVar: { value: 0 },
				uBreaks: { value: 0 },
				uDouble: { value: 0 },
				uWobble: { value: 0 },
				uCrease: { value: 0 },
				uCreaseAll: { value: 0 },
				uMisreg: { value: new q() },
				uPooling: { value: 0 },
				uOpacity: { value: 1 },
				uSoft: { value: .6 },
				uFreq: { value: 1 },
				uFast: { value: 0 },
				uDissolve: { value: 0 },
				uDissolveW: { value: 0 },
				tPeelColor: { value: null },
				tPeelSurf: { value: null },
				uTrans: { value: 0 },
				tPeelNormal: { value: null },
				tPeel2Color: { value: null },
				tPeel2Surf: { value: null },
				tPeel2Normal: { value: null },
				uGlass: { value: 0 },
				uRig: { value: new q(1, 0) },
				uRigCol: { value: new J(1, 1, 1) },
				uWax: { value: new q() },
				uWaxLayers: { value: 0 },
				uWaxCore: { value: 0 },
				uWaxFrost: { value: 0 },
				uWaxBehind: { value: .82 },
				uWaxSoft: { value: 0 },
				uGlassDensity: { value: 0 },
				uGlassDeep: { value: new J(1, 1, 1) },
				uGlassRefr: { value: 0 },
				uGlassThick: { value: .8 }
			},
			depthTest: !1,
			depthWrite: !1
		}), this.downMat = new ra({
			glslVersion: xt,
			vertexShader: Pu,
			fragmentShader: Iu,
			uniforms: {
				tSrc: { value: null },
				uSrcTexel: { value: new q() },
				uAlpha: { value: 1 }
			},
			depthTest: !1,
			depthWrite: !1
		});
		let n = Ou(), r = new Fi(n.data, n.width, n.height, we, oe);
		r.minFilter = r.magFilter = z, r.needsUpdate = !0, this.asciiMat = new ra({
			glslVersion: xt,
			vertexShader: Pu,
			fragmentShader: Lu,
			uniforms: {
				tSrc: { value: null },
				uSrcTexel: { value: new q() },
				tSurf: { value: null },
				tGlyph: { value: r },
				uGlyphN: { value: n.count },
				uGlyphRange: { value: xu },
				uCell: { value: new q() },
				uPxCell: { value: 0 },
				uBlend: { value: new q() }
			},
			depthTest: !1,
			depthWrite: !1
		}), this.controls = new Ol(this.camera, t), this.controls.rotateSpeed = 3, this.controls.zoomSpeed = 1, this.controls.panSpeed = .6, this.controls.staticMoving = !0, this.controls.addEventListener("start", () => {
			this.interacting = !0, this.lastMove = performance.now();
		}), this.controls.addEventListener("end", () => {
			this.interacting = !1, this.lastMove = performance.now();
		}), this.controls.addEventListener("change", () => {
			this.lastMove = performance.now(), this.invalidate();
		}), t.addEventListener("webglcontextrestored", () => {
			this.targetSets.clear(), this.gbuf = this.comp = this.fastOut = this.aaMean = this.aaFrame = null, this.aaJob = null, this.needsRefine = !0, this.invalidate();
		}), typeof ResizeObserver < "u" && new ResizeObserver(() => {
			this.controls.handleResize(), this.invalidate();
		}).observe(t);
		let i = () => {
			this.raf = requestAnimationFrame(i), this.controls.update();
			let t = this.getCameraState();
			e.validCamera(t) ? this.lastGoodCamera = t : this.lastGoodCamera ? this.setCameraState(this.lastGoodCamera) : this.resetCamera();
			let n = performance.now(), r = this.interacting || n - this.lastMove < 180;
			this.dirty ? (this.dirty = !1, this.renderToCanvas(r ? "fast" : "full"), this.needsRefine = r) : this.needsRefine && !r ? (this.needsRefine = !1, this.renderToCanvas("full")) : r || this.refine();
		};
		i();
	}
	dispose() {
		cancelAnimationFrame(this.raf), this.controls.dispose(), this.renderer.dispose();
	}
	invalidate() {
		this.dirty = !0;
	}
	setStructure(e) {
		for (let e of this.geomCache.values()) e.dispose();
		this.geomCache.clear(), this.structure = e, this.chainStyles.clear(), this.chainArt.clear(), this.frame = _u(e), this.resetCamera(), this.updateMesh();
	}
	setStyle(e, t) {
		this.style = e, t && (this.params = {
			...this.params,
			...t
		}), this.updateMesh();
	}
	setParams(e) {
		this.params = {
			...this.params,
			...e
		}, this.updateMesh();
	}
	frameChains(e) {
		this.structure && this.resetCamera(_u(this.structure, e));
	}
	resetCamera(e) {
		let t = e ?? this.frame;
		if (!t) return;
		let [, n, r] = t.axes, i = Math.min(1, this.canvasAspect()), a = sn.degToRad(this.camera.fov), o = t.extent[1] * 1.08, s = t.extent[0] * 1.08, c = Math.max(o, s / i) / Math.tan(a / 2) + t.extent[2] * .35;
		this.setCameraState({
			position: [
				t.centre[0] + r[0] * c,
				t.centre[1] + r[1] * c,
				t.centre[2] + r[2] * c
			],
			target: t.centre,
			up: n,
			fov: this.camera.fov
		});
	}
	getCameraState() {
		let e = this.camera.position, t = this.controls.target, n = this.camera.up, r = (e) => Math.round(e * 1e4) / 1e4;
		return {
			position: [
				r(e.x),
				r(e.y),
				r(e.z)
			],
			target: [
				r(t.x),
				r(t.y),
				r(t.z)
			],
			up: [
				r(n.x),
				r(n.y),
				r(n.z)
			],
			fov: this.camera.fov
		};
	}
	static validCamera(e) {
		if (!e || !Array.isArray(e.position) || !Array.isArray(e.target) || !Array.isArray(e.up)) return !1;
		let t = [
			...e.position,
			...e.target,
			...e.up,
			e.fov
		];
		if (t.length !== 10 || !t.every((e) => typeof e == "number" && Number.isFinite(e))) return !1;
		let n = new J(...e.position).sub(new J(...e.target)), r = n.length(), i = new J(...e.up);
		return r < .01 || r > 1e5 || i.length() < 1e-6 || e.fov < 1 || e.fov > 170 ? !1 : n.normalize().cross(i.normalize()).length() > .001;
	}
	setCameraState(t) {
		e.validCamera(t) ? (this.camera.position.set(...t.position), this.camera.up.set(...t.up).normalize(), this.controls.target.set(...t.target), this.camera.fov = t.fov, this.camera.lookAt(this.controls.target), this.camera.updateProjectionMatrix(), this.invalidate()) : (console.warn("molart: ignoring invalid camera state", t), this.resetCamera());
	}
	canvasAspect() {
		let e = this.canvas.clientWidth || this.canvas.width, t = this.canvas.clientHeight || this.canvas.height;
		return e / Math.max(1, t);
	}
	geometryFor(e, t = !!this.params.art) {
		let n = this.structure, r = t && e.art?.deform ? e.art.deform : 0, i = e.deformable ? Math.round(Math.max(this.params.deform, r) * 100) / 100 : 0, a = !!e.faces && this.params.faces !== !1, o = t && !!e.art, s = o && e.art.fit ? Math.max(.5, Math.min(1, (150 / n.residues.length) ** e.art.fit)) : 1, c = o ? {
			...$l({
				...e.ribbon,
				...e.art.ribbon
			}, s),
			runs: !0,
			faceDir: this.frame.axes[2],
			frame: this.frame.axes
		} : e.ribbon, l = `${e.mesh}|${a ? "f" : ""}|${o ? "art" + (e.art.stretch ?? 1) : ""}|${JSON.stringify(c ?? {})}|${JSON.stringify(e.surface ?? {})}|${i}|${e.deformable || e.mesh === "splatter" ? this.params.seed : 0}`, u = this.geomCache.get(l);
		if (u && (this.geomCache.delete(l), this.geomCache.set(l, u)), !u) {
			let t = e.mesh === "surface" ? gu(n, e.surface) : tu(n, c);
			if (e.faces && !a && (t.face = mu(t, n, this.frame.axes[2], this.frame.axes[1], /* @__PURE__ */ new Map(), []).attr), e.faces && a) {
				let r = this.frame.axes[2], i = this.frame.axes[1], a = mu(t, n, r, i), o = e.faces, s = o.arms ? a.arms : [], l = o.fist ?? 3.4;
				t = tu(n, {
					...c,
					bulges: [
						...a.sites.map((e) => ({
							t: e.t,
							widen: e.helix ? o.helixHead : o.strandHead,
							span: o.span
						})),
						...s.map((e) => ({
							t: e.mid,
							span: (e.last - e.first) / 2 + .75,
							flat: !0,
							to: {
								w: 1.05,
								h: 1.05,
								p: 2
							}
						})),
						...s.map((e) => ({
							t: e.mid,
							span: 1.1,
							to: {
								w: l,
								h: l * .9,
								p: 2.3
							}
						}))
					]
				}), t.face = mu(t, n, r, i, new Map(a.sites.map((e) => [e.element, e.t])), s, l / 2).attr;
			}
			if (o && e.art.stretch && e.art.stretch !== 1) {
				let n = this.frame.axes[1], r = this.frame.centre, i = e.art.stretch, a = new Float32Array(t.positions), o = new Float32Array(t.centers), s = new Float32Array(t.normals);
				for (let e = 0; e < t.vertexCount; e++) {
					for (let t of [a, o]) {
						let a = t[3 * e] - r[0], o = t[3 * e + 1] - r[1], s = t[3 * e + 2] - r[2], c = a * n[0] + o * n[1] + s * n[2];
						t[3 * e] = r[0] + c * n[0] + (a - c * n[0]) / i, t[3 * e + 1] = r[1] + c * n[1] + (o - c * n[1]) / i, t[3 * e + 2] = r[2] + c * n[2] + (s - c * n[2]) / i;
					}
					let t = s[3 * e] * n[0] + s[3 * e + 1] * n[1] + s[3 * e + 2] * n[2], c = i * s[3 * e] - (i - 1) * t * n[0], l = i * s[3 * e + 1] - (i - 1) * t * n[1], u = i * s[3 * e + 2] - (i - 1) * t * n[2], d = Math.hypot(c, l, u) || 1;
					s[3 * e] = c / d, s[3 * e + 1] = l / d, s[3 * e + 2] = u / d;
				}
				t = {
					...t,
					positions: a,
					centers: o,
					normals: s
				};
			}
			if (e.mesh === "faceted" && e.deformable && i > 0 && (t = fl(t, {
				amount: i,
				seed: this.params.seed
			})), e.mesh === "faceted" && (t = nu(t)), e.mesh === "splatter" && (t = pu(t, {
				...e.splatter ?? {},
				seed: this.params.seed
			})), e.mesh === "melted" && i > 0) {
				let e = this.frame.axes[1];
				t = au(t, {
					amount: i,
					gravity: [
						-e[0],
						-e[1],
						-e[2]
					],
					seed: this.params.seed
				});
			}
			u = Uu(t), this.geomCache.set(l, u), this.trimGeometryCache(u);
		}
		return u;
	}
	static geometryBytes(e) {
		let t = e.index ? e.index.array.byteLength : 0;
		for (let n of Object.values(e.attributes)) t += n.array.byteLength;
		return t;
	}
	geometryCacheBytes() {
		let t = 0;
		for (let n of this.geomCache.values()) t += e.geometryBytes(n);
		return t;
	}
	trimGeometryCache(t) {
		let n = /* @__PURE__ */ new Set([t, ...this.layers.map((e) => e.mesh.geometry)]), r = this.geometryCacheBytes();
		for (let [t, i] of [...this.geomCache]) {
			if (r <= 201326592 && this.geomCache.size <= 6) break;
			n.has(i) || (r -= e.geometryBytes(i), i.dispose(), this.geomCache.delete(t));
		}
	}
	blendFor(e, t) {
		let n = this.geometryFor(e, !1), r = this.geometryFor(e, !0), i = n.getAttribute("aSurf")?.array, a = n.getAttribute("aInfo")?.array;
		if (!i || !a || e.mesh === "surface") return null;
		let o = /* @__PURE__ */ new Map(), s = n.getAttribute("position").count;
		for (let e = 0; e < s; e++) {
			if (i[4 * e + 3] > 2.5) continue;
			let t = a[4 * e], n = Math.round(i[4 * e] * 1e3), r = o.get(t);
			r || o.set(t, r = /* @__PURE__ */ new Map());
			let s = r.get(n);
			s ? s.push(e) : r.set(n, [e]);
		}
		let c = /* @__PURE__ */ new Map();
		for (let [e, t] of o) {
			c.set(e, [...t.keys()].sort((e, t) => e - t));
			for (let e of t.values()) e.sort((e, t) => i[4 * e + 1] - i[4 * t + 1]);
		}
		let l = r.clone(), u = l.getAttribute("aSurf").array, d = l.getAttribute("aInfo").array, f = [
			"position",
			"normal",
			"aTangent"
		], p = f.map((e) => n.getAttribute(e).array), m = f.map((e) => l.getAttribute(e).array), h = [/* @__PURE__ */ new Float32Array(3), /* @__PURE__ */ new Float32Array(3)], g = (e, t, n, r) => {
			let a = e.findIndex((e) => i[4 * e + 1] > t), o = a < 0 ? e[0] : e[a], s = a <= 0 ? e[e.length - 1] : e[a - 1], c = i[4 * s + 1], l = i[4 * o + 1];
			a <= 0 && (a < 0 ? l += 1 : --c);
			let u = l > c ? Math.min(1, Math.max(0, (t - c) / (l - c))) : 0;
			for (let e = 0; e < 3; e++) r[e] = n[3 * s + e] + (n[3 * o + e] - n[3 * s + e]) * u;
		}, _ = l.getAttribute("position").count;
		for (let e = 0; e < _; e++) {
			let n = c.get(d[4 * e]), r = o.get(d[4 * e]);
			if (!n || !r || !n.length) continue;
			let i = u[4 * e] * 1e3, a = u[4 * e + 1] - Math.floor(u[4 * e + 1]), s = 0, l = n.length - 1;
			for (; l - s > 1;) {
				let e = s + l >> 1;
				n[e] <= i ? s = e : l = e;
			}
			let _ = n[l] > n[s] ? Math.min(1, Math.max(0, (i - n[s]) / (n[l] - n[s]))) : 0, v = u[4 * e + 3] > 2.5;
			for (let i = 0; i < f.length; i++) if (!(v && i > 0)) {
				g(r.get(n[s]), a, p[i], h[0]), g(r.get(n[l]), a, p[i], h[1]);
				for (let n = 0; n < 3; n++) {
					let r = h[0][n] + (h[1][n] - h[0][n]) * _;
					m[i][3 * e + n] = r + (m[i][3 * e + n] - r) * t;
				}
			}
		}
		return this.blended.push(l), l;
	}
	materialFor(e, t = "") {
		let n = this.matCache.get(e.id + t);
		return n || (n = new ra({
			glslVersion: xt,
			vertexShader: ju,
			fragmentShader: Nu(e.surfaceGLSL),
			uniforms: {
				tChainGroup: { value: this.chainTex },
				uGroup: { value: -1 },
				uSeed: { value: 0 },
				uColA: { value: new J(1, 1, 1) },
				uColB: { value: new J(1, 1, 1) },
				uObjKey: { value: new J(0, 1, 0) },
				uKey: { value: new J(-.42, .62, .66) },
				uSun: { value: new J(1, 1, 1) },
				uSunAmt: { value: e.glass ? .3 : 1 },
				...this.sunU,
				uFrameX: { value: new J(1, 0, 0) },
				uFrameY: { value: new J(0, 1, 0) },
				uFrameC: { value: new J() }
			},
			side: 2
		}), this.matCache.set(e.id + t, n)), n;
	}
	peelMaterialFor(e, t) {
		let n = this.peelCache.get(e.id);
		n || (n = new ra({
			glslVersion: xt,
			vertexShader: ju,
			fragmentShader: Nu(e.surfaceGLSL, !0),
			uniforms: {
				tChainGroup: { value: this.chainTex },
				uGroup: { value: -1 },
				uSeed: { value: 0 },
				uColA: { value: new J(1, 1, 1) },
				uColB: { value: new J(1, 1, 1) },
				uObjKey: { value: new J() },
				uKey: { value: new J(-.42, .62, .66) },
				uSun: { value: new J(1, 1, 1) },
				uSunAmt: { value: e.glass ? .3 : 1 },
				...this.sunU,
				uFrameX: { value: new J() },
				uFrameY: { value: new J() },
				uFrameC: { value: new J() },
				tPrev: { value: null },
				uRes: { value: new q() }
			},
			side: 2
		}), this.peelCache.set(e.id, n)), n.uniforms.uSeed.value = t.uniforms.uSeed.value, n.uniforms.uGroup.value = t.uniforms.uGroup.value, n.uniforms.uColA.value.copy(t.uniforms.uColA.value), n.uniforms.uColB.value.copy(t.uniforms.uColB.value), n.uniforms.uObjKey.value.copy(t.uniforms.uObjKey.value), n.uniforms.uKey.value.copy(t.uniforms.uKey.value), n.uniforms.uSun.value.copy(t.uniforms.uSun.value);
		for (let e of [
			"uFrameX",
			"uFrameY",
			"uFrameC"
		]) n.uniforms[e].value.copy(t.uniforms[e].value);
		return n;
	}
	styleColors() {
		let e = this.groups().find((e) => e.style.glass)?.style.glass?.colors;
		return e ? this.params.colors ?? e : null;
	}
	setChainStyles(e) {
		if (this.chainStyles.clear(), e && this.structure) for (let t of this.structure.chains) e[t.id] && this.chainStyles.set(t.index, e[t.id]);
		this.updateMesh();
	}
	setChainArt(e) {
		if (this.chainArt.clear(), e && this.structure) for (let t of this.structure.chains) typeof e[t.id] == "boolean" && this.chainArt.set(t.index, e[t.id]);
		this.updateMesh();
	}
	getChainStyles() {
		let e = {};
		if (this.structure) for (let t of this.structure.chains) {
			let n = this.chainStyles.get(t.index);
			n && (e[t.id] = n.id);
		}
		return e;
	}
	groups() {
		if (!this.structure || !this.style) return [];
		let e = !!this.params.art, t = /* @__PURE__ */ new Map();
		for (let n of this.structure.chains) {
			let r = this.chainStyles.get(n.index) ?? this.style, i = (this.chainArt.get(n.index) ?? e) && !!r.art, a = `${r.id}|${i}`;
			t.has(a) || t.set(a, {
				style: r,
				art: i,
				chains: []
			}), t.get(a).chains.push(n.index);
		}
		let n = [...t.values()];
		return n.sort((e, t) => Number(t.style === this.style) - Number(e.style === this.style)), n.length ? n : [{
			style: this.style,
			art: e && !!this.style.art,
			chains: []
		}];
	}
	updateMesh() {
		if (!this.structure || !this.style) return;
		for (let e of this.layers) this.scene.remove(e.mesh), e.depth.dispose();
		this.layers = [];
		for (let e of this.blended) e.dispose();
		this.blended = [];
		let e = this.params.artBlend, t = this.groups(), n = t.length > 1, r = this.chainTex.image.data;
		r.fill(255);
		let i = this.styleColors(), [a, o, s] = this.frame.axes, c = this.lights();
		this.sunDirs = c.map((e) => new J(...Vu(e.x, e.y)));
		let l = c.length ? this.sunDirs[0].toArray() : [
			-.42,
			.62,
			.66
		], u = (c[0]?.color ?? [
			1,
			1,
			1
		]).map((e) => e ** 2.2);
		this.sunU.uLightN.value = c.length, c.forEach((e, t) => {
			this.sunU.uLightDir.value[t].copy(this.sunDirs[t]), this.sunU.uLightCol.value[t].set(e.color[0] ** 2.2, e.color[1] ** 2.2, e.color[2] ** 2.2);
		}), t.forEach((c, d) => {
			for (let e of c.chains) e < r.length && (r[e] = d);
			let f = (c.art && e !== void 0 && e < 1 ? this.blendFor(c.style, Math.max(0, e)) : null) ?? this.geometryFor(c.style, c.art), p = this.materialFor(c.style, t.some((e) => e !== c && e.style === c.style) && c.art ? "|art" : "");
			p.uniforms.uGroup.value = n ? d : -1, p.uniforms.uSeed.value = Hu(this.structure.id, this.params.seed), i && c.style.glass && (p.uniforms.uColA.value.set(...i[0]), p.uniforms.uColB.value.set(...i[1])), p.uniforms.uObjKey.value.set(a[0] * l[0] + o[0] * l[1] + s[0] * l[2], a[1] * l[0] + o[1] * l[1] + s[1] * l[2], a[2] * l[0] + o[2] * l[1] + s[2] * l[2]), p.uniforms.uKey.value.set(l[0], l[1], l[2]), p.uniforms.uSun.value.set(u[0], u[1], u[2]), p.uniforms.uFrameX.value.set(a[0], a[1], a[2]), p.uniforms.uFrameY.value.set(o[0], o[1], o[2]), p.uniforms.uFrameC.value.set(...this.frame.centre);
			let m = new ra({
				glslVersion: xt,
				vertexShader: ju,
				fragmentShader: Mu,
				uniforms: {
					tChainGroup: { value: this.chainTex },
					uGroup: { value: d }
				},
				side: 2
			}), h = new Mi(f, p);
			h.frustumCulled = !1, this.scene.add(h), this.layers.push({
				style: c.style,
				chains: c.chains,
				mesh: h,
				front: p,
				depth: m
			});
		}), this.chainTex.needsUpdate = !0, this.invalidate();
	}
	ensureTargets(e, t) {
		let n = `${e}x${t}`, r = this.targetSets.get(n);
		if (r) this.targetSets.delete(n), this.targetSets.set(n, r);
		else {
			let i = new On(e, t, {
				count: 3,
				type: fe,
				minFilter: R,
				magFilter: R,
				depthBuffer: !0
			});
			i.textures[0].type = pe, i.textures[0].minFilter = z, i.textures[0].magFilter = z, i.textures[2].type = pe, r = {
				gbuf: i,
				comp: new On(e, t, {
					type: pe,
					minFilter: z,
					magFilter: z,
					depthBuffer: !1
				}),
				peel: null
			}, this.targetSets.set(n, r);
			for (let [e, t] of this.targetSets) {
				if (this.targetSets.size <= 3) break;
				e !== n && (t.gbuf.dispose(), t.comp.dispose(), t.peel?.dispose(), t.peel2?.dispose(), t.accum?.dispose(), this.targetSets.delete(e));
			}
		}
		return this.gbuf = r.gbuf, this.comp = r.comp, r;
	}
	releaseTargets(e, t) {
		let n = `${e}x${t}`, r = this.targetSets.get(n);
		r && (r.gbuf.dispose(), r.comp.dispose(), r.peel?.dispose(), r.peel2?.dispose(), r.accum?.dispose(), this.targetSets.delete(n), this.gbuf = this.comp = null);
	}
	renderPipeline(e, t, n, r, i) {
		if (!this.style || !this.layers.length) return;
		let a = e * n, o = t * n, s = this.ensureTargets(a, o), c = this.camera;
		this.maskOn && (this.maskSS && this.maskSS.width === a && this.maskSS.height === o || (this.maskSS?.dispose(), this.maskSS = new On(a, o, {
			type: oe,
			minFilter: z,
			magFilter: z,
			depthBuffer: !1
		})), this.renderer.setRenderTarget(this.maskSS), this.renderer.setClearColor(16777215, 1), this.renderer.clear(!0, !1, !1));
		let l = c.fov, u = c.aspect;
		if (c.aspect = e / t, i && c.aspect < i) {
			let e = Math.tan(sn.degToRad(l) / 2) * (i / c.aspect);
			c.fov = sn.radToDeg(2 * Math.atan(e));
		}
		c.updateProjectionMatrix();
		let d = this.renderer, f = this.layers.length > 1, p = (e, t) => {
			e.blending = t ? 5 : 1, e.blendSrc = t ? 208 : 204, e.blendDst = t ? 200 : 205;
		};
		if (f && (s.accum || (s.accum = new On(a, o, {
			type: pe,
			minFilter: z,
			magFilter: z,
			depthBuffer: !1
		})), d.setRenderTarget(s.accum), d.setClearColor(16777215, 1), d.clear(!0, !1, !1)), this.sunU.uShadowOn.value = 0, this.sunDirs.length) {
			this.sunTarget || (this.sunTarget = new On(2048, 2048, {
				type: oe,
				minFilter: R,
				magFilter: R,
				depthBuffer: !0
			}), this.sunTarget.depthTexture = new Ui(2048, 2048, de));
			let e = new J(...this.frame.centre), t = 1;
			for (let n of this.layers) {
				let r = n.mesh.geometry;
				r.boundingSphere || r.computeBoundingSphere(), t = Math.max(t, r.boundingSphere.center.distanceTo(e) + r.boundingSphere.radius);
			}
			c.updateMatrixWorld(), this.layers.forEach((e) => {
				e.mesh.visible = !0, e.mesh.material = e.depth;
			});
			let n = this.sunDirs.length > 1 ? 2 : 1, r = 2048 / n, i = this.sunTarget;
			i.scissorTest = !1, i.viewport.set(0, 0, 2048, 2048), d.setRenderTarget(i), d.setClearColor(0, 0), d.clear(!0, !0, !0);
			let a = this.sunCam;
			this.sunDirs.forEach((o, s) => {
				let l = o.clone().transformDirection(c.matrixWorld);
				a.left = a.bottom = -t, a.right = a.top = t, a.near = .1, a.far = 4 * t, a.position.copy(e).addScaledVector(l, 2 * t), a.up.copy(c.up), a.lookAt(e), a.updateProjectionMatrix(), a.updateMatrixWorld();
				let u = s % n, f = Math.floor(s / n);
				i.viewport.set(u * r, f * r, r, r), i.scissor.set(u * r, f * r, r, r), i.scissorTest = !0, d.setRenderTarget(i), d.render(this.scene, a), this.sunU.uShadowMat.value[s].multiplyMatrices(a.projectionMatrix, a.matrixWorldInverse), this.sunU.uShadowTile.value[s].set(u / n, f / n, 1 / n);
			}), i.scissorTest = !1, i.viewport.set(0, 0, 2048, 2048), this.sunU.tShadow.value = i.depthTexture, this.sunU.uShadowOn.value = 1;
		}
		let m = (e) => !e.glass && !(e.translucency && e.translucency > 0);
		for (let i = 0; i < this.layers.length; i++) {
			let l = this.layers[i], u = l.style, h = (e) => {
				this.layers.forEach((t, n) => {
					t.mesh.visible = n === i || m(t.style), t.mesh.material = n === i ? e : t.depth;
				});
			};
			h(l.front), d.setRenderTarget(this.gbuf), d.setClearColor(0, 0), d.clear(!0, !0, !0), d.render(this.scene, c), this.maskOn && (this.maskMat.uniforms.tSurf.value = this.gbuf.textures[1], this.quad.material = this.maskMat, d.setRenderTarget(this.maskSS), d.render(this.quadScene, this.quadCam));
			let g = u.translucency ?? 0, _ = u.glass, v = u.wax, y = _ || v ? 2 : +(g > 0);
			if (y > 0) {
				let e = () => {
					let e = new On(a, o, {
						count: 3,
						type: pe,
						minFilter: R,
						magFilter: R,
						depthBuffer: !0
					});
					return e.textures[1].type = fe, e;
				};
				s.peel || (s.peel = e()), y > 1 && !s.peel2 && (s.peel2 = e());
				let t = this.peelMaterialFor(u, l.front);
				t.uniforms.uRes.value.set(a, o), h(t), t.uniforms.tPrev.value = this.gbuf.textures[1], d.setRenderTarget(s.peel), d.clear(!0, !0, !0), d.render(this.scene, c), y > 1 && (t.uniforms.tPrev.value = s.peel.textures[1], d.setRenderTarget(s.peel2), d.clear(!0, !0, !0), d.render(this.scene, c));
			}
			let b = {
				...u.ink,
				...u === this.style ? this.inkOverride : {}
			};
			if (_ && this.params.colors) {
				let e = (e, t) => {
					let n = Math.min(e[0], e[1], e[2]) * .6;
					return [
						(e[0] - n) * t,
						(e[1] - n) * t,
						(e[2] - n) * t
					];
				};
				b.color = e(this.params.colors[0], .5), b.color2 = e(this.params.colors[1], .5);
			}
			let x = this.compositeMat.uniforms;
			x.tColor.value = this.gbuf.textures[0], x.tSurf.value = this.gbuf.textures[1], x.tNormal.value = this.gbuf.textures[2], x.uTrans.value = g, x.tPeelColor.value = y > 0 ? s.peel.textures[0] : this.dummyTex, x.tPeelSurf.value = y > 0 ? s.peel.textures[1] : this.dummyTex, x.tPeelNormal.value = y > 0 ? s.peel.textures[2] : this.dummyTex, x.tPeel2Color.value = y > 1 ? s.peel2.textures[0] : this.dummyTex, x.tPeel2Surf.value = y > 1 ? s.peel2.textures[1] : this.dummyTex, x.tPeel2Normal.value = y > 1 ? s.peel2.textures[2] : this.dummyTex, x.uWax.value.set(v?.density ?? 0, v?.clear ?? 0), x.uWaxLayers.value = v?.layers ?? 0, x.uWaxCore.value = +!!v?.core, x.uWaxFrost.value = v?.frost ?? 0, x.uWaxBehind.value = v?.behind ?? .82, x.uWaxSoft.value = v?.soft ?? 0, x.uGlass.value = +!!_;
			let S = this.lights()[0], C = S ? Vu(S.x, S.y) : null, w = C && Math.hypot(C[0], C[1]) > .05 ? Math.atan2(C[1], C[0]) - Math.atan2(.62, -.42) : 0, T = S?.color ?? [
				1,
				1,
				1
			];
			x.uRig.value.set(Math.cos(w), Math.sin(w)), x.uRigCol.value.set(T[0] ** 2.2, T[1] ** 2.2, T[2] ** 2.2), x.uGlassDensity.value = _?.density ?? 0;
			let E = _ && this.styleColors()?.[1] || _?.colors[1] || [
				1,
				1,
				1
			];
			x.uGlassDeep.value.set(E[0] ** 2.2, E[1] ** 2.2, E[2] ** 2.2), x.uGlassRefr.value = _?.refraction ?? 0, x.uGlassThick.value = u.ribbon?.strandThickness ?? .8, x.uTexel.value.set(1 / a, 1 / o), x.uPx.value = o / 1e3, x.uSeed.value = Hu(this.structure.id, this.params.seed), x.uInk.value.set(...b.color), x.uInk2.value.set(...b.color2), x.uWidth.value = b.width, x.uWidthVar.value = b.widthVar, x.uBreaks.value = b.breaks, x.uDouble.value = b.double, x.uWobble.value = b.wobble, x.uCrease.value = b.crease, x.uCreaseAll.value = +!!b.creaseAll, x.uMisreg.value.set(...b.misregister), x.uPooling.value = b.pooling, x.uOpacity.value = b.opacity, x.uSoft.value = b.softness, x.uFreq.value = b.frequency, x.uDissolve.value = b.dissolve ?? 0, x.uDissolveW.value = b.dissolveWidth ?? 0;
			let D = u.ascii;
			this.quad.material = this.compositeMat, d.setRenderTarget(n > 1 || D || f ? this.comp : r), d.render(this.quadScene, this.quadCam);
			let O = f ? s.accum : r;
			if (D) {
				let r = this.asciiMat.uniforms, i = f || n === 1;
				r.tSrc.value = this.comp.texture, r.uSrcTexel.value.set(i ? 0 : 1 / a, i ? 0 : 1 / o), r.tSurf.value = this.gbuf.textures[1], r.uCell.value.set(bu * t / (D.rows * e), 1 / D.rows), r.uPxCell.value = D.rows / (f ? o : t);
				let s = this.params.ascii;
				if (typeof s == "number" && Number.isFinite(s)) {
					let e = 1, t = 0, n = this.structure, i = new J();
					for (let r of n.residues) {
						if (r.ca < 0) continue;
						i.set(n.coords[3 * r.ca], n.coords[3 * r.ca + 1], n.coords[3 * r.ca + 2]);
						let a = i.project(c).x * .5 + .5;
						e = Math.min(e, a), t = Math.max(t, a);
					}
					e = Math.max(0, e), t = Math.min(1, t), t > e || (e = 0, t = 1);
					let a = -.55 + Math.min(1, Math.max(0, s)) * 1.55;
					r.uBlend.value.set(e + a * (t - e), e + (a + .55) * (t - e));
				} else r.uBlend.value.set(...D.blend);
				p(this.asciiMat, f), this.quad.material = this.asciiMat, d.setRenderTarget(O), d.render(this.quadScene, this.quadCam);
			} else f ? (this.downMat.uniforms.tSrc.value = this.comp.texture, this.downMat.uniforms.uSrcTexel.value.set(0, 0), p(this.downMat, !0), this.quad.material = this.downMat, d.setRenderTarget(O), d.render(this.quadScene, this.quadCam), p(this.downMat, !1)) : n > 1 && (this.downMat.uniforms.tSrc.value = this.comp.texture, this.downMat.uniforms.uSrcTexel.value.set(1 / a, 1 / o), this.quad.material = this.downMat, d.setRenderTarget(r), d.render(this.quadScene, this.quadCam));
		}
		f && (this.downMat.uniforms.tSrc.value = s.accum.texture, this.downMat.uniforms.uSrcTexel.value.set(n > 1 ? 1 / a : 0, n > 1 ? 1 / o : 0), this.quad.material = this.downMat, d.setRenderTarget(r), d.render(this.quadScene, this.quadCam));
		for (let e of this.layers) e.mesh.visible = !0, e.mesh.material = e.front;
		c.fov = l, c.aspect = u, c.updateProjectionMatrix(), d.setRenderTarget(null);
	}
	static aaFrames(e) {
		return e > 1 ? 4 : 8;
	}
	accumulate(e, t, n, r, i, a) {
		if (!this.style || !this.layers.length) return;
		this.aaMean && this.aaMean.width === t && this.aaMean.height === n || (this.aaMean?.dispose(), this.aaFrame?.dispose(), this.aaMean = new On(t, n, {
			type: pe,
			minFilter: R,
			magFilter: R,
			depthBuffer: !1
		}), this.aaFrame = new On(t, n, {
			type: pe,
			minFilter: R,
			magFilter: R,
			depthBuffer: !1
		}));
		let o = (e, t) => {
			let n = 1, r = 0;
			for (; e > 0;) n /= t, r += e % t * n, e = Math.floor(e / t);
			return r;
		}, s = e === 0 ? 0 : (o(e, 2) - .5) / r, c = e === 0 ? 0 : (o(e, 3) - .5) / r, l = this.camera, u = this.renderer, d = this.downMat;
		l.setViewOffset(t, n, s, c, t, n), this.renderPipeline(t, n, r, this.aaFrame, a), l.clearViewOffset(), d.uniforms.tSrc.value = this.aaFrame.texture, d.uniforms.uSrcTexel.value.set(0, 0), d.uniforms.uAlpha.value = 1 / (e + 1), d.transparent = !0, this.quad.material = d, u.setRenderTarget(this.aaMean), u.render(this.quadScene, this.quadCam), this.maskOn && (this.aaMask && this.aaMask.width === t && this.aaMask.height === n || (this.aaMask?.dispose(), this.aaMask = new On(t, n, {
			type: pe,
			minFilter: R,
			magFilter: R,
			depthBuffer: !1
		})), d.uniforms.tSrc.value = this.maskSS.texture, d.uniforms.uSrcTexel.value.set(r > 1 ? 1 / (t * r) : 0, r > 1 ? 1 / (n * r) : 0), u.setRenderTarget(this.aaMask), u.render(this.quadScene, this.quadCam), d.uniforms.uSrcTexel.value.set(0, 0)), d.transparent = !1, d.uniforms.uAlpha.value = 1, i !== !1 && (d.uniforms.tSrc.value = this.aaMean.texture, u.setRenderTarget(i), u.render(this.quadScene, this.quadCam)), u.setRenderTarget(null);
	}
	refine() {
		let e = this.aaJob;
		return !e || this.aaDone >= e.total ? !1 : (this.accumulate(this.aaDone++, e.w, e.h, e.ss, null), this.onAfterRender?.(), this.aaDone < e.total);
	}
	renderToCanvas(t = "full") {
		let n = Math.min(window.devicePixelRatio || 1, 2), r = Math.max(1, this.canvas.clientWidth), i = Math.max(1, this.canvas.clientHeight), a = Math.min(n, Math.sqrt(this.quality.fullPixels / (r * i))), o = Math.max(1, Math.round(r * a)), s = Math.max(1, Math.round(i * a));
		(this.canvas.width !== o || this.canvas.height !== s) && (this.renderer.setPixelRatio(1), this.renderer.setSize(o, s, !1), this.camera.aspect = o / s, this.camera.updateProjectionMatrix(), this.controls.handleResize());
		let c = Math.min(1, Math.sqrt(this.quality.fastPixels / (o * s)));
		if (t === "fast" && (this.aaJob = null), t === "fast" && c < .95) {
			let e = Math.max(1, Math.round(o * c)), t = Math.max(1, Math.round(s * c));
			this.fastOut && this.fastOut.width === e && this.fastOut.height === t || (this.fastOut?.dispose(), this.fastOut = new On(e, t, {
				type: oe,
				minFilter: z,
				magFilter: z,
				depthBuffer: !1
			})), this.compositeMat.uniforms.uFast.value = 1, this.renderPipeline(e, t, 1, this.fastOut), this.compositeMat.uniforms.uFast.value = 0, this.downMat.uniforms.tSrc.value = this.fastOut.texture, this.downMat.uniforms.uSrcTexel.value.set(0, 0), this.quad.material = this.downMat, this.renderer.setRenderTarget(null), this.renderer.render(this.quadScene, this.quadCam);
		} else {
			let n = t === "fast" || o * s * 4 > this.quality.maxSupersampledPixels ? 1 : 2;
			t === "fast" ? (this.compositeMat.uniforms.uFast.value = 1, this.renderPipeline(o, s, n, null), this.compositeMat.uniforms.uFast.value = 0) : (this.aaJob = {
				w: o,
				h: s,
				ss: n,
				total: e.aaFrames(n)
			}, this.accumulate(0, o, s, n, null), this.aaDone = 1);
		}
		this.onAfterRender?.();
	}
	benchmark(e = 20, t = "fast") {
		let n = this.renderer.getContext(), r = /* @__PURE__ */ new Uint8Array(4);
		this.renderToCanvas(t), n.readPixels(0, 0, 1, 1, n.RGBA, n.UNSIGNED_BYTE, r);
		let i = performance.now();
		for (let n = 0; n < e; n++) this.camera.position.applyAxisAngle(this.camera.up, .01), this.camera.lookAt(this.controls.target), this.renderToCanvas(t);
		return n.readPixels(0, 0, 1, 1, n.RGBA, n.UNSIGNED_BYTE, r), (performance.now() - i) / e;
	}
	renderPixels(t, n, r = !1) {
		let i = this.renderer.capabilities.maxTextureSize;
		if (t > i || n > i) throw Error(`Requested ${t}×${n} exceeds GPU texture limit ${i}.`);
		let a = t * 2 <= i && n * 2 <= i && t * n <= 42e5 ? 2 : 1, o = new On(t, n, {
			type: oe,
			depthBuffer: !1
		}), s = Math.min(1, this.canvasAspect()), c = e.aaFrames(a);
		this.maskOn = r;
		try {
			for (let e = 0; e < c; e++) this.accumulate(e, t, n, a, e === c - 1 && o, s);
		} finally {
			this.maskOn = !1;
		}
		this.aaJob = null;
		let l = new Uint8Array(t * n * 4);
		if (this.renderer.readRenderTargetPixels(o, 0, 0, t, n, l), r) {
			let e = new Uint8Array(t * n * 4);
			this.downMat.uniforms.tSrc.value = this.aaMask.texture, this.quad.material = this.downMat, this.renderer.setRenderTarget(o), this.renderer.render(this.quadScene, this.quadCam), this.renderer.setRenderTarget(null), this.renderer.readRenderTargetPixels(o, 0, 0, t, n, e);
			for (let t = 0; t < l.length; t += 4) {
				let n = Math.max(255 - e[t], 255 - Math.min(l[t], l[t + 1], l[t + 2]));
				if (n > 0 && n < 255) for (let e = 0; e < 3; e++) l[t + e] = Math.max(0, Math.min(255, Math.round((l[t + e] - (255 - n)) * 255 / n)));
				l[t + 3] = n;
			}
			this.aaMask.dispose(), this.maskSS?.dispose(), this.aaMask = this.maskSS = null;
		}
		o.dispose();
		let u = new Uint8ClampedArray(t * n * 4);
		for (let e = 0; e < n; e++) {
			let r = (n - 1 - e) * t * 4;
			u.set(l.subarray(r, r + t * 4), e * t * 4);
		}
		if (!r) for (let e = 3; e < u.length; e += 4) u[e] = 255;
		return t * n > 42e5 && (this.releaseTargets(t * a, n * a), this.aaMean?.dispose(), this.aaFrame?.dispose(), this.aaMean = this.aaFrame = null), this.invalidate(), u;
	}
	async exportPNG(e, t, n = !1) {
		let r = this.renderPixels(e, t, n), i = document.createElement("canvas");
		return i.width = e, i.height = t, i.getContext("2d", { alpha: n }).putImageData(new ImageData(r, e, t), 0, 0), await new Promise((e, t) => i.toBlob((n) => n ? e(n) : t(/* @__PURE__ */ Error("PNG encoding failed")), "image/png"));
	}
}, Gu = null;
function Ku() {
	if (Gu) return Gu;
	let e = document.createElement("canvas");
	return e.width = e.height = 64, e.setAttribute("aria-hidden", "true"), e.style.cssText = "position:fixed;left:-200px;top:0;width:64px;height:64px;pointer-events:none;opacity:0", document.body.appendChild(e), Gu = new Wu(e), Gu;
}
var qu = () => T().map((e) => ({
	id: e.id,
	label: e.label,
	technique: e.technique
}));
async function Ju(e, t, n, r = 900, i = 0) {
	let a = Ku(), o = S(e, t);
	return a.setStructure(o), a.setStyle(E(n), {
		seed: i,
		deform: 0,
		art: !1,
		faces: !0,
		ascii: .5,
		colors: null
	}), a.exportPNG(r, r, !1);
}
export { Ju as paint, qu as styles };
