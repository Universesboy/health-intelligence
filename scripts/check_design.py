"""Offline check for DESIGN.md (subset of `npx @google/design.md lint`).
Usage: python3 scripts/check_design.py DESIGN.md   (needs PyYAML: pip install pyyaml)
Checks: broken {token} refs, unknown component props, component text/bg contrast < 4.5,
section order per the Google DESIGN.md spec, primary colour present. Exit 1 on errors."""
import re, sys, yaml

def lum(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def ratio(a, b):
    x, y = sorted([lum(a), lum(b)], reverse=True); return (x + 0.05) / (y + 0.05)

text = open(sys.argv[1] if len(sys.argv) > 1 else 'DESIGN.md', encoding='utf-8').read()
_, fm, body = text.split('---\n', 2)
d = yaml.safe_load(fm)
errors, warnings = [], []
def has(group, key):
    node = d.get(group, {})
    for part in key.split('.'):
        if not isinstance(node, dict) or part not in node: return False
        node = node[part]
    return True
allowed = {'backgroundColor', 'textColor', 'typography', 'rounded', 'padding', 'size', 'height', 'width'}
if 'primary' not in d.get('colors', {}): errors.append('colors.primary missing')
for name, comp in d.get('components', {}).items():
    for k, v in comp.items():
        if k not in allowed: warnings.append(f'{name}: unknown property {k}')
        for ref in re.findall(r'\{([^}]+)\}', str(v)):
            g, _, key = ref.partition('.')
            if not has(g, key): errors.append(f'{name}: broken ref {{{ref}}}')
    bg, tx = comp.get('backgroundColor', ''), comp.get('textColor', '')
    if bg.startswith('{colors.') and tx.startswith('{colors.'):
        b, t = d['colors'].get(bg[8:-1]), d['colors'].get(tx[8:-1])
        if isinstance(b, str) and isinstance(t, str) and ratio(b, t) < 4.5: warnings.append(f'{name}: contrast {ratio(b, t):.2f} < 4.5')
# Dark theme: the same text pairs must still read (>= 4.5:1), and every dark token must name a light one.
dark = d.get('colors', {}).get('dark', {})
if dark:
    full = {**{k: v for k, v in d['colors'].items() if isinstance(v, str)}, **dark}
    hexv = lambda k: isinstance(full.get(k), str) and re.fullmatch(r'#[0-9a-fA-F]{6}', full[k])
    for k, v in dark.items():
        if k not in d['colors']: errors.append(f'colors.dark.{k}: no light token of that name')
        if not hexv(k): errors.append(f'colors.dark.{k}: use #rrggbb so contrast can be checked')
    pairs = [(t, bg) for t in ['ink', 'ink-secondary', 'ink-muted', 'ink-placeholder', 'success', 'warning', 'danger', 'info', 'ai',
             'series-sleep', 'series-activity', 'series-load', 'series-body', 'series-recovery']
             for bg in ['canvas', 'surface', 'surface-muted', t + '-soft']] + [('on-danger', 'danger'), ('accent', 'primary-soft')]
    for t, bg in pairs:
        if hexv(t) and hexv(bg) and ratio(full[t], full[bg]) < 4.5: errors.append(f'dark: {t} on {bg} {ratio(full[t], full[bg]):.2f} < 4.5')
for ref in re.findall(r'\{((?:colors|typography|rounded|spacing|motion|components)\.[^}]+)\}', body):
    g, _, key = ref.partition('.')
    if not has(g, key): errors.append(f'body: broken ref {{{ref}}}')
order = ['Overview', 'Colors', 'Typography', 'Layout', 'Elevation & Depth', 'Shapes', 'Motion',
         'Voice & Content Strategy', 'Components', "Do's and Don'ts"]
heads = re.findall(r'^## (.+)$', body, re.M)
pos = [heads.index(o) for o in order if o in heads]
if pos != sorted(pos): warnings.append('section order differs from spec')
for e in errors: print('ERROR  ', e)
for w in warnings: print('WARNING', w)
print(f'{len(errors)} errors, {len(warnings)} warnings, {len([v for v in d.get("colors", {}).values() if isinstance(v, str)])} colours, {len(dark)} dark, {len(d.get("components", {}))} components')
sys.exit(1 if errors else 0)
