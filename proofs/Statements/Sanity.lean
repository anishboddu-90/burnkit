import Statements.Graph

namespace GraphBurning

def pathGraph (n : Nat) : Graph (Fin n) where
  Adj a b := a.val + 1 = b.val ∨ b.val + 1 = a.val
  symm := Or.symm
  loopless := by
    intro a h
    rcases h with h | h <;> omega

def path5 : FiniteGraph (Fin 5) where
  graph := pathGraph 5
  vertices := List.finRange 5
  exhaustive := List.mem_finRange
  nodup := List.nodup_finRange 5
  nonempty := ⟨0⟩

end GraphBurning
