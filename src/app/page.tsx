import Link from "next/link";
export default function Home() {
 return <main className="content" style={{maxWidth:1120,paddingTop:70}}>
  <div className="eyebrow">WEB GRAFIX · AI DESIGN TECHNOLOGY</div>
  <h1 style={{fontSize:48,maxWidth:760}}>Imagine your room. <span style={{color:"#159b83"}}>Redesign it with AI.</span></h1>
  <p className="muted" style={{fontSize:18,maxWidth:650,lineHeight:1.7}}>Create interior design concepts from your room photographs. Explore styles, compare ideas and present concepts to clients.</p>
  <div style={{display:"flex",gap:12,marginTop:24}}><Link className="btn" href="/signup">Start designing</Link><Link className="btn secondary" href="/pricing">View plans</Link></div>
  <div className="grid grid-3" style={{marginTop:48}}>
   {["Photo-based redesign","Curated interior styles","Projects in one workspace"].map((x,i)=><div className="card" key={x}><div className="eyebrow">0{i+1}</div><h3>{x}</h3><p className="muted">A focused workflow for designers, studios and homeowners.</p></div>)}
  </div>
  <p className="footer">AI outputs are conceptual visualisations and are not construction drawings.</p>
 </main>
}
