import pymupdf, json, re, sys
d=pymupdf.open(sys.argv[1])
toc=[(t,p) for l,t,p in d.get_toc() if l==2]
starts=[p for t,p in toc]
out=[]
def chap(pg):
    n=0
    for i,s in enumerate(starts):
        if pg>=s: n=i+1
    return n
for pn in range(16,len(d)):
    pg=pn+1
    for b in d[pn].get_text("dict")["blocks"]:
        for l in b.get("lines",[]):
            txt=''.join(s["text"] for s in l["spans"]).strip()
            if not l["spans"]: continue
            s=max(l["spans"],key=lambda s:len(s["text"].strip()))
            sz=round(s["size"],1)
            if l["bbox"][1]<55: continue
            if sz in (11.0,12.0) and len(txt)>2 and not re.match(r'(CHAPTER|Chapter|Section|SECTION)\b',txt,re.I) and txt not in('■',):
                lvl = 1 if txt.isupper() else (2 if sz==12.0 else 3)
                out.append(dict(ch=chap(pg),pg=pg,lvl=lvl,t=txt))
json.dump(out,open('heads.json','w'))
print(len(out))
