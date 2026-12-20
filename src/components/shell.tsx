import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
export default async function Shell({children}:{children:React.ReactNode}){
 const supabase=await supabaseServer();const {data:{user}}=await supabase.auth.getUser();
 return <div className="shell"><aside className="sidebar"><Link href="/" className="brand">WEB <span>GRAFIX</span></Link><nav className="nav"><Link href="/dashboard">◫ &nbsp; Overview</Link><Link href="/new-design">✦ &nbsp; Create design</Link><Link href="/agents">◈ &nbsp; AI Agent Studio</Link><Link href="/projects">▧ &nbsp; My projects</Link><Link href="/pricing">◇ &nbsp; Plans & billing</Link><Link href="/account">⚙ &nbsp; Account</Link></nav><div className="side-note">Create room concepts faster with AI.<br/>Your workspace, your designs.</div></aside><section className="main"><header className="topbar"><span className="muted">Interior Studio / Workspace</span><span style={{fontSize:13}}>{user?.email || "Guest"}</span></header>{children}</section></div>
}
