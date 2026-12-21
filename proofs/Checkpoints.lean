import Lean
import Proofs.BurnKit
import Proofs.Sanity
import Proofs.ContractionConverse

/- Fail the replay on fresh axioms, sorryAx, or a missing checkpoint. -/
open Lean in
run_cmd do
  let allowed := [``propext, ``Quot.sound, ``Classical.choice]
  let checkpoints := [
    ``BurnKit.valid_covers,
    ``BurnKit.valid_burnsBy,
    ``GraphBurning.Graph.ball_iff_distance,
    ``GraphBurning.Graph.burnedAfter_iff_arrivesBy,
    ``GraphBurning.Graph.legalThrough_iff_separated,
    ``GraphBurning.Graph.burnsBy_iff_consecutiveCover,
    ``GraphBurning.FiniteGraph.burningNumber_le_iff,
    ``GraphBurning.path5_burningNumber,
    ``GraphBurning.Graph.coverable_contract,
    ``GraphBurning.contraction_converse_counterexample]
  for decl in checkpoints do
    let deps ← collectAxioms decl
    for dep in deps do
      unless allowed.contains dep do throwError "{decl} uses unexpected axiom {dep}"
    logInfo m!"{decl}: {deps}"
