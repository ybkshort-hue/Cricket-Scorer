interface Player {
  player_name: string;
}

interface BowlerSelectDialogProps {
  players: Player[];
  currentBowler: string;
  onSelect: (name: string) => void;
  onClose: () => void;
}

const BowlerSelectDialog = ({ players, currentBowler, onSelect, onClose }: BowlerSelectDialogProps) => {
  return (
    <div className="fixed inset-0 z-50 bg-foreground/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-card rounded-lg p-6 w-full max-w-sm shadow-elevated animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display font-bold text-lg text-card-foreground mb-4">
          Select New Bowler
        </h3>
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {players
            .filter((p) => p.player_name !== currentBowler)
            .map((p) => (
              <button
                key={p.player_name}
                onClick={() => onSelect(p.player_name)}
                className="w-full text-left p-3 rounded-lg border border-border hover:bg-secondary hover:text-secondary-foreground transition-colors text-card-foreground"
              >
                {p.player_name}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};

export default BowlerSelectDialog;
