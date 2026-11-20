"""Auditoría de una sesión de Claude Code: qué resultados de herramientas engordaron más el contexto.

Cada resultado queda en el contexto y se vuelve a leer (de caché) en cada turno posterior, así que un archivo
grande leído al principio se paga muchas veces. Uso:
  python3 scripts/dev/context_audit.py [ruta.jsonl]   (por defecto, la sesión más reciente de ~/.claude/projects)
Los tamaños son caracteres; tokens ≈ caracteres / 3,5–4 (estimación, no medida).
"""
import collections
import glob
import json
import os
import sys

path = sys.argv[1] if len(sys.argv) > 1 else max(glob.glob(os.path.expanduser("~/.claude/projects/*/*.jsonl")), key=os.path.getmtime)
uses, by, cnt, big, ctx, seen = {}, collections.Counter(), collections.Counter(), [], [], set()
for line in open(path, encoding="utf-8"):
    try:
        e = json.loads(line)
    except ValueError:
        continue
    m = e.get("message") or {}
    content = m.get("content") if isinstance(m.get("content"), list) else []
    if e.get("type") == "assistant":
        u = m.get("usage") or {}
        if u and m.get("id") not in seen:      # un mismo mensaje puede ocupar varias líneas del registro
            seen.add(m.get("id"))
            ctx.append(u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0) + u.get("input_tokens", 0))
        for c in content:
            if c.get("type") == "tool_use":
                uses[c["id"]] = (c["name"], json.dumps(c.get("input"), ensure_ascii=False)[:100])
    if e.get("type") == "user":
        for c in content:
            if c.get("type") == "tool_result":
                r = c.get("content")
                n = sum(len(x.get("text", "")) for x in r if x.get("type") == "text") if isinstance(r, list) else len(str(r))
                name, inp = uses.get(c.get("tool_use_id"), ("?", ""))
                by[name] += n
                cnt[name] += 1
                big.append((n, name, inp))
print(f"sesión: {path}")
print(f"llamadas al modelo: {len(ctx)} · contexto máximo: {max(ctx) if ctx else 0:,} tokens · suma de contexto releído: {sum(ctx):,} tokens")
print("resultados de herramientas (caracteres):")
for k, v in by.most_common(10):
    print(f"  {k:32s} {v:9,d} en {cnt[k]} llamadas")
print("los 10 más grandes:")
for n, name, inp in sorted(big, reverse=True)[:10]:
    print(f"  {n:8,d}  {name}  {inp}")
