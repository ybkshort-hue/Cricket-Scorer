import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import ScoringButtons from "@/components/ScoringButtons";
import Scorecard from "@/components/Scorecard";
import BowlerSelectDialog from "@/components/BowlerSelectDialog";
import BatsmanSelectDialog from "@/components/BatsmanSelectDialog";

interface Match {
  id: string;
  team_a: string;
  team_b: string;
  toss_winner: string;
  decision: string;
  total_overs: number;
  current_innings: number;
  total_runs: number;
  wickets: number;
  overs: number;
  balls_in_current_over: number;
  created_by: string;
  status: string;
  striker: string | null;
  non_striker: string | null;
  current_bowler: string | null;
  extras_wide: number;
  extras_noball: number;
  over_history: any;
  innings_1_runs: number | null;
  innings_1_wickets: number | null;
  innings_1_overs: number | null;
}

interface Player {
  id: string;
  match_id: string;
  team: string;
  player_name: string;
  runs: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  is_out: boolean;
  out_description: string | null;
  overs_bowled: number;
  balls_bowled: number;
  runs_conceded: number;
  wickets_taken: number;
  maidens: number;
}

const MatchLive = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [match, setMatch] = useState<Match | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBowlerSelect, setShowBowlerSelect] = useState(false);
  const [showBatsmanSelect, setShowBatsmanSelect] = useState(false);

  const isOwner = user?.id === match?.created_by;
  const isLive = match?.status === "Live";

  const battingTeam = match
    ? match.current_innings === 1
      ? match.toss_winner === match.team_a
        ? match.decision === "Batting" ? match.team_a : match.team_b
        : match.decision === "Batting" ? match.team_b : match.team_a
      : match.toss_winner === match.team_a
        ? match.decision === "Batting" ? match.team_b : match.team_a
        : match.decision === "Batting" ? match.team_a : match.team_b
    : "";

  const bowlingTeam = match
    ? battingTeam === match.team_a ? match.team_b : match.team_a
    : "";

  const fetchData = useCallback(async () => {
    if (!id) return;
    const [matchRes, playersRes] = await Promise.all([
      supabase.from("matches").select("*").eq("id", id).single(),
      supabase.from("match_players").select("*").eq("match_id", id),
    ]);

    if (matchRes.data) setMatch(matchRes.data as Match);
    if (playersRes.data) setPlayers(playersRes.data as Player[]);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel(`match-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", filter: `id=eq.${id}` }, () => fetchData())
      .on("postgres_changes", { event: "*", schema: "public", table: "match_players", filter: `match_id=eq.${id}` }, () => fetchData())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id, fetchData]);

  const addRuns = async (runs: number, isExtra = false, extraType?: "WD" | "NB") => {
    if (!match || !isOwner) return;

    const updates: any = {
      total_runs: match.total_runs + runs + (isExtra ? 1 : 0),
    };

    if (extraType === "WD") {
      updates.extras_wide = match.extras_wide + 1;
    } else if (extraType === "NB") {
      updates.extras_noball = match.extras_noball + 1;
    }

    // Normal delivery (not wide/noball) counts as a ball
    if (!isExtra) {
      const newBalls = match.balls_in_current_over + 1;
      if (newBalls >= 6) {
        updates.balls_in_current_over = 0;
        updates.overs = Math.floor(match.overs) + 1;
        // Rotate strike at end of over
        updates.striker = match.non_striker;
        updates.non_striker = match.striker;

        // Update over history
        const history = Array.isArray(match.over_history) ? match.over_history : [];
        updates.over_history = [...history, { over: Math.floor(match.overs) + 1, bowler: match.current_bowler }];

        // Check if innings over (all overs bowled)
        if (Math.floor(match.overs) + 1 >= match.total_overs) {
          if (match.current_innings === 1) {
            updates.current_innings = 2;
            updates.innings_1_runs = updates.total_runs;
            updates.innings_1_wickets = match.wickets;
            updates.innings_1_overs = Math.floor(match.overs) + 1;
            updates.total_runs = 0;
            updates.wickets = 0;
            updates.overs = 0;
            updates.balls_in_current_over = 0;
            updates.striker = null;
            updates.non_striker = null;
            updates.current_bowler = null;
            updates.extras_wide = 0;
            updates.extras_noball = 0;
            updates.over_history = [];
          } else {
            updates.status = "Completed";
          }
        }
      } else {
        updates.balls_in_current_over = newBalls;
        updates.overs = Math.floor(match.overs) + newBalls / 10;
      }

      // Update striker stats
      if (match.striker) {
        await supabase
          .from("match_players")
          .update({
            runs: players.find((p) => p.player_name === match.striker)!.runs + runs,
            balls_faced: players.find((p) => p.player_name === match.striker)!.balls_faced + 1,
            fours: players.find((p) => p.player_name === match.striker)!.fours + (runs === 4 ? 1 : 0),
            sixes: players.find((p) => p.player_name === match.striker)!.sixes + (runs === 6 ? 1 : 0),
          })
          .eq("match_id", match.id)
          .eq("player_name", match.striker);
      }

      // Update bowler stats
      if (match.current_bowler) {
        const bowler = players.find((p) => p.player_name === match.current_bowler);
        if (bowler) {
          const newBowlerBalls = bowler.balls_bowled + 1;
          await supabase
            .from("match_players")
            .update({
              runs_conceded: bowler.runs_conceded + runs,
              balls_bowled: newBowlerBalls,
              overs_bowled: Math.floor(newBowlerBalls / 6) + (newBowlerBalls % 6) / 10,
            })
            .eq("id", bowler.id);
        }
      }

      // Rotate strike on odd runs
      if (runs % 2 !== 0) {
        updates.striker = match.non_striker;
        updates.non_striker = match.striker;
      }
    }

    await supabase.from("matches").update(updates).eq("id", match.id);

    // Show bowler selection if over completed
    if (!isExtra && match.balls_in_current_over + 1 >= 6 && Math.floor(match.overs) + 1 < match.total_overs && match.current_innings === (updates.current_innings || match.current_innings)) {
      setShowBowlerSelect(true);
    }

    fetchData();
  };

  const handleWicket = async () => {
    if (!match || !isOwner) return;

    const newWickets = match.wickets + 1;
    const newBalls = match.balls_in_current_over + 1;
    const updates: any = { wickets: newWickets };

    // Mark striker as out
    if (match.striker) {
      await supabase
        .from("match_players")
        .update({
          is_out: true,
          balls_faced: players.find((p) => p.player_name === match.striker)!.balls_faced + 1,
        })
        .eq("match_id", match.id)
        .eq("player_name", match.striker);

      // Update bowler wickets
      if (match.current_bowler) {
        const bowler = players.find((p) => p.player_name === match.current_bowler);
        if (bowler) {
          const newBowlerBalls = bowler.balls_bowled + 1;
          await supabase
            .from("match_players")
            .update({
              wickets_taken: bowler.wickets_taken + 1,
              balls_bowled: newBowlerBalls,
              overs_bowled: Math.floor(newBowlerBalls / 6) + (newBowlerBalls % 6) / 10,
            })
            .eq("id", bowler.id);
        }
      }
    }

    if (newBalls >= 6) {
      updates.balls_in_current_over = 0;
      updates.overs = Math.floor(match.overs) + 1;
      const history = Array.isArray(match.over_history) ? match.over_history : [];
      updates.over_history = [...history, { over: Math.floor(match.overs) + 1, bowler: match.current_bowler }];
    } else {
      updates.balls_in_current_over = newBalls;
      updates.overs = Math.floor(match.overs) + newBalls / 10;
    }

    // Check all out or overs finished
    const battingPlayersCount = players.filter((p) => p.team === battingTeam).length;
    if (newWickets >= battingPlayersCount - 1 || (newBalls >= 6 && Math.floor(match.overs) + 1 >= match.total_overs)) {
      if (match.current_innings === 1) {
        updates.current_innings = 2;
        updates.innings_1_runs = match.total_runs;
        updates.innings_1_wickets = newWickets;
        updates.innings_1_overs = updates.overs || match.overs;
        updates.total_runs = 0;
        updates.wickets = 0;
        updates.overs = 0;
        updates.balls_in_current_over = 0;
        updates.striker = null;
        updates.non_striker = null;
        updates.current_bowler = null;
        updates.extras_wide = 0;
        updates.extras_noball = 0;
        updates.over_history = [];
      } else {
        updates.status = "Completed";
      }
    }

    await supabase.from("matches").update(updates).eq("id", match.id);

    // Need to select new batsman if match still live
    if (!updates.status && match.current_innings === (updates.current_innings || match.current_innings)) {
      setShowBatsmanSelect(true);
      if (newBalls >= 6 && Math.floor(match.overs) + 1 < match.total_overs) {
        setTimeout(() => setShowBowlerSelect(true), 500);
      }
    }

    fetchData();
  };

  const handleEndMatch = async () => {
    if (!match || !isOwner) return;
    if (match.current_innings === 1) {
      await supabase.from("matches").update({
        current_innings: 2,
        innings_1_runs: match.total_runs,
        innings_1_wickets: match.wickets,
        innings_1_overs: match.overs,
        total_runs: 0,
        wickets: 0,
        overs: 0,
        balls_in_current_over: 0,
        striker: null,
        non_striker: null,
        current_bowler: null,
        extras_wide: 0,
        extras_noball: 0,
        over_history: [],
      }).eq("id", match.id);
      toast.info("Innings 1 ended. Set up innings 2.");
    } else {
      await supabase.from("matches").update({ status: "Completed" }).eq("id", match.id);
      toast.success("Match completed!");
    }
    fetchData();
  };

  const selectNewBowler = async (bowlerName: string) => {
    if (!match) return;
    await supabase.from("matches").update({ current_bowler: bowlerName }).eq("id", match.id);
    setShowBowlerSelect(false);
    fetchData();
  };

  const selectNewBatsman = async (batsmanName: string) => {
    if (!match) return;
    await supabase.from("matches").update({ striker: batsmanName }).eq("id", match.id);
    setShowBatsmanSelect(false);
    fetchData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Match not found</p>
      </div>
    );
  }

  const target = match.current_innings === 2 && match.innings_1_runs !== null
    ? match.innings_1_runs + 1
    : null;

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Header */}
      <header className="gradient-primary">
        <div className="container mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-display font-bold text-primary-foreground">
                {match.team_a} vs {match.team_b}
              </h1>
              {isLive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-xs font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-destructive-foreground animate-pulse-live" />
                  LIVE
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Score Summary */}
      <div className="bg-card border-b border-border p-4">
        <div className="container mx-auto text-center">
          {match.current_innings === 2 && match.innings_1_runs !== null && (
            <p className="text-sm text-muted-foreground mb-1">
              1st Innings: {match.innings_1_runs}/{match.innings_1_wickets} ({match.innings_1_overs} ov)
            </p>
          )}
          <div className="text-4xl font-display font-bold text-foreground animate-score-pop">
            {match.total_runs}/{match.wickets}
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Overs: {match.overs}/{match.total_overs}
            {target && ` • Need ${Math.max(0, target - match.total_runs)} from ${Math.max(0, (match.total_overs * 6) - (Math.floor(match.overs) * 6 + match.balls_in_current_over))} balls`}
          </p>
          {match.striker && (
            <div className="flex justify-center gap-6 mt-3 text-sm">
              <span className="text-foreground font-semibold">
                ⚡ {match.striker}*{" "}
                <span className="text-muted-foreground font-normal">
                  ({players.find((p) => p.player_name === match.striker)?.runs || 0})
                </span>
              </span>
              <span className="text-foreground">
                {match.non_striker}{" "}
                <span className="text-muted-foreground">
                  ({players.find((p) => p.player_name === match.non_striker)?.runs || 0})
                </span>
              </span>
            </div>
          )}
          {match.current_bowler && (
            <p className="text-xs text-muted-foreground mt-1">
              🎯 {match.current_bowler} ({players.find(p => p.player_name === match.current_bowler)?.runs_conceded || 0}/{players.find(p => p.player_name === match.current_bowler)?.wickets_taken || 0})
            </p>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 mt-4 space-y-4">
        {/* Scoring buttons - owner only */}
        {isOwner && isLive && match.striker && match.current_bowler && (
          <ScoringButtons
            onRuns={addRuns}
            onWicket={handleWicket}
            onEndMatch={handleEndMatch}
            currentInnings={match.current_innings}
          />
        )}

        {/* Setup needed for innings 2 */}
        {isOwner && isLive && match.current_innings === 2 && (!match.striker || !match.current_bowler) && (
          <div className="bg-card rounded-lg p-4 border border-border text-center space-y-3">
            <p className="text-foreground font-display font-semibold">Set up Innings 2</p>
            {!match.striker && (
              <Button onClick={() => setShowBatsmanSelect(true)} className="gradient-primary text-primary-foreground mr-2">
                Select Batsmen
              </Button>
            )}
            {!match.current_bowler && (
              <Button onClick={() => setShowBowlerSelect(true)} className="gradient-primary text-primary-foreground">
                Select Bowler
              </Button>
            )}
          </div>
        )}

        {/* Scorecard */}
        <Scorecard
          match={match}
          players={players}
          battingTeam={battingTeam}
          bowlingTeam={bowlingTeam}
        />

        {/* Match result */}
        {match.status === "Completed" && match.innings_1_runs !== null && (
          <div className="bg-card rounded-lg p-6 border border-border text-center">
            <h3 className="font-display font-bold text-lg text-foreground mb-2">Match Result</h3>
            {match.total_runs > match.innings_1_runs ? (
              <p className="text-primary font-semibold">
                {battingTeam === match.team_a ? match.team_a : match.team_b} won by {10 - match.wickets} wickets
              </p>
            ) : match.total_runs < match.innings_1_runs ? (
              <p className="text-primary font-semibold">
                {battingTeam === match.team_a ? match.team_b : match.team_a} won by {match.innings_1_runs - match.total_runs} runs
              </p>
            ) : (
              <p className="text-accent font-semibold">Match Tied!</p>
            )}
          </div>
        )}
      </div>

      {/* Dialogs */}
      {showBowlerSelect && (
        <BowlerSelectDialog
          players={players.filter((p) => p.team === (match.current_innings === 1 ? bowlingTeam : battingTeam === match.team_a ? match.team_b : match.team_a))}
          currentBowler={match.current_bowler || ""}
          onSelect={selectNewBowler}
          onClose={() => setShowBowlerSelect(false)}
        />
      )}

      {showBatsmanSelect && (
        <BatsmanSelectDialog
          players={players.filter((p) => p.team === (match.current_innings === 1 ? battingTeam : bowlingTeam === match.team_a ? match.team_b : match.team_a) && !p.is_out && p.player_name !== match.non_striker)}
          onSelect={selectNewBatsman}
          onClose={() => setShowBatsmanSelect(false)}
        />
      )}
    </div>
  );
};

export default MatchLive;
