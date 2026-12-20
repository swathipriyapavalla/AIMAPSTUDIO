
import { supabaseServer } from "@/lib/supabase/server";
import { signedImageUrl } from "@/lib/storage";

export default async function GenerationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await supabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: g, error } = await supabase
    .from("generations")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !g || !user || g.user_id !== user.id) {
    return (
      <main className="content">
        <h1>Design not found</h1>
      </main>
    );
  }

  let output = "";

  if (g.output_storage_path) {
    output = await signedImageUrl(g.output_storage_path);
  }

  const source = await signedImageUrl(g.source_storage_path);
  const isMock = g.provider === "mock";

  return (
    <main className="content">
      <div className="eyebrow">GENERATION</div>

      <h1 className="h1">Your design result</h1>

      <p className="muted">
        Status: <span className="pill">{g.status}</span>
      </p>

      {g.status === "succeeded" && output ? (
        <div className="grid grid-2">
          <div className="card">
            <h3>Original room</h3>
            <img
              className="preview"
              src={source}
              alt="Original room"
            />
          </div>

          <div className="card">
            {isMock ? (
              <>
                <h3>Mock preview — not AI-generated</h3>
                <p className="muted">
                  This is a copy of your original room photo.
                  No AI redesign was generated. This preview is
                  for testing the application workflow only.
                </p>
              </>
            ) : (
              <h3>AI redesigned concept</h3>
            )}

            <img
              className="preview"
              src={output}
              alt={
                isMock
                  ? "Mock preview: original room photo copied for testing"
                  : "AI redesigned room"
              }
            />

            <a
              className="btn"
              style={{ marginTop: 12 }}
              href={output}
              download
            >
              Download image
            </a>
          </div>
        </div>
      ) : (
        <div className="card">
          <p>
            Your image is being processed or the job requires
            attention. Refresh this page in a moment.
          </p>
          <meta httpEquiv="refresh" content="8" />
        </div>
      )}
    </main>
  );
}
