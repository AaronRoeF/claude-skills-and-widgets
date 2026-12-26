#!/usr/bin/env bash
# test-wrapped.sh — bin/wrapped-stats and bin/wrapped-send, hermetic (skill `wrapped`).
# A fake exo-mesh serves a fixture year; a fake osascript records sends. Proves: the counts a
# Wrapped prints come from the fixture (totals, months, top days, sessions, tics, moments, links);
# an unfinished year carries its caveat; exo-mesh's refusal passes through as exit 3; the sender
# adds the prefix, sends in deck order, sends a GIF by path, refuses a bad deck before sending
# anything, and refuses anyone but the owner without --shown-to-owner or when unattended.
set -uo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"; W="$REPO/bin/wrapped-stats"; S="$REPO/bin/wrapped-send"
PASS=0; FAIL=0; ok(){ PASS=$((PASS+1)); }; bad(){ FAIL=$((FAIL+1)); echo "  ✗ $*"; }
T="$(mktemp -d "${TMPDIR:-/tmp}/wrapped.XXXXXX")"; trap 'rm -rf "$T"' EXIT
export TZ=UTC

# ── a fake exo-mesh: one fixture person, 2026 ───────────────────────────────────────────────
cat > "$T/mesh" <<'PY'
#!/usr/bin/env python3
import json, sys, calendar
a = sys.argv[1:]
if "Nobody" in a[1]:
    print(json.dumps({"ok": False, "code": "NOTFOUND", "error": "no identity matches"})); sys.exit(0)
def ts(m, d, h, mi=0): return calendar.timegm((2026, m, d, h, mi, 0))
year = next((int(x[:4]) for i, x in enumerate(a) if i and a[i-1] == "--since"), None)
msgs = [(ts(1,5,9), "received", "Play from 10:00"), (ts(1,5,9,1), "sent", "Kk"), (ts(1,5,9,2), "received", "Play from 22:15 https://open.spotify.com/episode/x"),
        (ts(1,5,9,3), "sent", "Zzzz this is nonsense"), (ts(1,5,9,4), "received", "Play from 31:40"), (ts(1,5,9,5), "sent", "Kk"),
        (ts(3,2,20), "sent", "HEY!!!! Happy Birthday!!!"), (ts(3,2,20,1), "received", "Love you brother"), (ts(3,2,20,2), "sent", "\ufffc"),
        (ts(9,9,7), "received", "Congratulations! So happy for you"), (ts(9,9,7,5), "sent", "Thanks man. https://example.org/post")]
def rel(sent, recv, first, last):
    ch = {"sent": sent, "received": recv, "first_contact": first, "last_contact": last}
    return {"ok": True, "person": {"name": "Dana Reyes"}, "data": {"channels": {"all": ch, "mail": {"sent": 0, "received": 0},
            "texts": dict(ch, reactions={"given": {"love": 1}, "received": {"love": 2}})},
            "initiation": {"owner": 1, "other": 2}, "streak": {"longest_days": 1}, "double_texts": {"owner": 0, "other": 1},
            "gaps": [{"days": 190.4, "start": ts(3,2,20,2), "end": ts(9,9,7)}, {"days": 56.4, "start": ts(1,5,9,5), "end": ts(3,2,20)}]}}
if a[0] == "relationship":
    out = rel(6, 5, ts(1,5,9), ts(9,9,7,5)) if year == 2026 else rel(10, 12, 1, 2) if year == 2025 else rel(100, 120, calendar.timegm((2020,1,1,0,0,0)), ts(9,9,7,5))
else:
    import os
    out = {"ok": True, "person": {"name": "Dana Reyes"}, "sources": {"texts": {"path": os.environ.get("FAKE_REPLICA", "")}}, "data": {"in_window": len(msgs), "items":
           [{"channel": "texts", "direction": d, "date": t, "text": x, "handle": "+15550100", "edited": False} for t, d, x in msgs]}}
print(json.dumps(out))
PY
chmod +x "$T/mesh"
NOW=$(python3 -c 'import calendar; print(calendar.timegm((2026,10,1,12,0,0)))')
J="$T/out.json"
EXO_MESH_BIN="$T/mesh" WRAPPED_NOW="$NOW" "$W" "Dana Reyes" --year 2026 --transcript-out "$T/t.txt" > "$J"; RC=$?
[ "$RC" -eq 0 ] && ok || bad "wrapped rc=$RC"
q(){ python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); print(eval(sys.argv[2], {"d": d, "x": d.get("data", {})}))' "$J" "$1"; }
[ "$(q 'x["total"], x["sent"], x["received"], x["my_share_pct"]')" = "(11, 6, 5, 55)" ] && ok || bad "totals: $(q 'x["total"], x["sent"], x["received"], x["my_share_pct"]')"
[ "$(q 'x["previous_year"]["total"], x["previous_year"]["change_pct"]')" = "(22, -50)" ] && ok || bad "previous year"
[ "$(q 'x["all_time"]["first_contact"], x["all_time"]["this_year_share_pct"]')" = "('2020-01-01', 5)" ] && ok || bad "all time: $(q 'x["all_time"]')"
[ "$(q 'x["months"]["Jan"], x["months"]["Mar"], x["months"]["Sep"], len(x["silent_months"])')" = "(6, 3, 2, 9)" ] && ok || bad "months"
[ "$(q 'x["top_days"][0]["date"], x["top_days"][0]["messages"], x["top_two_days_share_pct"], x["active_days"]')" = "('2026-01-05', 6, 82, 3)" ] && ok || bad "top days: $(q 'x["top_days"][0]')"
[ "$(q 'x["sessions"]["count"], x["sessions"]["largest"][0]["messages"], x["sessions"]["largest"][0]["opened_by"]')" = "(3, 6, 'them')" ] && ok || bad "sessions"
[ "$(q 'x["them"]["repeated_openers"]')" = "[{'opener': 'play from', 'count': 3}]" ] && ok || bad "their tic: $(q 'x["them"]["repeated_openers"]')"
[ "$(q 'x["me"]["repeated_messages"]')" = "[{'text': 'kk', 'count': 2}]" ] && ok || bad "his tic: $(q 'x["me"]["repeated_messages"]')"
[ "$(q 'x["me"]["photos_or_files"], x["me"]["links"], x["them"]["links"]')" = "(1, 1, 1)" ] && ok || bad "photos and links"
[ "$(q 'sorted(t for m in x["moments"] for t in m["tags"])')" = "['birthday', 'congrats', 'love', 'thanks']" ] && ok || bad "moments: $(q 'sorted(t for m in x["moments"] for t in m["tags"])')"
[ "$(q 'x["silences"][0]["days"], x["silences"][0]["from"]')" = "(190, '2026-03-02')" ] && ok || bad "silences"
[ "$(q 'x["year_complete"], len(x["caveats"])')" = "(False, 1)" ] && ok || bad "unfinished year has its caveat"
[ "$(q 'x["first_message"]["who"], x["last_message"]["who"]')" = "('them', 'me')" ] && ok || bad "first and last"
grep -q '^## session 1 · Mon 2026-01-05 · 6 messages$' "$T/t.txt" && grep -q 'THEM: Play from 10:00' "$T/t.txt" && grep -q 'ME: \[photo\]' "$T/t.txt" && ok || bad "transcript shape"
[ "$(stat -f %Lp "$T/t.txt" 2>/dev/null || stat -c %a "$T/t.txt")" = "600" ] && ok || bad "the transcript is readable by its owner only"
EXO_MESH_BIN="$T/mesh" "$W" "Nobody Atall" > "$T/nf.json"; [ $? -eq 3 ] && grep -q NOTFOUND "$T/nf.json" && ok || bad "NOTFOUND passes through as exit 3"
EXO_MESH_BIN="$T/mesh" "$W" "Dana Reyes" --year 1999 >/dev/null; [ $? -eq 2 ] && ok || bad "a year out of range is usage"
touch -t 202606150900 "$T/replica.db"
FAKE_REPLICA="$T/replica.db" EXO_MESH_BIN="$T/mesh" WRAPPED_NOW="$NOW" "$W" "Dana Reyes" --year 2026 --transcript-out "$T/t2.txt" > "$J"
[ "$(q 'x["as_of"], x["year_complete"], x["days_in_window"], "replica" in x["caveats"][0]')" = "('2026-06-15', False, 166, True)" ] && ok || bad "a stale replica ends the window where it stopped: $(q 'x["as_of"], x["days_in_window"], x["caveats"]')"

# ── the sender: a fake osascript that records (handle, payload) ─────────────────────────────
cat > "$T/osa" <<'SH2'
#!/usr/bin/env bash
printf '%s\t%s\n' "$3" "$4" >> "$OSA_LOG"
SH2
chmod +x "$T/osa"
printf 'GIF89a\x01\x00\x01\x00\x00\x00\x00;' > "$T/ok.gif"; printf 'not a gif' > "$T/bad.gif"
send(){ OSA_LOG="$T/log" WRAPPED_SELF="+15550001" WRAPPED_PREFIX="[bot] " WRAPPED_OSASCRIPT="$T/osa" WRAPPED_PICTURES="$T/pics" WRAPPED_CHATDB=none WRAPPED_PAUSE=0 "$S" "$@"; }
printf '{"messages": [{"text": "WRAPPED 2026\\nline two"}, {"gif": "%s"}, {"text": "[bot] already signed"}]}' "$T/ok.gif" > "$T/deck.json"
: > "$T/log"; OUT="$(send "$T/deck.json")"; RC=$?
[ "$RC" -eq 0 ] && echo "$OUT" | grep -q '"outcome": "sent"' && echo "$OUT" | grep -q '"sent": 3' && ok || bad "send: rc=$RC $OUT"
[ "$(sed -n 1p "$T/log")" = "$(printf '+15550001\t[bot] WRAPPED 2026')" ] && ok || bad "first text gets the prefix and goes to the owner: $(sed -n 1p "$T/log")"
grep -q "wrapped-01.gif$" "$T/log" && ok || bad "the GIF goes by path, after the first text"
[ "$(grep -c -F '[bot] [bot]' "$T/log")" = "0" ] && grep -q -F "[bot] already signed" "$T/log" && ok || bad "a signed text is not signed twice"
[ -z "$(ls "$T/pics/exo-wrapped" 2>/dev/null)" ] && ok || bad "the Pictures copy is removed after the send"
echo "$OUT" | grep -q '"verified": null' && ok || bad "with no chat.db the send is reported unverified, not delivered"
: > "$T/log"; OUT="$(send "$T/deck.json" --dry-run)"; [ $? -eq 0 ] && [ ! -s "$T/log" ] && echo "$OUT" | grep -q dry-run && ok || bad "a dry run sends nothing"
printf '{"messages": [{"text": "one"}, {"gif": "%s"}]}' "$T/bad.gif" > "$T/badgif.json"
: > "$T/log"; send "$T/badgif.json" >/dev/null; [ $? -eq 2 ] && [ ! -s "$T/log" ] && ok || bad "a file that is not a GIF sends nothing"
printf '{"messages": [{"text": "one"}, {"gif": "https://example.org/x.gif"}]}' > "$T/host.json"
: > "$T/log"; send "$T/host.json" >/dev/null; [ $? -eq 2 ] && [ ! -s "$T/log" ] && ok || bad "a GIF from an unlisted host sends nothing"
python3 -c 'import json,sys; json.dump({"messages": [{"text": "x" * 1000}]}, open(sys.argv[1], "w"))' "$T/long.json"
: > "$T/log"; send "$T/long.json" >/dev/null; [ $? -eq 2 ] && [ ! -s "$T/log" ] && ok || bad "an over-long text sends nothing"
: > "$T/log"; send "$T/deck.json" --to "+15559999" >/dev/null; [ $? -eq 2 ] && [ ! -s "$T/log" ] && ok || bad "to someone else, the first text must say an AI wrote it"
printf '{"messages": [{"text": "An AI assistant here, texting at Sam'"'"'s request."}]}' > "$T/other.json"
: > "$T/log"; send "$T/other.json" --to "+15559999" >/dev/null; [ $? -eq 4 ] && [ ! -s "$T/log" ] && ok || bad "someone else without --shown-to-owner is refused"
: > "$T/log"; WRAPPED_UNATTENDED=1 send "$T/other.json" --to "+15559999" --shown-to-owner >/dev/null; [ $? -eq 4 ] && [ ! -s "$T/log" ] && ok || bad "someone else is refused unattended"
: > "$T/log"; send "$T/other.json" --to "+15559999" --shown-to-owner >/dev/null; [ $? -eq 0 ] && grep -q '^+15559999' "$T/log" && ok || bad "someone else, shown to the owner and attended, is sent"
OUT="$(OSA_LOG="$T/log" WRAPPED_SELF= HOME="$T" "$S" "$T/deck.json" --dry-run)"; [ $? -eq 2 ] && echo "$OUT" | grep -q no-recipient && ok || bad "with no configured handle the tool refuses"

echo "  $PASS passed · $FAIL failed"
[ "$FAIL" -eq 0 ]
