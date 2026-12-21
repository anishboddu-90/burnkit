import Statements.ContractionConverse
import Proofs.Contraction

namespace GraphBurning

theorem contraction_converse_counterexample : ContractionConverseCounterexample := by
  constructor
  · refine ⟨fun _ => ⟨0, (pathGraph 2).edge_ne path2_edge⟩, ?_⟩
    intro vertex
    have only : vertex.val = 0 := by
      apply Fin.ext
      have bound := vertex.val.isLt
      have notOne : vertex.val.val ≠ 1 := fun h => vertex.property (Fin.ext h)
      change vertex.val.val = 0
      omega
    have atCentre : vertex = ⟨0, (pathGraph 2).edge_ne path2_edge⟩ := Subtype.ext only
    rw [atCentre]
    exact ⟨0, Graph.within_self _ _⟩
  · rintro ⟨centre, covers⟩
    have atZero (v : Fin 2) : centre 0 = v := by
      obtain ⟨i, near⟩ := covers v
      have hi : i = 0 := Fin.ext (Nat.eq_zero_of_le_zero (Nat.le_of_lt_succ i.isLt))
      subst i
      exact Graph.within_zero.mp near
    exact (pathGraph 2).edge_ne path2_edge ((atZero 0).symm.trans (atZero 1))

end GraphBurning
