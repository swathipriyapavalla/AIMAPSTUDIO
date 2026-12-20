"use client";
import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";
const supabase = supabaseBrowser();
export default function Login() {
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");const {error}=await supabase.auth.signInWithPassword({email,password});setBusy(false);if(error){setMessage(error.message);return;}location.href="/dashboard";}
 return <main className="auth"><div className="auth-card"><div className="brand" style={{color:"#14263d"}}>WEB <span>GRAFIX</span></div><h1>Welcome back</h1><p className="muted">Sign in to your AI Interior Studio.</p><form onSubmit={submit}><div className="field"><label>Email</label><input className="input" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div><div className="field"><label>Password</label><input className="input" type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="btn" disabled={busy} style={{width:"100%"}}>{busy?"Signing in…":"Sign in"}</button></form>{message&&<p className="notice error">{message}</p>}<p className="muted">New here? <Link href="/signup">Create an account</Link></p></div></main>
}
