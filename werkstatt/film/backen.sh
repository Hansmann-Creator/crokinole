# backen.sh aufgabe...   Aufgabe: figur:teil:miene:breite:höhe:proben ; zwei gleichzeitig, längste zuerst
cd "$(dirname "$0")"; export DI=${DI:-.85} EXP=1
printf '%s\n' "$@" | xargs -P2 -L1 bash -c 'IFS=: read f t m b h p <<< "$0"; T0=$SECONDS; TEIL=$t MIENE=$m /opt/bl/bin/python p_$f.py $b $h $p x $DI > /tmp/l_${f}_${t}_$m.log 2>&1; echo "$f $t $m $? $((SECONDS-T0))" >> /tmp/backen.log'
