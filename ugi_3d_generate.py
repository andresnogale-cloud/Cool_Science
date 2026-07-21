"""
Ugi four-component reaction — chemically accurate 3D animation.

Uses RDKit to generate real 3D conformers (ETKDG embedding + MMFF94
optimization) for the four components and the Ugi product, then writes
a self-contained three.js HTML animation with those coordinates.

three.js r128 is inlined into the output from the vendored three.min.js
next to this script (falling back to the cdnjs copy if neither the file
nor the network is available), so the HTML works fully offline.

Run in Claude Code:
    pip install rdkit
    python ugi_3d_generate.py
    # then open ugi_reaction_3d_accurate.html in a browser

Output: ugi_reaction_3d_accurate.html
"""

import json
from pathlib import Path
from urllib.request import urlopen
from rdkit import Chem
from rdkit.Chem import AllChem

MOLECULES = {
    # key: (SMILES, label line 1, label line 2)
    "amine":   ("CN",                       "Amine",           "methylamine"),
    "ald":     ("O=Cc1ccccc1",              "Aldehyde",        "benzaldehyde"),
    "acid":    ("CC(=O)O",                  "Carboxylic acid", "acetic acid"),
    "iso":     ("[C-]#[N+]C(C)(C)C",        "Isocyanide",      "tert-butyl isocyanide"),
    "product": ("CC(=O)N(C)C(c1ccccc1)C(=O)NC(C)(C)C", "", ""),
}

BOND_ORDER = {
    Chem.BondType.SINGLE: 1,
    Chem.BondType.DOUBLE: 2,
    Chem.BondType.TRIPLE: 3,
    Chem.BondType.AROMATIC: 1.5,
}


def mol_to_data(smiles: str) -> dict:
    """SMILES -> {atoms:[[el,x,y,z],...], bonds:[[i,j,order],...]} with real 3D coords."""
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        raise ValueError(f"Bad SMILES: {smiles}")
    mol = Chem.AddHs(mol)

    params = AllChem.ETKDGv3()
    params.randomSeed = 7  # reproducible geometry
    if AllChem.EmbedMolecule(mol, params) != 0:
        raise RuntimeError(f"Embedding failed for {smiles}")
    try:
        AllChem.MMFFOptimizeMolecule(mol)
    except Exception:
        AllChem.UFFOptimizeMolecule(mol)  # fallback if MMFF params missing

    conf = mol.GetConformer()
    # center on centroid so molecules rotate around their own middle
    pts = [conf.GetAtomPosition(i) for i in range(mol.GetNumAtoms())]
    cx = sum(p.x for p in pts) / len(pts)
    cy = sum(p.y for p in pts) / len(pts)
    cz = sum(p.z for p in pts) / len(pts)

    atoms = [
        [a.GetSymbol(), round(p.x - cx, 3), round(p.y - cy, 3), round(p.z - cz, 3)]
        for a, p in zip(mol.GetAtoms(), pts)
    ]
    bonds = [
        [b.GetBeginAtomIdx(), b.GetEndAtomIdx(), BOND_ORDER.get(b.GetBondType(), 1)]
        for b in mol.GetBonds()
    ]
    return {"atoms": atoms, "bonds": bonds}


data = {}
labels = {}
for key, (smi, l1, l2) in MOLECULES.items():
    data[key] = mol_to_data(smi)
    if l1:
        labels[key] = [l1, l2]
    print(f"{key}: {len(data[key]['atoms'])} atoms")

HTML = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Ugi Four-Component Reaction — 3D (RDKit geometries)</title>
<style>
  :root{--bg-a:#0e1626;--bg-b:#1a2438;--ink:#e8edf5;--dim:#8fa0b8;--accent:#f2b04a}
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{height:100%;overflow:hidden;
    background:radial-gradient(120% 120% at 50% 30%,var(--bg-b),var(--bg-a));
    font-family:ui-monospace,'SF Mono',Menlo,Consolas,monospace;color:var(--ink)}
  #scene{position:fixed;inset:0;cursor:grab}
  #scene:active{cursor:grabbing}
  header{position:fixed;top:0;left:0;right:0;padding:18px 22px;pointer-events:none;z-index:5}
  h1{font-size:15px;letter-spacing:.14em;text-transform:uppercase;font-weight:600}
  h1 span{color:var(--accent)}
  #phase{margin-top:6px;font-size:12px;color:var(--dim);letter-spacing:.05em;min-height:16px}
  .label{position:fixed;transform:translate(-50%,0);pointer-events:none;z-index:4;
    font-size:11px;letter-spacing:.1em;text-transform:uppercase;
    background:rgba(14,22,38,.72);border:1px solid rgba(242,176,74,.35);
    padding:3px 9px;border-radius:2px;white-space:nowrap}
  .label small{display:block;color:var(--dim);text-transform:none;letter-spacing:0;font-size:10px}
  footer{position:fixed;bottom:0;left:0;right:0;padding:16px 22px;display:flex;
    justify-content:space-between;align-items:center;z-index:5;pointer-events:none}
  #hint{font-size:11px;color:var(--dim);letter-spacing:.05em}
  button{pointer-events:auto;font:inherit;font-size:12px;letter-spacing:.12em;
    text-transform:uppercase;color:var(--accent);background:transparent;
    border:1px solid rgba(242,176,74,.5);padding:8px 16px;border-radius:2px;cursor:pointer}
  button:hover{background:rgba(242,176,74,.12)}
  button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
</style>
</head>
<body>
<div id="scene"></div>
<header>
  <h1>Ugi <span>Four-Component</span> Reaction</h1>
  <div id="phase"></div>
</header>
<div id="labels"></div>
<footer>
  <div id="hint">drag to orbit · scroll to zoom · MMFF94-optimized geometries</div>
  <button id="replay">Replay</button>
</footer>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
const DATA = __DATA__;
const LABELS = __LABELS__;

const container = document.getElementById('scene');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth/innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth, innerHeight);
container.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0xffffff, .55));
const key = new THREE.DirectionalLight(0xffffff, .9); key.position.set(6,10,8); scene.add(key);
const rim = new THREE.DirectionalLight(0x88aaff, .35); rim.position.set(-8,-4,-6); scene.add(rim);

let theta=.35, phi=1.25, radius=20, dragging=false, px=0, py=0;
function updateCam(){
  camera.position.set(radius*Math.sin(phi)*Math.sin(theta),
    radius*Math.cos(phi), radius*Math.sin(phi)*Math.cos(theta));
  camera.lookAt(0,0,0);
}
updateCam();
const down=(x,y)=>{dragging=true;px=x;py=y};
const move=(x,y)=>{if(!dragging)return;
  theta-=(x-px)*.005; phi=Math.min(2.6,Math.max(.4,phi-(y-py)*.005));
  px=x;py=y;updateCam();};
container.addEventListener('mousedown',e=>down(e.clientX,e.clientY));
addEventListener('mousemove',e=>move(e.clientX,e.clientY));
addEventListener('mouseup',()=>dragging=false);
container.addEventListener('touchstart',e=>down(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
container.addEventListener('touchmove',e=>move(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
addEventListener('touchend',()=>dragging=false);
container.addEventListener('wheel',e=>{radius=Math.min(36,Math.max(9,radius+e.deltaY*.02));updateCam();},{passive:true});

const CPK={C:0x3a4250,N:0x3b6fd6,O:0xd6453b,H:0xe9edf2};
const RAD={C:.40,N:.42,O:.42,H:.24};
const sphereGeo=new THREE.SphereGeometry(1,24,18);
function buildMolecule(d){
  const g=new THREE.Group();
  d.atoms.forEach(a=>{
    const m=new THREE.Mesh(sphereGeo, new THREE.MeshPhongMaterial(
      {color:CPK[a[0]]??0xcc77cc, shininess:60, transparent:true}));
    m.scale.setScalar(RAD[a[0]]??.4);
    m.position.set(a[1],a[2],a[3]);
    g.add(m);
  });
  d.bonds.forEach(([i,j,order])=>{
    const A=new THREE.Vector3(...d.atoms[i].slice(1));
    const B=new THREE.Vector3(...d.atoms[j].slice(1));
    const dir=B.clone().sub(A), len=dir.length();
    let perp=new THREE.Vector3(0,0,1).cross(dir);
    if(perp.lengthSq()<1e-4) perp=new THREE.Vector3(0,1,0).cross(dir);
    perp.normalize();
    const n=order===1.5?1:Math.round(order);      // aromatic drawn as single ring bond
    for(let k=0;k<n;k++){
      const off=perp.clone().multiplyScalar((k-(n-1)/2)*.26);
      const cyl=new THREE.Mesh(
        new THREE.CylinderGeometry(n>1?.065:.095,n>1?.065:.095,len,12),
        new THREE.MeshPhongMaterial({color:0x9aa7b8,shininess:40,transparent:true}));
      cyl.position.copy(A).add(B).multiplyScalar(.5).add(off);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());
      g.add(cyl);
    }
  });
  return g;
}
function setOpacity(g,o){g.traverse(m=>{if(m.material)m.material.opacity=o});g.visible=o>.01;}

const HOME={amine:new THREE.Vector3(-7,3.6,0), ald:new THREE.Vector3(7,3.6,0),
            acid:new THREE.Vector3(-7,-3.6,0), iso:new THREE.Vector3(7,-3.6,0)};
const comps={};
for(const k of ['amine','ald','acid','iso']){
  const g=buildMolecule(DATA[k]);
  g.position.copy(HOME[k]); g.scale.setScalar(.9); scene.add(g); comps[k]=g;
}
const product=buildMolecule(DATA.product);
product.scale.setScalar(.001); setOpacity(product,0); scene.add(product);

const labelWrap=document.getElementById('labels'), labelEls={};
for(const [k,[l1,l2]] of Object.entries(LABELS)){
  const el=document.createElement('div'); el.className='label';
  el.innerHTML=l1+'<small>'+l2+'</small>';
  labelWrap.appendChild(el); labelEls[k]=el;
}

const phaseEl=document.getElementById('phase');
const PHASES=[[0,'four components, one pot'],
  [4,'imine condensation → isocyanide addition → Mumm rearrangement'],
  [8,'product: α-acylamino amide (bis-amide)']];
const DUR=15;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let t0=performance.now();
document.getElementById('replay').addEventListener('click',()=>{t0=performance.now();});
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);

function frame(now){
  requestAnimationFrame(frame);
  let t=((now-t0)/1000)%DUR;
  if(reduced) t=9;
  let cap=PHASES[0][1];
  for(const [s,txt] of PHASES) if(t>=s) cap=txt;
  if(phaseEl.textContent!==cap) phaseEl.textContent=cap;

  const c=ease((t-4)/3), fade=1-ease((t-5.2)/1.6);
  for(const [k,g] of Object.entries(comps)){
    g.position.lerpVectors(HOME[k], new THREE.Vector3(0,0,0), c);
    g.scale.setScalar(.9*(1-.55*c));
    setOpacity(g,fade);
    g.rotation.y+=.006; g.rotation.x=.25*Math.sin(now*.0006+k.length);
    const v=g.position.clone().project(camera), el=labelEls[k];
    el.style.left=((v.x*.5+.5)*innerWidth)+'px';
    el.style.top=((-v.y*.5+.5)*innerHeight+52)+'px';
    el.style.opacity=Math.max(0,fade-c*.6);
  }
  const p=ease((t-6.4)/1.6);
  setOpacity(product,p);
  product.scale.setScalar(Math.max(.001,.6+.4*p));
  product.rotation.y=reduced?.5:now*.00045;
  product.rotation.x=.18*Math.sin(now*.0004);
  renderer.render(scene,camera);
}
requestAnimationFrame(frame);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
</script>
</body>
</html>
"""

html = HTML.replace("__DATA__", json.dumps(data)).replace("__LABELS__", json.dumps(labels))

CDN_TAG = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
three_path = Path(__file__).with_name("three.min.js")
if three_path.exists():
    html = html.replace(CDN_TAG, "<script>\n" + three_path.read_text(encoding="utf-8") + "\n</script>")
    print("Inlined three.js from local three.min.js (offline-capable output).")
else:
    try:
        src = urlopen("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js").read().decode("utf-8")
        html = html.replace(CDN_TAG, "<script>\n" + src + "\n</script>")
        print("Inlined three.js downloaded from cdnjs (offline-capable output).")
    except Exception as e:
        print(f"Could not inline three.js ({e}); output keeps the CDN <script> tag.")

out = "ugi_reaction_3d_accurate.html"
with open(out, "w", encoding="utf-8") as f:
    f.write(html)
print(f"Wrote {out} — open it in a browser.")
