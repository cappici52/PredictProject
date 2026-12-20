"""Cross-check older first prizes, keeping the original archive immutable."""
import csv
import html
import io
import json
import re
from datetime import date
from pathlib import Path
from urllib.request import urlopen
from time import sleep

root = Path(__file__).resolve().parents[1]
source = 'https://raw.githubusercontent.com/zugetor/Machine-Learning-for-thai-Lottery/master/thLotto_38-59.csv'
archive = 'https://lotto.join.in.th/m/year.php?num='
months = 'มกราคม กุมภาพันธ์ มีนาคม เมษายน พฤษภาคม มิถุนายน กรกฎาคม สิงหาคม กันยายน ตุลาคม พฤศจิกายน ธันวาคม'.split()
with urlopen(source, timeout=20) as response:
    rows = csv.DictReader(io.StringIO(response.read().decode('utf-8-sig')))
    old = {}
    for r in rows:
        year = int(r['year'])-543
        if year >= 2006:
            continue
        key = date(year, int(r['month']), int(r['day'])).isoformat()
        assert key not in old and r['first'].isdigit() and len(r['first']) <= 6
        old[key] = r['first'].zfill(6)
confirmed = {}
for year in sorted({int(d[:4])+543 for d in old}):
    with urlopen(archive+str(year), timeout=20) as response:
        page = html.unescape(response.read().decode('utf-8', 'replace'))
    for day, month, number in re.findall(r'<td>(\d{1,2}) (\S+) '+str(year)+r'</td>\s*(?:<td[^>]*>(?:(?!</td>)[\s\S])*?</td>\s*)?<td>(\d{6})</td>', page):
        key = date(year-543, months.index(month)+1, int(day)).isoformat()
        if old.get(key) == number:
            confirmed[key] = number
    sleep(.25)
print('candidate',len(old),'matched',len(confirmed),'excluded',sorted(set(old)-set(confirmed))[:12])
if len(confirmed)<200:
    raise ValueError('Insufficient matches')
result = dict(sources=[source,archive],candidates=len(old),draws=sorted(confirmed.items()))
(root/'data'/'archive78.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
