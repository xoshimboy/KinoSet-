import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listMovies } from "@/lib/movies.functions";
import { MovieCard } from "@/components/MovieCard";

const q = queryOptions({ queryKey: ["movies", "all"], queryFn: () => listMovies() });

export const Route = createFileRoute("/kinolar")({
  head: () => ({
    meta: [
      { title: "Barcha kinolar — KinoSet" },
      { name: "description", content: "KinoSet'dagi barcha kinolar ro'yxati." },
      { property: "og:title", content: "Barcha kinolar — KinoSet" },
      { property: "og:description", content: "KinoSet'dagi barcha kinolar." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: KinolarPage,
});

function KinolarPage() {
  const { data: movies } = useSuspenseQuery(q);
  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-3xl tracking-wide text-foreground">Barcha kinolar</h1>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {movies.length} ta kino
        </span>
      </div>
      <div className="mb-5 mt-3 h-px bg-border" />
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {movies.map((m) => (
          <MovieCard key={m.id} movie={m} />
        ))}
      </div>
      {movies.length === 0 && (
        <p className="py-20 text-center text-muted-foreground">Hozircha kinolar yo'q</p>
      )}
    </div>
  );
}
