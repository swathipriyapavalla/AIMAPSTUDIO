"use client";
import { useMemo, useState } from "react";
type Project = { id:string; title:string; room_type:string };
type Source = { id:string; projectId:string|null; path:string; label:string };
export default function AgentRunPanel({projects,sources}:{projects:Project[];sources:Source[]}){
 const [projectId,setProjectId]=useState(projects[0]?.id||"");
 const projectSources=useMemo(()=>sources.filter(s=>s.projectId===projectId),[sources,projectId]);
 const [sourceId,setSourceId]=useState(projectSources[0]?.id||"");
 const source=projectSources.find(s=>s.id===sourceId);
 const [roomType,setRoomType]=useState(projects[0]?.room_type||"living_room"); const [style,setStyle]=useState("Modern contemporary"); const [brief,setBrief]=useState("Create a modern, comfortable interior. Preserve the existing room layout, doors, windows and camera viewpoint."); const [busy,setBusy]=useState(false); const [result, setResult] = useState<AgentRunResponse | null>(null); const [error,setError]=useState("");
 function changeProject(id:string){setProjectId(id);const p=projects.find(x=>x.id===id);if(p)setRoomType(p.room_type);const first=sources.find(x=>x.projectId===id);setSourceId(first?.id||"");setResult(null);}
 async function submit(e:React.FormEvent){e.preventDefault();if(!source) return;setBusy(true);setError("");setResult(null);try{const res=await fetch("/api/agent-runs",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({projectId,sourcePath:source.path,roomType,style,brief})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Agent workflow failed");setResult(data);}catch(err){setError(err instanceof Error?err.message:"Unexpected error");}finally{setBusy(false);}}
 return <section className="panel"><div className="panel-heading"><div><h2>Run Interior Design Team</h2><p className="muted">The Room Analyst inspects the photo; four specialists prepare and review a design plan.</p></div><span className="pill">5 agents</span></div>{!projects.length?<p className="muted">Create a project and upload a room photo first. <a href="/new-design">Create a design</a>.</p>:<form onSubmit={submit} className="form-grid"><label>Project<select required value={projectId} onChange={e=>changeProject(e.target.value)}>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>Source photo<select required value={sourceId} onChange={e=>setSourceId(e.target.value)}><option value="">Select uploaded project photo</option>{projectSources.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><label>Room type<select value={roomType} onChange={e=>setRoomType(e.target.value)}>{["living_room","bedroom","kitchen","bathroom","dining_room","other"].map(x=><option key={x} value={x}>{x.replaceAll("_"," ")}</option>)}</select></label><label>Design style<input value={style} onChange={e=>setStyle(e.target.value)} /></label><label className="full">Customer brief<textarea rows={4} value={brief} onChange={e=>setBrief(e.target.value)} /></label><div className="full"><button className="button" disabled={busy||!source}>{busy?"Running agents…":"Run agent workflow"}</button></div></form>}{error&&<p className="error-text">{error}</p>}{result?.output&&<div className="agent-result"><h3>Room analysis</h3><p>{result.output.roomAnalysis.layoutNotes}</p><h3>Design plan</h3><p>{result.output.designPlan.designBrief}</p><h3>Image generation prompt</h3><pre>{result.output.prompt.positivePrompt}</pre><h3>Quality review</h3><p>Score: {result.output.qualityReview.score}/100 · {result.output.qualityReview.readyForGeneration?"Ready for image generation":"Review required"}</p><h3>Advisor recommendations</h3><ul>{result.output.advice.recommendations.map((x, i) =><li key={i}><strong>{x.category}:</strong> {x.suggestion} — {x.rationale}</li>)}</ul></div>}</section>
}
type AgentRunResponse = {
  id: string;
  status: string;
  output?: {
    roomAnalysis: {
      layoutNotes: string;
    };
    designPlan: {
      designBrief: string;
    };
    prompt: {
      positivePrompt: string;
    };
    qualityReview: {
      score: number;
      readyForGeneration: boolean;
    };
    advice: {
      recommendations: {
        category: string;
        suggestion: string;
        rationale: string;
      }[];
    };
  };
};
