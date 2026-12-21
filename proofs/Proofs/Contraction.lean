import Statements.Contraction
import Proofs.Graph

namespace GraphBurning.Graph

variable {V : Type u} {G : Graph V} {a b : V}

theorem contractMap_of_ne {hab : a ≠ b} {v : V} (h : v ≠ b) :
    contractMap hab v = ⟨v, h⟩ := by
  unfold contractMap
  exact dif_neg h

theorem contractMap_left (hab : a ≠ b) :
    contractMap hab a = ⟨a, hab⟩ :=
  contractMap_of_ne hab

theorem contractMap_right (hab : a ≠ b) :
    contractMap hab b = ⟨a, hab⟩ := by
  unfold contractMap
  exact dif_pos rfl

theorem contractMap_endpoints (hab : a ≠ b) : contractMap hab a = contractMap hab b :=
  (contractMap_left hab).trans (contractMap_right hab).symm

theorem contractMap_surjective (hab : a ≠ b) : Function.Surjective (contractMap hab) := by
  rintro ⟨v, hv⟩
  exact ⟨v, contractMap_of_ne hv⟩

theorem Walk.contract {c v : V} {l : Nat} (edge : G.Adj a b) (walk : G.Walk c v l) :
    (G.contract edge).Within (contractMap (G.edge_ne edge) c)
      (contractMap (G.edge_ne edge) v) l := by
  classical
  induction walk with
  | nil => exact within_self _ _
  | @snoc p q k _ last ih =>
    let π := contractMap (G.edge_ne edge)
    change (G.contract edge).Within (π c) (π q) (k + 1)
    by_cases h : π p = π q
    · rw [← h]
      exact ih.weaken (Nat.le_succ k)
    · exact ih.extend ⟨h, p, q, last, rfl, rfl⟩

theorem contraction_ballImage (edge : G.Adj a b) : G.ContractionBallImage edge := by
  rintro c v r ⟨l, hl, walk⟩
  exact (walk.contract edge).weaken hl

theorem contract_cover_centers {I : Type w} {radius : I → Nat} (edge : G.Adj a b)
    (centre : I → V) (cover : ∀ v, ∃ i, G.Ball (centre i) (radius i) v) :
    ∀ y, ∃ i, (G.contract edge).Ball (contractMap (G.edge_ne edge) (centre i)) (radius i) y := by
  intro y
  obtain ⟨v, rfl⟩ := contractMap_surjective (G.edge_ne edge) y
  obtain ⟨i, near⟩ := cover v
  exact ⟨i, contraction_ballImage edge (centre i) v (radius i) near⟩

theorem coverable_contract {I : Type w} {radius : I → Nat} (edge : G.Adj a b)
    (cover : G.Coverable radius) : (G.contract edge).Coverable radius := by
  obtain ⟨centre, covers⟩ := cover
  exact ⟨fun i => contractMap (G.edge_ne edge) (centre i),
    contract_cover_centers edge centre covers⟩

end GraphBurning.Graph
