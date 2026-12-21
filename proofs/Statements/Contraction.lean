import Statements.Graph

namespace GraphBurning.Graph

universe u w

variable {V : Type u} (G : Graph V)

def ContractVertex (b : V) := {v : V // v ≠ b}

theorem edge_ne {a b : V} (edge : G.Adj a b) : a ≠ b := by
  intro h
  subst b
  exact G.loopless a edge

/-- Retain a as the name of the vertex formed by identifying a and b. -/
noncomputable def contractMap {a b : V} (hab : a ≠ b) (v : V) : ContractVertex b := by
  classical
  exact if hv : v = b then ⟨a, hab⟩ else ⟨v, hv⟩

/-- Simple-graph quotient: the nonloop edges are precisely the images of edges. -/
noncomputable def contract {a b : V} (edge : G.Adj a b) : Graph (ContractVertex b) where
  Adj x y :=
    x ≠ y ∧ ∃ p q, G.Adj p q ∧
      contractMap (G.edge_ne edge) p = x ∧
      contractMap (G.edge_ne edge) q = y
  symm := by
    rintro x y ⟨hxy, p, q, hpq, hp, hq⟩
    exact ⟨hxy.symm, q, p, G.symm hpq, hq, hp⟩
  loopless := fun _ h => h.1 rfl

/-- Contracting an edge cannot increase distances between the images of vertices. -/
def ContractionBallImage {a b : V} (edge : G.Adj a b) : Prop :=
  let π := contractMap (G.edge_ne edge)
  ∀ c v r, G.Ball c r v → (G.contract edge).Ball (π c) r (π v)

end GraphBurning.Graph
