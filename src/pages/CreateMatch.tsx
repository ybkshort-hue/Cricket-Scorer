import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ArrowRight, Plus, X } from "lucide-react";
import { toast } from "sonner";

type Step = "teams" | "toss" | "decision" | "players";

const CreateMatch = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("teams");
  const [loading, setLoading] = useState(false);

  // Step 1
  const [teamA, setTeamA] = useState("");
  const [teamB, setTeamB] = useState("");
  const [totalOvers, setTotalOvers] = useState("");

  // Step 2
  const [tossWinner, setTossWinner] = useState("");

  // Step 3
  const [decision, setDecision] = useState("");

  // Step 4 - Players
  const [teamAPlayers, setTeamAPlayers] = useState<string[]>(["", ""]);
  const [teamBPlayers, setTeamBPlayers] = useState<string[]>(["", ""]);

  // Derived
  const battingTeam = tossWinner === teamA
    ? (decision === "Batting" ? teamA : teamB)
    : (decision === "Batting" ? teamB : teamA);
  const bowlingTeam = battingTeam === teamA ? teamB : teamA;
  const battingPlayers = battingTeam === teamA ? teamAPlayers : teamBPlayers;
  const bowlingPlayers = bowlingTeam === teamA ? teamAPlayers : teamBPlayers;
  const setBattingPlayers = battingTeam === teamA ? setTeamAPlayers : setTeamBPlayers;
  const setBowlingPlayers = bowlingTeam === teamA ? setTeamAPlayers : setTeamBPlayers;

  // Opening selections
  const [striker, setStriker] = useState("");
  const [nonStriker, setNonStriker] = useState("");
  const [openingBowler, setOpeningBowler] = useState("");

  const addPlayer = (team: "A" | "B") => {
    if (team === "A") setTeamAPlayers([...teamAPlayers, ""]);
    else setTeamBPlayers([...teamBPlayers, ""]);
  };

  const updatePlayer = (team: "A" | "B", index: number, value: string) => {
    if (team === "A") {
      const updated = [...teamAPlayers];
      updated[index] = value;
      setTeamAPlayers(updated);
    } else {
      const updated = [...teamBPlayers];
      updated[index] = value;
      setTeamBPlayers(updated);
    }
  };

  const removePlayer = (team: "A" | "B", index: number) => {
    if (team === "A") setTeamAPlayers(teamAPlayers.filter((_, i) => i !== index));
    else setTeamBPlayers(teamBPlayers.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const validTeamAPlayers = teamAPlayers.filter((p) => p.trim());
      const validTeamBPlayers = teamBPlayers.filter((p) => p.trim());

      if (validTeamAPlayers.length < 2 || validTeamBPlayers.length < 2) {
        toast.error("Each team needs at least 2 players");
        setLoading(false);
        return;
      }

      if (!striker || !nonStriker || !openingBowler) {
        toast.error("Please select opening batsmen and bowler");
        setLoading(false);
        return;
      }

      // Create match
      const { data: match, error: matchError } = await supabase
        .from("matches")
        .insert({
          team_a: teamA,
          team_b: teamB,
          total_overs: parseInt(totalOvers),
          toss_winner: tossWinner,
          decision,
          created_by: user.id,
          striker,
          non_striker: nonStriker,
          current_bowler: openingBowler,
        })
        .select()
        .single();

      if (matchError) throw matchError;

      // Insert players
      const playerInserts = [
        ...validTeamAPlayers.map((name) => ({
          match_id: match.id,
          team: teamA,
          player_name: name,
        })),
        ...validTeamBPlayers.map((name) => ({
          match_id: match.id,
          team: teamB,
          player_name: name,
        })),
      ];

      const { error: playersError } = await supabase
        .from("match_players")
        .insert(playerInserts);

      if (playersError) throw playersError;

      toast.success("Match created! Let's play 🏏");
      navigate(`/match/${match.id}`);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-primary">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-lg font-display font-bold text-primary-foreground">
            New Match
          </h1>
        </div>
      </header>

      {/* Progress */}
      <div className="container mx-auto px-4 py-4">
        <div className="flex gap-1">
          {["teams", "toss", "decision", "players"].map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                ["teams", "toss", "decision", "players"].indexOf(step) >= i
                  ? "bg-primary"
                  : "bg-border"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="container mx-auto px-4 pb-8">
        {/* Step 1: Teams */}
        {step === "teams" && (
          <div className="animate-slide-up space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-foreground mb-1">
                Match Details
              </h2>
              <p className="text-muted-foreground">Enter team names and overs</p>
            </div>
            <div className="space-y-4">
              <Input
                placeholder="Team A name"
                value={teamA}
                onChange={(e) => setTeamA(e.target.value)}
                className="h-12 text-base"
              />
              <Input
                placeholder="Team B name"
                value={teamB}
                onChange={(e) => setTeamB(e.target.value)}
                className="h-12 text-base"
              />
              <Input
                type="number"
                placeholder="Total Overs"
                value={totalOvers}
                onChange={(e) => setTotalOvers(e.target.value)}
                className="h-12 text-base"
                min={1}
                max={50}
              />
            </div>
            <Button
              onClick={() => setStep("toss")}
              disabled={!teamA.trim() || !teamB.trim() || !totalOvers}
              className="w-full h-12 gradient-primary text-primary-foreground font-semibold"
            >
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 2: Toss */}
        {step === "toss" && (
          <div className="animate-slide-up space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-foreground mb-1">
                Toss
              </h2>
              <p className="text-muted-foreground">Who won the toss?</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[teamA, teamB].map((team) => (
                <button
                  key={team}
                  onClick={() => setTossWinner(team)}
                  className={`p-6 rounded-lg border-2 text-center font-display font-semibold text-lg transition-all ${
                    tossWinner === team
                      ? "border-primary bg-secondary text-secondary-foreground shadow-glow"
                      : "border-border bg-card text-card-foreground hover:border-primary/50"
                  }`}
                >
                  {team}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep("teams")} className="flex-1 h-12">
                Back
              </Button>
              <Button
                onClick={() => setStep("decision")}
                disabled={!tossWinner}
                className="flex-1 h-12 gradient-primary text-primary-foreground font-semibold"
              >
                Next <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Decision */}
        {step === "decision" && (
          <div className="animate-slide-up space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-foreground mb-1">
                Decision
              </h2>
              <p className="text-muted-foreground">
                {tossWinner} chose to...
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {["Batting", "Bowling"].map((choice) => (
                <button
                  key={choice}
                  onClick={() => setDecision(choice)}
                  className={`p-6 rounded-lg border-2 text-center font-display font-semibold text-lg transition-all ${
                    decision === choice
                      ? "border-primary bg-secondary text-secondary-foreground shadow-glow"
                      : "border-border bg-card text-card-foreground hover:border-primary/50"
                  }`}
                >
                  {choice === "Batting" ? "🏏" : "⚾"} {choice}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep("toss")} className="flex-1 h-12">
                Back
              </Button>
              <Button
                onClick={() => setStep("players")}
                disabled={!decision}
                className="flex-1 h-12 gradient-primary text-primary-foreground font-semibold"
              >
                Next <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Players */}
        {step === "players" && (
          <div className="animate-slide-up space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-foreground mb-1">
                Add Players
              </h2>
              <p className="text-muted-foreground">Minimum 2 players per team</p>
            </div>

            {/* Team A Players */}
            <div>
              <h3 className="font-display font-semibold text-foreground mb-3">
                {teamA} Players
              </h3>
              <div className="space-y-2">
                {teamAPlayers.map((player, i) => (
                  <div key={i} className="flex gap-2">
                    <Input
                      placeholder={`Player ${i + 1}`}
                      value={player}
                      onChange={(e) => updatePlayer("A", i, e.target.value)}
                      className="h-10"
                    />
                    {teamAPlayers.length > 2 && (
                      <Button variant="ghost" size="icon" onClick={() => removePlayer("A", i)}>
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => addPlayer("A")}>
                  <Plus className="w-4 h-4 mr-1" /> Add Player
                </Button>
              </div>
            </div>

            {/* Team B Players */}
            <div>
              <h3 className="font-display font-semibold text-foreground mb-3">
                {teamB} Players
              </h3>
              <div className="space-y-2">
                {teamBPlayers.map((player, i) => (
                  <div key={i} className="flex gap-2">
                    <Input
                      placeholder={`Player ${i + 1}`}
                      value={player}
                      onChange={(e) => updatePlayer("B", i, e.target.value)}
                      className="h-10"
                    />
                    {teamBPlayers.length > 2 && (
                      <Button variant="ghost" size="icon" onClick={() => removePlayer("B", i)}>
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => addPlayer("B")}>
                  <Plus className="w-4 h-4 mr-1" /> Add Player
                </Button>
              </div>
            </div>

            {/* Opening selections */}
            <div className="border-t border-border pt-6 space-y-4">
              <h3 className="font-display font-semibold text-foreground">
                Opening Lineup
              </h3>

              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  Striker ({battingTeam})
                </label>
                <select
                  value={striker}
                  onChange={(e) => setStriker(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select striker</option>
                  {battingPlayers
                    .filter((p) => p.trim() && p !== nonStriker)
                    .map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  Non-Striker ({battingTeam})
                </label>
                <select
                  value={nonStriker}
                  onChange={(e) => setNonStriker(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select non-striker</option>
                  {battingPlayers
                    .filter((p) => p.trim() && p !== striker)
                    .map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  Opening Bowler ({bowlingTeam})
                </label>
                <select
                  value={openingBowler}
                  onChange={(e) => setOpeningBowler(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select bowler</option>
                  {bowlingPlayers
                    .filter((p) => p.trim())
                    .map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep("decision")} className="flex-1 h-12">
                Back
              </Button>
              <Button
                onClick={handleCreate}
                disabled={loading}
                className="flex-1 h-12 gradient-primary text-primary-foreground font-semibold"
              >
                {loading ? "Creating..." : "Start Match 🏏"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateMatch;
