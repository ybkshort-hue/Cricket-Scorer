interface Player {
  player_name: string;
  runs: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  is_out: boolean;
  runs_conceded: number;
  wickets_taken: number;
  balls_bowled: number;
  overs_bowled: number;
  team: string;
}

interface ScorecardProps {
  match: {
    team_a: string;
    team_b: string;
    current_innings: number;
  };
  players: Player[];
  battingTeam: string;
  bowlingTeam: string;
}

const Scorecard = ({ match, players, battingTeam, bowlingTeam }: ScorecardProps) => {
  const battingPlayers = players.filter((p) => p.team === battingTeam);
  const bowlingPlayers = players.filter((p) => p.team === bowlingTeam);

  const strikeRate = (runs: number, balls: number) =>
    balls > 0 ? ((runs / balls) * 100).toFixed(1) : "0.0";

  const economy = (runsConceded: number, ballsBowled: number) =>
    ballsBowled > 0 ? ((runsConceded / ballsBowled) * 6).toFixed(2) : "0.00";

  return (
    <div className="space-y-4">
      {/* Batting */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="gradient-primary px-4 py-2">
          <h3 className="font-display font-semibold text-primary-foreground text-sm">
            {battingTeam} - Batting
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-3 py-2 text-muted-foreground font-medium">Batter</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">R</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">B</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">4s</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">6s</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">SR</th>
              </tr>
            </thead>
            <tbody>
              {battingPlayers.map((p) => (
                <tr key={p.player_name} className="border-b border-border last:border-0">
                  <td className="px-3 py-2 font-medium text-card-foreground">
                    {p.player_name}
                    {p.is_out && <span className="text-destructive text-xs ml-1">out</span>}
                  </td>
                  <td className="text-center px-2 py-2 font-bold text-card-foreground">{p.runs}</td>
                  <td className="text-center px-2 py-2 text-muted-foreground">{p.balls_faced}</td>
                  <td className="text-center px-2 py-2 text-muted-foreground">{p.fours}</td>
                  <td className="text-center px-2 py-2 text-muted-foreground">{p.sixes}</td>
                  <td className="text-center px-2 py-2 text-muted-foreground">{strikeRate(p.runs, p.balls_faced)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bowling */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="gradient-primary px-4 py-2">
          <h3 className="font-display font-semibold text-primary-foreground text-sm">
            {bowlingTeam} - Bowling
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-3 py-2 text-muted-foreground font-medium">Bowler</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">O</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">R</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">W</th>
                <th className="text-center px-2 py-2 text-muted-foreground font-medium">Econ</th>
              </tr>
            </thead>
            <tbody>
              {bowlingPlayers
                .filter((p) => p.balls_bowled > 0)
                .map((p) => (
                  <tr key={p.player_name} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 font-medium text-card-foreground">{p.player_name}</td>
                    <td className="text-center px-2 py-2 text-muted-foreground">{p.overs_bowled}</td>
                    <td className="text-center px-2 py-2 text-muted-foreground">{p.runs_conceded}</td>
                    <td className="text-center px-2 py-2 font-bold text-card-foreground">{p.wickets_taken}</td>
                    <td className="text-center px-2 py-2 text-muted-foreground">{economy(p.runs_conceded, p.balls_bowled)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Scorecard;
