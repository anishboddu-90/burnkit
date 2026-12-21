import Statements.Sanity
import Proofs.Burning

namespace GraphBurning

private theorem pathWalk_displacement {n : Nat} {a b : Fin n} {l : Nat}
    (walk : (pathGraph n).Walk a b l) :
    a.val ≤ b.val + l ∧ b.val ≤ a.val + l := by
  induction walk with
  | nil => simp
  | snoc _ edge ih =>
    change _ + 1 = _ ∨ _ + 1 = _ at edge
    rcases edge with h | h <;> omega

private theorem pathWalk_ascending {n : Nat} (a b : Fin n) (hab : a.val ≤ b.val) :
    (pathGraph n).Walk a b (b.val - a.val) := by
  suffices ∀ j, ∀ hj : j < n, a.val ≤ j → (pathGraph n).Walk a ⟨j, hj⟩ (j - a.val) by
    exact this b.val b.isLt hab
  intro j
  induction j using Nat.strongRecOn with
  | ind j ih =>
    intro hj ha
    by_cases equal : j = a.val
    · subst j
      simpa using Graph.Walk.nil (G := pathGraph n) a
    · have pred : j - 1 < j := by omega
      have before := ih (j - 1) pred (Nat.lt_trans pred hj) (by omega)
      have edge : (pathGraph n).Adj ⟨j - 1, Nat.lt_trans pred hj⟩ ⟨j, hj⟩ :=
        Or.inl (by change j - 1 + 1 = j; omega)
      rw [show j - a.val = j - 1 - a.val + 1 by omega]
      exact Graph.Walk.snoc before edge

theorem pathGraph_ball_iff {n : Nat} {a b : Fin n} {r : Nat} :
    (pathGraph n).Ball a r b ↔ a.val ≤ b.val + r ∧ b.val ≤ a.val + r := by
  constructor
  · rintro ⟨l, bound, walk⟩
    have displacement := pathWalk_displacement walk
    omega
  · rintro ⟨left, right⟩
    by_cases ordered : a.val ≤ b.val
    · exact ⟨b.val - a.val, by omega, pathWalk_ascending a b ordered⟩
    · exact ⟨a.val - b.val, by omega, (pathWalk_ascending b a (by omega)).reverse⟩

private theorem path5_hasTwoOutside (a : Fin 5) :
    ∃ b c : Fin 5, b ≠ c ∧ ¬ (pathGraph 5).Ball a 1 b ∧ ¬ (pathGraph 5).Ball a 1 c := by
  by_cases left : a.val ≤ 1
  · refine ⟨3, 4, by decide, ?_, ?_⟩ <;> rw [pathGraph_ball_iff] <;> omega
  · by_cases right : 3 ≤ a.val
    · refine ⟨0, 1, by decide, ?_, ?_⟩ <;> rw [pathGraph_ball_iff] <;> omega
    · refine ⟨0, 4, by decide, ?_, ?_⟩ <;> rw [pathGraph_ball_iff] <;> omega

theorem path5_burningNumber : path5.burningNumber = 3 := by
  have upper : path5.burningNumber ≤ 3 := by
    apply (path5.burningNumber_le_iff 3).mpr
    refine ⟨fun _ => 2, fun v => ⟨2, ?_⟩⟩
    change (pathGraph 5).Ball 2 2 v
    rw [pathGraph_ball_iff]
    have hv := v.isLt
    change 2 ≤ v.val + 2 ∧ v.val ≤ 2 + 2
    omega
  refine Nat.le_antisymm upper (Nat.le_of_not_gt ?_)
  intro less
  have cover := (path5.burningNumber_le_iff 2).mp (show path5.burningNumber ≤ 2 by omega)
  obtain ⟨centre, covered⟩ := cover
  obtain ⟨b, c, distinct, missB, missC⟩ := path5_hasTwoOutside (centre 1)
  have onlyZero (v : Fin 5) (miss : ¬ (pathGraph 5).Ball (centre 1) 1 v) :
      centre 0 = v := by
    obtain ⟨i, near⟩ := covered v
    by_cases zero : i = 0
    · subst i
      exact Graph.within_zero.mp near
    · have one : i = 1 := by
        apply Fin.ext
        have bound := i.isLt
        have nonzero : i.val ≠ 0 := fun h => zero (Fin.ext h)
        change i.val = 1
        omega
      subst i
      exact (miss near).elim
  exact distinct ((onlyZero b missB).symm.trans (onlyZero c missC))

end GraphBurning
