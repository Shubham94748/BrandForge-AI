import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import API from "../services/api";
import PrivateMedia, { downloadMedia } from "../components/PrivateMedia";
import { errorText } from "../features/studioApi";

const field = "w-full mt-1 rounded-lg border border-[#EAE5DE] px-3 py-2 text-sm";
const button = "rounded-lg bg-[#7059AC] px-4 py-2 text-sm font-medium text-white disabled:opacity-50";
const fields = [["name","Brand name",100],["industry","Industry",100],["category","Category",100],["description","Description",2000],["audience","Audience",255],["personality","Brand personality",100],["style","Visual style",100],["tone","Tone",100],["positioning","Positioning",150],["typography","Typography",150],["guidelines","Brand guidelines",4000]];
function KitCard({ brand }) {
  const [form,setForm] = useState(brand);
  const [assets,setAssets] = useState([]);
  const [file,setFile] = useState(null);
  const [kind,setKind] = useState("logo");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  useEffect(() => { API.get(`/api/brands/${brand.id}/assets`).then(r=>setAssets(r.data)).catch(e=>setError(errorText(e))); },[brand.id]);
  async function act(action) {
    setBusy(true);setError("");setMessage("");
    try { await action(); } catch(e) { setError(errorText(e)); } finally {setBusy(false);}
  }
  return <section className="bg-white p-6 rounded-2xl border border-[#EAE5DE] space-y-5">
    <h2 className="font-serif text-2xl">{brand.name}</h2>
    {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}{message && <p role="status" className="text-green-700 text-sm">{message}</p>}
    <form className="space-y-4" onSubmit={e=>{e.preventDefault();act(async()=>{const payload=Object.fromEntries(fields.map(([k])=>[k,form[k]??""]));payload.colors=form.colors; const r=await API.put(`/api/brands/${brand.id}`,payload);setForm(r.data);setMessage("Brand kit saved.");});}}>
      {fields.map(([k,label,max])=><label key={k} className="block text-sm text-gray-600">{label}{max>255?<textarea className={field} maxLength={max} value={form[k]??""} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}/>:<input className={field} required={["name","industry","audience"].includes(k)} maxLength={max} value={form[k]??""} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}/>}</label>)}
      <div className="flex gap-3">{form.colors.map((color,i)=><label key={i} className="flex-1 text-xs"><input type="color" aria-label={`Color ${i+1}`} className="h-14 w-full" value={color} onChange={e=>setForm(f=>({...f,colors:f.colors.map((v,j)=>j===i?e.target.value:v)}))}/>{color}</label>)}</div>
      <button className={button} disabled={busy}>Save brand kit</button>
    </form>
    <div className="border-t pt-4 space-y-3">
      <h3 className="font-semibold">Logos & assets</h3>
      <form className="space-y-2" onSubmit={e=>{e.preventDefault();act(async()=>{if(!file)return;const data=new FormData();data.append("image",file);data.append("kind",kind);const r=await API.post(`/api/brands/${brand.id}/assets`,data,{headers:{"Content-Type":"multipart/form-data"}});setAssets(a=>[r.data,...a]);setMessage("Asset uploaded.");setFile(null);});}}>
        <select aria-label="Asset type" className={field} value={kind} onChange={e=>setKind(e.target.value)}><option value="logo">Logo</option><option value="asset">Image asset</option></select>
        <input aria-label="Choose image" className={field} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setFile(e.target.files[0]||null)}/>
        <button disabled={busy||!file} className={button}>Upload asset</button>
      </form>
      {assets.map(a=><div key={a.id} className="rounded-lg border p-3"><PrivateMedia url={a.url} alt={a.filename} className="max-h-40 w-full object-contain"/><p className="text-xs break-all">{a.kind} · {a.filename}</p><button className="text-sm text-[#7059AC] mr-3" onClick={()=>downloadMedia(a.url,a.filename)}>Download</button><button disabled={busy} className="text-sm text-red-700" onClick={()=>window.confirm("Delete this asset?")&&act(async()=>{await API.delete(`/api/brands/${brand.id}/assets/${a.id}`);setAssets(v=>v.filter(x=>x.id!==a.id));})}>Delete</button></div>)}
    </div>
  </section>;
}
export default function BrandKit() {
  const {brandId}=useParams();const location=useLocation();
  const [brands,setBrands]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
  useEffect(()=>{API.get("/api/brands/").then(r=>setBrands(r.data)).catch(e=>setError(errorText(e))).finally(()=>setLoading(false));},[]);
  const shown=brandId?brands.filter(b=>String(b.id)===brandId):brands;
  return <div className="min-h-screen bg-gray-50 p-4 md:p-8"><div className="max-w-6xl mx-auto"><h1 className="text-3xl font-bold">Brand Kit</h1><p className="text-gray-500 mt-2">Your saved brand identities and color palettes.</p>
    {brandId&&<Link to="/brands" className="text-sm text-[#7059AC]">Back to My Brands</Link>}
    {location.state?.notice&&<p role="alert" className="text-amber-700">{location.state.notice}</p>}
    {error?<p role="alert">{error}</p>:loading?<p className="mt-8">Loading brand kits...</p>:!shown.length?<p className="mt-8 bg-white p-8 rounded-xl">{brandId?"Brand not found.":"No brand kits available. Create a brand first."}</p>:<div className="grid md:grid-cols-2 gap-5 mt-8">{shown.map(b=><KitCard key={b.id} brand={b}/>)}</div>}
  </div></div>;
}
