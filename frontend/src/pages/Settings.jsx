import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import LogoutButton from "../components/LogoutButton";
import API from "../services/api";
import { errorText } from "../features/studioApi";

const field="block w-full border border-[#EAE5DE] rounded-lg p-3 text-sm mt-1";
const button="bg-[#7059AC] rounded-lg px-4 py-2 text-white text-sm disabled:opacity-50";
export default function Settings() {
  const { refreshUser }=useAuth();
  const [form,setForm]=useState(null),[password,setPassword]=useState({current_password:"",new_password:""}),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  useEffect(()=>{API.get("/api/settings").then(r=>setForm(r.data)).catch(e=>setError(errorText(e)));},[]);
  async function act(fn){setBusy(true);setError("");setMessage("");try{await fn();}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  return <div className="min-h-screen bg-gray-50 p-4 md:p-8"><div className="max-w-3xl mx-auto bg-white p-8 rounded-2xl border space-y-6">
    <h1 className="text-3xl font-bold">Settings</h1>
    {error&&<p role="alert" className="text-red-700">{error}</p>}{message&&<p role="status" className="text-green-700">{message}</p>}
    {form?<><form className="space-y-4" onSubmit={e=>{e.preventDefault();act(async()=>{await API.put("/api/settings",{name:form.name,email:form.email,notify_generation:form.notify_generation,notify_product:form.notify_product});await refreshUser();setMessage("Settings saved.");});}}>
    <h2 className="text-xl font-semibold">Account Information</h2>
    <label className="block text-sm">Name<input required maxLength={100} className={field} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></label>
    <label className="block text-sm">Email<input required type="email" className={field} value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))}/></label>
    <h2 className="text-xl font-semibold">Notification preferences</h2>
    {[["notify_generation","Generation updates"],["notify_product","Product updates"]].map(([k,label])=><label key={k} className="block text-sm"><input type="checkbox" className="mr-2 accent-violet-700" checked={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.checked}))}/>{label}</label>)}
    <p className="text-xs text-gray-500">Preferences are saved; external notification delivery is not enabled.</p><button className={button} disabled={busy}>Save settings</button></form>
    <form className="space-y-3 border-t pt-5" onSubmit={e=>{e.preventDefault();act(async()=>{await API.put("/api/settings/password",password);setPassword({current_password:"",new_password:""});setMessage("Password updated.");});}}>
    <h2 className="text-xl font-semibold">Change password</h2>
    {Object.entries(password).map(([k,v])=><label key={k} className="block text-sm">{k==="current_password"?"Current password":"New password"}<input required type="password" autoComplete={k==="current_password"?"current-password":"new-password"} minLength={k==="new_password"?8:1} className={field} value={v} onChange={e=>setPassword(p=>({...p,[k]:e.target.value}))}/></label>)}
    <button className={button} disabled={busy}>Update password</button></form>
    <div className="border-t pt-5 space-y-2"><h2 className="text-xl font-semibold">AI providers</h2><p>Cloudflare Workers AI: {form.cloudflare_configured?"Configured":"Not configured"}</p><p>Magic Hour: {form.magic_hour_configured?"Configured":"Not configured"}</p><p className="text-xs text-gray-500">Set provider keys in backend/.env and restart the server. Configured means credentials are present, not verified.</p></div></>:!error&&<p>Loading settings…</p>}
    <LogoutButton/>
  </div></div>;
}
