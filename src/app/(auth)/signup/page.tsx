"use client";
import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";
const supabase=supabaseBrowser();
export default function Signup(){const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [msg,setMsg]=useState("");const [busy,setBusy]=useState(false);
async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);const {error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:`${location.origin}/auth/callback`}});setBusy(false);setMsg(error?error.message:"Check your email to verify your account.");}
return <main className="auth"><div className="auth-card"><div className="brand" style={{color:"#14263d"}}>WEB <span>GRAFIX</span></div><h1>Create your studio</h1><p className="muted">Start with trial design credits.</p><form onSubmit={submit}><div className="field"><label>Email</label><input className="input" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div><div className="field"><label>Password (minimum 8 characters)</label><input className="input" type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="btn" style={{width:"100%"}} disabled={busy}>{busy?"Creating…":"Create account"}</button></form>{msg&&<p className="notice">{msg}</p>}<p className="muted">Already registered? <Link href="/login">Sign in</Link></p></div></main>}
