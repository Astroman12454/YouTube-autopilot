import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buffer_check import graphql
K = os.environ["BUFFER_API_KEY"].strip()
base = lambda t: t if t.get("kind") not in ("NON_NULL",) else base(t["ofType"])
T = graphql('{ __type(name: "PostMetadata") { kind possibleTypes { name fields { name type { kind name ofType { kind name } } } } } }', K)["__type"]
frag = " ".join("... on %s { %s }" % (q["name"], " ".join(q["name"][:2].lower() + "_" + f["name"] + ": " + f["name"] for f in q["fields"] if base(f["type"])["kind"] in ("SCALAR", "ENUM")))
                for q in T["possibleTypes"] if any(w in q["name"].lower() for w in ("youtube", "instagram", "tiktok")))
for f in sys.argv[1:]:
    for net, p in (json.load(open(f)).get("posts") or {}).items():
        if p.get("post_id") and p.get("via") != "direct":
            r = graphql('{ post(input: { id: %s }) { id status dueAt text assets { source } metadata { __typename %s } } }' % (json.dumps(p["post_id"]), frag), K)["post"]
            print("FICHA", net, json.dumps(r, ensure_ascii=False))
