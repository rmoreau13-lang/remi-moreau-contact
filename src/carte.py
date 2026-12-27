import json,urllib.request,urllib.parse,math,sys
sys.path.insert(0,'/home/claude/acces')
from q import X,Y
def wfs(t,r,f=None,n=5000,props=None,cx=X,cy=Y,geom='geometrie'):
    out=[];s=0
    while True:
        cql=f"BBOX({geom},{cx-r[0]},{cy-r[1]},{cx+r[2]},{cy+r[3]},'EPSG:2154')"+(f" AND {f}" if f else '')
        d=dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES=t,SRSNAME='EPSG:4326',OUTPUTFORMAT='application/json',COUNT=n,STARTINDEX=s,CQL_FILTER=cql)
        if props: d['PROPERTYNAME']=props+','+geom
        L=json.load(urllib.request.urlopen('https://data.geopf.fr/wfs/ows?'+urllib.parse.urlencode(d),timeout=120))['features'];out+=L;s+=n
        if len(L)<n or s>60000: return out
if __name__=='__main__':
    R=(3700,2600,2700,3000)
    a=wfs('BDTOPO_V3:troncon_de_route',R,props='nature,importance,cpx_numero,position_par_rapport_au_sol');json.dump(a,open('data/routes.json','w'));print('routes',len(a))
    b=wfs('BDTOPO_V3:batiment',(1150,1100,1250,1150),props='hauteur,nature');json.dump(b,open('data/bat.json','w'));print('bat',len(b))
    v=wfs('BDTOPO_V3:zone_de_vegetation',(1500,1500,1600,1500),props='nature');json.dump(v,open('data/veg.json','w'));print('veg',len(v))
    f=wfs('BDTOPO_V3:troncon_de_voie_ferree',R,props='nature');json.dump(f,open('data/fer.json','w'));print('fer',len(f),{x['properties']['nature'] for x in f})
    h=wfs('BDTOPO_V3:surface_hydrographique',(6000,5000,4000,5000),props='nature');json.dump(h,open('data/eau.json','w'));print('eau',len(h),{x['properties']['nature'] for x in h})
    ar=wfs('ADMINEXPRESS-COG-CARTO.LATEST:arrondissement_municipal',(20000,20000,20000,20000),geom='geom') if 0 else []
