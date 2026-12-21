import Proofs.Burning

/- A small, checked interface from explicit edge lists to the burning theorems.
   Vertex labels are Fin n. Each witness points to either a source or a
   neighbouring vertex already covered by the same ball at a smaller depth. -/
namespace BurnKit

open GraphBurning

def graph (n : Nat) (edges : List (Nat × Nat)) : Graph (Fin n) where
  Adj u v := u ≠ v ∧ ((u.val, v.val) ∈ edges ∨ (v.val, u.val) ∈ edges)
  symm := fun h => ⟨h.1.symm, h.2.symm⟩
  loopless := fun _ h => h.1 rfl

structure Step (n m : Nat) where
  ball : Fin m
  parent : Fin n
  depth : Nat

variable {n m : Nat}
  (es : List (Nat × Nat)) (r : Fin m → Nat) (c : Fin m → Fin n)
  (w : Fin n → Step n m)

def Valid : Prop :=
  ∀ v, (w v).depth ≤ r (w v).ball ∧
    (c (w v).ball = v ∨
      ((graph n es).Adj (w v).parent v ∧
       (w (w v).parent).ball = (w v).ball ∧
       (w (w v).parent).depth < (w v).depth))

instance : Decidable (Valid es r c w) := by
  unfold Valid graph
  dsimp
  infer_instance

theorem valid_covers (ok : Valid es r c w) :
    ∀ v, ∃ i, (graph n es).Ball (c i) (r i) v := by
  have walk : ∀ k v, (w v).depth ≤ k →
      (graph n es).Within (c (w v).ball) v (w v).depth := by
    intro k
    induction k with
    | zero =>
      intro v bound
      rcases (ok v).2 with root | ⟨_, _, smaller⟩
      · rw [root]
        exact Graph.within_self v _
      · omega
    | succ k ih =>
      intro v bound
      rcases (ok v).2 with root | ⟨adj, same, smaller⟩
      · rw [root]
        exact Graph.within_self v _
      · have back := ih (w v).parent (by omega)
        rw [same] at back
        exact (back.extend adj).weaken (by omega)
  exact fun v => ⟨(w v).ball, (walk _ v (Nat.le_refl _)).weaken (ok v).1⟩

theorem valid_burnsBy [Nonempty (Fin n)]
    (ok : Valid es (fun i => i.val) c w) : (graph n es).BurnsBy m := by
  exact (Graph.burnsBy_iff_consecutiveCover m).mpr
    ⟨c, valid_covers es _ c w ok⟩

end BurnKit
