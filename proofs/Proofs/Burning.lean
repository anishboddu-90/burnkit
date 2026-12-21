import Statements.Burning
import Proofs.Graph

namespace GraphBurning.Graph

variable {V : Type u} {G : Graph V}

theorem burnedAfter_iff_arrivesBy (source : Nat → V) (t : Nat) (v : V) :
    G.BurnedAfter source t v ↔ G.ArrivesBy source t v := by
  induction t generalizing v with
  | zero => simp [BurnedAfter, ArrivesBy]
  | succ t ih =>
    constructor
    · intro burned
      change v = source t ∨ G.BurnedAfter source t v ∨
        (∃ w, G.BurnedAfter source t w ∧ G.Adj w v) at burned
      rcases burned with rfl | old | ⟨w, old, edge⟩
      · exact ⟨t, Nat.lt_succ_self _, within_self _ _⟩
      · obtain ⟨i, hi, near⟩ := (ih v).mp old
        exact ⟨i, by omega, Within.weaken near (by omega)⟩
      · obtain ⟨i, hi, near⟩ := (ih w).mp old
        have radius : t - 1 - i + 1 = t + 1 - 1 - i := by omega
        exact ⟨i, by omega, radius ▸ Within.extend near edge⟩
    · rintro ⟨i, hi, near⟩
      change v = source t ∨ G.BurnedAfter source t v ∨
        (∃ w, G.BurnedAfter source t w ∧ G.Adj w v)
      by_cases current : i = t
      · subst i
        have nearZero : G.Within (source t) v 0 := by
          rw [show t + 1 - 1 - t = 0 by omega] at near
          exact near
        exact Or.inl (within_zero.mp nearZero).symm
      · have earlier : i < t := by omega
        have radius : t - 1 - i + 1 = t + 1 - 1 - i := by omega
        have nearSucc : G.Within (source i) v (t - 1 - i + 1) := radius.symm ▸ near
        rcases within_succ.mp nearSucc with stayed | ⟨w, spread, edge⟩
        · exact Or.inr (Or.inl ((ih v).mpr ⟨i, earlier, stayed⟩))
        · exact Or.inr (Or.inr ⟨w, (ih w).mpr ⟨i, earlier, spread⟩, edge⟩)

theorem burnedAfter_congr {x y : Nat → V} {t : Nat} {v : V}
    (agree : ∀ i < t, x i = y i) : G.BurnedAfter x t v ↔ G.BurnedAfter y t v := by
  rw [burnedAfter_iff_arrivesBy, burnedAfter_iff_arrivesBy]
  constructor
  · rintro ⟨i, hi, near⟩
    exact ⟨i, hi, agree i hi ▸ near⟩
  · rintro ⟨i, hi, near⟩
    exact ⟨i, hi, (agree i hi).symm ▸ near⟩

/-- The BJR separation condition, expressed without a finite-distance assumption. -/
theorem legalThrough_iff_separated {x : Nat → V} {t : Nat} :
    G.LegalThrough x t ↔
      ∀ i j, i < j → j < t → ¬ G.Within (x i) (x j) (j - 1 - i) := by
  constructor
  · intro legal i j hij hj near
    exact legal j hj ((burnedAfter_iff_arrivesBy x j (x j)).mpr ⟨i, hij, near⟩)
  · intro separated j hj burned
    obtain ⟨i, hij, near⟩ := (burnedAfter_iff_arrivesBy x j (x j)).mp burned
    exact separated i j hij hj near

theorem consecutiveCover_iff_timeCover [Nonempty V] {m : Nat} :
    G.ConsecutiveCover m ↔ ∃ x : Nat → V, ∀ v, G.ArrivesBy x m v := by
  classical
  constructor
  · rintro ⟨c, covered⟩
    let x (t : Nat) : V :=
      if ht : t < m then c (Fin.rev ⟨t, ht⟩) else Classical.choice inferInstance
    refine ⟨x, fun v => ?_⟩
    obtain ⟨r, near⟩ := covered v
    refine ⟨r.rev.val, r.rev.isLt, ?_⟩
    have center : x r.rev.val = c r := by
      unfold x
      rw [dif_pos r.rev.isLt]
      exact congrArg c r.rev_rev
    have radius : m - 1 - r.rev.val = r.val := by
      have h := r.isLt
      rw [Fin.val_rev]
      omega
    rw [center, radius]
    exact near
  · rintro ⟨x, covered⟩
    refine ⟨fun r => x r.rev.val, fun v => ?_⟩
    obtain ⟨i, hi, near⟩ := covered v
    refine ⟨(⟨i, hi⟩ : Fin m).rev, ?_⟩
    simpa [Fin.val_rev, show m - (i + 1) = m - 1 - i by omega] using near

private def replaceSource (x : Nat → V) (t : Nat) (v : V) (i : Nat) : V :=
  if i = t then v else x i

/-- Repair the first t positions, keeping the final arbitrary cover. If no
    unburnt vertex is available we already have a complete legal process. -/
private theorem legalize_prefix {m t : Nat} (bound : t ≤ m)
    (initial : ∃ x : Nat → V, ∀ v, G.ArrivesBy x m v) :
    G.BurnsBy m ∨
      ∃ x : Nat → V, G.LegalThrough x t ∧ ∀ v, G.ArrivesBy x m v := by
  classical
  induction t with
  | zero =>
    obtain ⟨x, covered⟩ := initial
    exact Or.inr ⟨x, by simp [LegalThrough], covered⟩
  | succ t ih =>
    have ht : t < m := by omega
    rcases ih (Nat.le_of_lt ht) with finished | ⟨x, legal, covered⟩
    · exact Or.inl finished
    · by_cases all : ∀ v, G.BurnedAfter x t v
      · exact Or.inl ⟨t, Nat.le_of_lt ht, x, legal, all⟩
      · by_cases clash : G.BurnedAfter x t (x t)
        · obtain ⟨v, unburned⟩ := Classical.not_forall.mp all
          let y := replaceSource x t v
          have at_t : y t = v := by simp [y, replaceSource]
          have before_t (i : Nat) (hi : i < t) : y i = x i := by
            simp [y, replaceSource, Nat.ne_of_lt hi]
          refine Or.inr ⟨y, ?_, ?_⟩
          · intro i hi
            by_cases current : i = t
            · subst i
              rw [at_t, burnedAfter_congr before_t]
              exact unburned
            · have earlier : i < t := by omega
              rw [before_t i earlier, burnedAfter_congr (fun j hj => before_t j (by omega))]
              exact legal i earlier
          · intro w
            obtain ⟨i, hi, near⟩ := covered w
            by_cases current : i = t
            · subst i
              obtain ⟨j, hj, to_center⟩ := (burnedAfter_iff_arrivesBy x t (x t)).mp clash
              refine ⟨j, by omega, ?_⟩
              rw [before_t j hj]
              exact Within.weaken (Within.trans to_center near) (by omega)
            · exact ⟨i, hi, by simpa [y, replaceSource, current] using near⟩
        · refine Or.inr ⟨x, fun i hi => ?_, covered⟩
          by_cases current : i = t
          · simpa [current] using clash
          · exact legal i (by omega)

theorem burnsBy_iff_consecutiveCover [Nonempty V] (m : Nat) :
    G.BurnsBy m ↔ G.ConsecutiveCover m := by
  rw [consecutiveCover_iff_timeCover]
  constructor
  · rintro ⟨k, hk, x, _, complete⟩
    refine ⟨x, fun v => ?_⟩
    obtain ⟨i, hi, near⟩ := (burnedAfter_iff_arrivesBy x k v).mp (complete v)
    exact ⟨i, by omega, Within.weaken near (by omega)⟩
  · intro covered
    rcases legalize_prefix (Nat.le_refl m) covered with finished | ⟨x, legal, cover⟩
    · exact finished
    · exact ⟨m, Nat.le_refl m, x, legal, fun v => (burnedAfter_iff_arrivesBy x m v).mpr
        (cover v)⟩

theorem BurningNumberSpec.coverEquivalence [Nonempty V] {b : Nat}
    (spec : G.BurningNumberSpec b) : G.CoverEquivalence b := by
  intro m
  rw [← burnsBy_iff_consecutiveCover]
  constructor
  · intro bound
    exact ⟨b, bound, spec.1⟩
  · rintro ⟨k, hk, burns⟩
    exact Nat.le_trans (spec.2 k burns) hk

end GraphBurning.Graph

namespace GraphBurning.FiniteGraph

variable {V : Type u} (G : FiniteGraph V)

theorem burningNumber_exists : ∃ b, G.graph.BurningNumberSpec b := by
  letI := G.nonempty
  have covered : G.graph.ConsecutiveCover G.vertices.length := by
    refine ⟨G.vertices.get, fun v => ?_⟩
    obtain ⟨i, hi⟩ := List.mem_iff_get.mp (G.exhaustive v)
    exact ⟨i, by rw [hi]; exact Graph.within_self v i.val⟩
  obtain ⟨k, _, burns⟩ := (Graph.burnsBy_iff_consecutiveCover _).mpr covered
  exact leastNat ⟨k, burns⟩

noncomputable def burningNumber : Nat := Classical.choose G.burningNumber_exists

theorem burningNumber_spec : G.graph.BurningNumberSpec G.burningNumber :=
  Classical.choose_spec G.burningNumber_exists

theorem burningNumber_le_iff (m : Nat) :
    G.burningNumber ≤ m ↔ G.graph.ConsecutiveCover m := by
  letI := G.nonempty
  exact G.burningNumber_spec.coverEquivalence m

end GraphBurning.FiniteGraph
