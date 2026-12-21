import Std

namespace GraphBurning

universe u w

/-- A simple undirected graph. Finiteness is supplied separately. -/
structure Graph (V : Type u) where
  Adj : V → V → Prop
  symm : ∀ {a b}, Adj a b → Adj b a
  loopless : ∀ a, ¬ Adj a a

namespace Graph

variable {V : Type u} (G : Graph V)

/-- Walking zero edges stays at the start. Each extension traverses one edge. -/
inductive Walk : V → V → Nat → Prop where
  | nil (a : V) : Walk a a 0
  | snoc {a b c : V} {l : Nat} : Walk a b l → G.Adj b c → Walk a c (l + 1)

def Within (a b : V) (r : Nat) : Prop := ∃ l ≤ r, G.Walk a b l

/-- The least exact walk length, with none for unreachable pairs. -/
def DistanceSpec (a b : V) : Option Nat → Prop
  | none => ¬ ∃ l, G.Walk a b l
  | some d => G.Walk a b d ∧ ∀ l, G.Walk a b l → d ≤ l

def Ball (a : V) (r : Nat) : V → Prop := fun b => G.Within a b r

def Consecutive : List V → Prop
  | a :: b :: rest => G.Adj a b ∧ Consecutive (b :: rest)
  | _ => True

def IsPath (a b : V) (p : List V) : Prop :=
  p.head? = some a ∧ p.getLast? = some b ∧ p.Nodup ∧ G.Consecutive p

/-- One centre per radius index; centres may repeat. A finite radius set can be
    indexed by its subtype, or a finite multiset by labelled occurrences. -/
def Coverable {I : Type w} (radius : I → Nat) : Prop :=
  ∃ centre : I → V, ∀ v, ∃ i, G.Ball (centre i) (radius i) v

def ConsecutiveCover (m : Nat) : Prop := G.Coverable (fun i : Fin m => i.val)

end Graph

structure FiniteGraph (V : Type u) where
  graph : Graph V
  vertices : List V
  exhaustive : ∀ v, v ∈ vertices
  nodup : vertices.Nodup
  nonempty : Nonempty V

/-- The unique simple path definition of a nonempty finite tree. -/
structure FiniteTree (V : Type u) extends FiniteGraph V where
  uniquePath : ∀ a b, ∃ p, graph.IsPath a b p ∧ ∀ q, graph.IsPath a b q → q = p

end GraphBurning
