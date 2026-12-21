#!/usr/bin/env python3
"""Rapport du soir EasyCards : inscriptions, joueurs actifs, parties, revenus (jour + evolution vs veille).
Usage : python3 rapport_quotidien.py [--cle FICHIER] [--json]
Source 1 : fonction ec_report (script supabase/2026-12-13_stats.sql), protegee par une cle.
Source 2 (repli si le script n'est pas encore installe) : comptages publics de la table players,
  avec un historique local pour l'evolution."""
import json, os, sys, urllib.request, urllib.error, datetime
from zoneinfo import ZoneInfo

U = "https://stocrptwvdqndbtknfae.supabase.co"
K = "sb_publishable_jQVO_BmHe-Nqx4opAOyHMg_106wFwI2"
DIR = "/mnt/project-files/easycards"
CLE = os.path.join(DIR, ".cle_rapport")
HIST = os.path.join(DIR, "stats_historique.json")
PARIS = ZoneInfo("Europe/Paris")


def req(path, body=None, extra=None):
    h = {"apikey": K, "Authorization": "Bearer " + K, "Content-Type": "application/json"}
    h.update(extra or {})
    r = urllib.request.Request(U + path, data=None if body is None else json.dumps(body).encode(), headers=h,
                               method="POST" if body is not None else "GET")
    with urllib.request.urlopen(r, timeout=30) as f:
        return f.read().decode(), dict(f.headers)


def count(q):
    _, h = req("/rest/v1/players?select=id" + q, extra={"Prefer": "count=exact", "Range": "0-0"})
    return int(h.get("Content-Range", "*/0").split("/")[-1])


def via_rpc(cle):
    txt, _ = req("/rest/v1/rpc/ec_report", {"p_key": cle})
    return json.loads(txt)


def via_public():
    now = datetime.datetime.now(PARIS)
    debut = now.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(datetime.timezone.utc)
    iso = debut.strftime("%Y-%m-%dT%H:%M:%SZ")
    out = {"total_players": count("")}
    try:
        out["active"] = count("&last_seen=gte." + iso)
    except Exception:
        out["active"] = None
    try:
        txt, _ = req("/rest/v1/players?select=games")
        out["games_total"] = sum(int(x.get("games") or 0) for x in json.loads(txt))
    except Exception:
        out["games_total"] = None
    return out


def evo(a, b, euro=False):
    if a is None:
        return "n.d."
    v = f"{a:.2f} €".replace(".", ",") if euro else str(a)
    if b is None:
        return v
    d = a - b
    if abs(d) < 1e-9:
        return v + " (= hier)"
    s = ("+" if d > 0 else "−") + (f"{abs(d):.2f} €".replace(".", ",") if euro else str(abs(d)))
    return f"{v} ({s} vs hier)"


def main():
    cle_f = sys.argv[sys.argv.index("--cle") + 1] if "--cle" in sys.argv else CLE
    jour = datetime.datetime.now(PARIS).date()
    lignes, mode = [], ""
    try:
        cle = open(cle_f).read().strip()
        d = via_rpc(cle)
        days = d["days"]
        t, y = days[0], (days[1] if len(days) > 1 else {})
        lignes = [
            f"👤 Inscriptions : {evo(t['signups'], y.get('signups'))}",
            f"🔥 Joueurs actifs : {evo(t['active'], y.get('active'))}",
            f"🃏 Parties en ligne (classées) : {evo(t['games'], y.get('games'))}",
            f"💶 Revenus (TTC) : {evo(float(t['revenue_ttc']), float(y.get('revenue_ttc', 0)), True)} · {t['purchases']} achat(s)",
            f"Total inscrits : {d['total_players']} · VIP actifs : {d['vip_actifs']} · Revenus du mois : {float(d['revenue_month_ttc']):.2f} €".replace(".", ","),
        ]
        if "games_ia" in t:
            lignes.insert(3, f"🤖 Parties contre l'IA : {evo(t['games_ia'], y.get('games_ia'))} · en ligne (1 par joueur) : {t['games_online']}")
            top = [g for g in d.get("games_today", [])][:5]
            if top:
                lignes.insert(4, "Jeux du jour : " + ", ".join(f"{g['game']} {'IA' if g['mode']=='ia' else 'en ligne'} {g['n']}" for g in top))
        sem = days[:7]
        lignes.append("7 jours : " + f"{sum(x['signups'] for x in sem)} inscriptions, {sum(x['games'] for x in sem)} parties, "
                      + f"{sum(float(x['revenue_ttc']) for x in sem):.2f} €".replace(".", ","))
        mode = "complet"
        raw = d
    except Exception as e:
        p = via_public()
        hist = {}
        try:
            hist = json.load(open(HIST))
        except Exception:
            pass
        hier = hist.get((jour - datetime.timedelta(days=1)).isoformat(), {})
        hist[jour.isoformat()] = p
        try:
            json.dump(hist, open(HIST, "w"), indent=1)
        except Exception:
            pass
        ins = p["total_players"] - hier["total_players"] if "total_players" in hier else None
        par = p["games_total"] - hier["games_total"] if hier.get("games_total") is not None and p["games_total"] is not None else None
        lignes = [
            f"👤 Inscriptions : {ins if ins is not None else 'n.d. (1er relevé)'} · total inscrits {p['total_players']}",
            f"🔥 Joueurs actifs : {evo(p['active'], hier.get('active'))}",
            f"🃏 Parties jouées : {par if par is not None else 'n.d. (1er relevé)'}",
            "💶 Revenus : pas encore mesurés (comptage des achats à installer)",
        ]
        mode = "partiel:" + type(e).__name__
        raw = p
    if "--json" in sys.argv:
        print(json.dumps({"mode": mode, "raw": raw}, ensure_ascii=False, default=str))
    print(f"📊 EasyCards · {jour.strftime('%d/%m/%Y')}")
    print("\n".join(lignes))
    print(f"[source : {mode}]")


if __name__ == "__main__":
    main()
