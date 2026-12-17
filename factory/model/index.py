"""Extract the illustrated catalogue by printed page, preserving variants under the same position."""
import subprocess,sys,json,re,xml.etree.ElementTree as et
from pathlib import Path
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from io import BytesIO
pages=[2,4,6,9,11,13,16,18,20,22,24,26,28,32,36,39,42,46,49,51,53,55,58,62,66,68,71,74,76,79,82,84,87,90,92,95,97,100,102,105,108,111,115,117,120,122,124,127,131,133,135,137,139,142]
titles='''1 Впуск без кабины
2 Воздушный фильтр с кабиной
3 Радиаторы и патрубки
4 Управление подачей топлива
5-1 Сцепление
5-2 Привод сцепления
6 Выпуск и глушитель
7 Передний ведущий мост
8 Переднее колесо 11,2 / 12,4–24
9 Колесо 13,6–24 · опция
10 Заднее колесо и грузы
11 Регулируемый брус · опция
12-1 Картер КПП
12-2 Шестерни КПП
12-3 Механизм переключения
12-4 Ходоуменьшитель
13-1 Корпус заднего моста
13-2 Главная передача
14-1 Левая конечная передача
14-2 Правая конечная передача
15-1 Руль и колонка
15-2 Гидрообъёмное рулевое управление
16 Вал отбора мощности
17 Раздаточная коробка
18-1 Тормозные диски
18-2 Управление тормозами
18-3 Гидропривод тормозов
19 Сиденье
20-1 Передний настил и ступени
20-2 Задний настил
20-3 Задние крылья
21-1 Каркас кабины и зеркала
21-2 Настил и облицовка кабины
21-3 Крылья кабины
21-4 Вентиляция и потолок
21-5 Крыша
21-6 Двери и замки
21-7 Петли и уплотнители
21-8 Стёкла кабины
22 Дуга безопасности · опция
23 Капот и крепления
24 Электрика и приборы
25 Инструментальный ящик
26 Топливный бак
27 Тяговая вилка
28 Гидроподъёмник
29 Трёхточечная навеска
30-1 Гидросистема и распределитель
30-2 Гидравлические магистрали
31 Электрика кабины
32 Передний балласт
33 Отопитель кабины
34 Пневмотормоза прицепа
35 Кондиционер'''.splitlines()
assert len(pages)==len(titles)
pdf=sys.argv[1]
root=Path('public/book')
root.mkdir(parents=True,exist_ok=True)
def diagram(i):
 if (root/f'{i}.webp').exists():return
 im=Image.open(BytesIO(subprocess.check_output(['pdftoppm','-scale-to','1960','-f',str(i+4),'-l',str(i+4),'-singlefile','-png',pdf])))
 im.save(root/f'{i}.webp',quality=90,method=5)
if '--render' in sys.argv:
 with ThreadPoolExecutor(6) as ex: list(ex.map(diagram,[1]+pages))
ps=et.fromstring(subprocess.check_output(['pdftotext','-bbox',pdf,'-'])).findall('.//{*}page')[4:]
book=[]
for j,(page,title) in enumerate(zip(pages,titles)):
 rows=[]
 for k in range(page+1,(pages+[145])[j+1]):
  words=[(float(w.get('xMin')),float(w.get('yMin')),w.text or '') for w in ps[k-1]]
  heads={t:(x,y) for x,y,t in words if t in ['No.','Name','Quantity','Part','名称及规格','Comments'] and y<161}
  if k==15: heads.update({'No.':(61,98),'Part':(150,98),'Name':(456,98),'Quantity':(652,98),'Comments':(711,98)})
  if len(heads)!=6: print('heads',k,heads);continue
  x0,y0=heads['No.']
  numbers=sorted([(y,int(t)) for x,y,t in words if abs(x-x0)<13 and re.fullmatch('[0-9]+',t) and y>y0+7])
  if not numbers:print('bad',k);continue
  p1=heads['Part'][0]; h2=heads['名称及规格'][0];h3=heads['Name'][0]+32;q=heads['Quantity'][0];com=heads['Comments'][0]
  data=[w for w in words if w[1]>y0+8 and w[1]<numbers[-1][0]+13 and w[0]>x0+15]
  def sep(a,b,adjust=0):
   ctr=(a+b)/2+adjust
   return min([x for x,y,t in data if ctr-21<x<ctr+40] or [ctr])-1
  x2=sep(p1+25,h2+30);x3=sep(h2+30,h3); x4=q-3
  x3={50:411,52:402,88:366,89:366}.get(k,x3)
  # Some cells span as many as four distinct part codes. Split on their baselines.
  variants={(10,15):2,(29,10):2,(47,10):2,(48,32):2,(59,10):3,(60,28):3,(60,43):2,(61,53):2,(61,56):3,(64,33):2,(65,48):2,(80,12):4,(112,3):2,(113,25):2,(114,53):2,(114,57):2,(114,59):2,(114,62):2,(116,5):2,(129,29):3,(130,58):2,(140,6):2}
  scale=min([b[0]-a[0] for a,b in zip(numbers,numbers[1:])]+[18])
  numbers=[(y+scale*(j-(cnt-1)*.5),num) for y,num in numbers for cnt in [variants.get((k,num),1)] for j in range(cnt)]
  for m,(y,num) in enumerate(numbers):
   lo=(numbers[m-1][0]+y)*.5 if m else y0+8
   hi=(numbers[m+1][0]+y)*.5 if m<len(numbers)-1 else y+13
   items=sorted([(x,y1,t) for x,y1,t in data if lo<=y1<hi],key=lambda v:(round(v[1]),v[0]))
   def cell(l,r):return ' '.join(t for x,_,t in items if l<=x<r)
   code=cell(0,x2);name=cell(x3,x4);qty=cell(x4,com-8); note=cell(com-8,900)
   if k==12 and num==8: name='Bearing 65TNK20'
   if k==119 and num in (27,34):code='900A.50.0'+('10-1' if num==27 else '11-1')
   if code=='800.39.115/116/117':name='Shims'
   code=code.split('自钻')[0]
   if code.startswith(('GB/','JB/')):code=code.replace(' ','')
   if qty:
    items=qty.split()
    qty=items[0]; note=' '.join(items[1:]+[note]).strip()
   if not code or not name or re.search('[\u4e00-\u9fff]',code+name) or ' ' in code or not qty :print('row',k,num,code,'|',name,'|',qty)
   rows.append([num,code,name,qty,k,note])
 assert sorted(set(r[0] for r in rows))==list(range(1,rows[-1][0]+1))
 book.append(dict(page=page,title=title,rows=rows))
print(len(book),sum(len(g['rows']) for g in book))
(root/'index.json').write_text(json.dumps(book,ensure_ascii=False,separators=(',',':')))
