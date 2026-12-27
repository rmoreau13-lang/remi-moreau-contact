import json,sys
sys.path.insert(0,'/home/claude/acces')
from q import X,Y
from shapely.geometry import shape,mapping,Polygon,MultiLineString,LineString,Point
from shapely.ops import transform,linemerge,unary_union
from pyproj import Transformer
import urllib.request,urllib.parse
A=Transformer.from_crs(4326,2154,always_xy=True).transform;B=Transformer.from_crs(2154,4326,always_xy=True).transform
L=lambda g:transform(lambda x,y,z=None:A(x,y),g);W=lambda g:transform(lambda x,y,z=None:B(x,y),g)
O='/home/claude/v4/site/'
def rnd(o,n=6):
    if isinstance(o,float): return round(o,n)
    if isinstance(o,(list,tuple)): return [rnd(x,n) for x in o]
    return o
F=[]
def aj(c,g,prec=6,**p):
    if g.is_empty: return
    m=mapping(W(g));F.append({'type':'Feature','properties':{'c':c,**p},'geometry':{'type':m['type'],'coordinates':rnd(m['coordinates'],prec)}})
par=json.load(open('/home/claude/v3/site/parcelle.json'));P=Polygon([(X+par[i],Y+par[i+1]) for i in range(0,len(par),2)])
# Rues par classe
C={}
for f in json.load(open('data/routes.json')):
    p=f['properties'];g=L(shape(f['geometry']));imp=str(p['importance'])
    if p['nature'] in('Sentier','Escalier','Chemin','Piste cyclable') : continue
    if p['nature']=='Type autoroutier': k='auto'
    elif p['nature']=='Bretelle': k='bret'
    elif imp in('1','2'): k='r2'
    elif imp=='3': k='r3'
    elif imp=='4': k='r4'
    else: k='r5'
    C.setdefault((k,p.get('cpx_numero') if k=='auto' else ''),[]).append(g)
for (k,num),gs in C.items():
    ls=[];[ls.extend(g.geoms if g.geom_type.startswith('Multi') else [g]) for g in gs]
    m=linemerge(MultiLineString(ls)).simplify(1.6 if k!='r5' else 2.2);aj(k,m,5,n=num or '')
# Bâtiments
ra=0;nb=0
for f in json.load(open('data/bat.json')):
    g=L(shape(f['geometry'])).buffer(0);h=f['properties'].get('hauteur') or 4
    r=g.intersection(P).area>.5*g.area
    if g.area<28 and not r: continue
    nb+=1;ra+=r;aj('ra' if r else 'b',g.simplify(.6 if not r else .15),6,h=round(h*2)/2)
print('bat',nb,'raguse',ra)
v=unary_union([L(shape(f['geometry'])).buffer(3) for f in json.load(open('data/veg.json'))]).buffer(-3).simplify(3)
for g in (v.geoms if hasattr(v,'geoms') else [v]):
    if g.area>500: aj('v',Polygon(g.exterior,[i for i in g.interiors if Polygon(i).area>300]),5)
fe={}
for f in json.load(open('data/fer.json')): fe.setdefault('m' if f['properties']['nature']=='Métro' else 'f',[]).append(L(shape(f['geometry'])))
for k,gs in fe.items():
    ls=[];[ls.extend(g.geoms if g.geom_type.startswith('Multi') else [g]) for g in gs];aj(k,linemerge(MultiLineString(ls)).simplify(2),5)
aj('p',P,6)
D=json.load(open('/home/claude/acces/routes.json'));T={}
for n,k in (('metro','metro'),('ecole','ecole7'),('l2','bretA507'),('a7','bretA7')):
    g=LineString([c[:2] for c in D[k]['geometry']['coordinates']]).simplify(.8);aj('t',g,6,n=n);T[n]=rnd(list(W(Point(g.coords[-1])).coords[0]))
json.dump({'type':'FeatureCollection','features':F},open(O+'carte.json','w'),separators=(',',':'),ensure_ascii=False)
T['raguse']=rnd(list(W(P.centroid).coords[0]));print(T)
# Arrondissements
for t in ('ADMINEXPRESS-COG-CARTO.LATEST:arrondissement_municipal','ADMINEXPRESS-COG.LATEST:arrondissement_municipal'):
    try:
        u='https://data.geopf.fr/wfs/ows?'+urllib.parse.urlencode(dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES=t,SRSNAME='EPSG:4326',OUTPUTFORMAT='application/json',COUNT=60,CQL_FILTER="code_insee_de_la_commune_de_rattach='13055'"))
        r=json.load(urllib.request.urlopen(u,timeout=60));print(t,len(r['features']));break
    except urllib.error.HTTPError as e: print(t,e.read()[:300])
