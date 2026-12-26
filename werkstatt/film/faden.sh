# faden.sh skript aufgabe...   Aufgabe: TEIL:MIENE   (Größe WxH, Proben PR, Dichte DI aus der Umgebung)
cd "$(dirname "$0")"; s=$1; shift; for a in "$@"; do t=${a%%:*}; m=${a##*:}; TEIL=$t MIENE=$m EXP=1 /opt/bl/bin/python $s.py ${BR:-880} ${HO:-1100} ${PR:-10} x ${DI:-.6} > /tmp/l_${s}_${t}_$m.log 2>&1; done
