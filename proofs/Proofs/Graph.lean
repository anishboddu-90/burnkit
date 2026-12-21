import Statements.Graph

namespace GraphBurning

/-- Every inhabited set of natural numbers has a least element. -/
theorem leastNat {P : Nat → Prop} (h : ∃ n, P n) :
    ∃ n, P n ∧ ∀ m, P m → n ≤ m := by
  classical
  obtain ⟨n, hn⟩ := h
  induction n using Nat.strongRecOn with
  | ind n ih =>
    by_cases earlier : ∃ m < n, P m
    · obtain ⟨m, hmn, hm⟩ := earlier
      exact ih m hmn hm
    · exact ⟨n, hn, fun m hm => Nat.le_of_not_gt (fun hmn => earlier ⟨m, hmn, hm⟩)⟩

namespace Graph

variable {V : Type u} {G : Graph V}

theorem Walk.append {a b c : V} {j k : Nat}
    (first : G.Walk a b j) (second : G.Walk b c k) : G.Walk a c (j + k) := by
  induction second with
  | nil => exact first
  | snoc _ edge ih => exact .snoc ih edge

theorem Walk.reverse {a b : V} {k : Nat} (w : G.Walk a b k) : G.Walk b a k := by
  induction w with
  | nil => exact .nil _
  | snoc _ edge ih =>
    have first := Walk.snoc (Walk.nil _) (G.symm edge)
    simpa [Nat.add_comm] using first.append ih

theorem within_self (a : V) (r : Nat) : G.Within a a r :=
  ⟨0, Nat.zero_le r, .nil _⟩

theorem within_zero {a b : V} : G.Within a b 0 ↔ a = b := by
  constructor
  · rintro ⟨l, bound, walk⟩
    have : l = 0 := Nat.eq_zero_of_le_zero bound
    subst l
    cases walk with
    | nil => rfl
  · rintro rfl
    exact within_self a 0

theorem Within.weaken {a b : V} {r s : Nat} (near : G.Within a b r) (bound : r ≤ s) :
    G.Within a b s := by
  obtain ⟨l, hl, walk⟩ := near
  exact ⟨l, Nat.le_trans hl bound, walk⟩

theorem Within.trans {a b c : V} {r s : Nat}
    (first : G.Within a b r) (second : G.Within b c s) : G.Within a c (r + s) := by
  obtain ⟨j, hj, wj⟩ := first
  obtain ⟨k, hk, wk⟩ := second
  exact ⟨j + k, Nat.add_le_add hj hk, wj.append wk⟩

theorem Within.symm {a b : V} {r : Nat} (near : G.Within a b r) : G.Within b a r := by
  obtain ⟨k, hk, walk⟩ := near
  exact ⟨k, hk, walk.reverse⟩

theorem Within.extend {a b c : V} {r : Nat} (near : G.Within a b r) (edge : G.Adj b c) :
    G.Within a c (r + 1) := by
  obtain ⟨l, hl, walk⟩ := near
  exact ⟨l + 1, Nat.succ_le_succ hl, .snoc walk edge⟩

theorem within_succ {a b : V} {r : Nat} :
    G.Within a b (r + 1) ↔ G.Within a b r ∨ ∃ c, G.Within a c r ∧ G.Adj c b := by
  constructor
  · rintro ⟨l, bound, walk⟩
    cases walk with
    | nil => exact Or.inl (within_self _ _)
    | snoc initial edge =>
      exact Or.inr ⟨_, ⟨_, Nat.le_of_succ_le_succ bound, initial⟩, edge⟩
  · rintro (old | ⟨c, near, edge⟩)
    · exact old.weaken (Nat.le_succ r)
    · exact near.extend edge

/-- A nonempty chain yields a walk of length the number of vertices minus one. -/
theorem chain_walk (G : Graph V) (a : V) (tail : List V) (b : V)
    (last : (a :: tail).getLast? = some b) (chain : G.Consecutive (a :: tail)) :
    G.Walk a b tail.length := by
  induction tail generalizing a with
  | nil =>
    simp at last
    subst b
    exact .nil a
  | cons c tail ih =>
    change G.Adj a c ∧ G.Consecutive (c :: tail) at chain
    have first := Walk.snoc (Walk.nil a) chain.1
    have rest := ih c (by simpa using last) chain.2
    simpa [Nat.add_comm] using first.append rest

theorem IsPath.walk {a b : V} {p : List V} (path : G.IsPath a b p) :
    G.Walk a b (p.length - 1) := by
  obtain ⟨start, last, _, chain⟩ := path
  cases p with
  | nil => simp at start
  | cons c tail =>
    simp at start
    subst c
    simpa using G.chain_walk a tail b last chain

theorem distance_exists (G : Graph V) (a b : V) : ∃ d, G.DistanceSpec a b d := by
  classical
  by_cases connected : ∃ l, G.Walk a b l
  · obtain ⟨d, walk, least⟩ := leastNat connected
    exact ⟨some d, walk, least⟩
  · exact ⟨none, connected⟩

noncomputable def distance (G : Graph V) (a b : V) : Option Nat :=
  Classical.choose (G.distance_exists a b)

theorem distance_spec (G : Graph V) (a b : V) : G.DistanceSpec a b (G.distance a b) :=
  Classical.choose_spec (G.distance_exists a b)

theorem DistanceSpec.unique {a b : V} {d e : Option Nat}
    (hd : G.DistanceSpec a b d) (he : G.DistanceSpec a b e) : d = e := by
  cases d with
  | none =>
    cases e with
    | none => rfl
    | some e => exact (hd ⟨e, he.1⟩).elim
  | some d =>
    cases e with
    | none => exact (he ⟨d, hd.1⟩).elim
    | some e => exact congrArg some (Nat.le_antisymm (hd.2 e he.1) (he.2 d hd.1))

theorem ball_iff_distance {a b : V} {r : Nat} :
    G.Ball a r b ↔ ∃ d, G.distance a b = some d ∧ d ≤ r := by
  have spec := G.distance_spec a b
  cases h : G.distance a b with
  | none =>
    rw [h] at spec
    constructor
    · rintro ⟨l, _, walk⟩
      exact (spec ⟨l, walk⟩).elim
    · simp
  | some d =>
    rw [h] at spec
    constructor
    · rintro ⟨l, bound, walk⟩
      exact ⟨d, rfl, Nat.le_trans (spec.2 l walk) bound⟩
    · rintro ⟨e, eq, bound⟩
      cases eq
      exact ⟨d, bound, spec.1⟩

end Graph

theorem FiniteTree.distance_exists_nat {V : Type u} (T : FiniteTree V) (a b : V) :
    ∃ d, T.graph.distance a b = some d := by
  obtain ⟨p, path, _⟩ := T.uniquePath a b
  have near : T.graph.Ball a (p.length - 1) b := ⟨_, Nat.le_refl _, path.walk⟩
  obtain ⟨d, hd, _⟩ := Graph.ball_iff_distance.mp near
  exact ⟨d, hd⟩

end GraphBurning
