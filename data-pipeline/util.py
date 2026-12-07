import requests, time
H={'User-Agent':'FootballLinks/1.0 (contact: see repository) python-requests'}
def get(url,params=None,tries=6):
    for i in range(tries):
        try:
            r=requests.get(url,params=params,headers=H,timeout=60)
            if r.status_code==200:
                try: return r.json()
                except Exception: pass
            time.sleep(2+i*3)
        except Exception as e:
            time.sleep(2+i*3)
    raise RuntimeError('fail '+url+str(params)[:100])
