#!/usr/bin/env python3
"""Weekly ORYNAX performance digest based exclusively on real API observations."""
import argparse,json,datetime
from pathlib import Path

def fmt(n,decimals=0):
    if n is None:return "sin datos"
    return f"{n:,.{decimals}f}".replace(",",".")

def digest(report):
    stamp=report.get("generated_at","unknown")
    posts=report.get("posts",[])
    lines=[f"### ORYNAX — Resumen automático de analítica ({stamp[:10]})",
           "**Fuentes:** métricas reales consultadas en Buffer. No se han estimado cifras ausentes.",
           ""]
    for platform in ("youtube","tiktok","instagram"):
        v=(report.get("platforms") or {}).get(platform,{})
        scoped=[p for p in posts if p.get("platform")==platform]
        scheduled=sum(p.get("status")=="scheduled" for p in scoped)
        lines.append(f"**{platform.title()}** — {v.get('published_count',0)} publicados; "
                     f"{scheduled} programados; {v.get('measured_post_count',0)} con métricas; "
                     f"{fmt(v.get('total_observed_views'))} vistas observadas "
                     "(no equivale a espectadores únicos).")
        measured=[p for p in scoped if p.get("status")=="sent" and p.get("metrics",{}).get("views") is not None]
        if measured:
            top=max(measured,key=lambda p:p["metrics"]["views"])
            lines.append(f"- Más vistas: {top['title']} ({fmt(top['metrics']['views'])}).")
        low=v.get("underperforming") or []
        if low:
            lines.append(f"- Revisar {len(low)} vídeos por debajo del 25 % de la mediana de esta red (pasadas 24 h).")
        for dim,label in (("topics","temáticas"),("hashtags","hashtags")):
            candidates=[x for x in (report.get(dim) or {}).get(platform,[]) if x.get("posts",0)>=5 and x.get("median_views") is not None]
            if candidates:
                winner=max(candidates,key=lambda x:x["median_views"])
                lines.append(f"- {label.title()} con mayor mediana observada: {winner['name']} "
                             f"({winner['posts']} publicaciones; mediana {fmt(winner['median_views'])} vistas). "
                             "Asociación, no prueba causal.")
        lines.append("")
    measured_total=sum(p.get("measured_post_count",0) for p in (report.get("platforms") or {}).values())
    if measured_total<15:
        lines.append("**Conclusión:** muestra insuficiente para seleccionar temas o hashtags ganadores. "
                     "Mantener experimentos editoriales y volver a evaluar cuando haya al menos cinco vídeos medidos por categoría y red.")
    lines.append("**Pendientes de integración nativa:** crecimiento del número total de seguidores/suscriptores y contenido/sentimiento de comentarios. "
                 "La API actual de Buffer no aporta aquí ambas series completas.")
    return "\n".join(lines)+"\n"

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--report",required=True)
    parser.add_argument("--output",required=True)
    args=parser.parse_args()
    report=json.loads(Path(args.report).read_text())
    Path(args.output).write_text(digest(report),encoding="utf-8")
    print("Weekly analysis digest created; no claims beyond available metrics.")
if __name__=="__main__":main()
