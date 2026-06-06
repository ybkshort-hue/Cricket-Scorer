import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, LogOut } from "lucide-react";
import MatchCard from "@/components/MatchCard";

interface Match {
  id: string;
  team_a: string;
  team_b: string;
  total_runs: number;
  wickets: number;
  overs: number;
  total_overs: number;
  status: string;
  current_innings: number;
  innings_1_runs: number | null;
  innings_1_wickets: number | null;
  innings_1_overs: number | null;
  created_by: string;
  created_at: string;
}

const Home = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<Match[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMatches();

    const channel = supabase
      .channel("matches-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        () => fetchMatches()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchMatches = async () => {
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setMatches(data as Match[]);
    }
    setLoading(false);
  };

  const filtered = matches.filter(
    (m) =>
      m.team_a.toLowerCase().includes(search.toLowerCase()) ||
      m.team_b.toLowerCase().includes(search.toLowerCase())
  );

  const liveMatches = filtered.filter((m) => m.status === "Live");
  const completedMatches = filtered.filter((m) => m.status === "Completed");

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-primary sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏏</span>
            <h1 className="text-xl font-display font-bold text-primary-foreground">
              CricLive
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-primary-foreground/80 hidden sm:block">
              {user?.email}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              className="text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10"
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 pb-24">
        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search by team name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-12 text-base"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Live Matches */}
            {liveMatches.length > 0 && (
              <section className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2 h-2 rounded-full bg-cricket-red animate-pulse-live" />
                  <h2 className="text-lg font-display font-semibold text-foreground">
                    Live Matches
                  </h2>
                  <span className="text-sm text-muted-foreground">
                    ({liveMatches.length})
                  </span>
                </div>
                <div className="grid gap-3">
                  {liveMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      onClick={() => navigate(`/match/${match.id}`)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Completed */}
            {completedMatches.length > 0 && (
              <section>
                <h2 className="text-lg font-display font-semibold text-foreground mb-4">
                  Completed Matches
                </h2>
                <div className="grid gap-3">
                  {completedMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      onClick={() => navigate(`/match/${match.id}`)}
                    />
                  ))}
                </div>
              </section>
            )}

            {filtered.length === 0 && (
              <div className="text-center py-20">
                <span className="text-5xl mb-4 block">🏏</span>
                <p className="text-muted-foreground text-lg">
                  {search ? "No matches found" : "No matches yet"}
                </p>
                <p className="text-muted-foreground text-sm mt-1">
                  Tap + to create your first match
                </p>
              </div>
            )}
          </>
        )}
      </main>

      {/* FAB */}
      <button
        onClick={() => navigate("/create")}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full gradient-primary shadow-elevated flex items-center justify-center text-primary-foreground hover:shadow-glow transition-all active:scale-95 z-50"
      >
        <Plus className="w-7 h-7" />
      </button>
    </div>
  );
};

export default Home;
