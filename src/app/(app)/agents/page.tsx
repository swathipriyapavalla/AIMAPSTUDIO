import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import AgentRunPanel from "@/components/agent-run-panel";
export default async function AgentsPage() {
  const supabase = await supabaseServer();
  const [{ data: runs }, { data: projects }, { data: generations }] = await Promise.all([
    supabase.from("agent_runs").select("id,status,workflow_code,created_at").order("created_at", { ascending: false }).limit(10),
    supabase.from("projects").select("id,title,room_type").order("created_at", { ascending: false }),
    supabase.from("generations").select("id,project_id,room_type,source_storage_path,design_style,created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  const sourceOptions = (generations || []).map(g => ({ id: g.id, projectId: g.project_id, path: g.source_storage_path, label: `${g.room_type.replaceAll("_", " ")} · ${g.design_style} · ${new Date(g.created_at).toLocaleDateString()}` }));
  return <main className="page"><div className="page-heading"><div><p className="eyebrow">MULTI-AGENT STUDIO</p><h1>AI Agent Workspace</h1><p className="muted">Run the interior-design specialist team on an existing project photo.</p></div><Link className="button button-secondary" href="/projects">My projects</Link></div><AgentRunPanel projects={projects || []} sources={sourceOptions}/><section className="panel" style={{marginTop:24}}><h2>Recent agent runs</h2>{runs?.length ? <div className="table-wrap"><table><thead><tr><th>Run</th><th>Workflow</th><th>Status</th><th>Created</th></tr></thead><tbody>{runs.map(r=><tr key={r.id}><td><Link href={`/api/agent-runs/${r.id}`}>{r.id.slice(0,8)}…</Link></td><td>{r.workflow_code}</td><td>{r.status}</td><td>{new Date(r.created_at).toLocaleString()}</td></tr>)}</tbody></table></div> : <p className="muted">No agent runs yet.</p>}</section></main>;
}
