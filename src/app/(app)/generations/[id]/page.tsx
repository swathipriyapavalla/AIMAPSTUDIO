import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { signedImageUrl } from "@/lib/storage";
export default async function GenerationPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await supabaseServer();const {data:{user}}=await supabase.auth.getUser();
 const {data:g,error}=await supabase.from("generations").select("*").eq("id",id).single();
 if(error||!g||g.user_id!==user!.id)return <main className="content"><h1>Design not found</h1></main>;
 let output="";if(g.output_storage_path)output=await signedImageUrl(g.output_storage_path);
 let source=await signedImageUrl(g.source_storage_path);
 return <main className="content"><div className="eyebrow">GENERATION</div><h1 className="h1">Your design result</h1><p className="muted">Status: <span className="pill">{g.status}</span></p>{g.status==="succeeded"&&output?<div className="grid grid-2"><div className="card"><h3>Original</h3><img className="preview" src={source} alt="Original room"/></div><div className="card"><h3>AI concept</h3><img className="preview" src={output} alt="AI redesigned room"/><a className="btn" style={{marginTop:12}} href={output} download>Download image</a></div></div>:<div className="card"><p>Your image is being processed or the job requires attention. Refresh this page in a moment.</p><meta httpEquiv="refresh" content="8"/></div>}</main>
}
