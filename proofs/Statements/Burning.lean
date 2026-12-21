import Statements.Graph

namespace GraphBurning.Graph

universe u

variable {V : Type u} (G : Graph V)

/-- The source at index t is ignited in round t+1, while already burned
    vertices stay burned and spread along one edge. Only the prefix matters. -/
def BurnedAfter (source : Nat → V) : Nat → V → Prop
  | 0, _ => False
  | t + 1, v =>
    v = source t ∨ BurnedAfter source t v ∨
      ∃ w, BurnedAfter source t w ∧ G.Adj w v

def LegalThrough (source : Nat → V) (t : Nat) : Prop :=
  ∀ i < t, ¬ G.BurnedAfter source i (source i)

def BurnsIn (k : Nat) : Prop :=
  ∃ source : Nat → V, G.LegalThrough source k ∧ ∀ v, G.BurnedAfter source k v

def BurnsBy (m : Nat) : Prop := ∃ k ≤ m, G.BurnsIn k

def BurningNumberSpec (b : Nat) : Prop :=
  G.BurnsIn b ∧ ∀ k, G.BurnsIn k → b ≤ k

def ArrivesBy (source : Nat → V) (t : Nat) (v : V) : Prop :=
  ∃ i < t, G.Ball (source i) (t - 1 - i) v

/-- Characterize the minimum length of a legal burning process by covers. -/
def CoverEquivalence (b : Nat) : Prop :=
  ∀ m, b ≤ m ↔ G.ConsecutiveCover m

end GraphBurning.Graph
