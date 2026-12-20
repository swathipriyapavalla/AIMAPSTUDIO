
import { supabaseServer } from "@/lib/supabase/server";
import { signedImageUrl } from "@/lib/storage";

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await supabaseServer();

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (!project) {
    return (
      <main className="content">
        <h1>Project not found</h1>
      </main>
    );
  }

  const { data: generations } = await supabase
    .from("generations")
    .select("*")
    .eq("project_id", id)
    .order("created_at", { ascending: false });

  const generationCards = await Promise.all(
    (generations ?? []).map(async (generation) => {
      const imageUrl = generation.output_storage_path
        ? await signedImageUrl(generation.output_storage_path)
        : null;

      return { ...generation, imageUrl };
    })
  );

  return (
    <main className="content">
      <div className="eyebrow">PROJECT</div>
      <h1 className="h1">{project.title}</h1>

      <div className="grid grid-2">
        {generationCards.map((generation) => (
          <div className="card" key={generation.id}>
            <span className="pill">{generation.status}</span>
            <p>{generation.design_style}</p>

            {generation.imageUrl && (
              <img
                className="preview"
                src={generation.imageUrl}
                alt="Generated concept"
              />
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
