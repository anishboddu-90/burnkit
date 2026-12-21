import Statements.Contraction
import Statements.Sanity

namespace GraphBurning

theorem path2_edge : (pathGraph 2).Adj 0 1 := Or.inl rfl

/-- The two-vertex path contracts to a graph covered by one zero-radius ball,
    although the original path cannot be so covered. -/
def ContractionConverseCounterexample : Prop :=
  ((pathGraph 2).contract path2_edge).ConsecutiveCover 1 ∧
    ¬ (pathGraph 2).ConsecutiveCover 1

end GraphBurning
