#!/usr/bin/env python3
"""Generate the colour/radius part of src/taxhacker/styles/identity-bridge.css.

Reads the legacy taxhacker.css and prints, scoped under .th-shell, every rule
whose hard-coded colours, radii or soft shadows need mapping to the identity.

    python3 scripts/gen-identity-bridge.py src/taxhacker/styles/taxhacker.css > /tmp/generated.css

Paste the output over the "Generated from taxhacker.css" block of the bridge.
Only needed when taxhacker.css gains new hard-coded values.
"""
"""Generate identity-bridge overrides from the legacy taxhacker.css.

For every legacy rule that hard-codes a colour, a radius or a soft shadow,
emit the same selector (scoped under .th-shell) with the identity value.
Run: python3 gen_bridge.py <legacy.css>  > generated block on stdout
"""
import re
import sys

COLOR = {
    "#0b1220": "#ffffff", "#070d18": "#f3f3ee", "#0c1422": "#ffffff", "#0d1524": "#ffffff",
    "#121b2c": "#ffffff", "#101826": "#ffffff", "#151e2e": "#ffffff", "#121c2e": "#efefea",
    "#070b14": "#fafaf7", "#1c2838": "#dcdcd5", "#1a2433": "#dcdcd5", "#243044": "#0a0a0a",
    "#33425c": "#0a0a0a", "#4a5d78": "#55554f", "#2c3c52": "#0a0a0a", "#3c4e68": "#55554f",
    "#d7dee8": "#0a0a0a", "#c5d0de": "#0a0a0a", "#8a97ab": "#55554f", "#3ddc97": "#138a3f",
    "#062014": "#0a0a0a", "#07140e": "#0a0a0a", "#e8b86d": "#c27400", "#e07a6a": "#e8401f",
    "#8eb4ff": "#0a0a0a", "#2a1414": "#fdebe6", "#1a1012": "#fdebe6", "#f0d2cc": "#8a2410",
    "#fff": "#ffffff",
}
RGBA = {
    "rgba(255, 255, 255, 0.04)": "rgba(250, 250, 247, 0.08)",
    "rgba(7, 11, 20, 0.92)": "rgba(250, 250, 247, 0.94)",
    "rgba(138, 151, 171, 0.12)": "#efefea",
    "rgba(16, 24, 38, 0.92)": "#ffffff",
    "rgba(16, 24, 38, 0.96)": "#ffffff",
    "rgba(36, 48, 68, 0.45)": "rgba(10, 10, 10, 0.07)",
}
HARD_SHADOW = "5px 5px 0 0 #0a0a0a"
SELECTED = re.compile(r'data-on="true"|aria-pressed="true"|data-hot="true"|\.th-btn-ledger|\.th-tick')


def strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)


def parse(css, i=0):
    """Return list of (kind, header, body) until matching close brace."""
    out = []
    buf = ""
    while i < len(css):
        c = css[i]
        if c == "{":
            header = buf.strip()
            buf = ""
            if header.startswith("@"):
                children, i = parse(css, i + 1)
                out.append(("at", header, children))
            else:
                j = css.index("}", i)
                out.append(("rule", header, css[i + 1 : j]))
                i = j
        elif c == "}":
            return out, i
        else:
            buf += c
        i += 1
    return out, i


def scope(selector):
    parts = []
    for p in selector.split(","):
        p = p.strip()
        if p.startswith(".th-root"):
            p = p[len(".th-root") :].strip() or "*"
            parts.append(f".th-shell {p}" if p != "*" else ".th-shell")
        elif p.startswith(".th-shell"):
            parts.append(".th-shell" + p)
        else:
            parts.append(f".th-shell {p}")
    return ",\n".join(parts)


def convert(selector, body):
    decls = []
    for d in body.split(";"):
        if ":" not in d:
            continue
        prop, val = d.split(":", 1)
        prop, val = prop.strip(), val.strip()
        new = val
        if prop == "border-radius":
            if "switch" in selector or val in ("0", "0px"):
                continue
            new = "0"
        elif prop == "box-shadow" and re.search(r"rgba\(0, 0, 0", val):
            new = HARD_SHADOW
        else:
            for k, v in RGBA.items():
                new = new.replace(k, v)
            new = re.sub(r"rgba\(224, 122, 106, ([0-9.]+)\)", r"rgba(232, 64, 31, \1)", new)
            new = re.sub(r"#[0-9a-fA-F]{3,6}\b", lambda m: COLOR.get(m.group(0).lower(), m.group(0)), new)
            if SELECTED.search(selector):
                if prop in ("background", "background-color") and "var(--th-ledger)" in new:
                    new = new.replace("var(--th-ledger)", "var(--primary)")
                if prop == "border-color" and "var(--th-ledger)" in new:
                    new = new.replace("var(--th-ledger)", "#0a0a0a")
            if prop in ("accent-color", "outline") and "var(--th-ledger)" in new:
                new = new.replace("var(--th-ledger)", "#0a0a0a")
        if new != val:
            decls.append(f"  {prop}: {new};")
    return decls


def emit(nodes, indent=""):
    lines = []
    for kind, header, body in nodes:
        if kind == "at":
            if header.startswith("@layer"):
                lines += emit(body, indent)
                continue
            inner = emit(body, indent + "  ")
            if inner:
                lines.append(f"{indent}{header} {{")
                lines += inner
                lines.append(f"{indent}}}")
            continue
        decls = convert(header, body)
        if decls:
            sel = scope(header).replace("\n", "\n" + indent)
            lines.append(f"{indent}{sel} {{")
            lines += [indent + d for d in decls]
            lines.append(f"{indent}}}")
    return lines


css = strip_comments(open(sys.argv[1]).read())
tree, _ = parse(css)
print("\n".join(emit(tree)))
