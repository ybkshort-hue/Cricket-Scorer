import { Button } from "@/components/ui/button";

interface ScoringButtonsProps {
  onRuns: (runs: number, isExtra?: boolean, extraType?: "WD" | "NB") => void;
  onWicket: () => void;
  onEndMatch: () => void;
  currentInnings: number;
}

const ScoringButtons = ({ onRuns, onWicket, onEndMatch, currentInnings }: ScoringButtonsProps) => {
  return (
    <div className="bg-card rounded-lg p-4 border border-border space-y-3">
      <h3 className="font-display font-semibold text-card-foreground text-center text-sm">
        Scoring
      </h3>

      {/* Run buttons */}
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((runs) => (
          <button
            key={runs}
            onClick={() => onRuns(runs)}
            className="h-12 rounded-lg bg-secondary text-secondary-foreground font-display font-bold text-lg hover:bg-secondary/80 active:scale-95 transition-all"
          >
            {runs}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => onRuns(4)}
          className="h-12 rounded-lg bg-cricket-blue text-primary-foreground font-display font-bold text-lg hover:opacity-90 active:scale-95 transition-all"
        >
          4️⃣ FOUR
        </button>
        <button
          onClick={() => onRuns(6)}
          className="h-12 rounded-lg bg-cricket-gold text-primary-foreground font-display font-bold text-lg hover:opacity-90 active:scale-95 transition-all"
        >
          6️⃣ SIX
        </button>
      </div>

      {/* Extras */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => onRuns(0, true, "WD")}
          className="h-10 rounded-lg bg-muted text-muted-foreground font-semibold hover:bg-muted/80 active:scale-95 transition-all"
        >
          WD (Wide)
        </button>
        <button
          onClick={() => onRuns(0, true, "NB")}
          className="h-10 rounded-lg bg-muted text-muted-foreground font-semibold hover:bg-muted/80 active:scale-95 transition-all"
        >
          NB (No Ball)
        </button>
      </div>

      {/* Wicket */}
      <button
        onClick={onWicket}
        className="w-full h-12 rounded-lg bg-destructive text-destructive-foreground font-display font-bold text-lg hover:opacity-90 active:scale-95 transition-all"
      >
        🔴 WICKET
      </button>

      {/* End match */}
      <button
        onClick={onEndMatch}
        className="w-full h-10 rounded-lg border border-border text-muted-foreground font-semibold hover:bg-muted active:scale-95 transition-all text-sm"
      >
        {currentInnings === 1 ? "End Innings" : "End Match"}
      </button>
    </div>
  );
};

export default ScoringButtons;
