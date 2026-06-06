interface MatchCardProps {
  match: {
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
  };
  onClick: () => void;
}

const MatchCard = ({ match, onClick }: MatchCardProps) => {
  const isLive = match.status === "Live";

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-card rounded-lg p-4 shadow-card hover:shadow-elevated transition-all border border-border active:scale-[0.99]"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {isLive && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-destructive/10 text-destructive text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse-live" />
              LIVE
            </span>
          )}
          {!isLive && (
            <span className="inline-flex px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs font-semibold">
              COMPLETED
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          {match.total_overs} overs
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-display font-semibold text-card-foreground">
            {match.team_a}
          </span>
          {match.current_innings === 2 && match.innings_1_runs !== null ? (
            <span className="font-display font-bold text-card-foreground">
              {match.innings_1_runs}/{match.innings_1_wickets}
            </span>
          ) : match.current_innings === 1 ? (
            <span className="font-display font-bold text-primary text-lg animate-score-pop">
              {match.total_runs}/{match.wickets}
            </span>
          ) : null}
        </div>
        <div className="flex items-center justify-between">
          <span className="font-display font-semibold text-card-foreground">
            {match.team_b}
          </span>
          {match.current_innings === 2 ? (
            <span className="font-display font-bold text-primary text-lg animate-score-pop">
              {match.total_runs}/{match.wickets}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-border">
        <span className="text-xs text-muted-foreground">
          Overs: {match.overs}/{match.total_overs}
        </span>
      </div>
    </button>
  );
};

export default MatchCard;
