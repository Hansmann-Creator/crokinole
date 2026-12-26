# entwurf.sh figur...  schnelle grobe Fassung nach /tmp/eg_<figur>, um Packen und Bewegung zu prüfen
cd "$(dirname "$0")"; export BR=560 HO=700 PR=3 DI=.3 EXP=1 FG=/tmp/eg_ OMP_NUM_THREADS=2
for f in "$@"; do for a in gesicht:huelle voll:ruhig glieder:ruhig gesicht:jubelt gesicht:staunt gesicht:zielt gesicht:autsch gesicht:weint gesicht:mault gesicht:zu; do echo $f $a; done; done | xargs -P3 -L1 bash -c 't=${1%%:*}; m=${1##*:}; TEIL=$t MIENE=$m /opt/bl/bin/python p_$0.py $BR $HO $PR x $DI > /tmp/e_$0_${t}_$m.log 2>&1; echo "$0 $1 $? $SECONDS" >> /tmp/entwurf.log'
