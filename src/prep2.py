import json,urllib.request,urllib.parse
from shapely.geometry import shape,mapping
from PIL import Image
O='/home/claude/v4/site/';K='/home/claude/story2/k/'
u='https://data.geopf.fr/wfs/ows?'+urllib.parse.urlencode(dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES='ADMINEXPRESS-COG-CARTO.LATEST:arrondissement_municipal',SRSNAME='EPSG:4326',OUTPUTFORMAT='application/json',COUNT=60,CQL_FILTER="code_insee_de_la_commune_de_rattach='13055'"))
r=json.load(urllib.request.urlopen(u,timeout=60))['features'];print(r[0]['properties'])
F=[]
for f in r:
    c=[v for k,v in f['properties'].items() if str(v).startswith('132') and len(str(v))==5][0];g=shape(f['geometry']).simplify(.00025)
    m=mapping(g);R=lambda o:round(o,5) if isinstance(o,float) else [R(x) for x in o]
    q=g.representative_point();F.append({'type':'Feature','id':int(c)-13200,'properties':{'n':int(c)-13200,'x':round(q.x,5),'y':round(q.y,5)},'geometry':{'type':m['type'],'coordinates':R(m['coordinates'])}})
json.dump({'type':'FeatureCollection','features':F},open(O+'arrondissements.json','w'),separators=(',',':'));print(sorted(f['id'] for f in F))
d=Image.open(K+'04_vue_drone.jpg').convert('RGB');d.save(O+'fond-cour-l.webp',quality=82,method=6);d.crop((430,0,1420,1080)).save(O+'fond-cour-p.webp',quality=82,method=6)
for n,f,x in (('bureaux','03_bureau',560),('sejour','07_sejour',300),('etage','06_etage',250),('terrasse','05_terrasse',420),('cuisine','08_cuisine',500)):
    im=Image.open(K+f+'.jpg').convert('RGB');im.save(O+f'fond-{n}-l.webp',quality=76,method=6);im.crop((x,0,x+990,1080)).save(O+f'fond-{n}-p.webp',quality=76,method=6)
for n,f,b in (('cour','04_vue_drone',(520,60,1420,960)),('bureaux','03_bureau',(640,130,1540,1030)),('etage','06_etage',(300,100,1200,1000)),('sejour','07_sejour',(300,60,1200,960)),('terrasse','05_terrasse',(300,120,1200,1020))):
    Image.open(K+f+'.jpg').convert('RGB').crop(b).resize((176,176),Image.LANCZOS).save(O+f'vignette-{n}.webp',quality=78,method=6)
# noms de rues proches
import sys;sys.path.insert(0,'build')
from carte import wfs
N={}
for f in wfs('BDTOPO_V3:troncon_de_route',(900,900,1100,1000),props='nom_voie_ban_gauche,importance,nature'):
    p=f['properties'];n=p.get('nom_voie_ban_gauche')
    if n and str(p['importance']) in '2345': N.setdefault((n,min('5',str(p['importance']))),[]).append(shape(f['geometry']))
from shapely.ops import linemerge
from shapely.geometry import MultiLineString
G=[]
P=(('BD ','Boulevard '),('AV ','Avenue '),('R ','Rue '),('CHE ','Chemin '),('TRA ','Traverse '),('PL ','Place '),('RTE ','Route '),('IMP ','Impasse '))
for (n,i),gs in N.items():
    m=linemerge(MultiLineString(gs)) if len(gs)>1 else gs[0]
    L=max(m.geoms,key=lambda g:g.length) if m.geom_type.startswith('Multi') else m
    if L.length<.0011: continue
    t=n[0].upper()+n[1:]
    G.append({'type':'Feature','properties':{'t':t,'i':int(i)},'geometry':{'type':'LineString','coordinates':[[round(x,6),round(y,6)] for x,y in [c[:2] for c in L.simplify(.00001).coords]]}})
json.dump({'type':'FeatureCollection','features':G},open('data/rues.json','w'),ensure_ascii=False);print(len(G),[g['properties']['t'] for g in G][:60])
