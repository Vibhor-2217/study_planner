# 1. How to crack a problem you have never seen
<!-- mins: 14 | tags: dsa, patterns, problem-solving, strategy -->

> [!TLDR]
> Signal → pattern: constraints give the target complexity, and words in the statement ("contiguous", "sorted", "next greater", "dependencies", "count ways") point at a pattern.
> Key insight: the optimal solution is usually brute force minus its repeated work, and every pattern has a precondition you must check before trusting it.

> [!DEF] Algorithmic pattern
> A reusable solution shape (a way of organising loops, pointers or a data structure) that solves a whole family of problems sharing the same structure, as opposed to a trick that solves one problem.
> *Example:* "sliding window" solves longest-substring, minimum-size-subarray and fixed-window-average problems alike.

> [!DEF] Brute-force solution
> The most direct correct algorithm: try every candidate (every pair, subset or ordering) and check each one, with no cleverness about skipping work. It is usually too slow, but it defines the answer and shows what work is repeated.
> *Example:* checking all O(n^2) pairs (i, j) to find two numbers that sum to a target.

> [!DEF] Precondition (of a pattern)
> A property the input must have for a pattern to give correct answers; if it does not hold, the pattern may run but return wrong results.
> *Example:* two pointers from both ends for a pair sum needs the array to be sorted.

Interviewers rarely ask a problem you have memorised. They ask one you have not seen, and watch how you get from "no idea" to a working approach.

The skill being tested is recognition: reading the statement and constraints, spotting the signals, and mapping them to a small set of known patterns. This lesson is the map. Every later lesson fills in one region of it.

## Step 1: read the constraints first

The input size tells you the target complexity before you think about the algorithm. A judge does roughly 10^8 simple operations per second, so work backwards.

| Constraint on n | Target complexity | Typical patterns |
|---|---|---|
| n ≤ 10–12 | O(n!) or O(n · n!) | permutations, brute force backtracking |
| n ≤ 20–25 | O(2^n) or O(n · 2^n) | subsets, bitmask DP, meet in the middle |
| n ≤ 100–500 | O(n^3) | interval DP, Floyd-Warshall, triple loops |
| n ≤ 2000–5000 | O(n^2) | 2D DP (LCS, edit distance), all pairs |
| n ≤ 10^5–10^6 | O(n log n) or O(n) | sorting, heap, binary search, two pointers, sliding window, hashing, prefix sums |
| n or values up to 10^9+ | O(log n) or O(sqrt n) | binary search on the answer, math |

If n = 10^5 and your idea is O(n^2), you know before coding that it is too slow. That pushes you towards a pattern that removes one loop.

Values matter too. "Values up to 10^9" kills counting arrays indexed by value. "All values are in 1..n" invites index-as-hash tricks. "Non-negative numbers" is often what makes a sliding window legal.

## Step 2: map signals to patterns

| Signal in the statement | First pattern to try |
|---|---|
| Sorted array, find pair/triple with a target | Two pointers (opposite ends) or binary search |
| Contiguous subarray/substring, longest/shortest with a condition | Sliding window (variable) |
| Subarray of fixed length k | Sliding window (fixed) |
| Subarray sum equals k, values can be negative | Prefix sum + hashmap |
| Many range-add updates, read once at the end | Difference array |
| "Have I seen the partner/complement before?" | Hashmap lookup |
| Group things that are "equivalent" | Hash by a canonical signature |
| Sorted or rotated array, find a position | Binary search |
| "Minimise the maximum" / "maximise the minimum" / smallest speed or capacity that works | Binary search on the answer |
| Next greater/smaller element, span, histogram | Monotonic stack |
| Max/min of every window of size k | Monotonic deque |
| Intervals, meetings, overlaps, bookings | Sort by start or end, then sweep |
| Top k, k-th largest, k closest, merge k sorted | Heap |
| Running median | Two heaps |
| Linked list cycle, middle, or "array of n+1 values in 1..n" | Fast and slow pointers |
| Numbers in range 1..n, find missing/duplicate in O(1) space | Cyclic sort / sign marking |
| Tree: aggregate over subtrees, paths | DFS (top-down or bottom-up) |
| Tree: per level, nearest to root | BFS by level |
| Shortest path, unweighted edges or grid | BFS |
| Spread from several starting points at once | Multi-source BFS |
| Shortest path, non-negative weights | Dijkstra |
| At most k edges/stops | Bellman-Ford with k rounds |
| Dependencies, prerequisites, ordering | Topological sort |
| Connectivity, merging groups, "are these connected" over time | Union-Find |
| All combinations/permutations/subsets, "generate all" | Backtracking |
| Count ways / min cost / max value, choices overlap | Dynamic programming |
| Locally optimal choice seems to be safe | Greedy (prove it with an exchange argument) |
| Many prefix queries on a set of words | Trie |
| Range query with point updates | Fenwick or segment tree |
| O(1) get/put with eviction | Hashmap + linked list |

The same table as a decision path. Ask the questions top to bottom; the first "yes" gives the pattern to test first, and the right-hand column is where you go when its precondition fails.

```diagram
{"type":"flow","title":"From signals to a first pattern","gap":[185,80],"nodes":[
 {"id":"s","label":"Constraints → target O(·)","sub":"n ≤ 20? 5000? 1e5?","kind":"actor","col":0,"row":0,"hl":true},
 {"id":"q1","label":"Contiguous subarray or substring?","col":0,"row":1},
 {"id":"p1","label":"Sliding window","sub":"validity monotone","col":1,"row":1},
 {"id":"r1","label":"Prefix sums + hashmap","sub":"negatives break the window","col":2,"row":1},
 {"id":"q2","label":"Sorted, or a monotone yes/no?","col":0,"row":2},
 {"id":"p2","label":"Two pointers / binary search","col":1,"row":2},
 {"id":"r2","label":"Binary search on the answer","sub":"min the max, max the min","col":2,"row":2},
 {"id":"q3","label":"Next greater, span, window max?","col":0,"row":3},
 {"id":"p3","label":"Monotonic stack / deque","col":1,"row":3},
 {"id":"q4","label":"Tree, graph, grid, dependencies?","col":0,"row":4},
 {"id":"p4","label":"DFS / BFS","sub":"BFS = fewest steps","col":1,"row":4},
 {"id":"r4","label":"Topo sort, DSU, Dijkstra","sub":"order, groups, weights","col":2,"row":4},
 {"id":"q5","label":"Top-k, k-th, running median?","col":0,"row":5},
 {"id":"p5","label":"Heap / two heaps","col":1,"row":5},
 {"id":"q6","label":"Generate all? n ≤ 20?","col":0,"row":6},
 {"id":"p6","label":"Backtracking / bitmask","col":1,"row":6},
 {"id":"q7","label":"Count ways or min cost, choices overlap?","col":0,"row":7},
 {"id":"p7","label":"Dynamic programming","col":1,"row":7},
 {"id":"r7","label":"Greedy","sub":"only with an exchange proof","col":2,"row":7}],
 "edges":[{"from":"s","to":"q1"},
 {"from":"q1","to":"p1","label":"yes"},{"from":"p1","to":"r1","label":"fails?","style":"dashed"},{"from":"q1","to":"q2","label":"no"},
 {"from":"q2","to":"p2","label":"yes"},{"from":"p2","to":"r2","label":"on answer","style":"dashed"},{"from":"q2","to":"q3","label":"no"},
 {"from":"q3","to":"p3","label":"yes"},{"from":"q3","to":"q4","label":"no"},
 {"from":"q4","to":"p4","label":"yes"},{"from":"p4","to":"r4","label":"refine","style":"dashed"},{"from":"q4","to":"q5","label":"no"},
 {"from":"q5","to":"p5","label":"yes"},{"from":"q5","to":"q6","label":"no"},
 {"from":"q6","to":"p6","label":"yes"},{"from":"q6","to":"q7","label":"no"},
 {"from":"q7","to":"p7","label":"yes"},{"from":"p7","to":"r7","label":"provable?","style":"dashed"}],
 "caption":"The first yes is a hypothesis; the dashed arrow is where you go when its precondition fails or a sharper tool applies."}
```

> [!DEF] Monotone condition
> A yes/no property that, once it changes as you move in one direction, never changes back. For example, "the window sum is at least k" stays true as you add more positive numbers. Many patterns (sliding window, binary search) are correct only because some condition is monotone.
> *Example:* "capacity c is enough to ship all packages in D days": if c works, every c' > c also works.

> [!KEY] A signal is a hypothesis, not a verdict
> Test it in under a minute: does the pattern's precondition hold? A sliding window needs the validity of a window to change monotonically as it grows; with negative numbers that usually fails.

## Step 3: brute force, then find the waste

Always state the brute force out loud. It shows you understand the problem and gives you something to optimise.

Then ask: what work does the brute force repeat?

- Recomputing a sum over overlapping ranges → prefix sums or a sliding window.
- Scanning to find a partner → a hashmap.
- Re-solving the same sub-problem → memoisation (DP).
- Re-scanning for the max of a moving window → a monotonic deque.
- Trying every candidate answer in order → binary search if feasibility is monotonic.

Most optimal solutions are "brute force minus the repeated work".

## Step 4: when you are stuck

1. **Solve small cases by hand.** Write n = 1, 2, 3, 4 and the answers. Patterns in the answers often reveal the recurrence or the greedy rule.
2. **Simplify.** Drop a constraint: 1D instead of 2D, no duplicates, k = 1. Solve that, then add the constraint back.
3. **Ask what you would precompute.** If you had a magic table (prefix sums, next greater index, sorted order, counts), would the problem become easy?
4. **Reverse the problem.** Process from the end, burst the last balloon instead of the first, add edges instead of deleting them, count the complement.
5. **Change the representation.** An array of values in 1..n is a graph `i → a[i]`. A string is a path. A grid is a graph.
6. **Fix one thing.** Fix the left end, the middle element, or the last choice; then the rest is often a known sub-problem (3Sum fixes one element and becomes 2Sum).
7. **Guess the answer's monotonicity.** If "x works" implies "x+1 works", binary search the answer.

## Worked walkthrough

Problem: given an array of positive integers and k, find the minimum length of a contiguous subarray with sum ≥ k.

```text
Read:        "contiguous subarray", "minimum length", "positive integers"
Constraints: n up to 10^5  ->  need O(n) or O(n log n)
Brute force: all (l, r) pairs, O(n^2) with running sums -> too slow
Waste:       when [l, r] already has sum >= k, every [l, r'] with r' > r
             is longer, so never useful; and sums only grow as r grows
Signal:      positive values + contiguous + min length -> variable sliding window
Check:       growing the window increases the sum (monotone) -> window is valid
Result:      O(n) two-pointer window
```

If the values could be negative, the "sum only grows" check fails, so you would switch to prefix sums with a monotonic deque. That habit of checking the precondition is the whole game.

```diagram
{"type":"mindmap","center":"New problem","width":560,"branches":[
 {"label":"1. Read constraints","items":["n ≤ 20 → 2^n","n ≤ 5000 → n^2","n ≤ 1e5 → n log n","values 1..n → index hash"],"hl":true},
 {"label":"2. Brute force","items":["Say it out loud","Find the repeated work","Remove one loop"]},
 {"label":"3. Match signals","items":["contiguous → window","sorted → pointers / BS","next greater → stack","deps → topo sort","count ways → DP"]},
 {"label":"4. Check precondition","items":["Window: monotone validity","BS: monotone predicate","Greedy: exchange proof","DP: no cycles in states"]},
 {"label":"5. When stuck","items":["Small cases by hand","Drop a constraint","Precompute a table","Reverse / reframe","Fix one element"]},
 {"label":"6. Verify","items":["Trace a tiny input","Empty, one, duplicates","Negatives, overflow","State time and space"]}],
 "caption":"The whole lesson on one page: constraints and signals propose a pattern, the precondition check confirms it."}
```

> [!PITFALL] Pattern-matching on keywords alone
> "Subarray sum" does not always mean sliding window and "shortest path" does not always mean BFS. Weights, negative numbers, or a non-monotone condition silently break the pattern; the precondition check is what separates a guess from an approach.

> [!DEEP] Why the constraint table works, and where it lies
> The 10^8 simple operations per second rule is a budget for tight C++ loops with cache-friendly access. Hash maps, recursion and pointer chasing cost 5–20× more per operation, so an O(n log n) solution with a heavy hash map at n = 10^6 can still time out.
>
> - Interviewers at FAANG often hide the target: "n can be large" or "follow-up: the input is a stream". A stream forbids sorting and random access, which rules out two pointers on sorted data and pushes you to hashing, heaps, or sliding windows.
> - The constraint can also be on the values, not n: "values ≤ 10^4" invites counting sort or a DP over values (knapsack), while "values up to 10^9" forces coordinate compression or binary search over the value range.

### Interview angle

Narrate the process: constraints → brute force → waste → pattern → precondition check → code → test on a small case and an edge case (empty, one element, all equal, negatives).

Interviewers reward the reasoning even when you need a hint. Silent coding of a memorised answer earns less than a clear derivation.

### Practice

- [Two Sum](https://leetcode.com/problems/two-sum/) — Easy
- [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) — Easy
- [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) — Medium
- [Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/) — Medium
- [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) — Medium
- [Course Schedule](https://leetcode.com/problems/course-schedule/) — Medium
- [Coin Change](https://leetcode.com/problems/coin-change/) — Medium
- [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) — Hard

> [!REMEMBER]
> - Constraints first: they set the target complexity before you pick an algorithm.
> - Optimal = brute force minus its repeated work.
> - A signal proposes a pattern; its precondition (monotone, sorted, non-negative, no cycles) confirms it.

### Check yourself
- n ≤ 10^5: which complexities are acceptable? :: O(n) or O(n log n); O(n^2) is about 10^10 operations, far too slow.
- n ≤ 20 suggests which family of approaches? :: Exponential over subsets: backtracking or bitmask DP, O(2^n · n).
- What is the first question to ask after writing a brute force? :: What work does it repeat? Remove that repetition with precomputation, a data structure, or memoisation.
- Name four techniques for getting unstuck. :: Solve small cases by hand, simplify a constraint, ask what you would precompute, reverse the problem (also: change representation, fix one element).
- Why must you check a pattern's precondition? :: Signals can mislead; e.g. sliding window on sums needs non-negative values, otherwise shrinking/growing is not monotone.

### Flashcards
- Signal: "minimise the maximum" or "smallest capacity that works" → which pattern? :: Binary search on the answer with a monotone feasibility check.
- Signal: contiguous subarray/substring, longest or shortest satisfying a condition → which pattern? :: Variable-size sliding window (if validity is monotone), else prefix sums.
- Signal: subarray sum equals k with negative numbers → which pattern? :: Prefix sum + hashmap of prefix counts.
- Signal: next greater/smaller element → which pattern? :: Monotonic stack.
- Signal: prerequisites / dependencies / ordering → which pattern? :: Topological sort (Kahn's BFS or DFS post-order).
- Signal: shortest path with unweighted edges vs non-negative weights → which patterns? :: BFS for unweighted; Dijkstra for non-negative weights.
- Signal: generate all subsets/permutations/combinations → which pattern? :: Backtracking (choose, explore, unchoose).
- Constraint n ≤ 5000 → target complexity? :: O(n^2), typical of 2D DP or all-pairs.

# 2. Two pointers
<!-- mins: 12 | tags: dsa, patterns, two-pointers, arrays -->

> [!TLDR]
> Signal: sorted array (or sortable), pair/triple with a target, in-place compaction, or partition. Pattern: two indices that only move inward or forward.
> Key insight: in sorted order, one comparison proves a whole row or column of the n×n pair grid useless, so O(n) steps cover all O(n^2) pairs.

> [!DEF] Two pointers
> An array technique that walks two indices through the data, each only ever moving in one direction, so the pair of positions changes in O(1) per step and the whole scan is O(n). The indices start either at opposite ends and move inward, or both at the start with one running ahead of the other.
> *Example:* in sorted [1, 3, 4, 6] with target 7, l=0 and r=3 give 1+6=7 on the first check.

> [!DEF] Dutch national flag partition
> An in-place, one-pass algorithm that rearranges an array into three groups (less than, equal to, greater than a pivot value) using three indices lo, mid and hi. Named after the three-striped Dutch flag.
> *Example:* [2, 0, 1, 2, 0] becomes [0, 0, 1, 2, 2].

Many array problems ask about pairs. Checking every pair is O(n^2). Two pointers checks the same pairs implicitly in O(n), by using order (sorting) to discard many pairs per step.

## When to reach for it

> [!KEY] Signals for two pointers
> - The array is **sorted**, or sorting it does not break the problem (you need values, not original indices).
> - You need a **pair or triple** meeting a target: sum, difference, closest.
> - You must modify an array **in place** with O(1) extra space: remove duplicates, move zeroes, compact.
> - You need to **partition** by a predicate: evens/odds, three colours, less/equal/greater than pivot.
> - A palindrome or symmetric check: compare from both ends.
> - Two sorted sequences must be merged or intersected.

## Core idea

**Opposite ends.** Put `l` at the start and `r` at the end of a sorted array. If `a[l] + a[r]` is too small, then `a[l]` paired with anything at or left of `r` is also too small, so `a[l]` is useless: move `l` right. Symmetrically, if too big, `a[r]` is useless: move `r` left.

Picture the n×n grid of all pairs. Each step deletes a whole row or column of that grid, so after at most n steps every pair has been either checked or proven useless. That is why it is correct and O(n).

**Same direction (read/write).** A fast `read` pointer scans every element; a slow `write` pointer marks where the next kept element goes. Everything before `write` is the finished answer. Brute force would shift elements on every deletion (O(n^2)); this does one pass.

> [!DEF] Invariant
> A statement about the program's state that is true before the loop starts and stays true after every iteration. You use it to prove the loop correct: when the loop ends, the invariant plus the exit condition give the answer.
> *Example:* "everything in a[0..w) is a kept element, in original order" for the read/write compaction loop.

**Partition.** Maintain regions with invariants, e.g. `[0, lo)` all zeros, `[lo, mid)` all ones, `(hi, n)` all twos, `[mid, hi]` unknown. Each step shrinks the unknown region by one.

## Template

```cpp
// 1) Opposite ends on a sorted array: find pair with sum == target
int l = 0, r = (int)a.size() - 1;
while (l < r) {
    long long s = (long long)a[l] + a[r];
    if (s == target) { /* record (l, r) */ ++l; --r; }
    else if (s < target) ++l;   // a[l] too small for every remaining partner
    else --r;                   // a[r] too big for every remaining partner
}

// 2) Same direction: keep elements satisfying keep(), in order, in place
int w = 0;                      // a[0..w) is the compacted result
for (int rd = 0; rd < (int)a.size(); ++rd)
    if (keep(a[rd])) a[w++] = a[rd];
// new logical size is w

// 3) Partition into three groups (Dutch national flag), values 0/1/2
int lo = 0, mid = 0, hi = (int)a.size() - 1;
while (mid <= hi) {
    if (a[mid] == 0) swap(a[lo++], a[mid++]);
    else if (a[mid] == 1) ++mid;
    else swap(a[mid], a[hi--]); // don't advance mid: swapped-in value is unchecked
}
```

## Worked example

**3Sum** ([LeetCode 15](https://leetcode.com/problems/3sum/)): return all unique triples summing to 0.

Brute force: three nested loops, O(n^3), plus a set to remove duplicate triples.

Insight: fix the smallest element `a[i]`. The rest is "find pairs summing to `-a[i]`" in the sorted suffix: exactly the opposite-ends template. That gives O(n^2), with duplicates skipped by comparing to the previous value instead of using a set.

```cpp
vector<vector<int>> threeSum(vector<int>& nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> res;
    int n = nums.size();
    for (int i = 0; i < n - 2; ++i) {
        if (i > 0 && nums[i] == nums[i - 1]) continue; // same first value -> same triples
        if (nums[i] > 0) break;                        // smallest > 0: sum can't be 0
        int l = i + 1, r = n - 1;
        while (l < r) {
            int s = nums[i] + nums[l] + nums[r];
            if (s < 0) ++l;
            else if (s > 0) --r;
            else {
                res.push_back({nums[i], nums[l], nums[r]});
                ++l; --r;
                while (l < r && nums[l] == nums[l - 1]) ++l; // skip duplicate seconds
                while (l < r && nums[r] == nums[r + 1]) --r; // skip duplicate thirds
            }
        }
    }
    return res;
}
```

```text
nums sorted: [-4, -1, -1, 0, 1, 2]
i=0 (-4): sums -3, -4, ... all < 0, l walks up to r. nothing
i=1 (-1): l=2(-1) r=5(2): sum 0  -> [-1,-1,2]; l=3 r=4
          l=3(0)  r=4(1): sum 0  -> [-1,0,1];  l=4 r=3 stop
i=2 (-1): equals nums[1] -> skip
i=3 (0):  l=4(1) r=5(2): sum 3 > 0 -> r=4, stop
result: [[-1,-1,2], [-1,0,1]]
```

```diagram
{"type":"array","title":"3Sum on sorted [-4,-1,-1,0,1,2]: fix i, two pointers on the rest","rows":[{"label":"nums","cells":[-4,-1,-1,0,1,2]}],
 "pointers":[{"at":0,"label":"i"},{"at":1,"label":"L"},{"at":5,"label":"R"}],
 "steps":[
  {"rows":[{"label":"nums","cells":[-4,-1,-1,0,1,2],"hl":[0]}],"pointers":[{"at":0,"label":"i"},{"at":1,"label":"L"},{"at":5,"label":"R"}],"note":"i=0: -4 + (-1) + 2 = -3 < 0, so L must grow. Even the best pair (1, 2) gives -1, so L walks into R with no triple."},
  {"rows":[{"label":"nums","cells":[-4,-1,-1,0,1,2],"dim":[0],"hl":[1]}],"pointers":[{"at":1,"label":"i"},{"at":2,"label":"L"},{"at":5,"label":"R"}],"note":"i=1 (-1): target for the pair is +1. -1 + 2 = 1: found [-1,-1,2]."},
  {"rows":[{"label":"nums","cells":[-4,-1,-1,0,1,2],"dim":[0],"ok":[1,2,5]}],"pointers":[{"at":1,"label":"i"},{"at":2,"label":"L"},{"at":5,"label":"R"}],"note":"Record it, then move BOTH pointers: keeping either one with a new partner cannot hit the same sum without a duplicate."},
  {"rows":[{"label":"nums","cells":[-4,-1,-1,0,1,2],"dim":[0],"ok":[1,3,4]}],"pointers":[{"at":1,"label":"i"},{"at":3,"label":"L"},{"at":4,"label":"R"}],"note":"L=3, R=4: 0 + 1 = 1. Found [-1,0,1]. Next L=4 > R=3, the inner loop stops."},
  {"rows":[{"label":"nums","cells":[-4,-1,-1,0,1,2],"dim":[0,1],"bad":[2]}],"pointers":[{"at":2,"label":"i"}],"note":"i=2 has the same value as i=1, so it would produce the same triples: skip it."},
  {"rows":[{"label":"nums","cells":[-4,-1,-1,0,1,2],"dim":[0,1,2],"hl":[3]}],"pointers":[{"at":3,"label":"i"},{"at":4,"label":"L"},{"at":5,"label":"R"}],"note":"i=3 (0): 1 + 2 = 3 > 0, so R moves left, meets L, done. Answer [[-1,-1,2],[-1,0,1]] in O(n^2)."}]}
```

## Variations & traps

- **Container With Most Water:** move the pointer at the *shorter* wall. The area with that wall can never improve by moving the taller one, so the shorter wall is useless.
- **Trapping Rain Water:** move the side with the smaller max; its water level is decided by its own max because the other side is guaranteed at least as tall.
- **Closest sum:** same loop, track `min |s - target|`.
- **kSum:** fix k−2 elements with loops, two pointers for the last two: O(n^(k−1)).

> [!PITFALL] Traps
> - **Need original indices?** Sorting destroys them. Two Sum on an unsorted array wants a hashmap, not two pointers.
> - **Overflow:** sums of two ints near 2^31 overflow; use `long long`.
> - **Dutch flag bug:** after swapping with `hi`, do not advance `mid`.
> - **Duplicate answers:** skip equal neighbours *after* recording a match, and compare `nums[i]` with `nums[i-1]` (not `nums[i+1]`), or you skip valid triples like [-1,-1,2].

> [!DEEP] Proof sketch and FAANG variants
> Invariant: every pair (x, y) with x < l or y > r has been either checked or proven not to be an answer. If `a[l] + a[r] < target`, then for every y ≤ r, `a[l] + a[y] ≤ a[l] + a[r] < target`, so row l of the pair grid is eliminated; symmetric for r. Each step removes a row or column, so at most n−1 steps.
>
> - **3Sum Smaller** (count triples with sum < target): when `a[i]+a[l]+a[r] < target`, all `r − l` pairs (l, l+1..r) qualify at once; add `r − l` and move l. This counting trick appears in many "count pairs" problems.
> - **3Sum is believed to need ~n^2 time** (the 3SUM conjecture); interviewers accept O(n^2) as optimal.
> - **Two Sum unsorted:** sort + pointers is O(n log n) and loses indices; a hashmap is O(n). Pick by what the question returns.

### Practice

- [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) — Easy
- [Move Zeroes](https://leetcode.com/problems/move-zeroes/) — Easy
- [Squares of a Sorted Array](https://leetcode.com/problems/squares-of-a-sorted-array/) — Easy
- [Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) — Medium
- [3Sum](https://leetcode.com/problems/3sum/) — Medium
- [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) — Medium
- [Sort Colors](https://leetcode.com/problems/sort-colors/) — Medium
- [4Sum](https://leetcode.com/problems/4sum/) — Medium
- [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) — Hard

> [!REMEMBER]
> - Sorted + pair/triple target → opposite-end pointers; each move discards a row or column of pairs.
> - In-place compaction → read/write pointers; partition → lo/mid/hi with region invariants.
> - kSum = sort, fix k−2 elements, two pointers for the last two; skip duplicates by neighbour comparison.

### Check yourself
- Why can you move `l` right when `a[l] + a[r] < target` in a sorted array? :: Every partner of `a[l]` still in range is ≤ `a[r]`, so all those sums are also too small; `a[l]` cannot be in any answer.
- How does 3Sum reach O(n^2)? :: Sort, fix the first element, and solve 2Sum on the suffix with opposite-end pointers; skip equal neighbours to avoid duplicate triples.
- In Container With Most Water, which pointer moves and why? :: The shorter wall's pointer; with it fixed, any narrower container has area ≤ current, so it is useless.
- In the Dutch national flag loop, why not advance `mid` after swapping with `hi`? :: The element swapped in from `hi` has not been examined yet.

### Flashcards
- Signal: sorted array, pair with target sum, O(1) space → which pattern? :: Two pointers from opposite ends.
- Signal: remove/compact elements in place keeping order → which pattern? :: Same-direction read/write pointers.
- Signal: partition array into 3 classes in one pass → which pattern? :: Dutch national flag (lo/mid/hi pointers).
- Signal: unique triples summing to target → which pattern? :: Sort + fix one + two pointers, skip duplicates by neighbour comparison.
- Two Sum unsorted, return indices → two pointers? :: No; sorting loses indices. Use a hashmap of value to index.
- Why is opposite-ends two pointers correct? :: Each move discards a whole row/column of the pair grid that cannot contain an answer.

# 3. Sliding window: fixed size
<!-- mins: 10 | tags: dsa, patterns, sliding-window -->

> [!TLDR]
> Signal: "every subarray/substring of length k", anagram of a pattern, take k from the ends. Pattern: fixed-size sliding window.
> Key insight: neighbouring windows share k−1 elements, so add the one entering, remove the one leaving, and keep an invertible aggregate (sum, counts) in O(1) per step.

> [!DEF] Sliding window
> A technique for problems about contiguous subarrays or substrings: keep a summary of the current block [l, r] and update it as the block's ends move forward, instead of recomputing each block from scratch.

> [!DEF] Fixed-size sliding window
> A sliding window whose length stays exactly k: each step adds the element entering on the right and removes the one leaving on the left, so all n−k+1 windows are visited in O(n) total.
> *Example:* sums of length-3 windows of [2, 1, 5, 1, 3]: 8, then 8 − 2 + 1 = 7, then 7 − 1 + 3 = 9.

> [!DEF] Invertible aggregate
> A summary of a collection (sum, count, frequency table) from which you can remove one element's contribution exactly, using only the summary and that element. Max and min are not invertible: after removing the max you cannot know the new max without rescanning.
> *Example:* a sum of 10 with an outgoing 4 becomes 6.

When the question is about every contiguous block of exactly k elements, recomputing each block from scratch costs O(n·k). Neighbouring windows share k−1 elements, so you only need to add the one entering and remove the one leaving.

## When to reach for it

> [!KEY] Signals for a fixed window
> - "Subarray/substring **of length k**", "every window of size k", "k consecutive days".
> - Anagram/permutation of a pattern inside a string: the window size equals the pattern length.
> - "Take k from the ends" problems: the kept middle is a fixed window of size n−k.
> - n is large (10^5) and k can be large too, so O(n·k) is too slow.

## Core idea

Maintain an aggregate (sum, counts, number of distinct values) for the current window `[r-k+1, r]`. When `r` advances, add `a[r]`, remove `a[r-k]`. Each element enters once and leaves once, so the total work is O(n) times the cost of an update.

This works whenever the aggregate is **invertible** or incrementally maintainable: sums (subtract), frequency counts (decrement), distinct counts (decrement and check zero). Max/min are not invertible (removing the max, what is the new max?); that needs the monotonic deque from a later lesson.

## Template

```cpp
// Fixed window of size k: maintain an aggregate incrementally
long long sum = 0, best = LLONG_MIN;
for (int r = 0; r < n; ++r) {
    sum += a[r];                           // element entering the window
    if (r >= k) sum -= a[r - k];           // element leaving the window
    if (r >= k - 1) best = max(best, sum); // window [r-k+1, r] is complete
}

// Frequency-count version (strings over 'a'..'z')
array<int, 26> cnt{};
for (int r = 0; r < n; ++r) {
    cnt[s[r] - 'a']++;
    if (r >= k) cnt[s[r - k] - 'a']--;
    if (r >= k - 1) { /* evaluate window using cnt */ }
}
```

## Worked example

**Find All Anagrams in a String** ([LeetCode 438](https://leetcode.com/problems/find-all-anagrams-in-a-string/)): return start indices of all substrings of `s` that are anagrams of `p`.

Brute force: for each start, count or sort the substring of length `|p|` and compare: O(n·k) or O(n·k log k).

Insight: an anagram has the same length as `p`, so the window size is fixed at `k = |p|`. Two strings are anagrams iff their letter counts match. Keep the window's counts up to date in O(1) per step and compare 26 counters: O(26·n).

```cpp
vector<int> findAnagrams(string s, string p) {
    int n = s.size(), k = p.size();
    vector<int> res;
    if (k > n) return res;
    array<int, 26> need{}, have{};
    for (char c : p) need[c - 'a']++;
    for (int r = 0; r < n; ++r) {
        have[s[r] - 'a']++;                          // add incoming char
        if (r >= k) have[s[r - k] - 'a']--;          // drop outgoing char
        if (r >= k - 1 && have == need) res.push_back(r - k + 1);
    }
    return res;
}
```

```text
s = "cbaebabacd", p = "abc", k = 3
r=2 window "cba" counts a1 b1 c1 == need -> push 0
r=3 "bae"  no      r=4 "aeb"  no      r=5 "eba"  no
r=6 "bab"  no      r=7 "aba"  no
r=8 "bac"  a1 b1 c1 == need -> push 6
r=9 "acd"  no
answer: [0, 6]
```

```diagram
{"type":"array","title":"Anagrams of \"abc\" in \"cbaebabacd\" (k = 3)","rows":[{"label":"s","cells":["c","b","a","e","b","a","b","a","c","d"]}],
 "window":{"from":0,"to":2,"label":"a1 b1 c1"},
 "steps":[
  {"rows":[{"label":"s","cells":["c","b","a","e","b","a","b","a","c","d"],"ok":[0,1,2]}],"window":{"from":0,"to":2,"label":"a1 b1 c1 = need"},"pointers":[{"at":2,"label":"r"}],"note":"r=2: the first full window. Its counts equal need (a1 b1 c1), so push start 0."},
  {"window":{"from":1,"to":3,"label":"a1 b1 e1"},"pointers":[{"at":3,"label":"r"}],"note":"r=3: add 'e', drop s[0]='c'. Two counters change, nothing else is recomputed. 'e' is extra: no match."},
  {"window":{"from":2,"to":4,"label":"a1 b1 e1"},"pointers":[{"at":4,"label":"r"}],"note":"r=4: add 'b', drop 'b'. Still contains 'e': no match."},
  {"window":{"from":4,"to":6,"label":"a1 b2"},"pointers":[{"at":6,"label":"r"}],"note":"r=5 'eba' fails on 'e'; r=6 'bab' has b2 and no c: no match."},
  {"window":{"from":5,"to":7,"label":"a2 b1"},"pointers":[{"at":7,"label":"r"}],"note":"r=7: 'aba' has a2: no match."},
  {"rows":[{"label":"s","cells":["c","b","a","e","b","a","b","a","c","d"],"ok":[6,7,8]}],"window":{"from":6,"to":8,"label":"a1 b1 c1 = need"},"pointers":[{"at":8,"label":"r"}],"note":"r=8: add 'c', drop 'b'. Counts equal need again: push start 6."},
  {"window":{"from":7,"to":9,"label":"a1 c1 d1"},"pointers":[{"at":9,"label":"r"}],"note":"r=9: 'acd' has a 'd': no match. Answer [0, 6] after n steps of O(26) work."}]}
```

To make each step strictly O(1), track `matches` = number of letters whose counts agree, and update it only for the two letters that changed. That is an optimisation, not a different idea.

## Variations & traps

- **Take from both ends (Max Points from Cards):** taking k cards from the ends equals leaving a contiguous window of n−k cards. Minimise that window's sum.
- **Contains Duplicate II:** keep a hash set of the last k elements; it is a fixed window of values, not sums.
- **Distinct count in window:** keep a hashmap of counts; increment distinct when a count goes 0→1, decrement when 1→0.
- **Circular array:** iterate `r` over `2n` and index with `r % n`, or append the array to itself.
- **Multi-length steps:** Substring with Concatenation of All Words slides by word length, run once per offset in `[0, wordLen)`.

> [!PITFALL] Traps
> - **Window max/min:** not invertible; removing the max leaves you not knowing the new max. Use a monotonic deque.
> - **Off-by-one:** the window is complete when `r >= k - 1`, and the element leaving is `a[r - k]`.
> - **k > n:** there is no full window; return early (the anagram code guards `k > n`).

> [!DEEP] O(1) per step and rolling hashes
> Comparing two 26-counters costs O(26) per step. The `matches` trick keeps the number of letters whose counts agree; when a letter's count changes, it can only flip that letter between agree/disagree, so `matches` changes by at most 1 per touched letter. A window is an anagram iff `matches == 26`.
>
> The same idea generalises to any fixed window over a sequence: Rabin–Karp keeps a polynomial rolling hash, subtracting the outgoing character times `base^(k-1)`, multiplying the result by `base` and adding the new character, giving linear expected-time substring search.
>
> FAANG follow-ups: "what if the alphabet is Unicode?" (switch to a hashmap of counts plus a distinct-mismatch counter), and "what if the stream is infinite?" (only a ring buffer of the last k items is needed).

### Practice

- [Maximum Average Subarray I](https://leetcode.com/problems/maximum-average-subarray-i/) — Easy
- [Contains Duplicate II](https://leetcode.com/problems/contains-duplicate-ii/) — Easy
- [Maximum Number of Vowels in a Substring of Given Length](https://leetcode.com/problems/maximum-number-of-vowels-in-a-substring-of-given-length/) — Medium
- [Permutation in String](https://leetcode.com/problems/permutation-in-string/) — Medium
- [Find All Anagrams in a String](https://leetcode.com/problems/find-all-anagrams-in-a-string/) — Medium
- [Maximum Points You Can Obtain from Cards](https://leetcode.com/problems/maximum-points-you-can-obtain-from-cards/) — Medium
- [Maximum Sum of Distinct Subarrays With Length K](https://leetcode.com/problems/maximum-sum-of-distinct-subarrays-with-length-k/) — Medium
- [Substring with Concatenation of All Words](https://leetcode.com/problems/substring-with-concatenation-of-all-words/) — Hard

> [!REMEMBER]
> - Fixed window = add `a[r]`, remove `a[r-k]`, evaluate once `r >= k-1`.
> - Works only for invertible aggregates (sums, counts); max/min need a monotonic deque.
> - "Take k from the ends" is a fixed window of n−k in the middle.

### Check yourself
- Why is fixed-window sliding O(n) instead of O(n·k)? :: Each step adds one element and removes one; every element is processed twice in total.
- Which aggregates can a plain fixed window maintain cheaply? :: Invertible ones: sums, counts, distinct counts. Not max/min (use a monotonic deque).
- Taking exactly k cards from either end of an array maximises what complementary quantity? :: It minimises the sum of the contiguous middle window of size n−k.
- At index r, which element leaves a window of size k? :: `a[r - k]`; the window is `[r-k+1, r]` and is complete once `r >= k-1`.

### Flashcards
- Signal: "every subarray of length k" / "k consecutive" → which pattern? :: Fixed-size sliding window with an incrementally maintained aggregate.
- Signal: find anagrams/permutations of p inside s → which pattern? :: Fixed window of size |p| with 26-letter counts.
- Signal: take k items from the two ends → which pattern? :: Complement: fixed window of size n−k in the middle.
- Signal: max of every window of size k → which pattern? :: Monotonic deque (max is not invertible).
- Signal: duplicate within distance k → which pattern? :: Fixed window hash set of the last k values.

# 4. Sliding window: variable size
<!-- mins: 14 | tags: dsa, patterns, sliding-window, two-pointers -->

> [!TLDR]
> Signal: longest/shortest contiguous substring or subarray satisfying a condition, or "count subarrays where...". Pattern: variable window, grow right, shrink left.
> Key insight: if validity is monotone (an invalid window stays invalid when grown), the best left end never moves back, so both pointers move only forward: O(n).

> [!DEF] Variable-size sliding window
> A sliding window whose length changes: the right end advances one step at a time and the left end moves forward only as far as needed to keep (or test) a condition. It finds the longest or shortest valid contiguous block in O(n) when validity is monotone.
> *Example:* longest substring of "abcabcbb" with no repeated letter: the window grows to "abc", then drops letters from the left whenever a repeat enters.

> [!DEF] Amortised cost
> The average cost per operation over a whole sequence of operations, as opposed to the worst cost of a single operation. One step may be expensive, but if the total over n steps is O(n), each step is O(1) amortised.
> *Example:* in a variable window, one step's inner while loop may remove many elements, but each element is removed at most once in total.

Here the question is "the longest (or shortest) contiguous piece that satisfies a condition". Checking all O(n^2) windows is too slow. The variable window grows on the right and shrinks on the left, visiting only O(n) windows, and still never misses the optimum.

## When to reach for it

> [!KEY] Signals for a variable window
> - "Longest/shortest **substring/subarray** such that ..." (at most k distinct, no repeats, sum ≥ target, at most k flips).
> - "Count subarrays where ..." with a condition that only gets *harder* to satisfy as the window grows (or only easier).
> - Values are **non-negative** when the condition is about sums or products.
> - "Exactly k" of something: use `atMost(k) - atMost(k-1)`.

## Core idea

The precondition is **monotonicity**: if window `[l, r]` is invalid (too many distinct, sum too large), then any larger window containing it is also invalid. Equivalently, shrinking a valid window keeps it valid.

Given that, for each right end `r`, the best left end `l(r)` never moves backwards as `r` increases. So both pointers only move forward, each at most n times: O(n) total, versus O(n^2) for trying every `(l, r)`.

For "longest valid": extend `r`, then shrink `l` *while invalid*. After the loop, `[l, r]` is the longest valid window ending at `r`.

For "shortest valid": extend `r`, then shrink `l` *while valid*, recording the length before each shrink.

For **counting** under an "at most" condition: every window `[l', r]` with `l' ≥ l` is valid, so add `r - l + 1` subarrays ending at `r`.

**Exactly K trick.** "Exactly k distinct" is not monotone (adding an element can move you from invalid to valid to invalid). But `count(exactly k) = count(at most k) − count(at most k−1)`, and "at most" is monotone.

## Template

```cpp
// Longest window satisfying a monotone condition
int l = 0, best = 0;
for (int r = 0; r < n; ++r) {
    add(a[r]);                          // extend window to include r
    while (invalid()) remove(a[l++]);   // shrink until valid again
    best = max(best, r - l + 1);        // longest valid window ending at r
}

// Shortest window satisfying a condition (e.g. sum >= target, non-negative values)
int l2 = 0, shortest = INT_MAX;
for (int r = 0; r < n; ++r) {
    add(a[r]);
    while (valid()) {                   // try to shrink while still valid
        shortest = min(shortest, r - l2 + 1);
        remove(a[l2++]);
    }
}

// Count subarrays with at most K distinct values; exactly K = atMost(K) - atMost(K-1)
long long atMost(const vector<int>& a, int K) {
    unordered_map<int, int> cnt;
    long long total = 0;
    for (int l = 0, r = 0; r < (int)a.size(); ++r) {
        if (cnt[a[r]]++ == 0) --K;      // new distinct value uses one unit of budget
        while (K < 0)
            if (--cnt[a[l++]] == 0) ++K;
        total += r - l + 1;             // windows [l..r], [l+1..r], ..., [r..r]
    }
    return total;
}
```

## Worked example

**Longest Substring Without Repeating Characters** ([LeetCode 3](https://leetcode.com/problems/longest-substring-without-repeating-characters/)).

Brute force: every substring, check uniqueness: O(n^3), or O(n^2) with a running set.

Insight: if `s[l..r]` contains a repeat, any longer string containing it also does (monotone). So when adding `s[r]` creates a duplicate, shrink from the left until that character's count is back to 1. Everything in between is valid.

```cpp
int lengthOfLongestSubstring(const string& s) {
    array<int, 256> cnt{};
    int l = 0, best = 0;
    for (int r = 0; r < (int)s.size(); ++r) {
        unsigned char c = s[r];
        cnt[c]++;
        while (cnt[c] > 1) cnt[(unsigned char)s[l++]]--; // evict until c is unique
        best = max(best, r - l + 1);
    }
    return best;
}
```

```text
s = "abcabcbb"
r=0 a  window "a"     best 1
r=1 b  window "ab"    best 2
r=2 c  window "abc"   best 3
r=3 a  dup a -> drop 'a' (l=1)      window "bca"  3
r=4 b  dup b -> drop 'b' (l=2)      window "cab"  3
r=5 c  dup c -> drop 'c' (l=3)      window "abc"  3
r=6 b  dup b -> drop a, b (l=5)     window "cb"   3
r=7 b  dup b -> drop c, b (l=7)     window "b"    3
answer 3
```

```diagram
{"type":"array","title":"Longest substring without repeats: \"abcabcbb\"","rows":[{"label":"s","cells":["a","b","c","a","b","c","b","b"]}],
 "steps":[
  {"window":{"from":0,"to":0,"label":"best 1"},"pointers":[{"at":0,"label":"l, r"}],"note":"r=0: 'a' is new. Window \"a\" is valid, best = 1."},
  {"rows":[{"label":"s","cells":["a","b","c","a","b","c","b","b"],"ok":[0,1,2]}],"window":{"from":0,"to":2,"label":"best 3"},"pointers":[{"at":0,"label":"l"},{"at":2,"label":"r"}],"note":"r=1, r=2: 'b' and 'c' are new, only r moves. Window \"abc\", best = 3."},
  {"rows":[{"label":"s","cells":["a","b","c","a","b","c","b","b"],"bad":[0],"hl":[3]}],"window":{"from":0,"to":3,"label":"a twice"},"pointers":[{"at":0,"label":"l"},{"at":3,"label":"r"}],"note":"r=3: adding 'a' makes the window invalid. Any window that still contains both a's is invalid too (monotone)."},
  {"rows":[{"label":"s","cells":["a","b","c","a","b","c","b","b"],"dim":[0]}],"window":{"from":1,"to":3,"label":"best 3"},"pointers":[{"at":1,"label":"l"},{"at":3,"label":"r"}],"note":"Shrink: drop s[0]='a'. Valid again: \"bca\", length 3. l never moves back."},
  {"rows":[{"label":"s","cells":["a","b","c","a","b","c","b","b"],"dim":[0,1,2]}],"window":{"from":3,"to":5,"label":"best 3"},"pointers":[{"at":3,"label":"l"},{"at":5,"label":"r"}],"note":"r=4, r=5: each new char repeats the oldest one, so l advances by one each time: \"cab\", then \"abc\"."},
  {"rows":[{"label":"s","cells":["a","b","c","a","b","c","b","b"],"dim":[0,1,2,3,4],"hl":[6]}],"window":{"from":5,"to":6,"label":"len 2"},"pointers":[{"at":5,"label":"l"},{"at":6,"label":"r"}],"note":"r=6: 'b' repeats s[4]. Drop 'a' and 'b' (l=5). Window \"cb\"."},
  {"rows":[{"label":"s","cells":["a","b","c","a","b","c","b","b"],"dim":[0,1,2,3,4,5,6],"hl":[7]}],"window":{"from":7,"to":7,"label":"len 1"},"pointers":[{"at":7,"label":"l, r"}],"note":"r=7: 'b' repeats s[6]. Drop 'c' and 'b' (l=7). Answer stays 3; l and r each moved ≤ n times."}]}
```

## Variations & traps

- **Longest Repeating Character Replacement:** valid iff `len - maxFreq ≤ k`. You may keep a stale `maxFreq` (never decrease it); the answer only improves when a truly larger `maxFreq` appears, so the result is still correct.
- **Max Consecutive Ones III:** "at most k zeros in the window".
- **Minimum Window Substring:** shortest-window template; track how many required characters are fully satisfied.
- **Exactly k:** Binary Subarrays With Sum, Count Nice Subarrays, Subarrays with K Different Integers all use `atMost(k) - atMost(k-1)`.

> [!PITFALL] Traps
> - **Negative numbers break sum windows.** Adding an element may *decrease* the sum, so monotonicity fails. Use prefix sums + hashmap (exact sum) or prefix sums + monotonic deque (sum ≥ k).
> - **Subarray Product Less Than K:** count with `r - l + 1`; if `k ≤ 1` the answer is 0 (guard the shrink loop, or `l` runs past `r`).
> - `unordered_map` counts left at 0 are fine; erase keys if you use `map.size()` as "distinct count".
> - **Using `if` instead of `while` to shrink:** one removal may not restore validity. In "abcb", adding the second 'b' requires dropping both 'a' and 'b'.

> [!DEEP] Why it is correct, and the hard variants
> Let `l*(r)` be the smallest left end that makes `[l, r]` valid. Monotonicity means `l*(r+1) ≥ l*(r)`: if `[l, r+1]` were valid for some `l < l*(r)`, then its sub-window `[l, r]` would be valid too, contradicting minimality. So the left pointer only needs to move forward, and total work is O(n) amortised.
>
> - **Stale maxFreq** (Character Replacement): the answer is `max over r of (r − l + 1)`, and it can only grow when `maxFreq` grows; keeping an over-estimate never produces a window longer than a truly achievable one.
> - **Shortest Subarray with Sum at Least K** (LC 862, negatives allowed): prefix sums plus a monotonic deque of increasing prefix values; a FAANG favourite precisely because the plain window fails.
> - **Minimum Window Substring** in O(n + |t|): track `formed` = number of distinct required chars whose counts are met, updated only when a count crosses its threshold.

### Practice

- [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) — Medium
- [Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/) — Medium
- [Max Consecutive Ones III](https://leetcode.com/problems/max-consecutive-ones-iii/) — Medium
- [Fruit Into Baskets](https://leetcode.com/problems/fruit-into-baskets/) — Medium
- [Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) — Medium
- [Subarray Product Less Than K](https://leetcode.com/problems/subarray-product-less-than-k/) — Medium
- [Count Number of Nice Subarrays](https://leetcode.com/problems/count-number-of-nice-subarrays/) — Medium
- [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/) — Hard
- [Subarrays with K Different Integers](https://leetcode.com/problems/subarrays-with-k-different-integers/) — Hard

> [!REMEMBER]
> - Precondition: validity is monotone in window size; with sums that means non-negative values.
> - Longest: shrink while invalid. Shortest: shrink while valid. Count: add `r − l + 1`.
> - Exactly k = atMost(k) − atMost(k−1).

### Check yourself
- What property must hold for a variable sliding window to be correct? :: Monotonicity: if a window is invalid, every window containing it is invalid (equivalently, shrinking a valid window keeps it valid).
- Why is the variable window O(n)? :: `l` and `r` only move forward, each at most n times.
- How do you count subarrays satisfying an "at most" condition? :: For each r, after shrinking, add `r - l + 1` (all valid windows ending at r).
- How do you count subarrays with exactly k distinct values? :: `atMost(k) - atMost(k-1)`, since "exactly" is not monotone but "at most" is.
- Why does a sum-based window fail with negative numbers? :: Adding an element can lower the sum, so validity is no longer monotone; use prefix sums instead.

### Flashcards
- Signal: longest substring with at most k distinct / no repeats → which pattern? :: Variable sliding window: extend right, shrink left while invalid.
- Signal: shortest subarray with sum ≥ target, positive numbers → which pattern? :: Variable window: shrink while valid, record length.
- Signal: count subarrays with exactly k of something → which pattern? :: atMost(k) − atMost(k−1) with sliding windows.
- Signal: longest run of 1s if you may flip at most k zeros → which pattern? :: Variable window with "zeros in window ≤ k".
- Signal: subarray sum condition but values can be negative → sliding window? :: No; prefix sums + hashmap (equals) or + monotonic deque (at least).
- Number of valid subarrays ending at r in an "at most" window → formula? :: r − l + 1.

# 5. Prefix sums and difference arrays
<!-- mins: 13 | tags: dsa, patterns, prefix-sum, hashing -->

> [!TLDR]
> Signal: many range sums, "subarray sum equals / divisible by k" (especially with negatives), or many range updates. Pattern: prefix sums (+ hashmap), difference arrays.
> Key insight: every subarray sum is a difference of two prefixes, so "subarray with sum k" becomes "an earlier prefix equal to run − k", which is Two Sum on prefixes.

> [!DEF] Prefix sum array
> An array whose entry i holds the total of the first i elements of another array (entry 0 is 0). Built once in O(n), it gives the sum of any contiguous range with one subtraction.
> *Example:* for a = [3, 1, 4, 2], pre = [0, 3, 4, 8, 10], and sum(a[1..2]) = pre[3] − pre[1] = 8 − 3 = 5.

> [!DEF] Difference array
> An array storing the change between neighbouring elements, d[i] = a[i] − a[i−1]. Adding v to a whole range [l, r] then touches only two entries (d[l] += v, d[r+1] −= v), and a prefix sum over d rebuilds the updated array.
> *Example:* adding 5 to positions 1..3 of a length-5 array of zeros: d = [0, 5, 0, 0, −5], whose prefix sum is [0, 5, 5, 5, 0].

Summing a range by looping costs O(length). If you answer many range queries, or test every subarray, that repeats the same additions over and over. A prefix array pays O(n) once, then every range sum is one subtraction.

## When to reach for it

> [!KEY] Signals for prefix sums
> - Many **range sum** queries on a static array (1D or 2D).
> - "Number of subarrays with sum **equal to k**", "sum divisible by k", "equal 0s and 1s": especially with **negative numbers**, where sliding windows fail.
> - "Longest subarray with sum k" (store the first index of each prefix).
> - Many **range updates** ("add v to every element in [l, r]") followed by reads: difference array.
> - "Product of array except self", "left sum equals right sum": prefix and suffix aggregates.

## Core idea

Define `pre[i]` = sum of the first i elements (`pre[0] = 0`). Then `sum(a[l..r]) = pre[r+1] - pre[l]`. Every subarray is a difference of two prefixes.

That reframes subarray questions as **pair questions on prefixes**. "Subarray ending at r with sum k" means "an earlier prefix equal to `pre[r+1] - k`". Counting earlier prefixes is a hashmap lookup: you have reduced subarray sum to Two Sum.

This works with negative numbers because it never relies on monotonic growth; it just counts matching prefixes.

**Difference array** is the inverse. Store `d[i] = a[i] - a[i-1]`. Adding v to `a[l..r]` changes only `d[l] += v` and `d[r+1] -= v`. A final prefix sum of `d` rebuilds `a`. That turns k range updates from O(k·n) into O(k + n).

## Template

```cpp
// 1) Prefix sums: sum of a[l..r] inclusive = pre[r+1] - pre[l]
vector<long long> pre(n + 1, 0);
for (int i = 0; i < n; ++i) pre[i + 1] = pre[i] + a[i];

// 2) Prefix sum + hashmap: count subarrays with sum == k
unordered_map<long long, int> seen{{0, 1}};  // empty prefix exists once
long long run = 0, count = 0;
for (int x : a) {
    run += x;                                 // prefix ending here
    auto it = seen.find(run - k);             // earlier prefix that leaves sum k
    if (it != seen.end()) count += it->second;
    seen[run]++;                              // add AFTER querying (no empty subarray)
}

// 3) Difference array: many "add v to a[l..r]" then read all
vector<long long> d(n + 1, 0);
// for each update (l, r, v):
d[l] += v; d[r + 1] -= v;
for (int i = 1; i < n; ++i) d[i] += d[i - 1]; // d[i] is now the total added to a[i]

// 4) 2D prefix: P[i+1][j+1] = sum of rectangle (0,0)..(i,j)
// sum(r1,c1,r2,c2) = P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]
```

## Worked example

**Subarray Sum Equals K** ([LeetCode 560](https://leetcode.com/problems/subarray-sum-equals-k/)): count contiguous subarrays summing to k. Values may be negative.

Brute force: for each l, extend r with a running sum: O(n^2). Too slow for n = 2·10^4 in some variants and always the wrong pattern.

Why not a sliding window? With negatives, adding an element can decrease the sum, so you cannot decide which way to move `l`.

Insight: `sum(l..r) = P(r) - P(l-1) = k` ⇔ `P(l-1) = P(r) - k`. Walking left to right, count how many earlier prefixes equal `P(r) - k`. A hashmap gives O(1) per step: O(n) total.

```cpp
int subarraySum(vector<int>& nums, int k) {
    unordered_map<long long, int> seen;
    seen[0] = 1;                     // prefix of length 0
    long long run = 0;
    int count = 0;
    for (int x : nums) {
        run += x;
        auto it = seen.find(run - k);
        if (it != seen.end()) count += it->second;
        seen[run]++;
    }
    return count;
}
```

```text
nums = [3, 4, 7, 2, -3, 1, 4, 2], k = 7     seen starts {0:1}
x=3   run=3   need -4  no                   seen +3
x=4   run=7   need 0   yes(1)  count=1      [3,4]
x=7   run=14  need 7   yes(1)  count=2      [7]
x=2   run=16  need 9   no
x=-3  run=13  need 6   no
x=1   run=14  need 7   yes(1)  count=3      [7,2,-3,1]
x=4   run=18  need 11  no
x=2   run=20  need 13  yes(1)  count=4      [1,4,2]
answer 4
```

```diagram
{"type":"array","title":"Subarray Sum Equals K (k = 7): count earlier prefixes equal to run − 7","rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2]},{"label":"run","cells":[3]}],
 "steps":[
  {"rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2]},{"label":"run","cells":[3]}],"pointers":[{"at":0,"label":"r"}],"note":"run = 3, need 3 − 7 = −4. seen = {0}: no match. Insert 3."},
  {"rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2],"ok":[0,1]},{"label":"run","cells":[3,7],"hl":[1]}],"pointers":[{"at":1,"label":"r"}],"window":{"from":0,"to":1,"label":"count 1"},"note":"run = 7, need 0: the empty prefix seeded as {0:1}. Subarray [3,4]. count = 1."},
  {"rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2],"ok":[2]},{"label":"run","cells":[3,7,14],"ok":[1],"hl":[2]}],"pointers":[{"at":2,"label":"r"}],"window":{"from":2,"to":2,"label":"count 2"},"note":"run = 14, need 7: prefix 7 was seen after index 1, so the part after it, [7], sums to 7. count = 2."},
  {"rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2]},{"label":"run","cells":[3,7,14,16,13],"hl":[4]}],"pointers":[{"at":4,"label":"r"}],"note":"r=3: run 16, need 9, no. r=4: run 13, need 6, no. The sum went DOWN: a sliding window could not decide which way to move."},
  {"rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2],"ok":[2,3,4,5]},{"label":"run","cells":[3,7,14,16,13,14],"ok":[1],"hl":[5]}],"pointers":[{"at":5,"label":"r"}],"window":{"from":2,"to":5,"label":"count 3"},"note":"run = 14, need 7: prefix 7 again, so [7,2,-3,1] sums to 7. count = 3."},
  {"rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2]},{"label":"run","cells":[3,7,14,16,13,14,18],"hl":[6]}],"pointers":[{"at":6,"label":"r"}],"note":"run = 18, need 11: never seen. Insert 18."},
  {"rows":[{"label":"nums","cells":[3,4,7,2,-3,1,4,2],"ok":[5,6,7]},{"label":"run","cells":[3,7,14,16,13,14,18,20],"ok":[4],"hl":[7]}],"pointers":[{"at":7,"label":"r"}],"window":{"from":5,"to":7,"label":"count 4"},"note":"run = 20, need 13: seen after index 4, so [1,4,2] sums to 7. Answer 4 in one pass."}]}
```

## Variations & traps

- **Divisible by k:** store prefix **remainders**. In C++ `%` can be negative: use `((run % k) + k) % k`.
- **Continuous Subarray Sum (length ≥ 2, multiple of k):** store the **first index** of each remainder and check `i - first ≥ 2`.
- **Contiguous Array (equal 0s and 1s):** map 0 → −1, then "longest subarray with sum 0"; store first index, seed `{0: -1}`.
- **Longest vs count:** for longest, store the earliest index and never overwrite; for count, store frequencies.
- **Product Except Self:** prefix products from the left times suffix products from the right; no division.
- **Car Pooling / Corporate Flight Bookings:** pure difference arrays (or a sweep with sorted events when coordinates are huge).

> [!PITFALL] Traps
> - **Negative modulo:** in C++ `%` can be negative; use `((run % k) + k) % k` before using a remainder as a key.
> - **Order of operations:** query the map *before* inserting the current prefix, or you count the empty subarray when k = 0.
> - **Forgetting the seed:** without `{0: 1}` (count) or `{0: -1}` (longest), subarrays starting at index 0 are missed.
> - **Overflow:** sums of 10^5 values up to 10^9 need `long long`.

> [!DEEP] Why counting prefixes is exact, and where it goes next
> Each subarray `[l, r]` corresponds to exactly one pair of prefix positions `(l, r+1)` with `l < r+1`. Processing r left to right and querying before inserting enumerates each such pair once, so the count is exact, even with negatives and zeros.
>
> - **Updates + queries interleaved:** a static prefix array costs O(n) per update. Use a Fenwick tree (lesson 32) for O(log n) both ways.
> - **Sum ≥ k with negatives, shortest length** (LC 862): prefix sums + monotonic deque of increasing prefixes.
> - **Max subarray sum ≤ k:** prefix sums in an ordered set; for each prefix find the smallest earlier prefix ≥ `run − k` (`lower_bound`), O(n log n). Shows up in 2D as "Max Sum of Rectangle No Larger Than K".
> - **XOR works the same way:** XOR of `a[l..r]` = `px[r+1] ^ px[l]`; count subarrays with XOR k via a hashmap.

### Practice

- [Running Sum of 1d Array](https://leetcode.com/problems/running-sum-of-1d-array/) — Easy
- [Find Pivot Index](https://leetcode.com/problems/find-pivot-index/) — Easy
- [Range Sum Query - Immutable](https://leetcode.com/problems/range-sum-query-immutable/) — Easy
- [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) — Medium
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) — Medium
- [Contiguous Array](https://leetcode.com/problems/contiguous-array/) — Medium
- [Subarray Sums Divisible by K](https://leetcode.com/problems/subarray-sums-divisible-by-k/) — Medium
- [Range Sum Query 2D - Immutable](https://leetcode.com/problems/range-sum-query-2d-immutable/) — Medium
- [Car Pooling](https://leetcode.com/problems/car-pooling/) — Medium
- [Corporate Flight Bookings](https://leetcode.com/problems/corporate-flight-bookings/) — Medium

> [!REMEMBER]
> - `sum(l..r) = pre[r+1] − pre[l]`; subarray questions become pair questions on prefixes.
> - Count with a frequency map seeded `{0:1}`; longest with a first-index map seeded `{0:−1}`; query before insert.
> - Range updates: `d[l] += v, d[r+1] −= v`, then one prefix sum.

### Check yourself
- Express sum of a[l..r] with a prefix array where pre[0] = 0. :: `pre[r+1] - pre[l]`.
- Why does Subarray Sum Equals K seed the map with {0: 1}? :: It represents the empty prefix, so subarrays starting at index 0 are counted.
- Why is a sliding window wrong for subarray sum = k with negatives? :: Sums are not monotone in window size, so you cannot tell whether to grow or shrink.
- How does a difference array apply "add v to [l, r]" in O(1)? :: `d[l] += v; d[r+1] -= v;` and a final prefix sum over d spreads the change.
- Longest subarray with sum k: store what in the map? :: The first (earliest) index at which each prefix value occurs.

### Flashcards
- Signal: count subarrays with sum exactly k, negatives allowed → which pattern? :: Prefix sum + hashmap counting earlier prefixes equal to run − k.
- Signal: subarray sum divisible by k → which pattern? :: Prefix remainders in a hashmap (normalise negative mod).
- Signal: many range-add updates, then read the final array → which pattern? :: Difference array, then one prefix sum.
- Signal: many rectangle-sum queries on a static grid → which pattern? :: 2D prefix sums with inclusion-exclusion.
- Signal: equal number of 0s and 1s in a subarray → which pattern? :: Map 0 to −1, longest subarray with prefix sum repeat (first index map).
- Signal: product of all other elements without division → which pattern? :: Prefix products times suffix products.

# 6. Hashing patterns
<!-- mins: 11 | tags: dsa, patterns, hashing, hashmap -->

> [!TLDR]
> Signal: the brute force has an inner loop *searching* for a partner, a duplicate, or an equivalent item. Pattern: hashmap / hash set (complement lookup, group by signature, count).
> Key insight: trade O(n) memory to turn each O(n) search into an O(1) lookup; choose keys so that "equivalent" items collide on purpose.

> [!DEF] Hash table
> A key-value store that runs each key through a hash function (a function turning the key into a number) to pick a bucket, so insert, delete and lookup take O(1) time on average instead of scanning. In C++ these are `unordered_map` (keys with values) and `unordered_set` (keys only).

> [!DEF] Canonical key
> A standard form computed from an item so that all items you consider equivalent produce the same key and non-equivalent items produce different keys. Used as a hash table key, it puts each equivalence group in one bucket.
> *Example:* the sorted letters "aet" is the canonical key shared by "eat", "tea" and "ate".

> [!DEF] Complement lookup
> A hashing pattern: for each element, compute the exact partner value it would need (such as target − x) and check a hash table of earlier elements for it, replacing an inner search loop with one O(1) lookup.
> *Example:* target 9, at x = 7 look up 2.

A hash table turns "search for something" from O(n) into O(1) on average. Most problems where the brute force has an inner loop *looking for* a value can drop that loop by remembering what you have seen.

## When to reach for it

> [!KEY] Signals for hashing
> - "Find two items whose sum/difference/XOR is X" on **unsorted** data, or when original indices matter.
> - "Has this appeared before?", "first repeated", "contains duplicate".
> - "Group items that are equivalent" (anagrams, same pattern, same shifted string).
> - "Count frequencies", "most frequent", "majority", "isomorphic".
> - You need O(1) membership for a set of values in an otherwise O(n) scan (longest consecutive sequence).

## Core idea

Three recurring shapes:

1. **Complement lookup.** For each element x, the partner you need is determined (`target - x`). Instead of scanning for it, ask the map "have I seen it?" in O(1). One pass, O(n), instead of O(n^2) pairs.
2. **Grouping by signature.** Map each item to a canonical key such that equivalent items share a key: sorted letters, a 26-count tuple, the gaps between characters. Then group with `map[key].push_back(item)`.
3. **Counting.** A frequency map answers "how many", "is there a majority", "do the multisets match".

The deeper idea: a hashmap trades O(n) memory for removing a factor of n from time. Use it when values are large or sparse; if values are small integers (like 26 letters), a plain array is faster and simpler.

## Template

```cpp
// 1) Complement lookup (Two Sum): value -> index
vector<int> twoSum(vector<int>& a, int target) {
    unordered_map<int, int> idx;
    for (int i = 0; i < (int)a.size(); ++i) {
        auto it = idx.find(target - a[i]);       // partner seen earlier?
        if (it != idx.end()) return {it->second, i};
        idx[a[i]] = i;                           // insert after check: no self-pairing
    }
    return {};
}

// 2) Group by signature (anagrams): sorted string as key
unordered_map<string, vector<string>> groups;
for (auto& w : words) {
    string key = w;
    sort(key.begin(), key.end());
    groups[key].push_back(w);
}

// 3) Count frequencies
unordered_map<int, int> freq;
for (int x : a) freq[x]++;
```

## Worked example

**Longest Consecutive Sequence** ([LeetCode 128](https://leetcode.com/problems/longest-consecutive-sequence/)): unsorted array, find the length of the longest run of consecutive integers, in O(n).

Brute force: sort and scan, O(n log n). Or for each x, walk x+1, x+2 ... with linear search: O(n^3).

First improvement: put everything in a hash set, so "is x+1 present?" is O(1). But walking from every element is still O(n^2) on input like 1..n.

Key insight: only start walking from a **run start**, an x where x−1 is absent. Each element is then visited by exactly one walk, so the total is O(n).

```cpp
int longestConsecutive(vector<int>& nums) {
    unordered_set<int> s(nums.begin(), nums.end());
    int best = 0;
    for (int x : s) {
        if (s.count(x - 1)) continue;     // not the start of a run
        int y = x;
        while (s.count(y + 1)) ++y;       // extend the run
        best = max(best, y - x + 1);
    }
    return best;
}
```

```text
nums = [100, 4, 200, 1, 3, 2]     set = {100, 4, 200, 1, 3, 2}
x=100: 99 absent -> start. 101 absent. length 1
x=4:   3 present -> skip
x=200: start, length 1
x=1:   0 absent -> start. 2,3,4 present, 5 absent. length 4
x=3, x=2: predecessors present -> skip
answer 4
```

```diagram
{"type":"array","title":"Longest Consecutive Sequence: walk only from run starts","rows":[{"label":"nums","cells":[100,4,200,1,3,2]}],
 "steps":[
  {"rows":[{"label":"nums","cells":[100,4,200,1,3,2],"ok":[0],"marks":{"0":"start"}}],"pointers":[{"at":0,"label":"x"}],"note":"x=100: is 99 in the set? No, so 100 starts a run. 101 is absent: length 1."},
  {"rows":[{"label":"nums","cells":[100,4,200,1,3,2],"dim":[1],"marks":{"0":"start","1":"skip"}}],"pointers":[{"at":1,"label":"x"}],"note":"x=4: 3 is in the set, so 4 is in the middle of some run. Skip; the run's start will count it."},
  {"rows":[{"label":"nums","cells":[100,4,200,1,3,2],"dim":[1],"ok":[2],"marks":{"0":"start","1":"skip","2":"start"}}],"pointers":[{"at":2,"label":"x"}],"note":"x=200: 199 absent, a start. 201 absent: length 1."},
  {"rows":[{"label":"nums","cells":[100,4,200,1,3,2],"hl":[3],"marks":{"3":"start"}}],"pointers":[{"at":3,"label":"x"}],"note":"x=1: 0 absent, so 1 is a run start. Now walk upward with O(1) lookups."},
  {"rows":[{"label":"nums","cells":[100,4,200,1,3,2],"ok":[3,5,4,1],"marks":{"3":"1st","5":"2nd","4":"3rd","1":"4th"}}],"pointers":[{"at":3,"label":"x"}],"note":"2, 3, 4 are present, 5 is absent: length 4, best = 4."},
  {"rows":[{"label":"nums","cells":[100,4,200,1,3,2],"dim":[4,5],"ok":[3,1],"marks":{"4":"skip","5":"skip"}}],"pointers":[{"at":4,"label":"x"},{"at":5,"label":"x"}],"note":"x=3 and x=2 have predecessors: skip. Every element was walked by exactly one run, so the total is O(n). Answer 4."}]}
```

Iterating over the set (not `nums`) also avoids re-walking duplicates.

## Variations & traps

- **Group Anagrams faster key:** a 26-count string like `"1#0#2#..."` avoids the O(k log k) sort.
- **Top K Frequent:** count, then bucket by frequency (O(n)) or a heap of size k.
- **4Sum II:** hash all sums of two arrays, look up negatives of the other two: O(n^2) instead of O(n^4).

> [!PITFALL] Traps
> - **Isomorphic strings / word pattern:** one map only checks a function, not a bijection. You need **two** maps (or a map plus a used-set).
> - **Pair keys:** `unordered_map<pair<int,int>, ...>` has no default hash. Encode as `long long` (`(long long)x << 32 | (unsigned)y`) or use `map`.
> - **`operator[]` inserts:** `if (m[x])` silently adds x with value 0. Use `find` or `count` for lookups.
> - **Worst case:** adversarial inputs can degrade `unordered_map` to O(n) per operation; call `reserve(n)` for speed, and mention the trade-off with `map` (O(log n), ordered).

> [!DEEP] What "O(1) average" really promises
> Hash tables give O(1) *expected* time per operation under the assumption that keys spread uniformly over buckets. `std::unordered_map` uses chaining with a prime bucket count and `std::hash<int>` is the identity on most standard libraries, so crafted inputs (multiples of the bucket count) put everything in one chain. Competitive programmers defend with a randomised hash such as splitmix64 seeded by the clock.
>
> - **Rehashing** doubles the bucket array when the load factor exceeds 1; individual inserts can cost O(n), but the amortised cost stays O(1). `reserve(n)` avoids all rehashes.
> - **Longest Consecutive Sequence proof:** a walk starts only at x with x−1 absent and stops at the first gap; runs are disjoint, so total walk steps ≤ n.
> - **FAANG variants:** "Two Sum on a stream with `add`/`find`" (hashmap of counts, careful with x + x = target), "Group Shifted Strings" (key = gaps between letters mod 26), "Subdomain Visit Count", "Find Duplicate File in System" (key = file content hash).

### Practice

- [Two Sum](https://leetcode.com/problems/two-sum/) — Easy
- [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) — Easy
- [Valid Anagram](https://leetcode.com/problems/valid-anagram/) — Easy
- [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) — Easy
- [Group Anagrams](https://leetcode.com/problems/group-anagrams/) — Medium
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) — Medium
- [Valid Sudoku](https://leetcode.com/problems/valid-sudoku/) — Medium
- [4Sum II](https://leetcode.com/problems/4sum-ii/) — Medium
- [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) — Medium

> [!REMEMBER]
> - Inner loop that searches → hashmap lookup; insert after querying to avoid self-pairs.
> - Group equivalents by a canonical key (sorted string, count vector, gap pattern).
> - Small key range (26 letters) → plain array, not a hashmap.

### Check yourself
- In Two Sum with a hashmap, why insert the current element after the lookup? :: So an element cannot pair with itself (e.g. target 6 with a single 3).
- What makes Longest Consecutive Sequence O(n) rather than O(n^2)? :: Only walking from run starts (x−1 absent), so each element is visited by one walk.
- How do you group anagrams? :: Hash by a canonical signature: sorted string or a 26-letter count key.
- What is the danger of `if (m[key])` on an unordered_map? :: `operator[]` inserts a default value; use `find` or `count`.

### Flashcards
- Signal: unsorted array, find pair with target and return indices → which pattern? :: Hashmap complement lookup in one pass.
- Signal: group words/strings that are "equivalent" → which pattern? :: Hash by canonical signature (sorted string or count vector).
- Signal: longest consecutive run in an unsorted array in O(n) → which pattern? :: Hash set, start walks only at run starts.
- Signal: count pairs from two arrays summing to target → which pattern? :: Hash one side's values/sums, look up complements from the other.
- Signal: bijection between characters of two strings → which pattern? :: Two maps (forward and backward) or map + used set.
- Hashmap vs array for counts of lowercase letters? :: Use `array<int,26>`; faster and comparable with `==`.

# 7. Binary search on sorted and rotated arrays
<!-- mins: 13 | tags: dsa, patterns, binary-search -->

> [!TLDR]
> Signal: sorted (or rotated sorted) data, "first/last position", "O(log n)", a peak. Pattern: boundary binary search on a monotone predicate.
> Key insight: every binary search finds the first index where a predicate flips from false to true; in a rotated array, one half around mid is always sorted, so you can still discard half.

> [!DEF] Binary search
> A search algorithm over an ordered range that checks the middle element and, based on that one comparison, discards the half that cannot contain the answer, so n candidates need only about log2 n checks.
> *Example:* finding 7 in [1, 3, 5, 7, 9, 11] checks 5 (go right), then 9 (go left), then 7.

> [!DEF] Predicate
> A function that answers yes or no (true or false) about its input. In binary search, the predicate is asked about an index or value, and must be monotone: all false, then all true.
> *Example:* p(i) = "a[i] ≥ 10" on [2, 5, 10, 14] gives F, F, T, T.

> [!DEF] Rotated sorted array
> A sorted array that has been cut at some point and had its two pieces swapped, so it is two ascending runs with one drop between them.
> *Example:* [0, 1, 2, 4, 5, 6, 7] rotated at index 4 becomes [4, 5, 6, 7, 0, 1, 2].

Binary search finds a boundary in O(log n) by discarding half the candidates each step. It is easy to describe and notoriously easy to get off-by-one wrong. The fix is to always think in terms of a **predicate** that is false then true.

## When to reach for it

> [!KEY] Signals for binary search
> - Input is **sorted** (or sorted then rotated) and you need a position, first/last occurrence, insertion point.
> - O(log n) is required explicitly, or n is up to 10^9 implicitly (like `isBadVersion(n)`).
> - A **peak** or boundary exists such that comparing with a neighbour tells you which side the answer is on.
> - A sorted 2D matrix (treat it as a flattened 1D array).

## Core idea

Every binary search is: find the first index where a monotone predicate `p(i)` becomes true. The array looks like `F F F F T T T`. Look at the middle; if `p(mid)` is true, the boundary is at `mid` or left of it; otherwise it is strictly right. Each step halves the range, so O(log n).

"First element ≥ x" is `p(i) = a[i] >= x`. "Last element ≤ x" is "first element > x, minus one". Thinking this way, every variant uses the same loop.

**Rotated arrays.** `[4,5,6,7,0,1,2]` is not sorted, but whenever you split at `mid`, **at least one half is sorted**. Check which half is sorted (compare `a[lo]` with `a[mid]`), test whether the target lies inside that sorted half's range, and discard the other half.

## Template

```cpp
// First index in [0, n) where pred is true; returns n if none.
// pred must be monotone: false ... false true ... true
int lo = 0, hi = n;                       // answer lies in [lo, hi]
while (lo < hi) {
    int mid = lo + (hi - lo) / 2;         // avoids (lo+hi) overflow; mid < hi
    if (pred(mid)) hi = mid;              // mid could be the answer
    else lo = mid + 1;                    // answer is strictly right of mid
}
return lo;

// Standard library equivalents on sorted ranges:
// lower_bound(a.begin(), a.end(), x) -> first element >= x
// upper_bound(a.begin(), a.end(), x) -> first element >  x
// count of x = upper_bound - lower_bound

// Minimum of a rotated sorted array (distinct values)
int lo2 = 0, hi2 = n - 1;
while (lo2 < hi2) {
    int mid = lo2 + (hi2 - lo2) / 2;
    if (a[mid] > a[hi2]) lo2 = mid + 1;   // min is right of mid
    else hi2 = mid;                        // mid could be the min
}
// a[lo2] is the minimum
```

## Worked example

**Search in Rotated Sorted Array** ([LeetCode 33](https://leetcode.com/problems/search-in-rotated-sorted-array/)): distinct values, return the index of target or −1, in O(log n).

Brute force: linear scan, O(n). Or find the rotation point and do two binary searches (fine, but more code).

Insight: at any `mid`, one of `[lo, mid]` or `[mid, hi]` is sorted. If `a[lo] <= a[mid]`, the left half is sorted, and you can check `a[lo] <= target < a[mid]` exactly. If target is in that range, go left; else go right. Symmetric for the right half.

```cpp
int search(vector<int>& a, int target) {
    int lo = 0, hi = (int)a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[lo] <= a[mid]) {                      // left half sorted
            if (a[lo] <= target && target < a[mid]) hi = mid - 1;
            else lo = mid + 1;
        } else {                                    // right half sorted
            if (a[mid] < target && target <= a[hi]) lo = mid + 1;
            else hi = mid - 1;
        }
    }
    return -1;
}
```

```text
a = [4,5,6,7,0,1,2], target = 0
lo=0 hi=6 mid=3 (7): a[0]=4 <= 7, left sorted; 0 in [4,7)? no -> lo=4
lo=4 hi=6 mid=5 (1): a[4]=0 <= 1, left sorted; 0 in [0,1)? yes -> hi=4
lo=4 hi=4 mid=4 (0): found -> return 4
```

```diagram
{"type":"array","title":"Search 0 in rotated [4,5,6,7,0,1,2]","rows":[{"label":"a","cells":[4,5,6,7,0,1,2]}],
 "steps":[
  {"pointers":[{"at":0,"label":"lo"},{"at":6,"label":"hi"}],"rows":[{"label":"a","cells":[4,5,6,7,0,1,2],"marks":{"3":"drop","4":"↓"}}],"note":"Start with the closed range [0, 6]. The array is two sorted runs; the drop 7 → 0 is the rotation point."},
  {"pointers":[{"at":0,"label":"lo"},{"at":3,"label":"mid"},{"at":6,"label":"hi"}],"window":{"from":0,"to":3,"label":"sorted: 4 ≤ 7"},"rows":[{"label":"a","cells":[4,5,6,7,0,1,2],"hl":[3]}],"note":"mid=3 (7) is not 0. a[lo]=4 ≤ a[mid]=7, so the left half [4..7] is sorted and its range is known exactly."},
  {"pointers":[{"at":4,"label":"lo"},{"at":6,"label":"hi"}],"rows":[{"label":"a","cells":[4,5,6,7,0,1,2],"dim":[0,1,2,3]}],"note":"Is 0 in [4, 7)? No. So it cannot be in the sorted left half: discard it, lo = 4."},
  {"pointers":[{"at":4,"label":"lo"},{"at":5,"label":"mid"},{"at":6,"label":"hi"}],"window":{"from":4,"to":5,"label":"sorted: 0 ≤ 1"},"rows":[{"label":"a","cells":[4,5,6,7,0,1,2],"dim":[0,1,2,3],"hl":[5]}],"note":"mid=5 (1). a[4]=0 ≤ 1: left half [0, 1] is sorted, and 0 is in [0, 1). Go left: hi = 4."},
  {"pointers":[{"at":4,"label":"lo, mid, hi"}],"rows":[{"label":"a","cells":[4,5,6,7,0,1,2],"dim":[0,1,2,3,5,6],"ok":[4]}],"note":"lo = hi = mid = 4 and a[4] = 0: found in 3 probes, O(log n)."}]}
```

This uses the closed `[lo, hi]` form because we return as soon as we hit the target. For boundary searches (first/last occurrence), prefer the half-open predicate template.

## Variations & traps

- **First and last position:** two boundary searches: first `>= x` and first `> x`, minus one.
- **Duplicates in rotated arrays** (Search II, Find Min II): when `a[lo] == a[mid] == a[hi]` you cannot tell which half is sorted; shrink `lo++`/`hi--`. Worst case O(n).
- **Find Peak Element:** if `a[mid] < a[mid+1]`, a peak exists to the right (the slope goes up); else at or left of mid.
- **2D matrix (rows sorted, each row starts after previous ends):** index `mid` maps to `(mid / cols, mid % cols)`.
- **Median of Two Sorted Arrays:** binary search on the partition position of the shorter array.

> [!PITFALL] Traps
> - **Infinite loop:** `lo = mid` with `mid = lo + (hi - lo) / 2` loops forever when `hi = lo + 1`. If you need `lo = mid`, use the upper middle `lo + (hi - lo + 1) / 2`.
> - **Overflow:** `(lo + hi) / 2` overflows for large ints; use `lo + (hi - lo) / 2`.
> - **Mixing templates:** half-open `[lo, hi)` with `while (lo < hi)` and `hi = mid`, or closed `[lo, hi]` with `while (lo <= hi)` and `hi = mid - 1`. Mixing the two drops or repeats an index.
> - **Rotated with `<` instead of `<=`:** in `a[lo] <= a[mid]`, equality happens when lo == mid; using `<` sends a 2-element range the wrong way.

> [!DEEP] Invariants, duplicates, and the classic hard one
> Half-open template invariant: `pred` is false on `[0, lo)` and true on `[hi, n)`. Each iteration keeps it and shrinks `hi − lo` by at least half, so it terminates after ⌈log2(n+1)⌉ iterations with `lo == hi` = the boundary. Writing the invariant first is the cure for off-by-one errors.
>
> - **Duplicates** (`[1,1,1,0,1]`): `a[lo] == a[mid] == a[hi]` gives no information, so you shrink by one; an adversary can force Θ(n). That is a real lower bound, not a coding weakness.
> - **Median of Two Sorted Arrays:** binary search the cut `i` in the shorter array, with `j = (m+n+1)/2 − i`; valid when `A[i−1] ≤ B[j]` and `B[j−1] ≤ A[i]`. O(log min(m, n)).
> - **Comparison lower bound:** any comparison-based search of a sorted array needs Ω(log n) comparisons (a decision tree with n leaves has depth ≥ log2 n).

### Practice

- [Binary Search](https://leetcode.com/problems/binary-search/) — Easy
- [Search Insert Position](https://leetcode.com/problems/search-insert-position/) — Easy
- [First Bad Version](https://leetcode.com/problems/first-bad-version/) — Easy
- [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/) — Medium
- [Search a 2D Matrix](https://leetcode.com/problems/search-a-2d-matrix/) — Medium
- [Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/) — Medium
- [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) — Medium
- [Find Peak Element](https://leetcode.com/problems/find-peak-element/) — Medium
- [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) — Hard

> [!REMEMBER]
> - Frame every search as "first index where a monotone predicate becomes true".
> - Half-open loop: `while (lo < hi)`, `hi = mid` on true, `lo = mid + 1` on false.
> - Rotated array: one half around mid is always sorted; test the target against that half's range.

### Check yourself
- What is the universal way to frame a binary search? :: Find the first index where a monotone predicate turns from false to true.
- In a rotated sorted array, what is always true at any mid? :: At least one of the halves `[lo, mid]` or `[mid, hi]` is sorted.
- How do you find the minimum of a rotated array? :: Compare `a[mid]` with `a[hi]`: if greater, the min is right of mid; else mid or left.
- Why can `lo = mid` cause an infinite loop? :: With the lower middle, when `hi = lo + 1`, mid equals lo and the range never shrinks; use the upper middle.
- How do you count occurrences of x in a sorted array? :: `upper_bound(x) - lower_bound(x)`.

### Flashcards
- Signal: sorted array, find first/last position or insertion point → which pattern? :: Boundary binary search on a false→true predicate (lower_bound/upper_bound).
- Signal: sorted but rotated array, O(log n) → which pattern? :: Binary search, deciding which half is sorted at each mid.
- Signal: find any peak in O(log n) → which pattern? :: Binary search on slope: go towards the larger neighbour.
- Signal: sorted matrix where each row continues the previous → which pattern? :: Binary search on a virtual flattened array (mid / cols, mid % cols).
- Safe midpoint formula? :: `lo + (hi - lo) / 2` (use `+1` inside for upper middle when setting lo = mid).

# 8. Binary search on the answer
<!-- mins: 13 | tags: dsa, patterns, binary-search, optimisation -->

> [!TLDR]
> Signal: "minimise the maximum", "maximise the minimum", "smallest speed/capacity/days that works". Pattern: binary search over candidate answers with a greedy feasibility check.
> Key insight: checking a guess is easy and feasibility is monotone (if x works, x+1 works), so ~30 checks over a 10^9 range replace computing the optimum directly.

> [!DEF] Binary search on the answer
> A technique for optimisation problems: instead of computing the best value directly, binary search over the range of possible answer values, using a yes/no check of whether each guessed value is achievable. It works only when achievability is monotone in the value.
> *Example:* least ship capacity: try capacity 15, it works, so try smaller; 10 fails, so try larger.

> [!DEF] Feasibility check
> A function that takes one candidate answer and returns whether the task can be done with it, usually by a fast greedy simulation; it decides "is this good enough?" rather than "what is the best?".
> *Example:* feasible(k) for Koko = "total hours at speed k ≤ h".

Some optimisation problems look nothing like searching an array: "minimum eating speed", "least ship capacity", "minimise the largest subarray sum". The trick is to stop computing the optimum directly and instead **guess an answer and check if it is feasible**.

## When to reach for it

> [!KEY] Signals for binary search on the answer
> - Phrases like "**minimise the maximum**", "**maximise the minimum**", "smallest X such that ...", "least capacity/speed/time/days".
> - Checking a *given* candidate answer is easy (a greedy pass), but finding the best one directly is hard.
> - **Feasibility is monotone:** if speed s works, any faster speed works; if capacity c works, any larger capacity works.
> - The answer lies in a numeric range (often up to 10^9), so trying every value is too slow but log of it is ~30 checks.

## Core idea

Define `feasible(x)`: "can the task be done with parameter x?" Monotonicity means the candidates look like `F F F T T T`. The answer is the first T: exactly the boundary binary search, but over **values** rather than indices.

Cost: O(log(range) × cost of feasible). Typically the check is a linear greedy pass, so O(n log range).

Why it improves brute force: brute force tries every x in the range (up to 10^9 checks). Monotonicity lets you discard half the range per check.

The hard part is not the binary search. It is (1) noticing monotonicity and (2) writing a correct greedy `feasible`. Always set bounds so `lo` is the smallest possible answer and `hi` is surely feasible.

## Template

```cpp
// Smallest x in [lo, hi] with feasible(x) == true. hi must be feasible.
long long lo = LOWEST_POSSIBLE, hi = SURELY_FEASIBLE;
while (lo < hi) {
    long long mid = lo + (hi - lo) / 2;
    if (feasible(mid)) hi = mid;       // mid works; maybe something smaller does
    else lo = mid + 1;                 // mid fails; everything below fails too
}
return lo;

// Largest x with feasible(x) == true (pattern T T T F F), lo must be feasible
while (lo < hi) {
    long long mid = lo + (hi - lo + 1) / 2;   // upper middle avoids infinite loop
    if (feasible(mid)) lo = mid;
    else hi = mid - 1;
}
```

## Worked example

**Koko Eating Bananas** ([LeetCode 875](https://leetcode.com/problems/koko-eating-bananas/)): piles of bananas, Koko eats at speed k per hour (one pile per hour max), h hours available. Find the minimum k.

Brute force: try k = 1, 2, 3, ... and simulate: O(max(pile) × n), up to 10^9 × 10^4.

Insight: hours needed at speed k is `sum(ceil(p / k))`, which **decreases** as k grows. So "finishes within h" is monotone: false for small k, true for large k. Binary search k in `[1, max(pile)]` (speed max(pile) always finishes in n ≤ h hours).

```cpp
int minEatingSpeed(vector<int>& piles, int h) {
    int lo = 1, hi = *max_element(piles.begin(), piles.end());
    auto hours = [&](int k) {
        long long t = 0;
        for (int p : piles) t += p / k + (p % k != 0);  // ceil(p / k) without overflow
        return t;
    };
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (hours(mid) <= h) hi = mid;   // fast enough
        else lo = mid + 1;               // too slow
    }
    return lo;
}
```

```text
piles = [3, 6, 7, 11], h = 8      lo=1 hi=11
mid=6: hours 1+1+2+2 = 6  <= 8  -> hi=6
mid=3: hours 1+2+3+4 = 10 >  8  -> lo=4
mid=5: hours 1+2+2+3 = 8  <= 8  -> hi=5
mid=4: hours 1+2+2+3 = 8  <= 8  -> hi=4
lo == hi == 4 -> answer 4
```

```diagram
{"type":"array","title":"Koko: binary search over speeds k = 1..11 (piles 3,6,7,11; h = 8)","rows":[{"label":"speed k","cells":[1,2,3,4,5,6,7,8,9,10,11],"indices":false}],
 "steps":[
  {"pointers":[{"at":0,"label":"lo"},{"at":10,"label":"hi"}],"note":"feasible(k) = hours(k) ≤ 8. hi = max pile = 11 surely works (one pile per hour = 4 h). lo = 1 is the slowest possible speed."},
  {"rows":[{"label":"speed k","cells":[1,2,3,4,5,6,7,8,9,10,11],"indices":false,"ok":[5],"dim":[6,7,8,9,10],"marks":{"5":"6 h"}}],"pointers":[{"at":0,"label":"lo"},{"at":5,"label":"mid, hi"}],"note":"mid = 6: hours 1+1+2+2 = 6 ≤ 8. Feasible, so every faster speed is too: hi = 6 (6 may still be the answer)."},
  {"rows":[{"label":"speed k","cells":[1,2,3,4,5,6,7,8,9,10,11],"indices":false,"bad":[0,1,2],"dim":[6,7,8,9,10],"marks":{"2":"10 h","5":"6 h"}}],"pointers":[{"at":3,"label":"lo"},{"at":5,"label":"hi"}],"note":"mid = 3: hours 1+2+3+4 = 10 > 8. Too slow, so every slower speed is too: lo = 4."},
  {"rows":[{"label":"speed k","cells":[1,2,3,4,5,6,7,8,9,10,11],"indices":false,"bad":[0,1,2],"ok":[4],"dim":[5,6,7,8,9,10],"marks":{"4":"8 h"}}],"pointers":[{"at":3,"label":"lo"},{"at":4,"label":"mid, hi"}],"note":"mid = 5: hours 1+2+2+3 = 8 ≤ 8. Feasible: hi = 5."},
  {"rows":[{"label":"speed k","cells":[1,2,3,4,5,6,7,8,9,10,11],"indices":false,"bad":[0,1,2],"ok":[3],"dim":[4,5,6,7,8,9,10],"marks":{"3":"8 h"}}],"pointers":[{"at":3,"label":"lo, mid, hi"}],"note":"mid = 4: hours 1+2+2+3 = 8 ≤ 8. hi = 4 = lo, loop ends. Answer 4 after 4 checks instead of up to 11."}]}
```

**Same shape, harder statement: Split Array Largest Sum.** "Split into k parts, minimise the largest part sum." Guess a cap; `feasible(cap)` greedily packs elements left to right, starting a new part whenever adding would exceed cap, and checks `parts <= k`. Range: `[max(a), sum(a)]`.

```cpp
bool feasible(const vector<int>& a, int k, long long cap) {
    int parts = 1; long long cur = 0;
    for (int x : a) {
        if (cur + x > cap) { ++parts; cur = 0; }   // start a new part
        cur += x;
    }
    return parts <= k;
}
```

## Variations & traps

- **Capacity to Ship Packages:** identical to Split Array: lo = max weight (any smaller can't ship it), hi = total.
- **Maximise the minimum (Magnetic Force Between Balls):** sort positions; `feasible(d)` greedily places balls at least d apart; find the *largest* feasible d with the upper-middle template.
- **Minimum days for m bouquets:** `feasible(day)` counts adjacent bloomed runs.
- **Kth Smallest in Sorted Matrix / Kth Smallest Pair Distance:** binary search the value, `feasible(v)` counts how many elements are ≤ v.

> [!PITFALL] Traps
> - **Wrong bounds:** `lo` too large, `lo = 0` for a speed (division by zero), or `hi` not actually feasible.
> - **Overflow:** sums and `mid * something` often need `long long`.
> - **Non-monotone feasibility:** if "x works" does not imply "x+1 works", this pattern is invalid. Prove monotonicity in one sentence before coding.
> - **Wrong middle for "largest feasible":** with `lo = mid` you must use the upper middle, or the loop never ends.

> [!DEEP] Why the greedy check is exact, and real-valued answers
> For Split Array / Ship Packages, greedy packing ("fill the current part until the next item would overflow") uses the fewest parts for a given cap. Exchange argument: in any valid split, move the first boundary right as far as the cap allows; the parts never increase. Repeat for each boundary and you get the greedy split. So `feasible` is both correct and monotone in cap.
>
> - **Tighter bounds** save iterations: for Koko, `lo = ceil(sum / h)` is a valid lower bound, since even eating non-stop you need that speed.
> - **Real-valued answers** (Minimize Max Distance to Gas Station, LC 774): loop a fixed 60–100 times or until `hi − lo < 1e-6`; do not compare doubles for equality.
> - **Kth smallest via counting** has answer "the smallest v with count(≤ v) ≥ k", which is always an element of the input, because the count only changes at element values.

### Practice

- [Sqrt(x)](https://leetcode.com/problems/sqrtx/) — Easy
- [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) — Medium
- [Capacity To Ship Packages Within D Days](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/) — Medium
- [Find the Smallest Divisor Given a Threshold](https://leetcode.com/problems/find-the-smallest-divisor-given-a-threshold/) — Medium
- [Minimum Number of Days to Make m Bouquets](https://leetcode.com/problems/minimum-number-of-days-to-make-m-bouquets/) — Medium
- [Magnetic Force Between Two Balls](https://leetcode.com/problems/magnetic-force-between-two-balls/) — Medium
- [Kth Smallest Element in a Sorted Matrix](https://leetcode.com/problems/kth-smallest-element-in-a-sorted-matrix/) — Medium
- [Split Array Largest Sum](https://leetcode.com/problems/split-array-largest-sum/) — Hard
- [Find K-th Smallest Pair Distance](https://leetcode.com/problems/find-k-th-smallest-pair-distance/) — Hard

> [!REMEMBER]
> - Binary search the answer when checking a guess is easy and feasibility is monotone.
> - Bounds: `lo` = smallest possible answer, `hi` = surely feasible; cost O(check × log range).
> - Min feasible: lower middle, `hi = mid`. Max feasible: upper middle, `lo = mid`.

### Check yourself
- What two things must you identify before binary searching the answer? :: A monotone feasibility predicate and a correct, efficient check for a given candidate.
- What are the search bounds for Split Array Largest Sum? :: lo = max element, hi = total sum.
- How do you write feasible(cap) for Split Array / Ship Packages? :: Greedy left-to-right packing; start a new group when the next item would exceed cap; feasible if groups ≤ k (or days).
- For "maximise the minimum distance", which template variant? :: Largest feasible x: upper middle `lo + (hi-lo+1)/2`, `lo = mid` on success.
- Time complexity of Koko Eating Bananas? :: O(n log max(pile)).

### Flashcards
- Signal: "minimise the maximum" (largest part, largest load) → which pattern? :: Binary search on the answer + greedy feasibility check.
- Signal: "maximise the minimum" distance/gap → which pattern? :: Binary search on the answer for the largest feasible value.
- Signal: smallest speed/capacity/days such that a task finishes in time → which pattern? :: Binary search on the answer; feasibility is monotone in the parameter.
- Signal: k-th smallest value in an implicit sorted structure (matrix, pair distances) → which pattern? :: Binary search on value, count elements ≤ mid.
- Precondition for binary search on the answer? :: If x is feasible then every larger (or smaller) x is too: monotonicity.

# 9. Monotonic stack
<!-- mins: 13 | tags: dsa, patterns, stack, monotonic-stack -->

> [!TLDR]
> Signal: next/previous greater or smaller element, spans, histogram rectangles, "sum over all subarrays of min". Pattern: a stack of indices kept monotonic.
> Key insight: the stack holds only elements still waiting for their answer; the arriving element that pops one IS its answer, and each index is pushed and popped once, so O(n).

> [!DEF] Monotonic stack
> A stack (last-in, first-out list) whose contents are kept in sorted order from bottom to top: before pushing a new element, you pop every element that would break the order. The pops are where answers come from.
> *Example:* pushing 5, 3, 4 into a decreasing stack: 4 pops 3, leaving [5, 4].

> [!DEF] Next greater element
> For position i in an array, the first element to the right of i whose value is larger than a[i] (or none). "Next smaller", "previous greater" and "previous smaller" are defined the same way with the comparison or direction flipped.
> *Example:* in [2, 7, 3, 5], the next greater of 3 is 5, and 7 has none.

"For each element, find the next element to the right that is bigger." Brute force scans right from every index: O(n^2). A monotonic stack answers it for all elements in one O(n) pass by keeping only the elements still **waiting** for their answer.

## When to reach for it

> [!KEY] Signals for a monotonic stack
> - "**Next greater/smaller** element", "previous greater/smaller", "how many days until warmer".
> - "Span" questions: how far left/right an element remains the max/min.
> - **Histogram** problems: largest rectangle, maximal rectangle in a binary matrix.
> - "Sum over all subarrays of min/max": each element's contribution depends on how far it extends.
> - Removing digits/characters to make the smallest/lexicographically smallest result (greedy with a stack).

## Core idea

Scan left to right with a stack of indices whose next-greater is not yet known. Invariant: values on the stack are **decreasing** from bottom to top.

When `a[i]` arrives, every stacked element smaller than `a[i]` has just found its next greater element: it is `a[i]`. Pop them and record the answer. Then push `i`.

Why correct: an element stays on the stack only while nothing to its right has beaten it. The first element to beat it pops it, and that is by definition the *next* greater one.

Why O(n): each index is pushed once and popped at most once.

Choose the stack's order by the question: decreasing stack for next **greater**, increasing stack for next **smaller**. After popping, the new top is the **previous** greater/smaller of the popped element (or of `i`), which gives both neighbours in one pass.

## Template

```cpp
// Next greater element to the right (index), -1 if none
vector<int> nextGreater(const vector<int>& a) {
    int n = a.size();
    vector<int> res(n, -1);
    stack<int> st;                              // indices; a[] strictly decreasing upward
    for (int i = 0; i < n; ++i) {
        while (!st.empty() && a[st.top()] < a[i]) {
            res[st.top()] = i;                  // a[i] is the first greater to its right
            st.pop();
        }
        st.push(i);                             // i waits for its own answer
    }
    return res;                                 // anything left on stack has none
}
// Next smaller: flip comparison to a[st.top()] > a[i].
// Previous greater of i: after the while loop, st.top() (if any) before pushing i.
// Circular array: loop i over [0, 2n) and use i % n; push only when i < n.
```

## Worked example

**Largest Rectangle in Histogram** ([LeetCode 84](https://leetcode.com/problems/largest-rectangle-in-histogram/)).

Brute force: for every pair (l, r), area = min height × width: O(n^2) or O(n^3).

Insight: the best rectangle has some bar as its **shortest** bar. If bar j is the shortest, the rectangle extends left until the previous smaller bar and right until the next smaller bar. So you need previous-smaller and next-smaller for every bar: a monotonic increasing stack.

When bar j is popped because `h[i] <= h[j]`, index `i` is its right boundary (next smaller or equal) and the new stack top is its left boundary (previous smaller). Width = `i - left - 1`.

> [!DEF] Sentinel
> A dummy element added at the end (or start) of the input purely to simplify the loop, chosen so it triggers the final processing automatically instead of needing a separate clean-up step.
> *Example:* appending height 0 to a histogram forces every remaining bar off the increasing stack.

```cpp
int largestRectangleArea(vector<int>& h) {
    h.push_back(0);                       // sentinel: flushes everything at the end
    stack<int> st;                        // indices with increasing heights
    int best = 0;
    for (int i = 0; i < (int)h.size(); ++i) {
        while (!st.empty() && h[st.top()] >= h[i]) {
            int height = h[st.top()]; st.pop();
            int left = st.empty() ? -1 : st.top();   // previous smaller bar
            best = max(best, height * (i - left - 1));
        }
        st.push(i);
    }
    h.pop_back();
    return best;
}
```

```text
h = [2,1,5,6,2,3] + sentinel 0
i=0 h=2  push            stack [0]
i=1 h=1  pop 0 (2): left=-1 width=1 area 2       stack [1]
i=2 h=5  push            stack [1,2]
i=3 h=6  push            stack [1,2,3]
i=4 h=2  pop 3 (6): left=2 width=1 area 6
         pop 2 (5): left=1 width=2 area 10       stack [1,4]
i=5 h=3  push            stack [1,4,5]
i=6 h=0  pop 5 (3): left=4 width=1 area 3
         pop 4 (2): left=1 width=4 area 8
         pop 1 (1): left=-1 width=6 area 6
answer 10
```

```diagram
{"type":"array","title":"Largest rectangle: increasing stack over h = [2,1,5,6,2,3] + sentinel 0","rows":[{"label":"h","cells":[2,1,5,6,2,3,0]},{"label":"stack","cells":[]}],
 "steps":[
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0]},{"label":"stack","cells":["0(2)"]}],"pointers":[{"at":0,"label":"i"}],"note":"i=0: stack empty, push index 0. Stack holds bars whose right boundary is unknown."},
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0],"ok":[0]},{"label":"stack","cells":["1(1)"]}],"pointers":[{"at":1,"label":"i"}],"window":{"from":0,"to":0,"label":"area 2"},"note":"i=1 (1) ≤ 2: bar 0 can't extend right. Pop it: left = −1, width 1, area 2. Push 1."},
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0]},{"label":"stack","cells":["1(1)","2(5)","3(6)"]}],"pointers":[{"at":3,"label":"i"}],"note":"i=2 (5), i=3 (6): taller than the top, push both. Heights on the stack increase: 1, 5, 6."},
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0],"ok":[3]},{"label":"stack","cells":["1(1)","2(5)"]}],"pointers":[{"at":4,"label":"i"}],"window":{"from":3,"to":3,"label":"area 6"},"note":"i=4 (2) ≤ 6: pop 3. Its next smaller is i=4, previous smaller is the new top 2. Width 4−2−1 = 1, area 6."},
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0],"ok":[2,3]},{"label":"stack","cells":["1(1)","4(2)"]}],"pointers":[{"at":4,"label":"i"}],"window":{"from":2,"to":3,"label":"area 10 = best"},"note":"2 ≤ 5: pop 2. Left boundary = 1, width 4−1−1 = 2, area 5×2 = 10. 1 < 2 stops popping; push 4."},
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0]},{"label":"stack","cells":["1(1)","4(2)","5(3)"]}],"pointers":[{"at":5,"label":"i"}],"note":"i=5 (3) > 2: push. The stack is still increasing."},
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0],"ok":[2,3,4,5]},{"label":"stack","cells":["1(1)"]}],"pointers":[{"at":6,"label":"i"}],"window":{"from":2,"to":5,"label":"area 8"},"note":"Sentinel 0 flushes: pop 5 (3): width 1, area 3. Pop 4 (2): left = 1, width 6−1−1 = 4, area 8."},
  {"rows":[{"label":"h","cells":[2,1,5,6,2,3,0],"ok":[0,1,2,3,4,5]},{"label":"stack","cells":["6(0)"]}],"pointers":[{"at":6,"label":"i"}],"window":{"from":0,"to":5,"label":"area 6"},"note":"Pop 1 (1): stack empty so left = −1, width 6, area 6. Best stays 10. Each index was pushed and popped once."}]}
```

Using `>=` for equal heights is safe: the popped equal bar underestimates its width, but the last equal bar popped gets the full width.

## Variations & traps

- **Daily Temperatures:** answer is `i - st.top()` when popping.
- **Next Greater Element II (circular):** loop twice over the indices.
- **Online Stock Span:** a stack of (price, span) pairs; merge spans when popping.
- **Sum of Subarray Minimums:** element i is the min for `(i - prevLess) * (nextLess - i)` subarrays.
- **Remove K Digits / Smallest Subsequence of Distinct Characters:** keep an increasing stack; pop larger previous digits while you still have removals.
- **Maximal Rectangle:** build a histogram per row and run the histogram algorithm on each.
- **Trapping Rain Water:** decreasing stack; when a taller bar arrives, the popped bar is a basin bottom bounded by the new top and the current bar.

> [!PITFALL] Traps
> - **Store indices, not values:** you almost always need positions for widths/distances.
> - **Equal values double-counted:** in Sum of Subarray Minimums use **strict** on one side and **non-strict** on the other, or equal values each claim the same subarrays.
> - **Forgetting to flush:** elements left on the stack at the end still need an answer (−1, or the sentinel trick `h.push_back(0)`).
> - **Wrong direction:** pop while `top < current` builds a *decreasing* stack (next greater); flipping only one of the comparisons gives garbage.

> [!DEEP] Amortised proof and the contribution technique
> Potential argument: let Φ = stack size. A step that pops p elements costs p + 1 and changes Φ by 1 − p, so amortised cost = 2. Summed over n steps the total is ≤ 2n. This is the same argument behind every "each element pushed and popped once" claim.
>
> - **Contribution technique:** the answer to "sum over all subarrays of f" is often Σ over elements of (value × number of subarrays where it is the chosen one). With prev-less `L` and next-less `R`, element i is the min of `(i − L)(R − i)` subarrays. Sum of Subarray Ranges = Σ max-contribution − Σ min-contribution.
> - **132 Pattern** (LC 456): scan from the right with a decreasing stack; popped values become the best "2" candidate. A frequent FAANG medium-hard.
> - **Cartesian tree link:** the previous-smaller of each element is its parent candidate in a min-Cartesian tree, which a monotonic stack builds in O(n).

### Practice

- [Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/) — Easy
- [Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) — Medium
- [Next Greater Element II](https://leetcode.com/problems/next-greater-element-ii/) — Medium
- [Online Stock Span](https://leetcode.com/problems/online-stock-span/) — Medium
- [Remove K Digits](https://leetcode.com/problems/remove-k-digits/) — Medium
- [Car Fleet](https://leetcode.com/problems/car-fleet/) — Medium
- [Sum of Subarray Minimums](https://leetcode.com/problems/sum-of-subarray-minimums/) — Medium
- [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/) — Hard
- [Maximal Rectangle](https://leetcode.com/problems/maximal-rectangle/) — Hard

> [!REMEMBER]
> - Decreasing stack → next greater; increasing stack → next smaller; store indices.
> - When an element is popped, the current index is its next boundary and the new top is its previous boundary.
> - Each index is pushed once and popped once: O(n).

### Check yourself
- What invariant does a next-greater monotonic stack keep? :: Indices whose values are decreasing from bottom to top; all are still waiting for a greater element.
- Why is a monotonic stack O(n)? :: Every index is pushed once and popped at most once.
- In the histogram algorithm, what are the left and right boundaries of a popped bar? :: Right = current index i (next smaller); left = new stack top after popping (previous smaller), or −1.
- How do you handle a circular array for next greater? :: Iterate i from 0 to 2n−1 using `i % n`; push only in the first pass.
- In Sum of Subarray Minimums, why mix strict and non-strict comparisons? :: To assign each subarray with equal minima to exactly one index and avoid double-counting.

### Flashcards
- Signal: "next greater/smaller element" or "days until warmer" → which pattern? :: Monotonic stack of indices.
- Signal: largest rectangle under a histogram → which pattern? :: Increasing monotonic stack giving previous and next smaller per bar.
- Signal: sum over all subarrays of their min/max → which pattern? :: Monotonic stack contribution technique: count subarrays where each element is the min.
- Signal: remove k digits to make the smallest number → which pattern? :: Greedy increasing monotonic stack.
- Signal: largest rectangle of 1s in a binary matrix → which pattern? :: Row-by-row histogram heights + histogram stack.
- Decreasing vs increasing stack: which finds next greater? :: Decreasing stack (pop while top < current).

# 10. Monotonic deque
<!-- mins: 11 | tags: dsa, patterns, deque, sliding-window -->

> [!TLDR]
> Signal: max/min of every sliding window, "max − min ≤ limit", or a DP over the best value in the last k positions. Pattern: monotonic deque of indices.
> Key insight: an element that is older AND not larger than a newer one can never be the window max again, so drop it; the front is the max, and expired indices leave from the front.

> [!DEF] Deque (double-ended queue)
> A list-like container that supports adding and removing elements at both the front and the back in O(1) time. In C++ it is `std::deque`.

> [!DEF] Monotonic deque
> A deque of indices whose values are kept in sorted order from front to back. New elements enter at the back after popping any they make useless, and elements that have left the current window are removed from the front, so the front is always the window's max (or min).
> *Example:* window [3, −1, −3] gives the decreasing deque [3, −1, −3]; when 5 arrives it pops all three.

The fixed sliding window handles sums easily, but not the **maximum**: when the max leaves the window, what is the new max? Re-scanning is O(k) per step. A monotonic deque keeps exactly the candidates that could still become the max, giving O(1) amortised per step.

## When to reach for it

> [!KEY] Signals for a monotonic deque
> - "Maximum/minimum of every window of size k".
> - Longest subarray where `max - min ≤ limit` (need window max and min while the window slides).
> - DP where `dp[i]` depends on `max/min of dp[j]` over a sliding range `j ∈ [i-k, i-1]` (Jump Game VI, Constrained Subsequence Sum).
> - Shortest subarray with sum ≥ k when values can be **negative** (deque over prefix sums).

## Core idea

Keep indices in a deque with values **decreasing** from front to back. The front is the window max.

Two kinds of removal:

1. **Expired:** the front index fell out of the window (`front <= i - k`). Pop front.
2. **Dominated:** before pushing `i`, pop from the back every index with value ≤ `a[i]`. Those elements are older *and* not larger than `a[i]`, so while `a[i]` is in the window they can never be the max, and they will leave before it. They are useless forever.

Each index enters and leaves at most once: O(n) total. It is a monotonic stack (back end) plus expiry (front end).

## Template

```cpp
// Max of each window of size k
vector<int> windowMax(const vector<int>& a, int k) {
    deque<int> dq;                  // indices; a[] decreasing from front to back
    vector<int> res;
    for (int i = 0; i < (int)a.size(); ++i) {
        if (!dq.empty() && dq.front() <= i - k) dq.pop_front();    // expired
        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back(); // dominated
        dq.push_back(i);
        if (i >= k - 1) res.push_back(a[dq.front()]);              // front = max
    }
    return res;
}
// Window MIN: flip to a[dq.back()] >= a[i].
// DP form: dp[i] = a[i] + max(dp[j]) for j in [i-k, i-1] -> keep deque over dp values.
```

## Worked example

**Sliding Window Maximum** ([LeetCode 239](https://leetcode.com/problems/sliding-window-maximum/)).

Brute force: for each window, scan k elements: O(n·k), 10^10 for n = k = 10^5.

Better: a multiset of the window gives O(n log k). Good, but the deque does O(n).

Insight: you never need an element that is both older and smaller than some newer element. So the useful elements form a decreasing sequence. The front is the answer; expiry removes it when it leaves.

The code is exactly the template.

```text
a = [1,3,-1,-3,5,3,6,7], k = 3     deque shows indices(values)
i=0 (1):  dq [0(1)]
i=1 (3):  pop 0(1) dominated      dq [1(3)]
i=2 (-1): dq [1(3),2(-1)]                     out 3
i=3 (-3): dq [1(3),2(-1),3(-3)]               out 3
i=4 (5):  front 1 expired (1 <= 4-3); pop 3, 2 dominated
          dq [4(5)]                           out 5
i=5 (3):  dq [4(5),5(3)]                      out 5
i=6 (6):  pop 5(3), 4(5)          dq [6(6)]   out 6
i=7 (7):  pop 6(6)                dq [7(7)]   out 7
answer [3,3,5,5,6,7]
```

```diagram
{"type":"array","title":"Sliding window max, k = 3: deque of indices(values)","rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7]},{"label":"deque","cells":[]}],
 "steps":[
  {"rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7],"dim":[0]},{"label":"deque","cells":["1(3)"]}],"window":{"from":0,"to":1,"label":"filling"},"pointers":[{"at":1,"label":"i"}],"note":"i=0 pushes 0(1). i=1: 3 ≥ 1, so index 0 is dominated (older and smaller) and is popped from the back."},
  {"rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7],"ok":[1]},{"label":"deque","cells":["1(3)","2(-1)"]}],"window":{"from":0,"to":2,"label":"max 3"},"pointers":[{"at":2,"label":"i"}],"note":"i=2: −1 < 3, push. First full window; the front 1(3) is the max: output 3."},
  {"rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7],"ok":[1]},{"label":"deque","cells":["1(3)","2(-1)","3(-3)"]}],"window":{"from":1,"to":3,"label":"max 3"},"pointers":[{"at":3,"label":"i"}],"note":"i=3: −3 is smaller than everything, push. Values decrease front to back. Output 3."},
  {"rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7],"ok":[4],"dim":[1,2,3]},{"label":"deque","cells":["4(5)"]}],"window":{"from":2,"to":4,"label":"max 5"},"pointers":[{"at":4,"label":"i"}],"note":"i=4: front 1 expired (1 ≤ 4−3). 5 dominates −3 and −1: pop both from the back. Output 5."},
  {"rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7],"ok":[4]},{"label":"deque","cells":["4(5)","5(3)"]}],"window":{"from":3,"to":5,"label":"max 5"},"pointers":[{"at":5,"label":"i"}],"note":"i=5: 3 < 5, push; 3 may become the max after 5 expires. Output 5."},
  {"rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7],"ok":[6],"dim":[4,5]},{"label":"deque","cells":["6(6)"]}],"window":{"from":4,"to":6,"label":"max 6"},"pointers":[{"at":6,"label":"i"}],"note":"i=6: 6 dominates 3 and 5: pop both. Output 6."},
  {"rows":[{"label":"a","cells":[1,3,-1,-3,5,3,6,7],"ok":[7],"dim":[6]},{"label":"deque","cells":["7(7)"]}],"window":{"from":5,"to":7,"label":"max 7"},"pointers":[{"at":7,"label":"i"}],"note":"i=7: 7 dominates 6. Output 7. Answer [3,3,5,5,6,7]; every index entered and left the deque at most once."}]}
```

## Variations & traps

- **Longest Continuous Subarray With Absolute Diff ≤ Limit:** variable window with *two* deques (one max, one min). Shrink `l` while `max - min > limit`; pop a deque front when it equals `l` being removed.
- **Jump Game VI:** `dp[i] = nums[i] + max(dp[i-k..i-1])`; deque over dp indices makes it O(n) instead of O(n·k).
- **Shortest Subarray with Sum at Least K (negatives):** deque of prefix indices with *increasing* prefix values. For each i, pop front while `P[i] - P[front] >= k` (record length; that front can't do better later). Pop back while `P[back] >= P[i]` (a later, smaller prefix is a better start).
- **Heap alternative:** a max-heap with lazy deletion of expired indices gives O(n log n); acceptable if you forget the deque, but say the deque is optimal.

> [!PITFALL] Traps
> - **Store indices, not values:** you need them for expiry.
> - **≤ vs <:** popping equal values (`<=`) keeps the deque strictly decreasing and is fine for max; keeping equals also works if expiry is by index.
> - **Emitting too early:** only output once the first window is complete (`i >= k - 1`).
> - **Two-deque windows:** when shrinking `l`, pop a deque's front only if its index equals `l`; popping by value breaks with duplicates.

> [!DEEP] What the deque really contains
> At every moment the deque holds the "suffix maxima" of the current window: index j is kept iff `a[j]` is strictly greater than everything after it inside the window. That set is decreasing by definition, its first element is the window max, and appending `a[i]` removes exactly the suffix maxima it beats. This characterisation makes the correctness proof one line.
>
> - **DP optimisation:** whenever `dp[i] = f(i) + max_{j ∈ [i−k, i−1]} g(j)`, the deque over g gives O(n). When the term couples i and j (like `dp[j] + x_i · y_j`), you need the convex hull trick instead.
> - **Shortest subarray sum ≥ K:** a front prefix, once used, is popped because any later i would give a longer subarray; a back prefix larger than P[i] is useless since i is both later and smaller.
> - **Max Value of Equation** (`y_i + y_j + |x_i − x_j|` with `x_j − x_i ≤ k`): rewrite as `(y_i − x_i) + (y_j + x_j)`, then window max of `y − x`. Rewriting into a separable form is the FAANG-level move.

### Practice

- [Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit](https://leetcode.com/problems/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit/) — Medium
- [Jump Game VI](https://leetcode.com/problems/jump-game-vi/) — Medium
- [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) — Hard
- [Constrained Subsequence Sum](https://leetcode.com/problems/constrained-subsequence-sum/) — Hard
- [Shortest Subarray with Sum at Least K](https://leetcode.com/problems/shortest-subarray-with-sum-at-least-k/) — Hard
- [Max Value of Equation](https://leetcode.com/problems/max-value-of-equation/) — Hard

> [!REMEMBER]
> - Deque of indices, values decreasing front to back; front = window max.
> - Pop front when expired, pop back while dominated by the newcomer.
> - Also speeds up DP over "best of the last k" and prefix-sum problems with negatives.

### Check yourself
- Why can an element smaller than a newer element be discarded in window max? :: It leaves the window earlier and is never larger while the newer one is present, so it can never be the max.
- What two removals does the deque perform? :: Pop front when the index expires; pop back while the back is dominated by the new element.
- Why is the monotonic deque O(n)? :: Each index is pushed once and popped at most once.
- How do you keep both window max and min in a variable window? :: Two deques, one decreasing (max) and one increasing (min).

### Flashcards
- Signal: max/min of every window of size k → which pattern? :: Monotonic deque of indices.
- Signal: dp[i] depends on max of dp over the last k positions → which pattern? :: Monotonic deque optimisation of DP.
- Signal: longest subarray with max − min ≤ limit → which pattern? :: Variable window + two monotonic deques.
- Signal: shortest subarray with sum ≥ k and negative numbers → which pattern? :: Prefix sums + increasing monotonic deque.
- Front of a decreasing deque holds what? :: The index of the current window maximum.

# 11. Intervals and sweep line
<!-- mins: 13 | tags: dsa, patterns, intervals, sorting, sweep-line -->

> [!TLDR]
> Signal: a list of [start, end] (meetings, bookings, balloons), "merge", "overlap", "minimum rooms", "fewest removals". Pattern: sort, then sweep.
> Key insight: sort by start to merge, sort by end to keep the most non-overlapping, and turn intervals into +1/−1 events to count overlap; after sorting each interval only meets a small summary of the past.

> [!DEF] Interval
> A pair [start, end] describing a continuous stretch of time or numbers. Two intervals overlap when each starts before the other ends; whether touching endpoints (one ends at 10, the next starts at 10) count as overlap depends on the problem.
> *Example:* [1, 5] and [4, 8] overlap on [4, 5]; [1, 3] and [5, 6] do not.

> [!DEF] Sweep line
> A technique that turns geometric or timeline input into a sorted list of events (such as "interval starts" and "interval ends") and processes them in order while keeping a running state, like a vertical line sweeping left to right.
> *Example:* events (0, +1), (5, +1), (10, −1): the running count of active intervals is 1, 2, 1.

Interval problems (meetings, bookings, ranges) look messy until you **sort**. Once sorted, each interval only needs to be compared with its neighbour or with a small summary of what came before, turning O(n^2) pairwise overlap checks into O(n log n).

## When to reach for it

> [!KEY] Signals for intervals and sweep line
> - Input is a list of `[start, end]`: meetings, bookings, ranges, balloons, flights.
> - "Merge overlapping", "insert into sorted intervals", "do any overlap?".
> - "Minimum rooms/platforms/resources", "maximum overlap at any time".
> - "Remove the fewest intervals so the rest don't overlap", "minimum arrows".
> - Events on a timeline with +1/−1 effects (passengers boarding/leaving).

## Core idea

**Sort by start** for merging: after sorting, an interval can only overlap the block you are currently building (the last merged one). If `cur.start <= last.end`, extend; else start a new block. One pass.

> [!DEF] Exchange argument
> A proof technique for greedy algorithms: take any optimal solution, show you can swap one of its choices for the greedy choice without making it worse, and repeat until the optimal solution has become the greedy one.
> *Example:* swapping an optimal schedule's first interval for the earliest-ending interval never causes a new overlap.

**Sort by end** for choosing a maximum set of non-overlapping intervals: always keep the interval that finishes first. It leaves the most room for the rest (exchange argument: any optimal solution can swap its first interval for the earliest-ending one).

**Sweep line** for counting overlap: turn each interval into two events, `(start, +1)` and `(end, -1)`. Sort events and scan; the running sum is the number of active intervals. The max running sum is the rooms needed.

Boundary rule matters: if a meeting ends at 10 and another starts at 10, they usually do *not* conflict. Process `-1` before `+1` at equal times.

## Template

```cpp
// 1) Merge overlapping intervals
sort(iv.begin(), iv.end());                   // by start
vector<vector<int>> out;
for (auto& cur : iv) {
    if (out.empty() || out.back()[1] < cur[0]) out.push_back(cur); // gap: new block
    else out.back()[1] = max(out.back()[1], cur[1]);               // overlap: extend
}

// 2) Max non-overlapping (or min removals): sort by end, greedy
sort(iv.begin(), iv.end(), [](auto& a, auto& b) { return a[1] < b[1]; });
int kept = 0; long long lastEnd = LLONG_MIN;
for (auto& x : iv)
    if (x[0] >= lastEnd) { ++kept; lastEnd = x[1]; }   // compatible: take it
// removals = n - kept

// 3) Sweep line: max number of simultaneously active intervals
vector<pair<int, int>> ev;
for (auto& x : iv) { ev.push_back({x[0], +1}); ev.push_back({x[1], -1}); }
sort(ev.begin(), ev.end());                   // at equal time, -1 sorts before +1
int active = 0, peak = 0;
for (auto& [t, d] : ev) { active += d; peak = max(peak, active); }
```

## Worked example

**Meeting Rooms II** ([LeetCode 253](https://leetcode.com/problems/meeting-rooms-ii/), premium): minimum number of rooms for all meetings.

Brute force: for each time point (or each meeting start), count meetings covering it: O(n^2).

Insight: the rooms needed equals the **maximum number of meetings active at once**. That peak can only change at starts and ends, so scan sorted events.

> [!DEF] Heap (priority queue)
> A tree-shaped data structure, usually stored in an array, where every parent is no larger (min-heap) or no smaller (max-heap) than its children. So the minimum (or maximum) is always at the top: reading it is O(1), and inserting or removing the top is O(log n). In C++ it is `std::priority_queue`.

Alternative insight (same complexity): process meetings by start; keep a min-heap of end times of rooms in use. If the earliest-ending room is free by this start, reuse it (pop); push this meeting's end. Heap size at the end is the answer.

```cpp
int minMeetingRooms(vector<vector<int>>& iv) {
    sort(iv.begin(), iv.end());
    priority_queue<int, vector<int>, greater<int>> ends;   // end times of busy rooms
    for (auto& m : iv) {
        if (!ends.empty() && ends.top() <= m[0]) ends.pop(); // earliest room is free
        ends.push(m[1]);
    }
    return ends.size();
}
```

```text
intervals [[0,30],[5,10],[15,20]]
events sorted: (0,+1) (5,+1) (10,-1) (15,+1) (20,-1) (30,-1)
active:          1      2      1       2       1       0
peak = 2

heap version: [0,30] -> {30}; [5,10]: 30 > 5, push -> {10,30}
              [15,20]: 10 <= 15, pop, push 20 -> {20,30}; size 2
```

```diagram
{"type":"timeline","title":"Meeting Rooms II: sweep [[0,30],[5,10],[15,20]]","lanes":["Room 1","Room 2"],"unit":"time","max":30,"tick":5,"spans":[],
 "steps":[
  {"spans":[{"lane":"Room 1","start":0,"end":30,"label":"[0,30]","hl":true}],"markers":[{"at":0,"label":"active 1"}],"note":"t=0: first meeting starts. No room exists, open Room 1. Heap of end times = {30}."},
  {"spans":[{"lane":"Room 1","start":0,"end":30,"label":"[0,30]"},{"lane":"Room 2","start":5,"end":10,"label":"[5,10]","hl":true}],"markers":[{"at":5,"label":"active 2"}],"note":"t=5: the earliest end is 30 > 5, so every room is busy. Open Room 2. Heap = {10, 30}; peak = 2."},
  {"spans":[{"lane":"Room 1","start":0,"end":30,"label":"[0,30]"},{"lane":"Room 2","start":5,"end":10,"label":"[5,10]","kind":"idle"}],"markers":[{"at":10,"label":"active 1"}],"note":"t=10: [5,10] ends (a −1 event). Room 2 is free again; the count drops to 1."},
  {"spans":[{"lane":"Room 1","start":0,"end":30,"label":"[0,30]"},{"lane":"Room 2","start":5,"end":10,"label":"[5,10]","kind":"idle"},{"lane":"Room 2","start":15,"end":20,"label":"[15,20]","hl":true}],"markers":[{"at":15,"label":"active 2"}],"note":"t=15: heap top 10 ≤ 15, so the earliest-ending room is free: pop it and reuse Room 2. Heap = {20, 30}."},
  {"spans":[{"lane":"Room 1","start":0,"end":30,"label":"[0,30]"},{"lane":"Room 2","start":5,"end":10,"label":"[5,10]"},{"lane":"Room 2","start":15,"end":20,"label":"[15,20]"}],"markers":[{"at":20,"label":"peak was 2"}],"note":"t=20, t=30: the remaining meetings end. The running count never exceeded 2, and the heap size is 2: answer 2 rooms."}]}
```

## Variations & traps

- **Insert Interval:** three phases on the already-sorted list: copy intervals ending before the new one, merge all overlapping into it, copy the rest. O(n), no sort.
- **Non-overlapping Intervals:** sort by end; removals = n − kept. Touching endpoints (`[1,2],[2,3]`) do not overlap here.
- **Minimum Arrows to Burst Balloons:** sort by end; a new arrow when `start > lastArrow`. Touching balloons *do* share an arrow here, so the comparison is strict.
- **Interval List Intersections:** two pointers over two sorted lists; intersection is `[max(starts), min(ends)]`; advance the one that ends first.
- **Huge coordinates:** use events or `map<int,int>` (ordered diff map) instead of a difference array.
- **My Calendar I:** `map` of start → end; check the neighbour via `lower_bound`.
- **Minimum Interval to Include Each Query:** sort queries and intervals, push intervals whose start ≤ query into a heap keyed by size, pop those that ended.

> [!PITFALL] Traps
> - **Touching endpoints:** decide whether `[1,2]` and `[2,3]` overlap *for this problem*. Non-overlapping Intervals: no. Burst Balloons: yes, so its comparison is strict (`start > lastArrow`).
> - **Tie order in a sweep:** at equal times process `-1` before `+1` when a meeting ending at 10 frees its room for one starting at 10; `pair` sorting does this because −1 < +1.
> - **Comparator trap:** a lambda comparator must be a strict weak ordering (`<`, not `<=`), or `sort` has undefined behaviour.
> - **Merging by start but forgetting `max`:** `out.back()[1] = cur[1]` breaks on nested intervals like `[1,10],[2,3]`.

> [!DEEP] Why the greedy choices are optimal
> **Earliest end first** (interval scheduling): let g be the earliest-ending interval and O an optimal set whose first interval is o. Since `end(g) ≤ end(o)`, replacing o with g keeps O valid and the same size. Induct on the rest. This exchange argument is what interviewers want to hear.
>
> - **Rooms = maximum depth:** at the moment of peak overlap d, d meetings need d distinct rooms (lower bound), and the heap greedy never opens a room unless all are busy (upper bound). So both methods are exact.
> - **Weighted intervals** (Maximum Profit in Job Scheduling, LC 1235): greedy fails; sort by end and DP `dp[i] = max(dp[i−1], profit[i] + dp[p(i)])`, where p(i) is found by binary search. A favourite FAANG hard.
> - **Online insertion** (My Calendar II/III): keep an ordered `map<int,int>` of +1/−1 deltas and re-sweep, O(n) per booking; a segment tree makes it O(log C).

### Practice

- [Meeting Rooms](https://leetcode.com/problems/meeting-rooms/) — Easy (premium)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/) — Medium
- [Insert Interval](https://leetcode.com/problems/insert-interval/) — Medium
- [Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/) — Medium
- [Minimum Number of Arrows to Burst Balloons](https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/) — Medium
- [Interval List Intersections](https://leetcode.com/problems/interval-list-intersections/) — Medium
- [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) — Medium (premium)
- [Car Pooling](https://leetcode.com/problems/car-pooling/) — Medium
- [Minimum Interval to Include Each Query](https://leetcode.com/problems/minimum-interval-to-include-each-query/) — Hard

> [!REMEMBER]
> - Merge: sort by start, extend `last.end = max(...)` or start a new block.
> - Keep the most non-overlapping: sort by end, take the earliest finisher (exchange argument).
> - Max overlap / rooms: +1/−1 events (ends before starts at ties) or a min-heap of end times.

### Check yourself
- To merge intervals, sort by what, and when do you start a new block? :: Sort by start; start a new block when `cur.start > last.end`, else extend `last.end`.
- To keep the most non-overlapping intervals, sort by what and why? :: By end; the earliest-finishing interval leaves the most room (exchange argument).
- How does the sweep line compute rooms needed? :: +1 at each start, −1 at each end, sort events (ends before starts at ties), peak running sum.
- In the heap solution to Meeting Rooms II, what does the heap store? :: End times of rooms currently in use; reuse the room if its earliest end ≤ the new start.

### Flashcards
- Signal: merge overlapping ranges → which pattern? :: Sort by start, extend the last merged block or start a new one.
- Signal: minimum rooms/platforms, max simultaneous overlap → which pattern? :: Sweep line (+1/−1 events) or min-heap of end times.
- Signal: remove fewest intervals to make the rest non-overlapping → which pattern? :: Greedy: sort by end, keep earliest finishing compatible intervals.
- Signal: intersections of two sorted interval lists → which pattern? :: Two pointers; advance the one that ends first.
- Signal: insert a new interval into a sorted, disjoint list → which pattern? :: Linear three-phase scan: before, overlapping (merge), after.

# 12. Heaps: top-K, K-way merge, two heaps
<!-- mins: 13 | tags: dsa, patterns, heap, priority-queue -->

> [!TLDR]
> Signal: "k largest/closest/most frequent", "merge k sorted", "running median", "always process the most urgent next". Pattern: heap (priority queue), sized k or split into two.
> Key insight: you rarely need everything sorted, only the current best; a size-k min-heap's top is the gatekeeper for the top k, and two heaps keep the median at their tops.

> [!DEF] Top-k selection
> Finding the k largest (or smallest, most frequent, closest) items from n items without fully sorting them, typically with a heap of size k that holds the best k seen so far, in O(n log k) time.
> *Example:* top 2 of [5, 1, 9, 3] with a min-heap: push 5, 1 → {1, 5}; push 9, evict 1 → {5, 9}; push 3, evict 3 → answer {5, 9}.

> [!DEF] K-way merge
> Combining k already-sorted lists into one sorted list by repeatedly taking the smallest of the k current front elements, using a min-heap of those fronts. Total time is O(N log k) for N elements.

> [!DEF] Median
> The middle value of a collection once sorted; with an even count, the average of the two middle values. A running median is the median recomputed after every new number in a stream.
> *Example:* the median of [1, 3, 5, 15] is (3 + 5) / 2 = 4.

A heap gives you the current min (or max) in O(1) and updates in O(log n). It shines when you need the "best few" items from a large or streaming input, without fully sorting it.

## When to reach for it

> [!KEY] Signals for a heap
> - "**k largest / k smallest / k most frequent / k closest**".
> - "k-th largest" in a stream (elements arrive one by one).
> - "Merge **k sorted** lists/arrays", "smallest range covering k lists", "k-th smallest in sorted matrix".
> - "Running **median**", balancing two halves.
> - Greedy scheduling: always process the most urgent/largest/cheapest next (task scheduler, IPO, Dijkstra).

## Core idea

**Top-k with a size-k heap.** To keep the k largest, use a **min-heap** of size k. Its top is the smallest of the current top k, the gatekeeper: a new element only enters if it beats the gatekeeper. O(n log k) time, O(k) space, works on streams. Sorting is O(n log n) and needs all data.

**K-way merge.** The next smallest overall element is the smallest among the k list heads. A min-heap of k heads finds it in O(log k); after popping, push that list's next element. Total O(N log k).

**Two heaps.** Split numbers into a lower half (max-heap) and an upper half (min-heap), sizes equal or the lower one bigger by one. The median is at the tops. Each insert is O(log n), each median query O(1).

C++ detail: `priority_queue<int>` is a **max-heap**. For a min-heap use `priority_queue<int, vector<int>, greater<int>>`. A custom comparator returns true when the first argument has *lower* priority.

## Template

```cpp
// 1) k largest elements: min-heap of size k
priority_queue<int, vector<int>, greater<int>> pq;
for (int x : a) {
    pq.push(x);
    if ((int)pq.size() > k) pq.pop();         // evict smallest; top = k-th largest
}

// 2) K-way merge of sorted vectors
using T = tuple<int, int, int>;                // value, list id, index in list
priority_queue<T, vector<T>, greater<T>> heap;
for (int i = 0; i < (int)lists.size(); ++i)
    if (!lists[i].empty()) heap.emplace(lists[i][0], i, 0);
vector<int> merged;
while (!heap.empty()) {
    auto [v, li, idx] = heap.top(); heap.pop();
    merged.push_back(v);
    if (idx + 1 < (int)lists[li].size()) heap.emplace(lists[li][idx + 1], li, idx + 1);
}

// 3) Custom comparator: min-heap by distance
auto cmp = [](const pair<int,int>& x, const pair<int,int>& y) { return x.first > y.first; };
priority_queue<pair<int,int>, vector<pair<int,int>>, decltype(cmp)> h(cmp);
```

## Worked example

**Find Median from Data Stream** ([LeetCode 295](https://leetcode.com/problems/find-median-from-data-stream/)).

Brute force: keep a sorted vector and insert with binary search: O(n) per insert due to shifting. Or sort on every query: O(n log n).

Insight: the median only depends on the boundary between the lower and upper halves. Keep the lower half in a max-heap (its top is the largest small number) and the upper half in a min-heap (its top is the smallest large number). Rebalance after each insert so sizes differ by at most one.

```cpp
class MedianFinder {
    priority_queue<int> lo;                              // max-heap: smaller half
    priority_queue<int, vector<int>, greater<int>> hi;   // min-heap: larger half
public:
    void addNum(int x) {
        lo.push(x);
        hi.push(lo.top()); lo.pop();          // largest small number moves up
        if (hi.size() > lo.size()) {          // keep lo the same size or one bigger
            lo.push(hi.top()); hi.pop();
        }
    }
    double findMedian() {
        if (lo.size() > hi.size()) return lo.top();
        return (lo.top() + (double)hi.top()) / 2.0;
    }
};
```

```text
add 5:  lo{5} -> move 5 to hi -> hi bigger -> back: lo{5} hi{}      median 5
add 15: lo{15,5} -> move 15: lo{5} hi{15}                           median 10
add 1:  lo{5,1} -> move 5: lo{1} hi{5,15} -> rebalance: lo{5,1} hi{15}  median 5
add 3:  lo{5,3,1} -> move 5: lo{3,1} hi{5,15}                       median (3+5)/2 = 4
```

```diagram
{"type":"array","title":"Two heaps for a running median: stream 5, 15, 1, 3","rows":[{"label":"lo (max-heap)","cells":[],"indices":false},{"label":"hi (min-heap)","cells":[]}],
 "steps":[
  {"rows":[{"label":"lo (max-heap)","cells":[5],"indices":false,"hl":[0]},{"label":"hi (min-heap)","cells":[]}],"note":"add 5: push to lo, move lo's top (5) to hi, hi is now bigger so move it back. lo = {5}. Median = lo.top() = 5."},
  {"rows":[{"label":"lo (max-heap)","cells":[5],"indices":false,"hl":[0]},{"label":"hi (min-heap)","cells":[15],"hl":[0]}],"note":"add 15: push to lo, its top 15 moves to hi. Sizes equal: median = (5 + 15) / 2 = 10."},
  {"rows":[{"label":"lo (max-heap)","cells":[1],"indices":false},{"label":"hi (min-heap)","cells":[5,15],"hl":[0]}],"note":"add 1: push to lo, then lo's top 5 moves up. Routing through lo guarantees every element of lo ≤ every element of hi. Now hi is bigger."},
  {"rows":[{"label":"lo (max-heap)","cells":[5,1],"indices":false,"hl":[0]},{"label":"hi (min-heap)","cells":[15]}],"note":"Rebalance: hi's top 5 moves back down. lo has one extra element, so median = lo.top() = 5."},
  {"rows":[{"label":"lo (max-heap)","cells":[3,1],"indices":false,"hl":[0]},{"label":"hi (min-heap)","cells":[5,15],"hl":[0]}],"note":"add 3: push to lo {5,3,1}, top 5 moves to hi. Sizes equal: median = (3 + 5) / 2 = 4. Each add is O(log n), each query O(1)."}]}
```

Cells are listed top first; a real heap stores them in heap order, but only the tops matter.

Routing every number through `lo` then `hi` guarantees every element of `lo` ≤ every element of `hi`.

## Variations & traps

> [!DEF] Quickselect
> A selection algorithm that finds the k-th smallest element by partitioning around a pivot (as quicksort does) and then recursing into only the side that contains position k. Average O(n), worst case O(n^2) with unlucky pivots; C++ provides it as `std::nth_element`.

- **Kth Largest Element in an Array:** heap O(n log k), or **quickselect** O(n) average. Mention both.
- **Top K Frequent:** count with a hashmap, then heap of size k by frequency, or bucket sort by frequency for O(n).
- **K Closest Points:** max-heap of size k by distance (evict the farthest). Compare squared distances, no `sqrt`.
- **Merge k Sorted Lists:** heap of `ListNode*` with a comparator on `val`; or divide-and-conquer pairwise merging, also O(N log k).
- **Task Scheduler:** max-heap of remaining counts plus a cooldown queue; or the counting formula.
- **Sliding Window Median:** two heaps with **lazy deletion** (a hashmap of to-be-deleted values, cleaned when they reach a top), or two multisets.

> [!PITFALL] Traps
> - **Comparator direction:** `priority_queue<int>` is a max-heap; `greater<>` gives a min-heap; a lambda `a > b` gives a min-heap too.
> - **Wrong heap for top-k:** k *largest* needs a *min*-heap of size k (evict the smallest), not a max-heap of everything.
> - **No decrease-key:** `priority_queue` cannot update an element; push a new entry and skip stale ones on pop.
> - **Median overflow:** `lo.top() + hi.top()` in `int` can overflow; cast to `double` or `long long` first (the code does).

> [!DEEP] Costs that interviewers probe
> - **Heapify is O(n), not O(n log n):** sifting down from the last internal node, a node at height h costs O(h), and there are ≤ n/2^(h+1) such nodes; Σ h·n/2^(h+1) = O(n). So "heapify, then pop k" is O(n + k log n), sometimes better than O(n log k).
> - **Quickselect** (`std::nth_element`) is O(n) average, O(n^2) worst with bad pivots; random pivots make the worst case vanishingly unlikely, and median-of-medians gives guaranteed O(n) with a large constant.
> - **Bucket sort for Top K Frequent:** frequencies are in [1, n], so buckets indexed by frequency give O(n).
> - **Smallest Range Covering Elements from K Lists** (LC 632): K-way merge heap while tracking the current max; the range [heap top, max] is a candidate each step. Common FAANG hard.

### Practice

- [Kth Largest Element in a Stream](https://leetcode.com/problems/kth-largest-element-in-a-stream/) — Easy
- [Last Stone Weight](https://leetcode.com/problems/last-stone-weight/) — Easy
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) — Medium
- [K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) — Medium
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) — Medium
- [Task Scheduler](https://leetcode.com/problems/task-scheduler/) — Medium
- [Find K Pairs with Smallest Sums](https://leetcode.com/problems/find-k-pairs-with-smallest-sums/) — Medium
- [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) — Hard
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) — Hard
- [IPO](https://leetcode.com/problems/ipo/) — Hard

> [!REMEMBER]
> - Top k largest → min-heap of size k; its top is the k-th largest. O(n log k).
> - K-way merge → heap of the k current heads, O(N log k).
> - Running median → max-heap lower half + min-heap upper half, sizes within one.

### Check yourself
- To keep the k largest elements, which heap and what size? :: A min-heap of size k; its top is the k-th largest.
- Complexity of merging k sorted lists with N total elements using a heap? :: O(N log k).
- How do two heaps maintain the median? :: Max-heap for the lower half, min-heap for the upper half, sizes balanced within one; median from the tops.
- How do you make a min-heap of ints in C++? :: `priority_queue<int, vector<int>, greater<int>>`.
- How do you "update" an element in a `priority_queue`? :: You cannot; push a new entry and skip stale entries when popped (lazy deletion).

### Flashcards
- Signal: k largest/smallest/closest/most frequent → which pattern? :: Heap of size k (min-heap for largest, max-heap for smallest).
- Signal: merge k sorted lists/arrays → which pattern? :: Min-heap of the k current heads (K-way merge).
- Signal: running median of a stream → which pattern? :: Two heaps: max-heap lower half, min-heap upper half.
- Signal: repeatedly take the largest/most urgent item and put back an updated one → which pattern? :: Priority queue simulation (greedy with a heap).
- Signal: k-th largest of a static array, optimal average time → which pattern? :: Quickselect, O(n) average.

# 13. Fast and slow pointers
<!-- mins: 11 | tags: dsa, patterns, linked-list, cycle-detection -->

> [!TLDR]
> Signal: cycle in a linked list or in "next = f(current)", the middle node, "n+1 values in 1..n, O(1) space, read-only". Pattern: Floyd's fast (2 steps) and slow (1 step) pointers.
> Key insight: inside a cycle fast closes the gap by exactly one per move, so they must meet; then a = mC − b means a pointer from the head and one from the meeting point meet at the cycle entrance.

> [!DEF] Fast and slow pointers (Floyd's cycle detection)
> A technique where two pointers walk the same sequence at different speeds, typically 1 step and 2 steps per move. If the sequence loops, the fast one catches the slow one; if not, the fast one reaches the end. It uses O(1) extra memory.
> *Example:* in 1→2→3→4→2 (4 links back to 2), slow and fast meet at node 4.

> [!DEF] Cycle entrance
> The first node of a loop reached when walking from the start: the only node in the loop that is entered from outside it (or the start node, if the whole sequence is a loop).
> *Example:* in 0→1→3→2→4→2, the loop is 2→4→2 and its entrance is 2.

Two pointers moving through the same sequence at different speeds can detect cycles, find midpoints and find cycle entrances, all with O(1) extra space. Any structure where "next" is a function (linked list, `i → nums[i]`, `n → digitSquareSum(n)`) qualifies.

## When to reach for it

> [!KEY] Signals for fast and slow pointers
> - "Does this linked list have a **cycle**? Where does it start?"
> - "Find the **middle** node", "is the list a palindrome" (find middle, reverse half).
> - "k-th from the end" in one pass (a fixed gap rather than different speeds).
> - A sequence generated by repeatedly applying a function: happy number, `i → nums[i]`.
> - "Array of n+1 integers in 1..n, find the duplicate, O(1) space, don't modify".

## Core idea

Slow moves 1 step, fast moves 2. If there is no cycle, fast hits the end. If there is a cycle, once both are inside it, fast gains exactly one step per move on slow. The gap shrinks by 1 each step, so they must meet within one cycle length: they cannot jump over each other.

**Finding the entrance.** Let `a` = distance from head to cycle start, `b` = distance from cycle start to the meeting point, `C` = cycle length. At the meeting, slow walked `a + b`, fast walked `2(a + b)`, and fast's extra distance is a whole number of loops: `a + b = mC`. So `a = mC - b`: walking `a` steps from the meeting point lands exactly on the cycle start. Reset one pointer to head, move both one step at a time; they meet at the entrance.

**Middle.** When fast reaches the end, slow has gone half as far.

Brute force for all of these is a hash set of visited nodes: O(n) space. Fast/slow gives O(1).

## Template

```cpp
// Cycle detection + entrance (Floyd)
ListNode* detectCycle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {                 // inside the cycle
            slow = head;                    // a = mC - b: walk both one step
            while (slow != fast) { slow = slow->next; fast = fast->next; }
            return slow;                    // cycle entrance
        }
    }
    return nullptr;                         // fast fell off: no cycle
}

// Middle node (second middle for even length)
ListNode* middle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) { slow = slow->next; fast = fast->next->next; }
    return slow;
}
// For the FIRST middle (useful before splitting): loop while fast->next && fast->next->next.
```

## Worked example

**Find the Duplicate Number** ([LeetCode 287](https://leetcode.com/problems/find-the-duplicate-number/)): n+1 integers in `[1, n]`, exactly one value repeated (possibly many times). O(1) extra space, don't modify the array.

Brute force: hash set (O(n) space) or sort (modifies). Neither is allowed.

Insight: treat the array as a function `f(i) = nums[i]`. Start at index 0 (no value points to 0, since values are 1..n, so 0 is outside any cycle). Because two indices map to the same value, that value has two incoming edges: it is the **entrance of a cycle**. Floyd's entrance finding returns it.

```cpp
int findDuplicate(vector<int>& nums) {
    int slow = 0, fast = 0;
    do {
        slow = nums[slow];
        fast = nums[nums[fast]];
    } while (slow != fast);
    slow = 0;                             // phase 2: find the entrance
    while (slow != fast) { slow = nums[slow]; fast = nums[fast]; }
    return slow;
}
```

```text
nums = [1,3,4,2,2]   edges: 0->1->3->2->4->2 (cycle 2->4->2, entrance 2)
phase 1: slow 1, fast 3
         slow 3, fast 4
         slow 2, fast 4
         slow 4, fast 4   meet at 4
phase 2: slow 0 -> 1 -> 3 -> 2
         fast 4 -> 2 -> 4 -> 2      meet at 2
answer 2
```

```diagram
{"type":"graph","title":"nums = [1,3,4,2,2] as edges i → nums[i]","nodes":[{"id":"0","x":0,"y":0.5},{"id":"1","x":1,"y":0.5},{"id":"3","x":2,"y":0.5},{"id":"2","x":3,"y":0.5,"hl":true},{"id":"4","x":3,"y":1.5}],
 "edges":[{"from":"0","to":"1","directed":true},{"from":"1","to":"3","directed":true},{"from":"3","to":"2","directed":true},{"from":"2","to":"4","directed":true,"bend":12},{"from":"4","to":"2","directed":true,"bend":12}],
 "caption":"Node 2 has two incoming edges (from 3 and 4): the duplicate value is the cycle's entrance."}
```

```diagram
{"type":"array","title":"Floyd on nums = [1,3,4,2,2] (pointers are indices)","rows":[{"label":"nums","cells":[1,3,4,2,2]}],
 "steps":[
  {"pointers":[{"at":0,"label":"slow, fast"}],"note":"Both start at index 0. No value equals 0, so index 0 is outside any cycle: a clean 'head'."},
  {"pointers":[{"at":1,"label":"slow"},{"at":3,"label":"fast"}],"note":"slow = nums[0] = 1; fast = nums[nums[0]] = nums[1] = 3."},
  {"pointers":[{"at":3,"label":"slow"},{"at":4,"label":"fast"}],"note":"slow = nums[1] = 3; fast = nums[nums[3]] = nums[2] = 4."},
  {"pointers":[{"at":2,"label":"slow"},{"at":4,"label":"fast"}],"note":"slow = nums[3] = 2; fast = nums[nums[4]] = nums[2] = 4. Both are now inside the cycle 2 → 4 → 2."},
  {"rows":[{"label":"nums","cells":[1,3,4,2,2],"hl":[4]}],"pointers":[{"at":4,"label":"slow, fast"}],"note":"slow = 4, fast = 4: they meet. Phase 1 proved a cycle exists; it did not find the entrance yet."},
  {"pointers":[{"at":0,"label":"slow"},{"at":4,"label":"fast"}],"note":"Phase 2: reset slow to 0. From now on both move ONE step. a = mC − b guarantees they meet at the entrance."},
  {"pointers":[{"at":1,"label":"slow"},{"at":2,"label":"fast"}],"note":"slow = 1, fast = nums[4] = 2."},
  {"pointers":[{"at":3,"label":"slow"},{"at":4,"label":"fast"}],"note":"slow = 3, fast = nums[2] = 4."},
  {"rows":[{"label":"nums","cells":[1,3,4,2,2],"ok":[2]}],"pointers":[{"at":2,"label":"slow, fast"}],"note":"slow = nums[3] = 2, fast = nums[4] = 2. They meet at index 2: the duplicate is 2, found with O(1) space."}]}
```

## Variations & traps

- **Happy Number:** `next(n)` = sum of squared digits. Either it reaches 1 or loops; detect the loop with slow/fast.
- **Palindrome Linked List:** find the first middle, reverse the second half, compare, optionally restore.
- **Remove N-th Node From End:** move `fast` n steps ahead, then move both; use a dummy node so removing the head works.
- **Reorder List:** first middle + reverse second half + merge.
- **Circular Array Loop:** fast/slow per start index with direction checks; mark visited dead ends.

> [!PITFALL] Traps
> - **Null checks:** always test `fast && fast->next` before `fast->next->next`.
> - **Do-while in the array version:** both start at 0, so a plain `while (slow != fast)` would exit immediately.
> - **Wrong middle:** splitting a list for merge sort or palindrome needs the *first* middle; the second middle on a 2-node list never splits it, causing infinite recursion.
> - **Phase 2 speed:** after the meeting both pointers move one step; keeping fast at two steps breaks the a = mC − b argument.

> [!DEEP] Proofs and alternatives
> **Meeting:** once slow enters the cycle (after a steps), fast is already in it, some g < C steps behind slow. Each move closes the gap by one, so they meet within g ≤ C − 1 moves; total O(a + C) = O(n). Slow has not completed a full loop when they meet, which is why b < C.
>
> - **Cycle length:** after meeting, keep one pointer fixed and walk the other until it returns; count steps = C.
> - **Brent's algorithm** finds the cycle with fewer function evaluations by teleporting the slow pointer to fast at powers of two; useful when `f` is expensive (Pollard's rho factorisation uses it).
> - **Why Find the Duplicate works:** values 1..n mean every index 0..n has an out-edge into 1..n; n+1 nodes with out-degree 1 must contain a cycle, and index 0 has in-degree 0, so the path from 0 enters the cycle at a node with in-degree ≥ 2: a duplicated value.

### Practice

- [Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) — Easy
- [Middle of the Linked List](https://leetcode.com/problems/middle-of-the-linked-list/) — Easy
- [Happy Number](https://leetcode.com/problems/happy-number/) — Easy
- [Palindrome Linked List](https://leetcode.com/problems/palindrome-linked-list/) — Easy
- [Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/) — Medium
- [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) — Medium
- [Reorder List](https://leetcode.com/problems/reorder-list/) — Medium
- [Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/) — Medium
- [Circular Array Loop](https://leetcode.com/problems/circular-array-loop/) — Medium

> [!REMEMBER]
> - Slow 1 step, fast 2 steps: meet iff there is a cycle; fast hits null otherwise.
> - Entrance: reset one pointer to the head, move both 1 step, they meet at the entrance.
> - Any "next = f(x)" sequence is a linked list: duplicates, happy numbers, permutations.

### Check yourself
- Why must fast and slow meet if there is a cycle? :: Inside the cycle fast gains one step per move, so the gap decreases by one each step and reaches zero within C steps.
- Sketch why resetting one pointer to head finds the cycle entrance. :: At the meeting slow walked a+b and fast 2(a+b), so a+b = mC and a = mC − b; walking a steps from the meeting point lands on the entrance.
- How does Find the Duplicate Number become a cycle problem? :: View i → nums[i] as a linked list from index 0; the duplicate value has two incoming edges, so it is the cycle entrance.
- How do you get the first middle vs second middle? :: Loop while `fast->next && fast->next->next` for the first; while `fast && fast->next` for the second.

### Flashcards
- Signal: detect a cycle with O(1) space → which pattern? :: Fast and slow pointers (Floyd).
- Signal: find where a cycle begins → which pattern? :: Floyd: after meeting, reset one to head and step both by one.
- Signal: n+1 numbers in 1..n, one duplicate, O(1) space, read-only → which pattern? :: Treat i → nums[i] as a linked list; Floyd cycle entrance.
- Signal: find the middle of a linked list in one pass → which pattern? :: Slow moves 1, fast moves 2.
- Signal: repeated function application might loop (happy number) → which pattern? :: Cycle detection with slow/fast on the function.
- Signal: k-th node from the end in one pass → which pattern? :: Two pointers with a fixed gap of k.

# 14. Linked list in-place manipulation
<!-- mins: 12 | tags: dsa, patterns, linked-list, pointers -->

> [!TLDR]
> Signal: "reverse / reorder / rotate / swap / partition a linked list in place, O(1) extra memory". Pattern: dummy node + a few rewiring moves (reverse, splice, split, merge).
> Key insight: there is no clever algorithm, only pointer bookkeeping; save `next` before you overwrite it, and a dummy node removes every "the head changed" special case.

> [!DEF] Dummy node
> A placeholder list node created before the real head (often on the stack), so every real node, including the head, has a predecessor. Code that inserts or removes nodes then needs no special case for the head, and the answer is `dummy.next`.
> *Example:* removing the head of 1→2→3 becomes "dummy->next = dummy->next->next", the same as removing any other node.

> [!DEF] In-place list reversal
> Reversing a linked list (or a stretch of it) by flipping each node's `next` pointer to point at its predecessor, using a few pointer variables rather than copying values into extra memory. O(n) time, O(1) extra space.
> *Example:* 1→2→3 becomes 3→2→1 with the same three node objects.

Linked list problems rarely need clever algorithms. They test whether you can rewire pointers without losing nodes. A few reusable moves (dummy node, reverse, splice, split and merge) cover almost all of them in O(1) extra space.

## When to reach for it

> [!KEY] Signals for in-place linked list work
> - "Reverse" a list, a sublist `[left, right]`, or every group of k nodes.
> - "Reorder", "rotate", "swap pairs", "odd-even", "partition around x".
> - "Do it in place / O(1) extra memory" for a linked list.
> - Merging sorted lists, adding numbers stored as lists.

## Core idea

**Dummy node.** Put a fake node before head. Now the real head is "just another node with a predecessor", which removes special cases when the head changes.

**Reversal with three pointers.** Walk with `prev`, `cur`, `next`: save `next = cur->next`, point `cur->next = prev`, advance. O(n) time, O(1) space.

**Front insertion for sublists.** To reverse `[left, right]`, keep `prev` fixed before the sublist and repeatedly take the node after `cur` and move it to right after `prev`. After `right - left` moves the sublist is reversed.

**Split + reverse + merge.** Many "reorder" problems are: find the middle (fast/slow), reverse the second half, then interleave.

Before coding, draw 3–4 boxes and arrows. Write the rewiring order so you never overwrite a pointer you still need.

## Template

```cpp
// Reverse a whole list
ListNode* reverse(ListNode* head) {
    ListNode* prev = nullptr;
    while (head) {
        ListNode* nxt = head->next;   // save
        head->next = prev;            // flip
        prev = head;                  // advance prev
        head = nxt;                   // advance cur
    }
    return prev;                      // new head
}

// Merge two sorted lists with a dummy node
ListNode* merge(ListNode* a, ListNode* b) {
    ListNode dummy; ListNode* tail = &dummy;
    while (a && b) {
        if (a->val <= b->val) { tail->next = a; a = a->next; }
        else { tail->next = b; b = b->next; }
        tail = tail->next;
    }
    tail->next = a ? a : b;
    return dummy.next;
}
```

## Worked example

**Reverse Linked List II** ([LeetCode 92](https://leetcode.com/problems/reverse-linked-list-ii/)): reverse positions `left..right` (1-indexed) in one pass.

Brute force: copy values to an array, reverse the slice, write back. O(n) space and it dodges the real skill.

Insight: stand at `prev` (node before position left). `cur` is the first node of the sublist; it will end up as the sublist's tail. Repeatedly unlink the node after `cur` and insert it right after `prev`. Each move pushes one more node to the front of the sublist.

```cpp
ListNode* reverseBetween(ListNode* head, int left, int right) {
    ListNode dummy(0, head);
    ListNode* prev = &dummy;
    for (int i = 1; i < left; ++i) prev = prev->next;  // node before the sublist
    ListNode* cur = prev->next;                         // becomes sublist tail
    for (int i = 0; i < right - left; ++i) {
        ListNode* nxt = cur->next;   // node to move to the front
        cur->next = nxt->next;       // unlink it
        nxt->next = prev->next;      // point it at current sublist front
        prev->next = nxt;            // it is the new front
    }
    return dummy.next;
}
```

```text
list 1->2->3->4->5, left=2, right=4      prev=1, cur=2
move 1: nxt=3   1->3->2->4->5
move 2: nxt=4   1->4->3->2->5
done (right-left = 2 moves)   answer 1->4->3->2->5
```

```diagram
{"type":"array","title":"Reverse positions 2..4 of 1→2→3→4→5 by front insertion","rows":[{"label":"list","cells":["D",1,2,3,4,5]}],
 "steps":[
  {"rows":[{"label":"list","cells":["D",1,2,3,4,5],"dim":[0]}],"pointers":[{"at":1,"label":"prev"},{"at":2,"label":"cur"}],"note":"Dummy D sits before the head (index = 1-based position). Walk prev to position left−1 = 1. cur = 2 will end up as the sublist's tail."},
  {"rows":[{"label":"list","cells":["D",1,2,3,4,5],"dim":[0],"hl":[3]}],"pointers":[{"at":1,"label":"prev"},{"at":2,"label":"cur"},{"at":3,"label":"nxt"}],"note":"Move 1: nxt = cur->next = 3. Unlink it (2 → 4), point it at the sublist front (3 → 2), and hang it after prev (1 → 3)."},
  {"rows":[{"label":"list","cells":["D",1,3,2,4,5],"dim":[0],"ok":[2]}],"pointers":[{"at":1,"label":"prev"},{"at":3,"label":"cur"}],"note":"List is now 1→3→2→4→5. cur (node 2) did not move in memory; it just slid one place right in the order."},
  {"rows":[{"label":"list","cells":["D",1,3,2,4,5],"dim":[0],"hl":[4]}],"pointers":[{"at":1,"label":"prev"},{"at":3,"label":"cur"},{"at":4,"label":"nxt"}],"note":"Move 2: nxt = cur->next = 4. Same three assignments: 2 → 5, 4 → 3, 1 → 4."},
  {"rows":[{"label":"list","cells":["D",1,4,3,2,5],"dim":[0],"ok":[2,3,4]}],"pointers":[{"at":1,"label":"prev"},{"at":4,"label":"cur"}],"note":"After right − left = 2 moves the sublist is reversed: 1→4→3→2→5. Return dummy.next, one pass, O(1) space."}]}
```

**Harder cousin: Reverse Nodes in k-Group.** Find the k-th node from `groupPrev`; if missing, stop. Reverse the group with the three-pointer loop where the initial `prev` is the node after the group, so the reversed group's tail already points onward. Then reconnect and advance.

```cpp
ListNode* reverseKGroup(ListNode* head, int k) {
    ListNode dummy(0, head);
    ListNode* groupPrev = &dummy;
    while (true) {
        ListNode* kth = groupPrev;
        for (int i = 0; i < k && kth; ++i) kth = kth->next;
        if (!kth) break;                              // fewer than k nodes left
        ListNode* groupNext = kth->next;
        ListNode *prev = groupNext, *cur = groupPrev->next;
        while (cur != groupNext) {                    // reverse this group
            ListNode* nxt = cur->next; cur->next = prev; prev = cur; cur = nxt;
        }
        ListNode* oldFirst = groupPrev->next;         // now the group's tail
        groupPrev->next = kth;                        // kth is the new group head
        groupPrev = oldFirst;
    }
    return dummy.next;
}
```

## Variations & traps

- **Reorder List:** first middle, reverse second half, interleave.
- **Swap Nodes in Pairs:** k-group with k = 2, or rewire 3 pointers per pair.
- **Rotate List:** compute length, connect tail to head into a ring, break at `len - k % len`.
- **Odd Even Linked List:** two chains (odd and even) built in one pass, then join.
- **Add Two Numbers:** walk both with a carry; dummy node for the result; don't forget a final carry.
- **Copy List with Random Pointer:** hashmap old → new, or interleave copies (A → A' → B → B') to get O(1) extra space.

> [!PITFALL] Traps
> - **Lost nodes:** always save `next` before overwriting `cur->next`.
> - **Accidental cycles:** in Reorder List cut the first half (`mid->next = nullptr`) or the interleave loops forever.
> - **Recursion depth:** recursive reversal of 10^5 nodes can overflow the stack; prefer iterative.
> - **Rotate by k ≥ len:** reduce `k %= len` first, and handle the empty list before dividing.

> [!DEEP] Invariants that make pointer code provable
> Front insertion keeps the invariant "the nodes between prev and cur are the already-reversed prefix of the sublist, and cur is its tail pointing at the unprocessed rest". Each move transfers one node from the rest to the front, so after right − left moves the whole sublist is reversed. Stating such an invariant aloud is how you convince an interviewer without tracing every case.
>
> - **Sort List in O(1) extra space** (LC 148): bottom-up merge sort, merging runs of size 1, 2, 4, ... with the split-and-merge moves above. Top-down recursion uses O(log n) stack.
> - **Copy with Random Pointer, O(1) space:** interleave copies, set `copy->random = orig->random->next`, then unweave. The trick generalises: store a mapping inside the structure itself.
> - **Doubly linked lists** (LRU cache, lesson 31) use the same moves plus a `prev` pointer; sentinels at both ends remove all null checks.

### Practice

- [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) — Easy
- [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) — Easy
- [Reverse Linked List II](https://leetcode.com/problems/reverse-linked-list-ii/) — Medium
- [Swap Nodes in Pairs](https://leetcode.com/problems/swap-nodes-in-pairs/) — Medium
- [Rotate List](https://leetcode.com/problems/rotate-list/) — Medium
- [Odd Even Linked List](https://leetcode.com/problems/odd-even-linked-list/) — Medium
- [Reorder List](https://leetcode.com/problems/reorder-list/) — Medium
- [Copy List with Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/) — Medium
- [Reverse Nodes in k-Group](https://leetcode.com/problems/reverse-nodes-in-k-group/) — Hard

> [!REMEMBER]
> - Dummy node before head; return `dummy.next`.
> - Reverse = save next, flip, advance prev, advance cur.
> - Reorder-type problems = find middle + reverse half + merge.

### Check yourself
- Why use a dummy node? :: It gives the head a predecessor, so operations that change the head need no special case.
- What are the four steps of iterative reversal inside the loop? :: Save next, point cur->next to prev, move prev to cur, move cur to saved next.
- How does front insertion reverse a sublist [left, right]? :: Fix prev before the sublist; right−left times move the node after cur to directly after prev.
- What three moves solve Reorder List? :: Find the first middle, reverse the second half, interleave the two halves.
- In k-group reversal, why initialise prev to the node after the group? :: The reversed group's new tail then already points to the rest of the list.

### Flashcards
- Signal: reverse part of a linked list in place → which pattern? :: Dummy node + front-insertion (or three-pointer reversal) on the sublist.
- Signal: reorder L0→Ln→L1→Ln−1 in place → which pattern? :: Fast/slow middle + reverse second half + merge.
- Signal: head of a list might be removed or replaced → which pattern? :: Dummy (sentinel) node before head.
- Signal: reverse every k nodes, leave the remainder → which pattern? :: Check k nodes exist, reverse group with prev = groupNext, reconnect.
- Signal: deep copy list with random pointers in O(1) extra space → which pattern? :: Interleave copies A→A'→B→B', set randoms, then split.

# 15. Cyclic sort and index as hash
<!-- mins: 10 | tags: dsa, patterns, arrays, cyclic-sort -->

> [!TLDR]
> Signal: values guaranteed in 1..n (or 0..n), "find missing / duplicate", O(1) extra space, input may be modified. Pattern: cyclic sort or sign marking (index as hash).
> Key insight: value v has a natural home at index v−1, so the array itself can serve as the hash set; each swap sends one value home for good, so the nested loop is still O(n).

> [!DEF] Cyclic sort
> An in-place sorting method for arrays whose values lie in a known range like 1..n: repeatedly swap each value v into its home index v−1 until every in-range value is home. Each swap places one value for good, so it runs in O(n) time with O(1) extra space.
> *Example:* [3, 1, 2] → swap 3 home → [2, 1, 3] → swap 2 home → [1, 2, 3].

> [!DEF] Index as hash (sign marking)
> Using the array's own positions as a presence table: to record that value v was seen, flip the sign of the element at index v−1 (negative = seen). It replaces a hash set when values lie in 1..n and the input may be modified.
> *Example:* for [2, 3, 2]: seeing 2 negates index 1 → [2, −3, 2]; seeing 3 negates index 2 → [2, −3, −2]; seeing 2 again finds index 1 already negative, so 2 is a duplicate.

When the values are a permutation-like range (1..n or 0..n), each value has a natural "home" index. Putting values home, or marking homes, replaces a hash set with the array itself: O(n) time, O(1) extra space.

## When to reach for it

> [!KEY] Signals for cyclic sort / index as hash
> - Values are guaranteed in **1..n** (or 0..n) for an array of size n.
> - "Find the **missing** number(s)", "find the **duplicate(s)**", "find both the duplicate and missing", "first missing positive".
> - O(1) extra space is required and modifying the input is allowed.

## Core idea

**Cyclic sort.** Value v belongs at index `v - 1`. Walk i; while `a[i]` is in range and not already at home (`a[a[i]-1] != a[i]`), swap it home. Each swap places one value permanently, so there are at most n swaps: O(n) total, even though there is a nested loop.

After that pass, every index i with `a[i] != i + 1` reveals a problem: `i + 1` is missing and `a[i]` is a duplicate (or out-of-range junk).

**Sign marking.** If values must stay intact (or you only need to flag presence), mark presence of value v by making `a[v-1]` negative. Use `abs()` when reading. A value whose home is already negative is a duplicate; homes still positive are missing values.

Brute force for both is a hash set (O(n) space) or sorting (O(n log n)). Index-as-hash gets O(n) and O(1).

## Template

```cpp
// Cyclic sort for values in 1..n (ignore values out of range)
void cyclicSort(vector<int>& a) {
    int n = a.size();
    int i = 0;
    while (i < n) {
        int v = a[i];
        if (v >= 1 && v <= n && a[v - 1] != v) swap(a[i], a[v - 1]); // send v home
        else ++i;                                   // home, out of range, or duplicate
    }
}
// After: for each i, a[i] != i+1 means value i+1 is missing.

// Sign marking: duplicates in 1..n, each value appears once or twice
vector<int> duplicates(vector<int>& a) {
    vector<int> dup;
    for (int x : a) {
        int home = abs(x) - 1;
        if (a[home] < 0) dup.push_back(abs(x));    // already marked: seen before
        else a[home] = -a[home];                   // mark value abs(x) as seen
    }
    return dup;
}
```

## Worked example

**First Missing Positive** ([LeetCode 41](https://leetcode.com/problems/first-missing-positive/)): unsorted integers (negatives, zeros, huge values), return the smallest missing positive, O(n) time and O(1) extra space.

Brute force: hash set then check 1, 2, 3 ...: O(n) space. Sorting: O(n log n).

Insight: the answer is in `[1, n+1]`, because n slots can hold at most 1..n. So only values in 1..n matter; everything else is junk. Cyclic sort puts each relevant value at index `v-1`; the first index where `a[i] != i+1` gives the answer, else `n+1`.

```cpp
int firstMissingPositive(vector<int>& a) {
    int n = a.size();
    for (int i = 0; i < n; ) {
        int v = a[i];
        if (v >= 1 && v <= n && a[v - 1] != v) swap(a[i], a[v - 1]);
        else ++i;
    }
    for (int i = 0; i < n; ++i)
        if (a[i] != i + 1) return i + 1;
    return n + 1;
}
```

```text
a = [3,4,-1,1], n = 4
i=0: v=3 -> swap with a[2]   [-1,4,3,1]
i=0: v=-1 out of range -> i=1
i=1: v=4 -> swap with a[3]   [-1,1,3,4]
i=1: v=1 -> swap with a[0]   [1,-1,3,4]
i=1: v=-1 -> i=2
i=2: v=3 home -> i=3;  i=3: v=4 home -> i=4
scan: a[0]=1 ok, a[1]=-1 != 2  -> answer 2
```

```diagram
{"type":"array","title":"First Missing Positive: cyclic sort on [3,4,-1,1]","rows":[{"label":"a","cells":[3,4,-1,1]}],
 "steps":[
  {"rows":[{"label":"a","cells":[3,4,-1,1],"hl":[0,2]}],"pointers":[{"at":0,"label":"i"},{"at":2,"label":"home of 3"}],"note":"i=0, v=3 is in 1..4 and its home a[2] does not hold 3: swap it home."},
  {"rows":[{"label":"a","cells":[-1,4,3,1],"ok":[2],"bad":[0]}],"pointers":[{"at":0,"label":"i"}],"note":"Now a[0] = −1 is out of range (junk). It can never be the answer, so leave it and advance: i = 1."},
  {"rows":[{"label":"a","cells":[-1,4,3,1],"ok":[2],"hl":[1,3]}],"pointers":[{"at":1,"label":"i"},{"at":3,"label":"home of 4"}],"note":"i=1, v=4: home a[3] holds 1, not 4. Swap. i does NOT advance: the value swapped in still needs placing."},
  {"rows":[{"label":"a","cells":[-1,1,3,4],"ok":[2,3],"hl":[0,1]}],"pointers":[{"at":1,"label":"i"},{"at":0,"label":"home of 1"}],"note":"i=1, v=1: home a[0] holds −1. Swap 1 home."},
  {"rows":[{"label":"a","cells":[1,-1,3,4],"ok":[0,2,3],"bad":[1]}],"pointers":[{"at":3,"label":"i"}],"note":"a[1] = −1 is junk, 3 and 4 are already home: i walks to the end. 3 swaps total, each placed a value for good."},
  {"rows":[{"label":"a","cells":[1,-1,3,4],"ok":[0,2,3],"bad":[1],"marks":{"1":"≠ 2"}}],"pointers":[{"at":1,"label":"first gap"}],"note":"Scan: a[0] = 1 ok, a[1] ≠ 2. The answer is 2, in O(n) time and O(1) extra space."}]}
```

The check `a[v - 1] != v` (not `i != v - 1`) is what prevents an infinite loop on duplicates: if the home already holds v, swapping would change nothing.

## Variations & traps

- **Missing Number (0..n):** XOR of all indices and values, or Gauss sum `n(n+1)/2 - sum` (watch overflow). Cyclic sort also works.
- **Find All Numbers Disappeared:** sign marking, then indices still positive are missing.
- **Set Mismatch:** one duplicate and one missing; cyclic sort, then the bad index gives both.
- **Find the Duplicate Number (read-only):** you may *not* modify the array, so use Floyd's cycle detection instead.

> [!PITFALL] Traps
> - **Infinite loop on duplicates:** test `a[v - 1] != v`, not `i != v - 1`; if the home already holds v, swapping changes nothing.
> - **Sign marking with zeros:** `-0 == 0`, so marking fails if 0 can appear; shift values or use cyclic sort.
> - **Reading a marked value:** always use `abs(x)` when computing a home, since earlier steps may have negated it.
> - **Mutating input:** mention it to the interviewer; restore signs afterwards if needed.
> - **Gauss sum overflow:** `n(n+1)/2` overflows `int` for n near 10^5; use `long long` or XOR.

> [!DEEP] Permutation cycles, the structure underneath
> A permutation of 0..n−1 decomposes into disjoint cycles (follow i → a[i] until you return). Cyclic sort walks each cycle once, fixing one element per swap, so a cycle of length L takes L − 1 swaps. Hence the **minimum swaps to sort a permutation = n − (number of cycles)**, a FAANG favourite (also "Couples Holding Hands", LC 765).
>
> - **XOR missing number:** XOR of 0..n and all values cancels every present number, leaving the missing one; no overflow, O(1) space.
> - **Missing AND duplicate with no modification:** sum and sum of squares give two equations in (dup, missing), or XOR-partition by a set bit.
> - **Why answer ∈ [1, n+1]** in First Missing Positive is the pigeonhole principle; recognising "the answer is bounded by n" is what unlocks index-as-hash in disguised problems.

### Practice

- [Missing Number](https://leetcode.com/problems/missing-number/) — Easy
- [Find All Numbers Disappeared in an Array](https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/) — Easy
- [Set Mismatch](https://leetcode.com/problems/set-mismatch/) — Easy
- [Find All Duplicates in an Array](https://leetcode.com/problems/find-all-duplicates-in-an-array/) — Medium
- [Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/) — Medium
- [First Missing Positive](https://leetcode.com/problems/first-missing-positive/) — Hard

> [!REMEMBER]
> - Values in 1..n → value v lives at index v−1; the array is its own hash set.
> - Swap only while `a[v−1] != v`; at most n swaps in total.
> - Read-only input → Floyd instead; sign marking needs no zeros.

### Check yourself
- Why is cyclic sort O(n) despite the inner swapping? :: Every swap puts one value at its final home, so there are at most n swaps in total.
- Why is the first missing positive always in [1, n+1]? :: n slots can contain at most the values 1..n; if all are present the answer is n+1.
- What condition prevents infinite swapping on duplicates? :: Swap only if `a[v-1] != v`; if the home already holds v, move on.
- When must you avoid both cyclic sort and sign marking? :: When the array is read-only (e.g. Find the Duplicate Number); use Floyd's cycle detection.

### Flashcards
- Signal: values in 1..n, find missing/duplicates in O(1) space → which pattern? :: Cyclic sort (send each value to index v−1) or sign marking.
- Signal: smallest missing positive in O(n) time, O(1) space → which pattern? :: Cyclic sort over values 1..n, then first index with a[i] != i+1.
- Signal: missing number in 0..n → which pattern? :: XOR of indices and values (or sum formula).
- Signal: mark "seen" for values 1..n without extra memory → which pattern? :: Negate a[v−1] (index as hash).
- After cyclic sort, what does a[i] != i+1 tell you? :: i+1 is missing, and a[i] is a duplicate or out-of-range value.

# 16. Tree DFS: top-down vs bottom-up
<!-- mins: 15 | tags: dsa, patterns, trees, dfs, recursion -->

> [!TLDR]
> Signal: any binary-tree question about paths, depths, sums, balance, ancestors. Pattern: recursive DFS, choosing which way information flows.
> Key insight: if a node needs its ancestors, pass state DOWN as parameters; if it needs its subtrees, return summaries UP. For paths that bend at a node, record the bent path globally but return only one branch.

> [!DEF] Depth-first search (DFS)
> A way of visiting every node of a tree or graph that follows one branch as deep as it can before backing up to try the next branch. It is usually written as recursion (or with an explicit stack), and needs memory proportional to the depth.

> [!DEF] Top-down DFS
> A tree DFS in which each call receives information from its ancestors as parameters (sum so far, max so far, allowed range) and passes an updated version to its children; answers are usually checked at the leaves.
> *Example:* root-to-leaf path sum: call dfs(child, sumSoFar + node->val).

> [!DEF] Bottom-up DFS
> A tree DFS in which each call first solves its children, then combines their returned summaries (height, best path, "found p") into its own summary for its parent. The children are processed before the node itself (postorder).
> *Example:* height(node) = 1 + max(height(left), height(right)), with height(null) = 0.

> [!DEF] Lowest common ancestor (LCA)
> For two nodes p and q in a rooted tree, the deepest node that has both p and q in its subtree (a node counts as being in its own subtree).
> *Example:* in a tree with root 1, children 2 and 3, and 4 under 2, LCA(4, 3) = 1 and LCA(4, 2) = 2.

Most binary tree problems are a recursive DFS. The only real design decision is the direction information flows: **down** from root to leaves as parameters, or **up** from leaves to root as return values. Choosing correctly makes the code five lines; choosing wrong makes it a mess.

## When to reach for it

> [!KEY] Signals for tree DFS, and which direction
> - Any binary tree question about depth, paths, sums, balance, diameter, ancestors, subtrees.
> - **Top-down** when a node's answer depends on its **ancestors**: root-to-leaf path sum, max value on the path so far (good nodes), depth so far, valid range for a BST.
> - **Bottom-up** when a node's answer depends on its **subtrees**: height, diameter, balanced, max path sum, subtree sums, LCA.
> - "Path" questions where the path may bend at a node (diameter, max path sum): bottom-up with a global best.

## Core idea

**Top-down (preorder state).** Pass what you know so far as arguments: `dfs(node, sumSoFar)`. Leaves check the condition. Like carrying a backpack down the tree.

**Bottom-up (postorder summary).** Each call returns a compact summary of its subtree (height, max downward path, "contains p or q"). The parent combines the two children's summaries in O(1). Like each subtree reporting to its manager.

Both are O(n): every node is visited once, doing O(1) work. The recursion depth is the tree height (O(log n) balanced, O(n) skewed).

**The bending-path trick.** A path that bends at a node uses *both* children, but it cannot be extended to the parent. So: **record** the bent path (left + node + right) in a global answer, but **return** only the best single-branch path (node + max(left, right)). Confusing these two is the classic bug.

## Template

```cpp
// Top-down: carry state from root to leaves
void dfs(TreeNode* node, int state, int& answer) {
    if (!node) return;
    int next = update(state, node->val);              // include this node
    if (!node->left && !node->right) answer = combine(answer, next); // leaf
    dfs(node->left, next, answer);
    dfs(node->right, next, answer);
}

// Bottom-up: return a subtree summary; update a global with the bent path
int best = 0;
int down(TreeNode* node) {                 // e.g. height / best downward path
    if (!node) return 0;                   // base summary for an empty tree
    int L = down(node->left), R = down(node->right);
    best = max(best, L + R);               // answer that bends here (diameter in edges)
    return 1 + max(L, R);                  // what the parent can extend
}
```

## Worked example

**Binary Tree Maximum Path Sum** ([LeetCode 124](https://leetcode.com/problems/binary-tree-maximum-path-sum/)): a path is any node-to-node sequence along edges; values can be negative.

Brute force: for every pair of nodes, sum the path between them: O(n^2) pairs × O(n) path.

Insight: every path has a unique highest node where it bends. At that node, the best path is `node + bestDown(left) + bestDown(right)`, where `bestDown(child)` is the best downward path starting at that child, clamped at 0 (a negative branch is better skipped). Compute `bestDown` bottom-up; update the global at each node.

```cpp
class Solution {
    int best = INT_MIN;
    int gain(TreeNode* n) {                  // best downward path starting at n
        if (!n) return 0;
        int L = max(0, gain(n->left));       // drop negative branches
        int R = max(0, gain(n->right));
        best = max(best, n->val + L + R);    // path bending at n (record, don't return)
        return n->val + max(L, R);           // parent may extend only one side
    }
public:
    int maxPathSum(TreeNode* root) { gain(root); return best; }
};
```

```text
tree:      -10
          /    \
         9      20
               /  \
              15   7
gain(9)  = 9                  best = 9
gain(15) = 15                 best = 15
gain(7)  = 7                  best = 15
gain(20): L=15 R=7 -> bend 42 best = 42, return 35
gain(-10): L=9 R=35 -> bend 34, best stays 42, return 25
answer 42  (15 -> 20 -> 7)
```

```diagram
{"type":"tree","title":"Max path sum: postorder gains (record bend, return one branch)","root":{"id":"r","label":"-10","children":[{"id":"a","label":"9"},{"id":"b","label":"20","children":[{"id":"c","label":"15"},{"id":"d","label":"7"}]}]},
 "steps":[
  {"hl":["a"],"labels":{"a":"9 → 9"},"note":"Postorder: children before parents. Leaf 9: no children, gain = 9. Bend at 9 = 9, so best = 9."},
  {"hl":["c","d"],"labels":{"a":"9 → 9","c":"15 → 15","d":"7 → 7"},"note":"Leaves 15 and 7 return gains 15 and 7. best = 15."},
  {"hl":["b","c","d"],"ok":["b","c","d"],"labels":{"a":"9 → 9","c":"15 → 15","d":"7 → 7","b":"20 → 35"},"note":"At 20: L = 15, R = 7. RECORD the bend 15 + 20 + 7 = 42 (best = 42). RETURN only 20 + max(15, 7) = 35, since a parent can extend one side."},
  {"hl":["r","a","b"],"labels":{"a":"9 → 9","c":"15 → 15","d":"7 → 7","b":"20 → 35","r":"-10 → 25"},"note":"At −10: L = 9, R = 35. Bend = 9 − 10 + 35 = 34 < 42, best unchanged. Returns −10 + 35 = 25."},
  {"ok":["b","c","d"],"dim":["r","a"],"labels":{"a":"9","c":"15","d":"7","b":"20","r":"-10"},"note":"Answer 42: the path 15 → 20 → 7 bends at 20 and never touches the root. O(n): each node did O(1) work."}]}
```

## Variations & traps

- **Diameter:** same shape with heights; diameter counts **edges** (`L + R`, where empty height is 0).
- **Balanced Binary Tree:** return height, or −1 as a sentinel for "unbalanced", to stay O(n) instead of O(n^2).
- **Lowest Common Ancestor (binary tree):** return the node if it is p or q; if both children return non-null, the current node is the LCA.

```cpp
TreeNode* lca(TreeNode* r, TreeNode* p, TreeNode* q) {
    if (!r || r == p || r == q) return r;
    TreeNode* L = lca(r->left, p, q);
    TreeNode* R = lca(r->right, p, q);
    if (L && R) return r;          // p and q are in different subtrees
    return L ? L : R;              // both on one side (or not found)
}
```

- **Path Sum II:** top-down with a path vector; push before recursing, pop after (backtracking).
- **Path Sum III (any downward path):** top-down prefix sums along the current root path in a hashmap; decrement on the way back up.
- **Count Good Nodes:** top-down with `maxSoFar`.

> [!PITFALL] Traps
> - **Leaf check:** "root-to-leaf" means both children null. A node with one child is not a leaf (Minimum Depth trap: `min(L, R)` picks the missing side's 0).
> - **Global vs return:** if the answer can bend at a node, it goes into a global (or a reference), not the return value.
> - **Initialising best to 0:** with all-negative values the answer is the largest single node; start from `INT_MIN`.
> - **Stack overflow:** a skewed tree of 10^5 nodes means 10^5 recursion frames; use an explicit stack if depth can be that large.

> [!DEEP] Rerooting and other FAANG-level tree DFS
> **Why every path is counted once:** each path has a unique highest node (the one closest to the root); the bend computed there is the best path with that top, and every node is a possible top. So max over nodes of the bend is the global optimum.
>
> - **Rerooting DP** (Sum of Distances in Tree, LC 834): one bottom-up pass computes subtree sizes and the answer for the root; a second top-down pass moves the root to each child with `ans[child] = ans[parent] − size[child] + (n − size[child])`. O(n) for all roots instead of O(n^2).
> - **Serialize / Deserialize** and **Construct from preorder + inorder**: preorder gives the root, a hashmap of inorder positions splits left/right in O(1), total O(n).
> - **Morris traversal** visits in order with O(1) extra space by temporarily threading right pointers to inorder successors.
> - **Tree DP with states** (House Robber III, Binary Tree Cameras) returns a small tuple per node: one value per state.

### Practice

- [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) — Easy
- [Path Sum](https://leetcode.com/problems/path-sum/) — Easy
- [Balanced Binary Tree](https://leetcode.com/problems/balanced-binary-tree/) — Easy
- [Diameter of Binary Tree](https://leetcode.com/problems/diameter-of-binary-tree/) — Easy
- [Count Good Nodes in Binary Tree](https://leetcode.com/problems/count-good-nodes-in-binary-tree/) — Medium
- [Path Sum II](https://leetcode.com/problems/path-sum-ii/) — Medium
- [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/) — Medium
- [Path Sum III](https://leetcode.com/problems/path-sum-iii/) — Medium
- [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) — Medium
- [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/) — Hard

> [!REMEMBER]
> - Ancestors matter → top-down parameters; subtrees matter → bottom-up return values.
> - Bending paths: record left + node + right globally, return node + max(left, right).
> - Every tree DFS is O(n) time, O(h) stack.

### Check yourself
- When do you use top-down vs bottom-up DFS? :: Top-down when a node needs information from its ancestors; bottom-up when it needs summaries of its subtrees.
- In Max Path Sum, what is recorded vs returned at each node? :: Record node + left + right (path bending here); return node + max(left, right) (extendable to parent).
- How does the LCA recursion decide the answer? :: If both subtrees return non-null, the current node is the LCA; otherwise pass up whichever is non-null.
- How do you check balance in O(n)? :: Return height bottom-up, with −1 meaning "unbalanced" to short-circuit.
- Time and space of a tree DFS? :: O(n) time; O(h) recursion stack, where h is the tree height.

### Flashcards
- Signal: tree answer depends on values along the root path → which pattern? :: Top-down DFS passing state as parameters.
- Signal: tree answer depends on subtree heights/sums → which pattern? :: Bottom-up (postorder) DFS returning summaries.
- Signal: longest/max path between any two tree nodes → which pattern? :: Bottom-up DFS, record the bent path globally, return one branch.
- Signal: lowest common ancestor in a binary tree → which pattern? :: Bottom-up DFS: node is LCA when both sides report a target.
- Signal: count downward paths summing to k → which pattern? :: Top-down DFS with prefix sum hashmap, undo on return.

# 17. Tree BFS: level-order patterns
<!-- mins: 10 | tags: dsa, patterns, trees, bfs -->

> [!TLDR]
> Signal: "per level", "level order", "right side view", "minimum depth", "nearest", "width". Pattern: BFS with a queue, one level at a time.
> Key insight: snapshot `sz = q.size()` at the start of each level; exactly those sz nodes are the level, and after popping them the queue holds exactly the next level.

> [!DEF] Breadth-first search (BFS)
> A way of visiting every node of a tree or graph in order of distance from the start: first the start, then everything one step away, then two steps away, and so on. It uses a first-in, first-out queue of nodes waiting to be visited.

> [!DEF] Level-order traversal
> Visiting a tree's nodes one depth at a time, left to right within each depth: the root, then its children, then its grandchildren. It is BFS applied to a tree.
> *Example:* a root 1 with children 2 and 3, and 5 under 2, gives the levels [1], [2, 3], [5].

DFS goes deep first; BFS processes the tree **level by level**. Whenever the question mentions levels, depth-wise views, or "closest to the root", BFS gives the answer naturally, with each level available as a group.

## When to reach for it

> [!KEY] Signals for tree BFS
> - "Level order", "each level", "average/max/sum per level", "zigzag".
> - "**Right side view**", "left view", "bottom view" (first/last per level).
> - "**Minimum depth**", "nearest leaf": BFS stops at the first leaf, DFS must explore everything.
> - "Width of a level", "connect next pointers on the same level".
> - "All nodes at distance k" (convert to a graph and BFS).

## Core idea

Use a queue. The trick that makes level-based problems easy: at the start of each level, **snapshot the queue size**. Exactly that many nodes belong to the current level; process them, enqueue their children, and the queue then holds exactly the next level.

Correctness: BFS visits nodes in non-decreasing depth, because all depth-d nodes are enqueued before any depth-(d+1) node.

Cost: O(n) time, O(w) space where w is the maximum width (up to n/2 for a complete tree's last level). DFS uses O(h) instead; pick by what the question needs.

## Template

```cpp
vector<vector<int>> levelOrder(TreeNode* root) {
    vector<vector<int>> levels;
    if (!root) return levels;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        int sz = q.size();                      // nodes in the current level
        vector<int> level;
        for (int i = 0; i < sz; ++i) {
            TreeNode* node = q.front(); q.pop();
            level.push_back(node->val);         // per-level processing here
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
        levels.push_back(level);
    }
    return levels;
}
```

## Worked example

**Binary Tree Right Side View** ([LeetCode 199](https://leetcode.com/problems/binary-tree-right-side-view/)): values visible when looking from the right, top to bottom.

Brute force thinking: "follow right children" fails when a left subtree is deeper than the right one.

Insight: what you see from the right is the **last node of every level**. Level-order with a size snapshot gives levels directly; record the node when `i == sz - 1`.

```cpp
vector<int> rightSideView(TreeNode* root) {
    vector<int> res;
    if (!root) return res;
    queue<TreeNode*> q; q.push(root);
    while (!q.empty()) {
        int sz = q.size();
        for (int i = 0; i < sz; ++i) {
            TreeNode* node = q.front(); q.pop();
            if (i == sz - 1) res.push_back(node->val);   // rightmost in this level
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
    }
    return res;
}
```

```text
tree:     1
         / \
        2   3
         \
          5
level 0: [1]      last 1
level 1: [2, 3]   last 3
level 2: [5]      last 5     (deeper left subtree is visible)
answer [1, 3, 5]
```

```diagram
{"type":"tree","title":"Right side view: BFS level by level","root":{"id":"1","label":"1","children":[{"id":"2","label":"2","children":[null,{"id":"5","label":"5"}]},{"id":"3","label":"3"}]},
 "steps":[
  {"hl":["1"],"ok":["1"],"note":"Level 0: queue [1], sz = 1. The only node is also the last: record 1. Enqueue its children 2, 3."},
  {"hl":["2"],"ok":["1"],"note":"Level 1: queue [2, 3], sz = 2. Pop 2 (i = 0, not last). Enqueue its right child 5; it waits behind 3."},
  {"hl":["3"],"ok":["1","3"],"note":"Pop 3 (i = 1 = sz − 1): last of the level, record 3. The queue now holds exactly level 2: [5]."},
  {"hl":["5"],"ok":["1","3","5"],"note":"Level 2: queue [5], sz = 1: record 5. It sits under the LEFT subtree, which 'follow right children' would miss."},
  {"ok":["1","3","5"],"dim":["2"],"note":"Queue empty: answer [1, 3, 5]. O(n) time, O(width) queue space."}]}
```

DFS alternative: visit right child first and record the first node seen at each new depth (`if (depth == res.size())`).

## Variations & traps

- **Zigzag:** build each level normally, then reverse every other level (or fill a vector from the back by index).
- **Minimum Depth:** return the depth of the first leaf dequeued; BFS can stop early.
- **Maximum Width:** store a position index per node (`2i+1`, `2i+2`). Indices explode on deep skewed trees: subtract the level's first index each level and use `unsigned long long`.

```cpp
int widthOfBinaryTree(TreeNode* root) {
    queue<pair<TreeNode*, unsigned long long>> q;
    q.push({root, 0});
    unsigned long long best = 0;
    while (!q.empty()) {
        int sz = q.size();
        unsigned long long first = q.front().second, last = 0;
        for (int i = 0; i < sz; ++i) {
            auto [node, idx] = q.front(); q.pop();
            idx -= first;                                // normalise per level
            last = idx;
            if (node->left)  q.push({node->left,  2 * idx + 1});
            if (node->right) q.push({node->right, 2 * idx + 2});
        }
        best = max(best, last + 1);
    }
    return (int)best;
}
```

- **Populating Next Right Pointers:** link nodes within each level; O(1) space version walks the already-linked level above.
- **All Nodes Distance K:** record parent pointers (DFS), then BFS from the target over left/right/parent with a visited set.

> [!PITFALL] Traps
> - **Size snapshot bug:** using `q.size()` directly in the `for` condition re-reads a growing size and mixes levels.
> - **Empty tree:** pushing a null root then dereferencing it; return early.
> - **Width overflow:** heap-style indices double per level; normalise per level and use `unsigned long long`.
> - **Minimum depth via DFS with `min(L, R)`:** a missing child returns 0 and wins; BFS to the first leaf avoids the trap.

> [!DEEP] BFS vs DFS on trees, and the FAANG variants
> Memory is the real trade-off: BFS holds a whole level (up to ~n/2 nodes in a complete tree), DFS holds a root-to-node path (O(h)). For a balanced tree DFS is far lighter; for a long skewed chain BFS holds one node while DFS recursion goes n deep.
>
> - **Vertical Order Traversal** (LC 987): BFS or DFS carrying (column, row), then sort by column, row, value. A common FAANG question because tie-breaking is subtle.
> - **Next Right Pointers, O(1) space:** use the already-linked level as a linked list to wire the level below; no queue.
> - **Serialize/Deserialize** by levels with null markers mirrors LeetCode's own tree format.
> - **Bottom-up level order / zigzag** are output-order variations; build levels normally and reverse, rather than complicating the queue.

### Practice

- [Average of Levels in Binary Tree](https://leetcode.com/problems/average-of-levels-in-binary-tree/) — Easy
- [Minimum Depth of Binary Tree](https://leetcode.com/problems/minimum-depth-of-binary-tree/) — Easy
- [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) — Medium
- [Binary Tree Right Side View](https://leetcode.com/problems/binary-tree-right-side-view/) — Medium
- [Binary Tree Zigzag Level Order Traversal](https://leetcode.com/problems/binary-tree-zigzag-level-order-traversal/) — Medium
- [Maximum Level Sum of a Binary Tree](https://leetcode.com/problems/maximum-level-sum-of-a-binary-tree/) — Medium
- [Populating Next Right Pointers in Each Node](https://leetcode.com/problems/populating-next-right-pointers-in-each-node/) — Medium
- [Maximum Width of Binary Tree](https://leetcode.com/problems/maximum-width-of-binary-tree/) — Medium
- [All Nodes Distance K in Binary Tree](https://leetcode.com/problems/all-nodes-distance-k-in-binary-tree/) — Medium

> [!REMEMBER]
> - Levels = BFS with `sz = q.size()` snapshot, pop exactly sz.
> - Right view = last per level; minimum depth = first leaf dequeued.
> - BFS costs O(width) memory, DFS O(height); pick by the question.

### Check yourself
- How do you separate levels in a BFS queue? :: Snapshot `sz = q.size()` at the start of each level and pop exactly sz nodes.
- Why is right side view the last node per level and not "follow right children"? :: A deeper left subtree is visible where the right subtree is shorter.
- Why prefer BFS for minimum depth? :: It reaches the shallowest leaf first and can stop immediately.
- How do you avoid overflow in maximum width indices? :: Subtract the first index of the level from each index, and use unsigned 64-bit.

### Flashcards
- Signal: anything "per level" in a tree → which pattern? :: BFS with a queue-size snapshot per level.
- Signal: right/left side view of a tree → which pattern? :: Level-order BFS, take last/first node per level.
- Signal: minimum depth / nearest leaf → which pattern? :: BFS, stop at the first leaf.
- Signal: all nodes at distance k from a target node → which pattern? :: Add parent pointers, then BFS from the target.
- Signal: width of a level including gaps → which pattern? :: BFS with heap-style indices 2i+1, 2i+2, normalised per level.

# 18. BST patterns
<!-- mins: 11 | tags: dsa, patterns, trees, bst -->

> [!TLDR]
> Signal: the input is a BST, or the question is about sorted order of tree values (k-th smallest, min difference, validate, iterator). Pattern: inorder traversal or a single root-to-leaf walk.
> Key insight: inorder of a BST is sorted, and the BST invariant is an interval inherited from ALL ancestors, not a parent-child comparison.

> [!DEF] Binary search tree (BST)
> A binary tree in which, for every node, all values in its left subtree are smaller than the node's value and all values in its right subtree are larger. Search, insert and delete follow a single root-to-leaf path, costing O(height).
> *Example:* root 5 with left child 3 and right child 8 is a BST; putting 6 as a child of 3 would break it, because 6 > 5.

> [!DEF] Inorder traversal
> A depth-first visiting order for a binary tree: left subtree, then the node, then right subtree. On a BST it lists the values in sorted order.
> *Example:* the BST with root 5, left 3, right 8 is visited as 3, 5, 8.

A binary search tree adds one invariant: everything in the left subtree is smaller than the node, everything in the right is larger. Exploit it and many tree problems become O(h) walks or a sorted inorder traversal.

## When to reach for it

> [!KEY] Signals for BST patterns
> - The input is explicitly a **BST**: search, insert, delete, LCA, closest value, k-th smallest.
> - "Validate" a BST (the invariant itself).
> - Anything about **sorted order** of tree values: k-th smallest, min difference, two-sum in BST, recover swapped nodes, iterator.
> - Building a balanced tree from sorted data.

## Core idea

**Inorder traversal of a BST visits values in sorted order.** That converts tree problems into sorted-array problems: k-th smallest is the k-th visited, minimum difference is between consecutive visited values, two swapped nodes show up as inversions.

**The invariant is global, not local.** Every node in the right subtree of x must be greater than x, not just x's right child. So validation passes down an allowed range `(lo, hi)` top-down.

**Search/insert/LCA walk one path.** Compare with the node and go left or right: O(h), which is O(log n) when balanced, O(n) when skewed.

## Template

```cpp
// Iterative inorder: visit nodes in sorted order, stop early when done
void inorder(TreeNode* root) {
    stack<TreeNode*> st;
    TreeNode* cur = root;
    while (cur || !st.empty()) {
        while (cur) { st.push(cur); cur = cur->left; }   // go as left as possible
        cur = st.top(); st.pop();
        visit(cur);                                       // sorted order here
        cur = cur->right;
    }
}

// LCA in a BST: walk down until p and q split
TreeNode* lcaBST(TreeNode* root, TreeNode* p, TreeNode* q) {
    while (root) {
        if (p->val < root->val && q->val < root->val) root = root->left;
        else if (p->val > root->val && q->val > root->val) root = root->right;
        else return root;                                 // split point (or equal)
    }
    return nullptr;
}
```

## Worked example

**Validate Binary Search Tree** ([LeetCode 98](https://leetcode.com/problems/validate-binary-search-tree/)).

Tempting brute force: check `left->val < node->val < right->val` at every node. Wrong: it checks only parent-child pairs.

```text
        5
       / \
      4   6
         / \
        3   7
local checks pass everywhere (3 < 6 < 7), but 3 is in 5's right subtree.
```

Insight: each node must lie in an open interval inherited from all ancestors. Going left tightens the upper bound to the parent's value; going right tightens the lower bound. Top-down DFS with bounds, O(n).

```cpp
bool valid(TreeNode* n, long long lo, long long hi) {    // n->val must be in (lo, hi)
    if (!n) return true;
    if (n->val <= lo || n->val >= hi) return false;
    return valid(n->left, lo, n->val) && valid(n->right, n->val, hi);
}
bool isValidBST(TreeNode* root) { return valid(root, LLONG_MIN, LLONG_MAX); }
```

```text
valid(5, -inf, +inf)       ok
  valid(4, -inf, 5)        ok
  valid(6, 5, +inf)        ok
    valid(3, 5, 6)         3 <= 5 -> false
answer false
```

```diagram
{"type":"tree","title":"Validate BST: each node inherits an open interval","root":{"id":"5","label":"5","children":[{"id":"4","label":"4"},{"id":"6","label":"6","children":[{"id":"3","label":"3"},{"id":"7","label":"7"}]}]},
 "steps":[
  {"hl":["5"],"ok":["5"],"labels":{"5":"5 in (-∞, ∞)"},"note":"The root may hold any value: interval (−∞, +∞). 5 is inside."},
  {"hl":["4"],"ok":["5","4"],"labels":{"5":"5 in (-∞, ∞)","4":"4 in (-∞, 5)"},"note":"Going left tightens the UPPER bound to the parent: 4 must be in (−∞, 5). It is."},
  {"hl":["6"],"ok":["5","4","6"],"labels":{"5":"5 in (-∞, ∞)","4":"4 in (-∞, 5)","6":"6 in (5, ∞)"},"note":"Going right tightens the LOWER bound: 6 must be in (5, +∞). It is."},
  {"hl":["3"],"ok":["5","4","6"],"labels":{"5":"5 in (-∞, ∞)","4":"4 in (-∞, 5)","6":"6 in (5, ∞)","3":"3 in (5, 6)?"},"note":"3 inherits BOTH bounds: it must be in (5, 6). 3 ≤ 5, so the tree is invalid, even though the local check 3 < 6 passes."},
  {"hl":["3"],"dim":["7"],"labels":{"5":"5","4":"4","6":"6","3":"3 ✗","7":"7"},"note":"Answer false after visiting 4 nodes; the && short-circuits so 7 is never checked. O(n) worst case, O(h) stack."}]}
```

Equivalent alternative: inorder traversal must be strictly increasing; keep `prev` and compare.

Using `long long` bounds matters because node values can be `INT_MIN` or `INT_MAX`.

**Kth Smallest Element in a BST:** run the iterative inorder and stop at the k-th visit: O(h + k).

```cpp
int kthSmallest(TreeNode* root, int k) {
    stack<TreeNode*> st; TreeNode* cur = root;
    while (cur || !st.empty()) {
        while (cur) { st.push(cur); cur = cur->left; }
        cur = st.top(); st.pop();
        if (--k == 0) return cur->val;
        cur = cur->right;
    }
    return -1;
}
```

## Variations & traps

> [!DEF] Inorder successor
> The node that comes right after a given node in inorder (sorted) order; in a BST, the node holding the smallest value larger than the given node's value. If the node has a right subtree, it is the leftmost node of that subtree.
> *Example:* in a BST holding 3, 5, 6, 8, the inorder successor of 5 is 6.

- **Delete Node in BST:** for a node with two children, replace its value with the inorder successor (min of right subtree), then delete that successor from the right subtree.
- **BST Iterator:** the iterative inorder's stack, paused between `next()` calls: O(h) space, amortised O(1).
- **Recover BST (two nodes swapped):** inorder finds one or two inversions; swap the first inversion's larger value with the last inversion's smaller value.
- **Convert Sorted Array to BST:** pick the middle as root recursively for balance.

> [!PITFALL] Traps
> - **Local checks only:** comparing a node with its children misses violations against older ancestors (the 5/6/3 example).
> - **`int` sentinels:** node values may equal `INT_MIN`/`INT_MAX`; use `long long` bounds or nullable pointers as bounds.
> - **Duplicates:** clarify whether duplicates are allowed and on which side; strict vs non-strict comparisons change.
> - **Skewed trees:** O(h) can be O(n); mention self-balancing trees (`std::set`/`std::map` are red-black trees).

> [!DEEP] Order statistics and O(1)-space tricks
> - **Frequent k-th smallest with inserts/deletes** (the LC 230 follow-up): augment each node with its subtree size. Then k-th smallest walks one path: if `size(left) ≥ k` go left, if `size(left) + 1 == k` answer, else go right with `k −= size(left) + 1`. O(h) per query.
> - **Recover BST in O(1) space:** Morris inorder (threaded tree) finds the two inversions without a stack.
> - **Delete with two children:** swapping in the inorder successor preserves the invariant because it is the smallest value larger than the node, so it is greater than the whole left subtree and smaller than the rest of the right.
> - **Balanced BSTs** (red-black, AVL) keep h = O(log n) via rotations; in C++ use `std::set`/`std::map` and their `lower_bound` rather than writing one in an interview.

### Practice

- [Search in a Binary Search Tree](https://leetcode.com/problems/search-in-a-binary-search-tree/) — Easy
- [Convert Sorted Array to Binary Search Tree](https://leetcode.com/problems/convert-sorted-array-to-binary-search-tree/) — Easy
- [Minimum Absolute Difference in BST](https://leetcode.com/problems/minimum-absolute-difference-in-bst/) — Easy
- [Lowest Common Ancestor of a Binary Search Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/) — Medium
- [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) — Medium
- [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) — Medium
- [Binary Search Tree Iterator](https://leetcode.com/problems/binary-search-tree-iterator/) — Medium
- [Delete Node in a BST](https://leetcode.com/problems/delete-node-in-a-bst/) — Medium
- [Recover Binary Search Tree](https://leetcode.com/problems/recover-binary-search-tree/) — Medium

> [!REMEMBER]
> - Inorder of a BST is sorted: k-th smallest, min difference, recover, iterator.
> - Validate with an inherited open interval (lo, hi), not parent-child checks.
> - Search, insert, LCA walk one path: O(h).

### Check yourself
- What does inorder traversal of a BST produce? :: The values in sorted (increasing) order.
- Why is checking each node against its children insufficient for validation? :: The BST property is about whole subtrees; a deep node can violate an ancestor's bound while passing local checks.
- How do you find the LCA in a BST? :: Walk from the root: both smaller go left, both larger go right, otherwise the current node is the LCA.
- Why use `long long` bounds in validation? :: Node values may equal INT_MIN or INT_MAX, so int sentinels would wrongly reject them.

### Flashcards
- Signal: BST + k-th smallest / sorted order → which pattern? :: Inorder traversal (iterative stack), stop early.
- Signal: validate a BST → which pattern? :: Top-down DFS with an inherited open interval (lo, hi), or strictly increasing inorder.
- Signal: LCA in a BST → which pattern? :: Walk down until p and q fall on different sides.
- Signal: two nodes of a BST swapped by mistake → which pattern? :: Inorder traversal, find inversions, swap back.
- Signal: iterator over a BST in O(h) memory → which pattern? :: Controlled iterative inorder with a stack.

# 19. Graph BFS: shortest paths in unweighted graphs
<!-- mins: 14 | tags: dsa, patterns, graphs, bfs, grid -->

> [!TLDR]
> Signal: "minimum steps / moves / transformations" with equal-cost moves, grids, spreading from many sources. Pattern: BFS (multi-source when starts are many).
> Key insight: BFS dequeues nodes in rings of increasing distance, so the first time a node is reached is along a shortest path; mark visited when enqueuing.

> [!DEF] Graph
> A set of nodes (also called vertices) joined by edges, where an edge says two nodes are directly connected. Edges can be one-way (directed) or two-way (undirected), and can carry weights such as distances. Sizes are written V (number of nodes) and E (number of edges).
> *Example:* a grid is a graph whose nodes are cells and whose edges join each cell to its up, down, left and right neighbours.

> [!DEF] Unweighted shortest path
> A path between two nodes that uses the fewest edges, in a graph where every edge counts as cost 1. BFS finds it in O(V + E).
> *Example:* in a grid with no walls, the shortest path from (0, 0) to (2, 1) takes 3 steps.

> [!DEF] Multi-source BFS
> A BFS that starts with several source nodes in the queue at once, all at distance 0, so it computes every node's distance to its nearest source in a single pass.
> *Example:* putting every rotten orange in the queue at minute 0, then spreading one ring per minute.

BFS explores a graph in rings of increasing distance from the start. Because every edge has the same cost, the first time BFS reaches a node is along a shortest path. Grids, word transformations and lock combinations are all graphs in disguise.

## When to reach for it

> [!KEY] Signals for graph BFS
> - "**Minimum number of steps/moves/transformations**" where every move costs the same.
> - Grid with obstacles, shortest path from A to B.
> - Spreading processes: rot, fire, infection, "distance to the nearest X" from **many sources**.
> - State-space puzzles: lock combinations, word ladders, sliding puzzles, where states are nodes and moves are edges.
> - If edges have different weights, use Dijkstra instead; if weights are 0 or 1, use 0-1 BFS (deque).

## Core idea

BFS processes nodes in order of distance: all nodes at distance d are dequeued before any at distance d+1. So when a node is first discovered, its distance is final.

**Mark visited when enqueuing,** not when dequeuing. Otherwise the same node can be enqueued many times, which blows up time and memory.

**Multi-source BFS.** To compute "distance to the nearest source" for every cell, push *all* sources into the queue at distance 0. It is equivalent to adding a super-source connected to each real source, and runs in one O(V + E) pass instead of one BFS per source.

> [!DEF] Implicit graph
> A graph that is never stored in memory as a list of each node's neighbours; instead, a node's neighbours are generated by a rule whenever they are needed. Useful when the full graph is huge or only partly explored.
> *Example:* in Open the Lock, the neighbours of "0000" are the 8 strings made by turning one wheel up or down.

**Implicit graphs.** You do not need an adjacency list. Generate neighbours on the fly: 4 directions in a grid, change one letter of a word, turn one wheel of a lock.

Cost: O(V + E). For a grid, O(rows × cols).

## Template

```cpp
// Shortest path on a grid from (sr, sc) to (tr, tc); '#' is a wall
int bfs(vector<string>& g, int sr, int sc, int tr, int tc) {
    int m = g.size(), n = g[0].size();
    vector<vector<int>> dist(m, vector<int>(n, -1));   // -1 = unvisited
    queue<pair<int, int>> q;
    dist[sr][sc] = 0; q.push({sr, sc});                // for multi-source: push all
    int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        if (r == tr && c == tc) return dist[r][c];     // first arrival is shortest
        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nc < 0 || nr >= m || nc >= n) continue;
            if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;             // mark on enqueue
            q.push({nr, nc});
        }
    }
    return -1;                                         // unreachable
}
```

## Worked example

**Rotting Oranges** ([LeetCode 994](https://leetcode.com/problems/rotting-oranges/)): each minute, rotten oranges (2) rot adjacent fresh ones (1). Minimum minutes until none are fresh, or −1.

Brute force: simulate minute by minute, scanning the whole grid each minute: O((mn)^2).

Another wrong path: BFS separately from each rotten orange and take minimums: O(k·mn).

Insight: all rotten oranges spread **simultaneously**, so it is a multi-source BFS. The minute an orange rots equals its BFS distance from the nearest initially rotten orange. Process level by level; the number of levels is the answer.

```cpp
int orangesRotting(vector<vector<int>>& g) {
    int m = g.size(), n = g[0].size(), fresh = 0;
    queue<pair<int, int>> q;
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j) {
            if (g[i][j] == 2) q.push({i, j});      // all sources at time 0
            else if (g[i][j] == 1) ++fresh;
        }
    int minutes = 0, dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    while (!q.empty() && fresh > 0) {
        int sz = q.size();                          // one level = one minute
        while (sz--) {
            auto [r, c] = q.front(); q.pop();
            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr < 0 || nc < 0 || nr >= m || nc >= n || g[nr][nc] != 1) continue;
                g[nr][nc] = 2; --fresh;             // mark when enqueuing
                q.push({nr, nc});
            }
        }
        ++minutes;
    }
    return fresh == 0 ? minutes : -1;
}
```

```text
grid          minute 1        minute 2        minute 3        minute 4
2 1 1         2 2 1           2 2 2           2 2 2           2 2 2
1 1 0         2 1 0           2 2 0           2 2 0           2 2 0
0 1 1         0 1 1           0 1 1           0 2 1           0 2 2
fresh: 6  ->  4  ->  2  ->  1  ->  0          answer 4
```

```diagram
{"type":"matrix","title":"Rotting Oranges as multi-source BFS (R = rotten, F = fresh, number = minute it rotted)","rows":["0","1","2"],"cols":["0","1","2"],"values":[["R",1,1],[1,1,null],[null,1,1]],
 "steps":[
  {"values":[["R","F","F"],["F","F",null],[null,"F","F"]],"hl":[[0,0]],"note":"Minute 0: every rotten orange goes in the queue at distance 0 (here just (0,0)). fresh = 6."},
  {"values":[["R","1","F"],["1","F",null],[null,"F","F"]],"hl":[[0,1],[1,0]],"note":"Level 1: (0,0) rots its fresh neighbours (0,1) and (1,0). Mark them rotten when enqueuing. fresh = 4."},
  {"values":[["R","1","2"],["1","2",null],[null,"F","F"]],"hl":[[0,2],[1,1]],"note":"Level 2: (0,1) rots (0,2) and (1,1); (1,0) finds (1,1) already marked, so it is not queued twice. fresh = 2."},
  {"values":[["R","1","2"],["1","2",null],[null,"3","F"]],"hl":[[2,1]],"note":"Level 3: (1,1) rots (2,1). (0,2) has no fresh neighbours; (1,2) is an empty cell. fresh = 1."},
  {"values":[["R","1","2"],["1","2",null],[null,"3","4"]],"hl":[[2,2]],"note":"Level 4: (2,1) rots (2,2). fresh = 0, so stop: answer 4 = number of BFS levels. One O(m·n) pass."}]}
```

## Variations & traps

- **01 Matrix / Walls and Gates / As Far from Land:** multi-source BFS from all zeros/gates/land cells.
- **Word Ladder:** nodes are words; neighbours differ by one letter. Generate neighbours by trying 26 letters at each position and checking a hash set; erase words from the set when visited. Bidirectional BFS speeds it up.
- **Open the Lock:** state = 4-digit string, 8 neighbours (each wheel ±1), deadends as pre-visited.
- **Shortest Path with Obstacle Elimination:** state = (r, c, eliminations left); visited is 3D.
- **Snakes and Ladders:** map the square number to board coordinates carefully (boustrophedon rows).
- **0-1 BFS:** weights 0/1 → deque, push 0-edges to the front, 1-edges to the back.

> [!PITFALL] Traps
> - **Marking on dequeue** causes duplicates and TLE.
> - **Don't use DFS for shortest paths** in unweighted graphs; DFS finds *a* path, not the shortest.
> - **Counting levels wrong:** in Rotting Oranges, stop when `fresh == 0`, or you count an extra empty minute; with no fresh oranges at all the answer is 0.
> - **Weighted edges:** a single edge of weight 2 breaks plain BFS; switch to Dijkstra or 0-1 BFS.

> [!DEEP] Proof, bidirectional BFS, and FAANG-scale state spaces
> **Correctness:** by induction, the queue always holds nodes of distance d followed by nodes of distance d+1 (never more than two consecutive distances). A node first discovered from a distance-d node gets d+1, and any shorter path would have discovered it at an earlier level.
>
> - **Bidirectional BFS:** search from both ends and stop when frontiers meet. With branching factor b and distance d it explores ~2·b^(d/2) states instead of b^d; the standard speed-up for Word Ladder.
> - **State = (position, extra info):** keys collected (bitmask), eliminations left, direction faced. Visited must be indexed by the full state, which multiplies the state count; check it fits.
> - **Bus Routes** (LC 815): BFS over routes, not stops, to count transfers; choosing the right node type is the whole problem.
> - **A\*** adds an admissible heuristic (e.g. Manhattan distance) to Dijkstra/BFS ordering, the go-to for large grid path-finding in practice.

### Practice

- [Shortest Path in Binary Matrix](https://leetcode.com/problems/shortest-path-in-binary-matrix/) — Medium
- [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) — Medium
- [01 Matrix](https://leetcode.com/problems/01-matrix/) — Medium
- [As Far from Land as Possible](https://leetcode.com/problems/as-far-from-land-as-possible/) — Medium
- [Nearest Exit from Entrance in Maze](https://leetcode.com/problems/nearest-exit-from-entrance-in-maze/) — Medium
- [Open the Lock](https://leetcode.com/problems/open-the-lock/) — Medium
- [Snakes and Ladders](https://leetcode.com/problems/snakes-and-ladders/) — Medium
- [Word Ladder](https://leetcode.com/problems/word-ladder/) — Hard
- [Shortest Path in a Grid with Obstacles Elimination](https://leetcode.com/problems/shortest-path-in-a-grid-with-obstacles-elimination/) — Hard

> [!REMEMBER]
> - Equal-cost moves + minimum steps → BFS; first discovery = shortest distance.
> - Mark visited on enqueue; many starts → push them all at distance 0.
> - Count levels with a `sz` snapshot; weights 0/1 → deque, other weights → Dijkstra.

### Check yourself
- Why does BFS find shortest paths in unweighted graphs? :: It dequeues nodes in non-decreasing distance order, so a node's first discovery is via a shortest path.
- Why mark visited when enqueuing? :: To prevent the same node being enqueued multiple times, which wastes time and memory.
- What is multi-source BFS and when do you use it? :: Start BFS with all sources in the queue at distance 0; for "distance to nearest source" or simultaneous spreading.
- How do you model Open the Lock as a graph? :: Each 4-digit state is a node with 8 neighbours (each wheel ±1); deadends are blocked nodes.
- What do you use when edge weights are only 0 or 1? :: 0-1 BFS with a deque: 0-weight edges to the front, 1-weight edges to the back.

### Flashcards
- Signal: minimum steps where each move costs the same → which pattern? :: BFS (first visit = shortest distance).
- Signal: simultaneous spread from many starting cells → which pattern? :: Multi-source BFS, all sources at distance 0.
- Signal: distance from each cell to the nearest special cell → which pattern? :: Multi-source BFS from all special cells.
- Signal: transform word/state one change at a time, minimum changes → which pattern? :: BFS on an implicit state graph.
- Signal: shortest path where you also carry a resource (eliminations, keys) → which pattern? :: BFS over expanded state (position, resource).
- Signal: edge weights are 0 or 1 → which pattern? :: 0-1 BFS with a deque.

# 20. Graph DFS: components, cycles, bipartite
<!-- mins: 14 | tags: dsa, patterns, graphs, dfs -->

> [!TLDR]
> Signal: islands, regions, "count connected", "is there a cycle", "split into two groups", "clone a graph". Pattern: DFS (flood fill, three-colour cycle check, 2-colouring).
> Key insight: each DFS from an unvisited node marks one whole component; in a directed graph only an edge to a node still on the recursion path (grey) is a cycle.

> [!DEF] Connected component
> In an undirected graph, a largest group of nodes in which every node can reach every other by following edges; no edge leads out of the group.
> *Example:* in a grid of land and water, each island is one connected component of land cells.

> [!DEF] Cycle (in a graph)
> A path that starts and ends at the same node without reusing an edge. In a directed graph the path must follow edge directions. A graph with no cycles is called acyclic.
> *Example:* edges A→B, B→C, C→A form a directed cycle; A→B, A→C, B→D, C→D (a diamond) do not.

> [!DEF] Bipartite graph
> A graph whose nodes can be split into two groups so that every edge joins a node in one group to a node in the other. Equivalently, it can be 2-coloured with no edge between same colours, which is possible exactly when it has no odd-length cycle.
> *Example:* a square A–B–C–D–A is bipartite ({A, C} and {B, D}); a triangle is not.

> [!DEF] Flood fill
> Marking every cell or node reachable from a starting point through allowed moves, as paint spreads to fill a region. It is a DFS or BFS over a grid or graph.
> *Example:* the paint-bucket tool in an image editor.

DFS goes as deep as possible before backtracking. It is the natural tool for "explore everything reachable": counting connected pieces, filling regions, detecting cycles and 2-colouring. It does not give shortest paths, but for reachability and structure it is simpler than BFS.

## When to reach for it

> [!KEY] Signals for graph DFS
> - Grid "**islands**", regions, flood fill, enclosed areas, "count connected components".
> - "Does this graph contain a **cycle**?" (directed: dependency deadlock; undirected: redundant edge).
> - "Can nodes be split into **two groups** with every edge across?" (bipartite / 2-colouring).
> - "**Clone**/copy a graph", "all paths from source to target".
> - Reachability from the border (surrounded regions, Pacific Atlantic): DFS **from the boundary inwards**.

## Core idea

**Components.** Loop over all nodes; each unvisited node starts a DFS that marks its entire component. The number of DFS starts is the number of components. O(V + E).

**Undirected cycle.** During DFS, reaching an already-visited node that is not your parent means a cycle.

**Directed cycle needs three colours.** White = unvisited, grey = on the current recursion path, black = finished. An edge to a **grey** node is a back edge: a cycle. An edge to a **black** node is fine (already fully explored, no cycle through it). Two colours wrongly flag diamonds `A→B, A→C, B→D, C→D` as cycles.

**Bipartite.** Colour the start 0, neighbours 1, their neighbours 0. If an edge connects equal colours, there is an odd cycle: not bipartite.

> [!DEF] Adjacency list
> A way to store a graph in memory: for each node, keep a list of the nodes it has an edge to. It uses O(V + E) space and lets you loop over a node's neighbours directly.
> *Example:* edges 0→1, 0→2, 1→2 are stored as adj[0] = {1, 2}, adj[1] = {2}, adj[2] = {}.

## Template

```cpp
// Components / flood fill on an adjacency list
void dfs(int u, vector<vector<int>>& adj, vector<bool>& seen) {
    seen[u] = true;
    for (int v : adj[u]) if (!seen[v]) dfs(v, adj, seen);
}
// count = number of times you call dfs from the outer loop on an unseen node

// Directed cycle: 0 = white, 1 = grey (on path), 2 = black (done)
bool hasCycle(int u, vector<vector<int>>& adj, vector<int>& color) {
    color[u] = 1;
    for (int v : adj[u]) {
        if (color[v] == 1) return true;                         // back edge
        if (color[v] == 0 && hasCycle(v, adj, color)) return true;
    }
    color[u] = 2;
    return false;
}

// Bipartite check with BFS colouring (handles disconnected graphs)
bool isBipartite(vector<vector<int>>& adj) {
    int n = adj.size();
    vector<int> col(n, -1);
    for (int s = 0; s < n; ++s) {
        if (col[s] != -1) continue;
        queue<int> q; q.push(s); col[s] = 0;
        while (!q.empty()) {
            int u = q.front(); q.pop();
            for (int v : adj[u]) {
                if (col[v] == -1) { col[v] = col[u] ^ 1; q.push(v); }
                else if (col[v] == col[u]) return false;        // odd cycle
            }
        }
    }
    return true;
}
```

## Worked example

**Number of Islands** ([LeetCode 200](https://leetcode.com/problems/number-of-islands/)).

Brute force framing: "for each land cell, is it connected to any previously counted island?" quickly becomes an O((mn)^2) mess.

Insight: the grid is a graph (land cells are nodes, 4-neighbours are edges). Islands are connected components. Scan cells; each unvisited land cell starts a DFS that sinks the whole island (marks it as water). Count the starts. O(mn).

```cpp
void sink(vector<vector<char>>& g, int r, int c) {
    if (r < 0 || c < 0 || r >= (int)g.size() || c >= (int)g[0].size() || g[r][c] != '1')
        return;
    g[r][c] = '0';                                  // mark visited by sinking
    sink(g, r + 1, c); sink(g, r - 1, c);
    sink(g, r, c + 1); sink(g, r, c - 1);
}
int numIslands(vector<vector<char>>& g) {
    int count = 0;
    for (int r = 0; r < (int)g.size(); ++r)
        for (int c = 0; c < (int)g[0].size(); ++c)
            if (g[r][c] == '1') { ++count; sink(g, r, c); }
    return count;
}
```

```text
1 1 0 0 0      (0,0) land -> count 1, sink (0,0),(0,1),(1,0),(1,1)
1 1 0 0 0
0 0 1 0 0      (2,2) land -> count 2, sink it
0 0 0 1 1      (3,3) land -> count 3, sink (3,3),(3,4)
answer 3
```

```diagram
{"type":"matrix","title":"Number of Islands: scan + sink (letters = island found by that DFS start)","values":[["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]],
 "steps":[
  {"hl":[[0,0]],"note":"Scan row by row. (0,0) is unvisited land: count = 1, start a DFS from it."},
  {"values":[["A","1","0","0","0"],["A","A","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]],"hl":[[0,0],[1,0],[1,1]],"note":"DFS tries down first: (0,0) → (1,0); from there down is water, so it goes right to (1,1). Each cell is sunk so it is never counted again."},
  {"values":[["A","A","0","0","0"],["A","A","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]],"hl":[[0,1]],"note":"From (1,1) it goes up to (0,1). All four neighbours are now water or sunk: island A is complete."},
  {"values":[["A","A","0","0","0"],["A","A","0","0","0"],["0","0","B","0","0"],["0","0","0","1","1"]],"hl":[[2,2]],"note":"The scan skips sunk and water cells. (2,2) is new land: count = 2. Its DFS finds no land neighbours (diagonals don't count)."},
  {"values":[["A","A","0","0","0"],["A","A","0","0","0"],["0","0","B","0","0"],["0","0","0","C","C"]],"hl":[[3,3],[3,4]],"note":"(3,3) is new land: count = 3; the DFS sinks (3,4) too."},
  {"values":[["A","A","0","0","0"],["A","A","0","0","0"],["0","0","B","0","0"],["0","0","0","C","C"]],"note":"Scan ends. Answer 3 = number of DFS starts. Every cell is visited O(1) times: O(m·n)."}]}
```

Recursion depth can reach m·n (e.g. 90,000 for a 300×300 all-land grid). If the stack is a concern, use an explicit stack or BFS.

## Variations & traps

- **Max Area of Island:** DFS returns the size of the component.
- **Surrounded Regions / Number of Enclaves / Pacific Atlantic:** start DFS from **border** cells to mark "safe/reachable" regions, then process the rest. Reverse thinking avoids per-cell searches.
- **Clone Graph:** DFS with a hashmap old → new; create the copy *before* recursing into neighbours to handle cycles.
- **Course Schedule (cycle in directed graph):** three-colour DFS, or Kahn's algorithm (next lesson).
- **Find Eventual Safe States:** nodes not on or leading to a cycle = nodes that finish black without hitting grey.

> [!PITFALL] Traps
> - **Two colours for a directed graph:** a diamond `A→B, A→C, B→D, C→D` is wrongly flagged as a cycle; you need grey vs black.
> - **Undirected cycle with parallel edges:** skipping "the parent" by node id can miss a 2-edge cycle; skip by edge id if multi-edges exist.
> - **Clone Graph:** create the copy and store it in the map *before* recursing into neighbours, or cycles recurse forever.
> - **Recursion depth:** an all-land 300×300 grid recurses 90,000 deep; use an explicit stack or BFS if the limit is a concern.
> - **Modifying the input** (sinking islands) is usually fine; say so, or use a visited array.

> [!DEEP] Edge classification and the FAANG-level DFS algorithms
> DFS on a directed graph labels every edge as **tree**, **back** (to a grey ancestor), **forward** (to a black descendant) or **cross** (to a black node in another branch). Only back edges imply cycles, which is exactly what the grey/black distinction tests. In an undirected DFS only tree and back edges exist.
>
> - **Bridges and articulation points** (Critical Connections in a Network, LC 1192): Tarjan's low-link values, `low[u] = min(disc[u], disc of back-edge targets, low of children)`; edge (u, v) is a bridge iff `low[v] > disc[u]`. O(V + E), asked at Amazon/Google.
> - **Strongly connected components:** Tarjan (one DFS with a stack) or Kosaraju (DFS order on G, then DFS on the reversed graph).
> - **Iterative DFS:** push (node, next-neighbour-index) pairs to emulate recursion exactly, including post-order actions like colouring black.

### Practice

- [Flood Fill](https://leetcode.com/problems/flood-fill/) — Easy
- [Number of Islands](https://leetcode.com/problems/number-of-islands/) — Medium
- [Max Area of Island](https://leetcode.com/problems/max-area-of-island/) — Medium
- [Clone Graph](https://leetcode.com/problems/clone-graph/) — Medium
- [Surrounded Regions](https://leetcode.com/problems/surrounded-regions/) — Medium
- [Pacific Atlantic Water Flow](https://leetcode.com/problems/pacific-atlantic-water-flow/) — Medium
- [Is Graph Bipartite?](https://leetcode.com/problems/is-graph-bipartite/) — Medium
- [Find Eventual Safe States](https://leetcode.com/problems/find-eventual-safe-states/) — Medium
- [Graph Valid Tree](https://leetcode.com/problems/graph-valid-tree/) — Medium (premium)

> [!REMEMBER]
> - Components = number of DFS starts from unvisited nodes.
> - Directed cycle = edge to a grey (on-path) node; undirected = visited non-parent.
> - Bipartite = 2-colouring with no same-colour edge (no odd cycle).

### Check yourself
- How do you count connected components with DFS? :: Loop over nodes; each unvisited node starts a DFS that marks its component; count the starts.
- Why does directed cycle detection need three colours? :: An edge to a finished (black) node is not a cycle; only an edge to a node on the current path (grey) is.
- How do you detect a cycle in an undirected graph with DFS? :: Reaching a visited node that is not the parent of the current node.
- What makes a graph non-bipartite? :: An odd-length cycle, detected as an edge between two nodes of the same colour.
- Why start from the border in Surrounded Regions? :: Regions connected to the border are exactly the ones not captured; marking them first avoids a search per cell.

### Flashcards
- Signal: count islands / regions / connected groups → which pattern? :: DFS/BFS flood fill counting starts (or Union-Find).
- Signal: detect a cycle in a directed graph → which pattern? :: Three-colour DFS (grey = on stack) or Kahn's topological sort.
- Signal: split into two groups so every edge crosses → which pattern? :: Bipartite check by 2-colouring with BFS/DFS.
- Signal: deep copy a graph with cycles → which pattern? :: DFS/BFS with an old→new hashmap, create before recursing.
- Signal: cells that can reach the border/ocean → which pattern? :: Reverse DFS starting from the border cells.
- Signal: n nodes, n−1 edges, is it a tree → which pattern? :: Check connectivity (one component) and no cycle, via DFS or Union-Find.

# 21. Topological sort
<!-- mins: 13 | tags: dsa, patterns, graphs, topological-sort -->

> [!TLDR]
> Signal: prerequisites, dependencies, "must happen before", build order, "can all tasks finish?". Pattern: topological sort (Kahn's in-degree BFS or DFS post-order).
> Key insight: a node with in-degree 0 has no unmet prerequisites, so it can go next; if some nodes never reach in-degree 0, they are waiting on each other in a cycle.

> [!DEF] Topological sort
> An ordering of the nodes of a directed graph such that for every edge u → v, u comes before v. It exists exactly when the graph has no directed cycle, and there may be many valid orders.
> *Example:* edges 0→1, 0→2, 1→3, 2→3 allow [0, 1, 2, 3] and [0, 2, 1, 3].

> [!DEF] Directed acyclic graph (DAG)
> A directed graph with no directed cycle: following edge directions, you can never return to a node you started from. Dependency graphs that make sense are DAGs.

> [!DEF] In-degree
> The number of edges pointing into a node in a directed graph. In a dependency graph it is the number of prerequisites still unmet.
> *Example:* with edges 1→3 and 2→3, node 3 has in-degree 2.

> [!DEF] Kahn's algorithm
> A BFS-style topological sort: repeatedly output a node with in-degree 0, then delete its outgoing edges (decrementing its neighbours' in-degrees). If some nodes are never output, the graph has a cycle. O(V + E).

When tasks depend on other tasks, you need an order where every task comes after its prerequisites. That order is a topological sort of a directed graph. It exists exactly when the graph has no cycle, so the same algorithm answers "is it possible?" and "give an order".

## When to reach for it

> [!KEY] Signals for topological sort
> - "Prerequisites", "dependencies", "must happen before", "build order", "course schedule".
> - "Is it possible to finish all tasks?" (cycle detection in a directed graph).
> - "Derive an ordering from pairwise comparisons" (alien dictionary, sequence reconstruction).
> - Longest path / earliest finish time in a DAG (parallel courses), DP over a DAG.

## Core idea

**Kahn's algorithm (BFS).** A node with **in-degree 0** has no unmet prerequisites, so it can go first. Put all such nodes in a queue. Pop one, append it to the order, and "remove" its outgoing edges by decrementing neighbours' in-degrees; any neighbour reaching 0 joins the queue.

If the order ends with fewer than V nodes, the remaining ones are stuck waiting on each other: there is a cycle.

**DFS version.** Run DFS; when a node **finishes** (all descendants done), push it onto a list. Reverse the finish order to get a topological order. A grey-node hit means a cycle.

Both are O(V + E). Kahn's is easier to reason about, naturally detects cycles, and adapts to "process in levels" (minimum semesters).

## Template

```cpp
// Kahn's algorithm: returns order, or empty if a cycle exists
vector<int> topoSort(int n, vector<vector<int>>& adj) {
    vector<int> indeg(n, 0);
    for (int u = 0; u < n; ++u)
        for (int v : adj[u]) indeg[v]++;
    queue<int> q;
    for (int u = 0; u < n; ++u) if (indeg[u] == 0) q.push(u);   // no prerequisites
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u])
            if (--indeg[v] == 0) q.push(v);   // all of v's prerequisites done
    }
    if ((int)order.size() < n) return {};     // leftover nodes are on a cycle
    return order;
}

// DFS version: reverse post-order (color: 0 white, 1 grey, 2 black)
bool dfs(int u, vector<vector<int>>& adj, vector<int>& color, vector<int>& post) {
    color[u] = 1;
    for (int v : adj[u]) {
        if (color[v] == 1) return false;                        // cycle
        if (color[v] == 0 && !dfs(v, adj, color, post)) return false;
    }
    color[u] = 2;
    post.push_back(u);                                          // u finishes after its descendants
    return true;
}
// after running dfs from every white node: reverse(post) is a topological order
```

## Worked example

**Course Schedule II** ([LeetCode 210](https://leetcode.com/problems/course-schedule-ii/)): `prerequisites[i] = [a, b]` means take b before a. Return any valid order, or empty if impossible.

Brute force: try permutations and check constraints: O(n!).

Insight: model courses as nodes and add edge `b → a` (b unlocks a). A valid order is a topological order; impossibility is a cycle. Kahn's algorithm gives both in O(V + E).

```cpp
vector<int> findOrder(int n, vector<vector<int>>& prereq) {
    vector<vector<int>> adj(n);
    for (auto& p : prereq) adj[p[1]].push_back(p[0]);   // edge b -> a
    return topoSort(n, adj);                            // template above
}
```

```text
n = 4, prereq = [[1,0],[2,0],[3,1],[3,2]]
edges: 0->1, 0->2, 1->3, 2->3        indeg: [0,1,1,2]
queue [0]          pop 0 -> order [0];      indeg 1:0, 2:0 -> queue [1,2]
pop 1 -> [0,1];    indeg 3: 1
pop 2 -> [0,1,2];  indeg 3: 0 -> queue [3]
pop 3 -> [0,1,2,3]       size 4 == n -> valid
```

```diagram
{"type":"graph","title":"Kahn's algorithm on edges 0→1, 0→2, 1→3, 2→3","nodes":[{"id":"0","x":0,"y":1},{"id":"1","x":1.6,"y":0},{"id":"2","x":1.6,"y":2},{"id":"3","x":3.2,"y":1}],
 "edges":[{"from":"0","to":"1","directed":true},{"from":"0","to":"2","directed":true},{"from":"1","to":"3","directed":true},{"from":"2","to":"3","directed":true}],
 "steps":[
  {"hl":["0"],"notes":{"0":"in 0","1":"in 1","2":"in 1","3":"in 2"},"note":"Count in-degrees. Only course 0 has none, so queue = [0]."},
  {"done":["0"],"hl":["1","2"],"hlEdges":[["0","1"],["0","2"]],"notes":{"0":"#1","1":"in 0","2":"in 0","3":"in 2"},"note":"Pop 0 → order [0]. Remove its edges: in(1) and in(2) drop to 0, both join the queue [1, 2]."},
  {"done":["0","1"],"hl":["2"],"hlEdges":[["1","3"]],"notes":{"0":"#1","1":"#2","2":"in 0","3":"in 1"},"note":"Pop 1 → order [0, 1]. in(3) drops to 1: course 3 still waits for course 2."},
  {"done":["0","1","2"],"hl":["3"],"hlEdges":[["2","3"]],"notes":{"0":"#1","1":"#2","2":"#3","3":"in 0"},"note":"Pop 2 → order [0, 1, 2]. in(3) drops to 0: queue [3]."},
  {"done":["0","1","2","3"],"notes":{"0":"#1","1":"#2","2":"#3","3":"#4"},"note":"Pop 3 → order [0, 1, 2, 3]. All 4 nodes output, so there is no cycle. O(V + E)."},
  {"edges":[{"from":"0","to":"1","directed":true},{"from":"0","to":"2","directed":true},{"from":"1","to":"3","directed":true,"bend":14},{"from":"2","to":"3","directed":true},{"from":"3","to":"1","directed":true,"bend":14}],"done":["0","2"],"hl":["1","3"],"hlEdges":[["1","3"],["3","1"]],"notes":{"0":"#1","1":"in 1","2":"#2","3":"in 1"},"note":"Contrast: add edge 3→1. After 0 and 2, nodes 1 and 3 each wait on the other and never reach in-degree 0. Output size 2 < 4: cycle."}]}
```

Direction is the most common bug: decide once what an edge means ("must come before") and stick to it.

## Variations & traps

- **Course Schedule I:** only return whether `order.size() == n`.
- **Alien Dictionary (premium):** compare each pair of adjacent words; the first differing characters give one edge.
- **Minimum semesters / Parallel Courses:** run Kahn's level by level (size snapshot); levels = semesters. With durations (Parallel Courses III), DP: `finish[v] = max(finish[u]) + time[v]` in topo order.
- **Minimum Height Trees:** repeatedly peel leaves (degree 1) of an undirected tree; the last 1–2 nodes are the centres.
- **Lexicographically smallest order:** use a min-heap instead of a queue.
- **Unique order?** It is unique iff the queue never holds more than one node.
- **Longest Increasing Path in a Matrix:** edges from smaller to larger cells form a DAG; topo-order DP or memoised DFS.

> [!PITFALL] Traps
> - **Edge direction:** `[a, b]` = "b before a" means edge `b → a`. Decide once what an edge means and stick to it.
> - **Alien Dictionary invalid input:** if a word is followed by its own proper prefix (`"abc"` before `"ab"`), return "". Include every character as a node even with no edges.
> - **Duplicate edges** inflate in-degrees twice; that is fine for Kahn's as long as each edge is decremented as many times as it was counted.
> - **Forgetting isolated nodes:** a node with no edges still has in-degree 0 and must appear in the order.

> [!DEEP] Why both algorithms are correct
> **Kahn's:** every DAG has a node with in-degree 0 (otherwise walk backwards along incoming edges forever; with finitely many nodes you revisit one, which is a cycle). Removing it leaves a DAG, so induction outputs all nodes. Conversely, nodes on a cycle always keep in-degree ≥ 1, which is why output size < V proves a cycle.
>
> - **DFS:** for every edge u → v in a DAG, v finishes before u (v is either finished already or is explored inside u's call). So reverse finish order puts u before v.
> - **DP on a DAG:** longest path, number of paths, earliest finish all become one pass in topological order, since every predecessor is final before you need it.
> - **FAANG variants:** Sort Items by Groups Respecting Dependencies (LC 1203, two-level topo sort), Sequence Reconstruction (unique order iff the queue size stays 1), Build Order with parallel workers (Kahn's with a min-heap of finish times).

### Practice

- [Course Schedule](https://leetcode.com/problems/course-schedule/) — Medium
- [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) — Medium
- [Find All Possible Recipes from Given Supplies](https://leetcode.com/problems/find-all-possible-recipes-from-given-supplies/) — Medium
- [Minimum Height Trees](https://leetcode.com/problems/minimum-height-trees/) — Medium
- [Course Schedule IV](https://leetcode.com/problems/course-schedule-iv/) — Medium
- [Alien Dictionary](https://leetcode.com/problems/alien-dictionary/) — Hard (premium)
- [Parallel Courses III](https://leetcode.com/problems/parallel-courses-iii/) — Hard
- [Longest Increasing Path in a Matrix](https://leetcode.com/problems/longest-increasing-path-in-a-matrix/) — Hard

> [!REMEMBER]
> - Dependencies → directed graph → topological sort; possible iff no cycle.
> - Kahn's: queue the in-degree-0 nodes, pop, decrement neighbours; output < V means cycle.
> - DFS: reverse post-order; levels of Kahn's = minimum rounds/semesters.

### Check yourself
- When does a topological order exist? :: Exactly when the directed graph has no cycle (it is a DAG).
- How does Kahn's algorithm detect a cycle? :: If fewer than V nodes are output, the rest never reached in-degree 0 because they wait on a cycle.
- How do you get a topological order from DFS? :: Record nodes in post-order (when they finish) and reverse the list.
- In Alien Dictionary, what does one pair of adjacent words tell you? :: Only the first differing character pair gives an edge; a word before its own proper prefix means invalid input.
- How do you compute the minimum number of semesters? :: Kahn's algorithm level by level; the number of levels is the answer (if no cycle).

### Flashcards
- Signal: prerequisites / "A must come before B" → which pattern? :: Topological sort (Kahn's BFS or DFS post-order).
- Signal: "can all tasks be finished?" with dependencies → which pattern? :: Cycle detection via Kahn's (output size < V means cycle).
- Signal: infer a character order from a sorted list of words → which pattern? :: Build edges from first differing letters, then topological sort (Alien Dictionary).
- Signal: minimum rounds/semesters to finish dependent tasks → which pattern? :: Level-by-level Kahn's algorithm.
- Signal: earliest finish time with task durations and dependencies → which pattern? :: DP in topological order (longest path in a DAG).
- Signal: lexicographically smallest valid ordering → which pattern? :: Kahn's algorithm with a min-heap.

# 22. Union-Find (Disjoint Set Union)
<!-- mins: 12 | tags: dsa, patterns, graphs, union-find, dsu -->

> [!TLDR]
> Signal: connections arrive one at a time and you keep asking "are these connected?", count groups, merge records that share something, find the edge that closes a cycle. Pattern: Union-Find (DSU).
> Key insight: each group is a tree named by its root; path compression plus union by rank make find/unite effectively O(1), so incremental connectivity never needs a full re-traversal.

> [!DEF] Union-Find (disjoint set union, DSU)
> A data structure that keeps elements in non-overlapping groups and supports two operations: find (which group is x in?) and unite (merge the groups of a and b). Each group is stored as a tree of parent pointers, and the tree's root names the group.
> *Example:* after unite(1, 2) and unite(2, 3), find(3) and find(1) return the same root, so 1 and 3 are connected.

> [!DEF] Path compression
> A DSU optimisation: while find walks up from x to its root, it re-points every node it passes directly at the root, so later finds on those nodes take one step.
> *Example:* a chain 4→3→2→1 becomes 4→1, 3→1, 2→1 after find(4).

> [!DEF] Union by rank
> A DSU optimisation: when merging two trees, attach the root of the shorter tree (lower rank, an upper bound on height) under the root of the taller one, so tree height grows only logarithmically. Union by size does the same using the number of elements.

Union-Find maintains a collection of disjoint groups with two operations: merge two groups, and ask which group an element belongs to. With two small optimisations both run in nearly O(1). It is the go-to tool when connections arrive **incrementally** and you keep asking "are these connected?".

## When to reach for it

> [!KEY] Signals for Union-Find
> - "Number of connected components / provinces / groups" given edges or pairwise relations.
> - Edges arrive one by one; detect the **first edge that creates a cycle** (redundant connection).
> - **Merging** entities that share something: accounts sharing an email, stones sharing a row/column, equal variables.
> - Kruskal's MST (add cheapest edges that join different components).
> - Dynamic connectivity where only unions happen (no deletions), possibly interleaved with queries.

## Core idea

Each group is a tree; its root is the group's representative. `find(x)` walks up to the root. `unite(a, b)` links one root under the other.

Naively trees can become long chains (O(n) per find). Two fixes:

- **Path compression:** during `find`, point every visited node directly at the root. Later finds are short.
- **Union by rank/size:** attach the shorter (or smaller) tree under the taller one, so height grows slowly.

Together the amortised cost per operation is O(α(n)), the inverse Ackermann function, which is ≤ 4 for any practical n.

Compared to DFS/BFS: graph traversal recomputes components from scratch (O(V + E) each time). DSU updates incrementally, ideal for "after each edge" questions and for cycle detection in undirected graphs.

## Template

```cpp
struct DSU {
    vector<int> parent, rnk;
    int components;
    DSU(int n) : parent(n), rnk(n, 0), components(n) {
        iota(parent.begin(), parent.end(), 0);   // each node is its own root
    }
    int find(int x) {                            // with path compression
        return parent[x] == x ? x : parent[x] = find(parent[x]);
    }
    bool unite(int a, int b) {                   // false if already in one group
        a = find(a); b = find(b);
        if (a == b) return false;
        if (rnk[a] < rnk[b]) swap(a, b);         // attach shorter tree under taller
        parent[b] = a;
        if (rnk[a] == rnk[b]) ++rnk[a];
        --components;
        return true;
    }
};
```

## Worked example

**Redundant Connection** ([LeetCode 684](https://leetcode.com/problems/redundant-connection/)): a tree of n nodes plus one extra edge. Return the edge that can be removed (the last such edge in input order).

Brute force: for each edge, remove it and check if the rest is a tree with DFS: O(E·(V + E)).

Insight: add edges in order. An edge whose endpoints are **already connected** closes a cycle, so it is redundant. DSU answers "already connected?" in near O(1): `unite` returns false. Because we process in order, the first such edge found is the last edge of the cycle in input order, which is what the problem wants.

```cpp
vector<int> findRedundantConnection(vector<vector<int>>& edges) {
    DSU dsu(edges.size() + 1);                  // nodes are 1..n
    for (auto& e : edges)
        if (!dsu.unite(e[0], e[1])) return e;   // endpoints already connected
    return {};
}
```

```text
edges [[1,2],[1,3],[2,3]]
unite(1,2): roots 1,2 differ -> merge     groups {1,2} {3}
unite(1,3): roots 1,3 differ -> merge     groups {1,2,3}
unite(2,3): find(2)=1, find(3)=1 -> same root -> return [2,3]
```

```diagram
{"type":"array","title":"Redundant Connection: DSU parent array for edges [1,2], [1,3], [2,3]","rows":[{"label":"parent","cells":["-",1,2,3],"dim":[0]},{"label":"rank","cells":["-",0,0,0],"dim":[0]}],
 "steps":[
  {"note":"Start: every node is its own root (parent[i] = i), rank 0, components = 3. Index 0 is unused because nodes are 1..3."},
  {"rows":[{"label":"parent","cells":["-",1,1,3],"dim":[0],"hl":[2]},{"label":"rank","cells":["-",1,0,0],"dim":[0],"hl":[1]}],"pointers":[{"at":1,"label":"root"},{"at":2,"label":"b"}],"note":"unite(1,2): roots 1 and 2 differ, ranks tie, so parent[2] = 1 and rank[1] becomes 1. components = 2."},
  {"rows":[{"label":"parent","cells":["-",1,1,1],"dim":[0],"hl":[3]},{"label":"rank","cells":["-",1,0,0],"dim":[0]}],"pointers":[{"at":1,"label":"root"},{"at":3,"label":"b"}],"note":"unite(1,3): roots 1 (rank 1) and 3 (rank 0). The shorter tree goes under the taller: parent[3] = 1. components = 1."},
  {"rows":[{"label":"parent","cells":["-",1,1,1],"dim":[0],"bad":[2,3]},{"label":"rank","cells":["-",1,0,0],"dim":[0]}],"pointers":[{"at":2,"label":"a"},{"at":3,"label":"b"}],"note":"unite(2,3): find(2) = 1 and find(3) = 1. Same root: 2 and 3 are already connected, so this edge closes a cycle. Return [2,3]."},
  {"rows":[{"label":"parent","cells":["-",1,1,1],"dim":[0],"ok":[1,2,3]},{"label":"rank","cells":["-",1,0,0],"dim":[0]}],"pointers":[{"at":1,"label":"root"}],"note":"The group is a star rooted at 1: every find is one hop. Rank and path compression keep trees this flat in general."}]}
```

## Variations & traps

- **Number of Provinces / Connected Components:** answer is `components` after all unions.
- **Accounts Merge:** union account indices that share an email (map email → first account index seen). Then group emails by the root account, sort each group.
- **Number of Operations to Make Network Connected:** need ≥ n−1 cables; answer is `components - 1`.
- **Satisfiability of Equality Equations:** union all `==` pairs first, then check every `!=` pair is in different groups. Order matters.
- **Most Stones Removed:** union each stone's row with its column (offset columns by 10001 to keep ids distinct); answer = stones − components.
- **Swim in Rising Water / Min effort path:** sort cells or edges by weight, union until start and end connect (Kruskal-style).

> [!PITFALL] Traps
> - **Deletions are not supported.** If edges are removed over time, reverse time and add them instead.
> - **Comparing nodes instead of roots:** `parent[a] == parent[b]` is not "connected"; always compare `find(a) == find(b)`.
> - **Id collisions:** when unioning rows with columns (Most Stones), offset columns (e.g. by 10001) so row 3 and column 3 are different nodes.
> - **Recursion depth in find:** path compression keeps it short in practice; an iterative find is safer for huge n.
> - **Equality equations order:** union all `==` first, then check `!=`; checking as you go misses later merges.

> [!DEEP] The α(n) bound and weighted DSU
> Tarjan (1975) proved that path compression with union by rank costs O(m · α(n)) for m operations, where α is the inverse Ackermann function (α(n) ≤ 4 for n below the number of atoms in the universe). Either optimisation alone gives O(log n) amortised.
>
> - **Weighted DSU** (Evaluate Division, LC 399): store `weight[x]` = value of x relative to its parent; `find` multiplies weights along the path while compressing. Answers `a / b` in near O(1). Same idea handles parity ("is the distance between them odd?").
> - **Offline queries sorted by threshold** (Checking Existence of Edge Length Limited Paths, LC 1697): sort edges and queries by limit, add edges as the limit grows, answer each query with one find. A common FAANG hard.
> - **DSU with rollback** (union by rank, no compression) supports undo, which powers offline dynamic connectivity with deletions.

### Practice

- [Find if Path Exists in Graph](https://leetcode.com/problems/find-if-path-exists-in-graph/) — Easy
- [Number of Provinces](https://leetcode.com/problems/number-of-provinces/) — Medium
- [Redundant Connection](https://leetcode.com/problems/redundant-connection/) — Medium
- [Number of Operations to Make Network Connected](https://leetcode.com/problems/number-of-operations-to-make-network-connected/) — Medium
- [Satisfiability of Equality Equations](https://leetcode.com/problems/satisfiability-of-equality-equations/) — Medium
- [Accounts Merge](https://leetcode.com/problems/accounts-merge/) — Medium
- [Most Stones Removed with Same Row or Column](https://leetcode.com/problems/most-stones-removed-with-same-row-or-column/) — Medium
- [Smallest String With Swaps](https://leetcode.com/problems/smallest-string-with-swaps/) — Medium
- [Swim in Rising Water](https://leetcode.com/problems/swim-in-rising-water/) — Hard

> [!REMEMBER]
> - DSU = forest of trees; same root = same group.
> - Path compression + union by rank → amortised O(α(n)), effectively O(1).
> - `unite` returning false means the edge closes a cycle; components = n − successful unions.

### Check yourself
- What two optimisations make DSU nearly O(1) per operation? :: Path compression in find and union by rank (or size).
- How does DSU detect a cycle in an undirected graph? :: An edge whose endpoints already have the same root closes a cycle.
- How do you count components with DSU? :: Start at n and decrement on every successful union.
- What can DSU not handle directly? :: Deleting edges/splitting groups; reverse time and add edges instead.
- In Accounts Merge, what do you union? :: Account indices that share any email (via an email → account map).

### Flashcards
- Signal: edges arrive one by one, "are these connected?" → which pattern? :: Union-Find with path compression + union by rank.
- Signal: find the extra edge that creates a cycle in an undirected graph → which pattern? :: Union-Find: first edge whose endpoints share a root.
- Signal: merge records sharing a common attribute (email, row, column) → which pattern? :: Union-Find over entities linked by the shared attribute.
- Signal: equalities and inequalities between variables, consistent? → which pattern? :: Union all equalities, then verify inequalities are across groups.
- Signal: minimum spanning tree from an edge list → which pattern? :: Kruskal: sort edges by weight, union if not already connected.
- Amortised cost of DSU operations? :: O(α(n)), effectively constant.

# 23. Shortest paths and MST
<!-- mins: 15 | tags: dsa, patterns, graphs, dijkstra, bellman-ford, mst -->

> [!TLDR]
> Signal: weighted edges + "minimum cost/time", "at most k stops", "connect all points cheaply". Pattern: Dijkstra (weights ≥ 0), Bellman-Ford (negative weights or edge limits), Floyd-Warshall (all pairs, small n), MST (Kruskal/Prim).
> Key insight: with non-negative weights, the closest unfinished node can never be improved later, so a min-heap finalises nodes in order of distance.

> [!DEF] Edge relaxation
> The basic update step of shortest-path algorithms: for an edge u → v with weight w, if the known distance to u plus w is less than the known distance to v, lower v's distance to that value.
> *Example:* dist(u) = 3, w = 2, dist(v) = 9: relaxing sets dist(v) = 5.

> [!DEF] Dijkstra's algorithm
> A single-source shortest-path algorithm for graphs with non-negative edge weights: repeatedly take the unfinished node with the smallest known distance (using a min-heap), declare that distance final, and relax its outgoing edges. O((V + E) log V) with a binary heap.

> [!DEF] Bellman-Ford algorithm
> A single-source shortest-path algorithm that relaxes every edge in rounds; after round i, every shortest path using at most i edges is correct, so V − 1 rounds suffice. It handles negative weights and detects negative cycles (loops whose total weight is below zero), at O(V·E) cost.

> [!DEF] Minimum spanning tree (MST)
> In a connected, undirected, weighted graph, a set of edges that connects all nodes without any cycle and has the smallest possible total weight. With V nodes it has exactly V − 1 edges.
> *Example:* for a triangle with edge weights 1, 2, 3, the MST is the edges of weight 1 and 2 (total 3).

BFS solves shortest paths when every edge costs the same. Real costs differ: travel times, prices, probabilities. Dijkstra handles non-negative weights, Bellman-Ford handles negative weights and "at most k edges", Floyd-Warshall gives all pairs on small graphs. Minimum spanning trees answer a different question: the cheapest way to connect everything.

## When to reach for it

> [!KEY] Signals for weighted shortest paths and MST
> - **Weighted** edges and "minimum cost/time/effort" from a source: Dijkstra (weights ≥ 0).
> - "Cheapest with **at most k stops/edges**": Bellman-Ford limited to k+1 rounds (or BFS by levels with costs).
> - Negative edge weights or detecting a negative cycle: Bellman-Ford.
> - **All pairs** shortest distances with n ≤ ~400: Floyd-Warshall O(n^3).
> - "Minimum cost to **connect all** points/cities": MST (Kruskal or Prim).
> - Path cost is a max or product (min effort, max probability): Dijkstra with a modified relaxation still works when costs are monotone along a path.

## Core idea

**Dijkstra** is BFS with a priority queue. Always expand the unfinished node with the smallest known distance. With non-negative weights, no later path can reach it more cheaply (any other path already costs at least as much before its last edge). So its distance is final when popped. O((V + E) log V).

**Why negative edges break it:** A→B (2), A→C (5), C→B (−4). Dijkstra pops B with distance 2 and finalises it, but A→C→B costs 1. The "nothing later can be cheaper" argument relied on weights being ≥ 0.

**Bellman-Ford** relaxes *every* edge, V−1 times. After round i, all shortest paths using at most i edges are correct. That "round = number of edges" property is exactly what "at most k stops" needs. O(V·E).

> [!DEF] Floyd-Warshall algorithm
> An all-pairs shortest-path algorithm on a distance matrix: for each node k in turn, it checks whether going through k shortens the path between every pair (i, j). O(n^3) time and O(n^2) memory, so only for small graphs.

**Floyd-Warshall:** `dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])` with k as the **outermost** loop (allowing intermediate nodes 0..k).

> [!DEF] Cut property
> For any split of a graph's nodes into two non-empty sides (a cut), the lightest edge crossing between the sides belongs to some minimum spanning tree. It is why greedily adding cheapest safe edges builds an MST.

**MST.** Kruskal: sort edges by weight, add each edge that joins two different components (DSU). Prim: grow one tree, always adding the cheapest edge leaving it (heap). Both are correct by the cut property: the lightest edge crossing any cut belongs to some MST.

## Template

```cpp
// Dijkstra: adj[u] = {(v, w)}, returns distances from src
vector<long long> dijkstra(int src, const vector<vector<pair<int, int>>>& adj) {
    int n = adj.size();
    vector<long long> dist(n, LLONG_MAX);
    using P = pair<long long, int>;                        // (distance, node)
    priority_queue<P, vector<P>, greater<P>> pq;           // min-heap
    dist[src] = 0; pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;                         // stale entry, skip
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) {                         // relax edge u -> v
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
    }
    return dist;
}

// Floyd-Warshall (n small): d[i][j] initialised to edge weight, INF, or 0 on diagonal
for (int k = 0; k < n; ++k)
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j)
            if (d[i][k] < INF && d[k][j] < INF)
                d[i][j] = min(d[i][j], d[i][k] + d[k][j]);
```

## Worked example

**Network Delay Time** ([LeetCode 743](https://leetcode.com/problems/network-delay-time/)): directed weighted edges `(u, v, w)`, signal sent from k. Time until all n nodes receive it, or −1.

Brute force: explore all paths with DFS and keep minimums: exponential.

Insight: each node receives the signal at its shortest-path distance from k. Weights are non-negative, so Dijkstra. The answer is the maximum of all distances (the last node to hear it).

```cpp
int networkDelayTime(vector<vector<int>>& times, int n, int k) {
    vector<vector<pair<int, int>>> adj(n + 1);
    for (auto& t : times) adj[t[0]].push_back({t[1], t[2]});
    auto dist = dijkstra(k, adj);                 // template above
    long long ans = 0;
    for (int v = 1; v <= n; ++v) {
        if (dist[v] == LLONG_MAX) return -1;      // unreachable
        ans = max(ans, dist[v]);
    }
    return (int)ans;
}
```

```text
times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2
pop (0,2):  relax 1 -> 1, 3 -> 1           pq {(1,1),(1,3)}
pop (1,1):  no outgoing edges
pop (1,3):  relax 4 -> 2                   pq {(2,4)}
pop (2,4):  done
dist: 1:1  2:0  3:1  4:2   -> answer max = 2
```

```diagram
{"type":"graph","title":"Dijkstra from k = 2 (Network Delay Time)","nodes":[{"id":"2","x":0,"y":1},{"id":"1","x":1.6,"y":0},{"id":"3","x":1.6,"y":2},{"id":"4","x":3.2,"y":2}],
 "edges":[{"from":"2","to":"1","w":1,"directed":true},{"from":"2","to":"3","w":1,"directed":true},{"from":"3","to":"4","w":1,"directed":true}],
 "steps":[
  {"hl":["2"],"notes":{"2":"0","1":"∞","3":"∞","4":"∞"},"note":"dist(2) = 0, every other node ∞. Heap = {(0, 2)}."},
  {"done":["2"],"hl":["1","3"],"hlEdges":[["2","1"],["2","3"]],"notes":{"2":"0","1":"1","3":"1","4":"∞"},"note":"Pop (0, 2): final. Relax 2→1 and 2→3: both improve to 1. Heap = {(1, 1), (1, 3)}."},
  {"done":["2","1"],"hl":["3"],"notes":{"2":"0","1":"1","3":"1","4":"∞"},"note":"Pop (1, 1): the smallest tentative distance, so no other route can beat it (weights ≥ 0). Node 1 has no outgoing edges."},
  {"done":["2","1","3"],"hl":["4"],"hlEdges":[["2","3"],["3","4"]],"notes":{"2":"0","1":"1","3":"1","4":"2"},"note":"Pop (1, 3): final. Relax 3→4: ∞ → 2. Heap = {(2, 4)}."},
  {"done":["2","1","3","4"],"hlEdges":[["2","1"],["2","3"],["3","4"]],"notes":{"2":"0","1":"1","3":"1","4":"2"},"note":"Pop (2, 4): final. All reachable; the last node hears the signal at max(dist) = 2. Highlighted edges form the shortest-path tree."}]}
```

**At most k stops: Cheapest Flights Within K Stops.** Plain Dijkstra may finalise a cheap path that uses too many stops. Bellman-Ford with k+1 rounds respects the edge limit. Copy the array each round so a round only extends paths by one edge.

```cpp
int findCheapestPrice(int n, vector<vector<int>>& flights, int src, int dst, int k) {
    const int INF = 1e9;
    vector<int> dist(n, INF);
    dist[src] = 0;
    for (int round = 0; round <= k; ++round) {      // k stops = at most k+1 edges
        vector<int> next = dist;                    // read old, write new
        for (auto& f : flights)
            if (dist[f[0]] != INF && dist[f[0]] + f[2] < next[f[1]])
                next[f[1]] = dist[f[0]] + f[2];
        dist = next;
    }
    return dist[dst] == INF ? -1 : dist[dst];
}
```

## Variations & traps

- **Path With Minimum Effort:** cost of a path = max edge along it; Dijkstra with `max(d, w)` instead of `d + w`. (Or binary search on the answer + BFS, or DSU.)
- **Path with Maximum Probability:** max-heap with products (all ≤ 1, so monotone).
- **Swim in Rising Water:** Dijkstra where the cost is the max elevation so far.
- **Min Cost to Connect All Points:** dense graph; Prim's O(n^2) without a heap is ideal.
- **Number of Ways to Arrive at Destination:** Dijkstra plus a count array updated on equal-distance relaxations (use modulo).
- **0-1 weights:** deque BFS is O(V + E).
- **Negative cycle detection:** if a V-th Bellman-Ford round still relaxes an edge, a negative cycle is reachable.

> [!PITFALL] Traps
> - **Stale entries:** without `if (d > dist[u]) continue`, Dijkstra still works but can be much slower.
> - **Overflow:** use `long long` distances, and never add to an `INF` sentinel.
> - **Negative weights with Dijkstra:** silently wrong answers; use Bellman-Ford.
> - **Bellman-Ford without copying:** relaxing in place lets one round chain several edges, breaking "at most k stops".
> - **Floyd-Warshall loop order:** k must be the outermost loop.

> [!DEEP] Proofs and complexity details
> **Dijkstra invariant:** when u is popped with distance d, every node already finished has distance ≤ d, and any path to u that leaves the finished set first reaches some unfinished node x with tentative distance ≥ d, then adds non-negative weights. So no path beats d. With a binary heap and lazy deletion: O((V + E) log V); with a Fibonacci heap O(E + V log V) (theory only).
>
> - **K stops with Dijkstra** works only if the state is (node, stops used), because a cheaper path with more stops must not block a pricier path with fewer.
> - **Cut property (MST):** for any cut, the lightest crossing edge is in some MST; otherwise swapping it into an MST across that cut lowers the cost. Kruskal and Prim are both repeated applications. Kruskal is O(E log E); Prim with an array is O(V^2), best for dense complete graphs like "connect all points".
> - **Johnson's algorithm** reweights edges with Bellman-Ford potentials so Dijkstra can run from every node with negative edges: O(VE log V).

### Practice

- [Network Delay Time](https://leetcode.com/problems/network-delay-time/) — Medium
- [Path with Maximum Probability](https://leetcode.com/problems/path-with-maximum-probability/) — Medium
- [Path With Minimum Effort](https://leetcode.com/problems/path-with-minimum-effort/) — Medium
- [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/) — Medium
- [Min Cost to Connect All Points](https://leetcode.com/problems/min-cost-to-connect-all-points/) — Medium
- [Find the City With the Smallest Number of Neighbors at a Threshold Distance](https://leetcode.com/problems/find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance/) — Medium
- [Number of Ways to Arrive at Destination](https://leetcode.com/problems/number-of-ways-to-arrive-at-destination/) — Medium
- [Swim in Rising Water](https://leetcode.com/problems/swim-in-rising-water/) — Hard
- [Minimum Cost to Make at Least One Valid Path in a Grid](https://leetcode.com/problems/minimum-cost-to-make-at-least-one-valid-path-in-a-grid/) — Hard

> [!REMEMBER]
> - Non-negative weights → Dijkstra with a min-heap; skip stale entries.
> - Negative weights or "at most k edges" → Bellman-Ford rounds (copy the array each round).
> - Connect everything cheaply → MST: Kruskal (sort + DSU) or Prim (heap / O(n^2)).

### Check yourself
- Why can Dijkstra finalise a node when it is popped? :: With non-negative weights, every other route already costs at least the popped distance before adding more edges.
- Give a tiny example where Dijkstra fails with a negative edge. :: A→B 2, A→C 5, C→B −4: Dijkstra fixes B at 2, but A→C→B costs 1.
- Why does Cheapest Flights use Bellman-Ford with a copied array? :: Each round must extend paths by exactly one edge; copying prevents using edges relaxed in the same round, enforcing the stop limit.
- In Floyd-Warshall, which loop must be outermost? :: The intermediate node k.
- Kruskal vs Prim: what does each need? :: Kruskal: sorted edges + DSU (good for sparse). Prim: heap or O(n^2) array, grows one tree (good for dense).

### Flashcards
- Signal: minimum cost path with non-negative weights → which pattern? :: Dijkstra with a min-heap and stale-entry skipping.
- Signal: cheapest path with at most k edges/stops → which pattern? :: Bellman-Ford limited to k+1 rounds (copy array each round).
- Signal: all-pairs shortest paths, n ≤ 400 → which pattern? :: Floyd-Warshall, O(n^3), k outermost.
- Signal: minimum total cost to connect all nodes → which pattern? :: Minimum spanning tree (Kruskal with DSU or Prim with heap).
- Signal: path cost is the maximum edge on the path → which pattern? :: Dijkstra with max instead of sum (or binary search + BFS, or DSU).
- Signal: negative edge weights present → which pattern? :: Bellman-Ford (Dijkstra is incorrect).

# 24. Backtracking
<!-- mins: 15 | tags: dsa, patterns, backtracking, recursion -->

> [!TLDR]
> Signal: "return ALL subsets / permutations / combinations / partitions / placements", small n (≤ ~20). Pattern: backtracking, a DFS over a decision tree with one mutable path.
> Key insight: choose → explore → unchoose keeps a single path in memory, a start index stops reordered duplicates, and pruning cuts whole subtrees the moment a partial answer cannot succeed.

> [!DEF] Backtracking
> A search method that builds a candidate answer one choice at a time, recursing after each choice and undoing it afterwards, and abandons a partial candidate as soon as it cannot lead to a valid answer. It is a DFS over all possible sequences of choices.
> *Example:* listing subsets of [1, 2]: choose 1 → choose 2 → record [1, 2] → undo 2 → record [1] → undo 1 → ...

> [!DEF] Decision tree
> A tree that represents a search: each node is a partial candidate, each edge is one choice, and each leaf is a complete candidate (or a dead end). Backtracking walks this tree depth-first without ever storing it.
> *Example:* for subsets of n items, each level decides "take item i or not", giving 2^n leaves.

> [!DEF] Pruning
> Skipping an entire subtree of a search because a quick test proves no answer can be found inside it, which can shrink exponential searches dramatically.
> *Example:* with sorted positive candidates, once the next candidate exceeds the remaining target, every later one does too, so the loop stops.

Backtracking is a disciplined brute force. It builds a candidate one choice at a time, and abandons a partial candidate the moment it cannot lead to a valid answer. When a problem asks for **all** solutions, exponential time is unavoidable; backtracking makes it as small as possible.

## When to reach for it

> [!KEY] Signals for backtracking
> - "Return **all** subsets / permutations / combinations / partitions / valid configurations".
> - Constraint puzzles: N-Queens, Sudoku, word search in a grid.
> - Small n (≤ ~15–20) with an exponential output or search space.
> - "Does any arrangement exist?" where no polynomial structure is apparent (and n is small).
> - If the question asks only for a **count** or **optimum** and subproblems repeat, consider DP instead.

## Core idea

Picture a **decision tree**: each level makes one choice, each leaf is a complete candidate. Backtracking is a DFS over this tree with a single mutable `path`:

1. **Choose:** add an option to the path.
2. **Explore:** recurse to make the next decision.
3. **Unchoose:** remove the option, restoring state for the next sibling.

**Pruning** cuts whole subtrees: if the partial sum already exceeds the target (with sorted positive inputs), no extension can fix it. Good pruning is the difference between TLE and AC.

Three shapes cover most problems:

- **Subsets/combinations:** pass a `start` index so you only choose later elements. This prevents generating the same set in different orders.
- **Permutations:** every position can take any unused element: a `used[]` array.
- **Partitioning:** choose where the next piece ends (palindrome partitioning, IP addresses).

Complexity: subsets O(n·2^n), permutations O(n·n!), dominated by output size.

## Template

```cpp
vector<vector<int>> res;
vector<int> path;

void backtrack(const vector<int>& nums, int start /*, remaining state */) {
    if (/* path is a complete answer */ true) {
        res.push_back(path);           // record (for subsets: record at every node)
        // return;                     // return if answers can't be extended
    }
    for (int i = start; i < (int)nums.size(); ++i) {
        // if (i > start && nums[i] == nums[i-1]) continue;  // skip duplicates (sorted)
        // if (cannot lead to an answer) break / continue;    // prune
        path.push_back(nums[i]);       // choose
        backtrack(nums, i + 1);        // explore (i to allow reuse, i+1 to forbid)
        path.pop_back();               // unchoose
    }
}

// Permutations: any unused element at each position
void permute(const vector<int>& nums, vector<bool>& used) {
    if (path.size() == nums.size()) { res.push_back(path); return; }
    for (int i = 0; i < (int)nums.size(); ++i) {
        if (used[i]) continue;
        used[i] = true; path.push_back(nums[i]);
        permute(nums, used);
        path.pop_back(); used[i] = false;
    }
}
```

## Worked example

**Combination Sum** ([LeetCode 39](https://leetcode.com/problems/combination-sum/)): distinct positive candidates, each usable unlimited times; return all unique combinations summing to target.

Brute force: enumerate all multisets up to some size: unbounded and full of duplicates like [2,3,2] vs [2,2,3].

Insight: generate each combination in **non-decreasing index order**. At each step choose an index `i ≥ start`; recurse with `start = i` (reuse allowed). This yields each multiset exactly once. Sort candidates so that once `c[i] > remain`, every later candidate is too: break.

```cpp
class Solution {
    vector<vector<int>> res;
    vector<int> path;
    void dfs(const vector<int>& c, int start, int remain) {
        if (remain == 0) { res.push_back(path); return; }
        for (int i = start; i < (int)c.size() && c[i] <= remain; ++i) { // prune by sort
            path.push_back(c[i]);
            dfs(c, i, remain - c[i]);      // i, not i+1: same number can repeat
            path.pop_back();
        }
    }
public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());
        dfs(candidates, 0, target);
        return res;
    }
};
```

```text
candidates [2,3,6,7], target 7
[]  remain 7
├─ 2  remain 5
│  ├─ 2  remain 3
│  │  ├─ 2 remain 1 -> next 2 > 1, break
│  │  └─ 3 remain 0 -> record [2,2,3]
│  └─ 3  remain 2 -> 3 > 2, break
├─ 3  remain 4
│  └─ 3  remain 1 -> break
├─ 6  remain 1 -> break
└─ 7  remain 0 -> record [7]
answer [[2,2,3],[7]]
```

```diagram
{"type":"tree","title":"Combination Sum [2,3,6,7], target 7: choose / explore / unchoose","root":{"id":"r","label":"[]","sub":"rem 7","children":[
  {"id":"a","label":"+2","sub":"rem 5","children":[
    {"id":"aa","label":"+2","sub":"rem 3","children":[{"id":"aaa","label":"+2","sub":"rem 1"},{"id":"aab","label":"+3","sub":"rem 0"}]},
    {"id":"ab","label":"+3","sub":"rem 2"}]},
  {"id":"b","label":"+3","sub":"rem 4","children":[{"id":"bb","label":"+3","sub":"rem 1"}]},
  {"id":"c","label":"+6","sub":"rem 1"},
  {"id":"d","label":"+7","sub":"rem 0"}]},
 "steps":[
  {"hl":["r"],"note":"path = [], remain 7, start = 0. The loop will try candidates 2, 3, 6, 7 in sorted order."},
  {"hl":["r","a","aa"],"note":"Choose 2 (start stays 0, reuse allowed), then choose 2 again: path [2,2], remain 3."},
  {"hl":["r","a","aa"],"dim":["aaa"],"note":"Choose 2: path [2,2,2], remain 1. The smallest candidate 2 > 1, so the loop breaks at once. Dead end: unchoose 2."},
  {"hl":["r","a","aa","aab"],"ok":["aab"],"note":"Choose 3: remain 0, record [2,2,3]. Unchoose 3; next candidate 6 > 3, break. Unchoose back to [2]."},
  {"hl":["r","a","ab"],"ok":["aab"],"dim":["aaa","ab"],"note":"At [2] (remain 5), choose 3: [2,3], remain 2. Loop starts at index 1 (3 > 2): dead. Then 6 > 5 breaks the loop at [2]."},
  {"hl":["r","b","bb"],"ok":["aab"],"dim":["aaa","ab","bb"],"note":"Back at the root, choose 3 (start = 1, so 2 is never reconsidered: no [3,2,2] duplicate). [3,3] has remain 1: dead."},
  {"hl":["r","c","d"],"ok":["aab","d"],"dim":["aaa","ab","bb","c"],"note":"Choose 6: remain 1, dead. Choose 7: remain 0, record [7]."},
  {"ok":["aab","d"],"dim":["aaa","ab","bb","c"],"note":"Answer [[2,2,3],[7]]. Sorting + break pruned every branch whose next candidate already exceeded the remainder."}]}
```

## Variations & traps

- **Subsets:** record `path` at every node, not only leaves.
- **Subsets II / Combination Sum II / Permutations II (duplicates in input):** sort; skip `nums[i] == nums[i-1]` when `i > start` (same level). For permutations: skip if equal to the previous and the previous is unused.
- **Palindrome Partitioning:** choose the end of the next piece; only recurse if `s[start..end]` is a palindrome (precompute a DP table to check in O(1)).
- **N-Queens:** place one queen per row; track used columns, diagonals `r - c` and anti-diagonals `r + c` in boolean arrays for O(1) checks.
- **Word Search:** DFS from each cell; mark the cell (e.g. `'#'`) before recursing and restore it after. Forgetting to restore breaks other starting points.
- **Generate Parentheses:** add `(` while `open < n`, add `)` while `close < open`; invalid prefixes are never built.
- **Copy cost:** `res.push_back(path)` copies; that is part of the output cost.

> [!PITFALL] Traps
> - **Forgetting to unchoose:** the path (or `used[]`, or a grid mark) leaks into sibling branches.
> - **Word Search restore:** mark the cell (e.g. `'#'`) before recursing and restore it after; forgetting breaks other starting points.
> - **Passing vectors by value** in each call silently multiplies cost; pass by reference and undo.
> - **Duplicate-skip at the wrong level:** `i > start && a[i] == a[i-1]` skips equal *siblings*; writing `i > 0` also skips valid deeper picks like [1,1,2].
> - **`i` vs `i + 1`:** recursing with `i` allows reuse (Combination Sum), `i + 1` forbids it (Combination Sum II, subsets).

> [!DEEP] Counting the tree, and pruning like an expert
> Cost ≈ (number of tree nodes) × (work per node). Subsets: 2^n leaves; permutations: n! leaves but ~e·n! nodes; Combination Sum: bounded by the number of multisets ≤ target, which is why sorting + break matters so much.
>
> - **Order choices well:** try the most constrained position first (Sudoku: the cell with fewest options). This "fail-first" heuristic can shrink the tree by orders of magnitude.
> - **Bitmasks** replace `used[]`/column sets with integers: N-Queens with `cols | diag1 | diag2` masks counts all solutions for n = 14 in well under a second.
> - **Meet in the middle:** for n ≈ 40 subset-sum style questions, enumerate 2^20 sums of each half and combine with sorting/two pointers (Partition Array Into Two Arrays to Minimize Sum Difference, LC 2035).
> - **Backtracking vs DP:** if two different paths reach the same remaining state (index, remain) and you only need a count/optimum, memoise: that is DP. Listing all answers cannot be memoised away.

### Practice

- [Subsets](https://leetcode.com/problems/subsets/) — Medium
- [Permutations](https://leetcode.com/problems/permutations/) — Medium
- [Combination Sum](https://leetcode.com/problems/combination-sum/) — Medium
- [Subsets II](https://leetcode.com/problems/subsets-ii/) — Medium
- [Combination Sum II](https://leetcode.com/problems/combination-sum-ii/) — Medium
- [Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) — Medium
- [Letter Combinations of a Phone Number](https://leetcode.com/problems/letter-combinations-of-a-phone-number/) — Medium
- [Word Search](https://leetcode.com/problems/word-search/) — Medium
- [Palindrome Partitioning](https://leetcode.com/problems/palindrome-partitioning/) — Medium
- [N-Queens](https://leetcode.com/problems/n-queens/) — Hard

> [!REMEMBER]
> - Choose → explore → unchoose on one shared path.
> - Start index for combinations/subsets; `used[]` for permutations; skip equal siblings after sorting.
> - Prune early (sorted break, constraint sets); cost is driven by the size of the decision tree.

### Check yourself
- What are the three steps of every backtracking call? :: Choose (modify state), explore (recurse), unchoose (restore state).
- How do you avoid generating the same combination in different orders? :: Pass a start index and only choose elements at or after it.
- How do you skip duplicates when the input has repeated values? :: Sort, then skip `nums[i] == nums[i-1]` when `i > start` (same tree level).
- In N-Queens, how do you check diagonals in O(1)? :: Mark `r - c` (offset by n) for one diagonal direction and `r + c` for the other.
- When should you consider DP instead of backtracking? :: When only a count or optimum is needed and subproblems repeat.

### Flashcards
- Signal: "return all subsets/combinations/permutations" → which pattern? :: Backtracking: choose, explore, unchoose.
- Signal: all combinations summing to target, reuse allowed → which pattern? :: Backtracking with start index i (not i+1) and sorted pruning.
- Signal: input has duplicates, results must be unique → which pattern? :: Sort + skip equal siblings (`i > start && a[i] == a[i-1]`).
- Signal: place n items with mutual conflicts (queens) → which pattern? :: Backtracking row by row with O(1) conflict sets.
- Signal: find a word along adjacent grid cells → which pattern? :: DFS backtracking with in-place visited mark and restore.
- Signal: split a string into valid pieces, list all ways → which pattern? :: Partition backtracking: choose the end of the next piece.

# 25. Greedy
<!-- mins: 13 | tags: dsa, patterns, greedy -->

> [!TLDR]
> Signal: scheduling, reachability (jumps, fuel), circular gains/costs, or sorting reveals an obvious processing order. Pattern: greedy, one locally best choice per step, never undone.
> Key insight: greedy is only correct when the greedy choice can always be part of some optimal solution; prove it with an exchange argument, and if a tiny counterexample exists, switch to DP.

> [!DEF] Greedy algorithm
> An algorithm that builds a solution step by step, each time taking the option that looks best right now according to a fixed rule, and never revisiting a choice. It is fast and simple, but correct only for problems where local best choices provably add up to a global optimum.
> *Example:* to make 6 from coins {1, 5}, take 5 then 1; with coins {1, 3, 4} the same rule gives 4+1+1, while 3+3 is better.

> [!DEF] Greedy-choice property
> The property a problem must have for greedy to be correct: some optimal solution includes the greedy first choice, and after making it, what remains is a smaller problem of the same kind.

A greedy algorithm makes the locally best choice at each step and never reconsiders. When it works, it is the simplest and fastest solution. The danger is that it often *looks* right and is wrong, so the real skill is convincing yourself (and the interviewer) that the local choice is safe.

## When to reach for it

> [!KEY] Signals for greedy
> - Scheduling: maximum non-overlapping intervals, minimum arrows, meeting choices.
> - "Can you reach the end?", "minimum jumps", "minimum refuels" style reachability.
> - A circular route with gains and costs (gas station).
> - Problems where sorting reveals an obvious order to process items (assign cookies, boats, two-city costs).
> - Counting/arrangement with frequencies (task scheduler, reorganise string).
> - **Red flags against greedy:** a small counterexample beats it (coin change with coins {1, 3, 4}, amount 6: greedy 4+1+1, optimal 3+3). Then think DP.

## Core idea

Greedy is correct when **the greedy choice can always be part of some optimal solution**, and after making it the remaining problem has the same form.

**Exchange argument** (the standard proof): take any optimal solution. If it differs from the greedy choice at the first step, swap its choice for the greedy one and show the result is still valid and no worse. Repeating this transforms the optimal solution into the greedy one, so greedy is optimal.

Example, interval scheduling by earliest end: an optimal set's first interval ends at time e ≥ greedy's first end g. Replace it with greedy's interval; everything after it still starts after e ≥ g, so there is no new overlap. Same count, so greedy is optimal.

Practical routine: (1) propose a rule, (2) try to break it with 2–3 tiny cases, (3) sketch the exchange argument or an invariant.

## Template

```cpp
// Generic greedy skeleton: sort by the key that makes the local choice safe,
// then scan once, keeping a small amount of state.
sort(items.begin(), items.end(), byKey);
State s = initial;
for (auto& it : items) {
    if (canTake(s, it)) take(s, it);     // locally best, never undone
}

// Jump Game: can you reach the last index?
bool canJump(vector<int>& a) {
    int reach = 0;                              // farthest index reachable so far
    for (int i = 0; i < (int)a.size(); ++i) {
        if (i > reach) return false;            // stuck before i
        reach = max(reach, i + a[i]);
    }
    return true;
}

// Jump Game II: minimum jumps, BFS by levels without a queue
int jump(vector<int>& a) {
    int jumps = 0, curEnd = 0, farthest = 0;
    for (int i = 0; i + 1 < (int)a.size(); ++i) {
        farthest = max(farthest, i + a[i]);
        if (i == curEnd) { ++jumps; curEnd = farthest; }   // must jump to go further
    }
    return jumps;
}
```

## Worked example

**Gas Station** ([LeetCode 134](https://leetcode.com/problems/gas-station/)): circular route, `gas[i]` gained at station i, `cost[i]` to drive to i+1. Return the unique start index that completes the circuit, or −1.

Brute force: simulate from every start: O(n^2).

Two observations:

1. If `sum(gas) < sum(cost)`, no start works. If it is ≥, some start works (the problem guarantees uniqueness).
2. If starting at s you first run out at station i, then **no station between s and i** can be a valid start either. You reached each of them with tank ≥ 0; starting there fresh with tank 0 is no better. So jump the candidate to i+1.

That gives one pass: O(n), O(1).

```cpp
int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
    int total = 0, tank = 0, start = 0;
    for (int i = 0; i < (int)gas.size(); ++i) {
        int diff = gas[i] - cost[i];
        total += diff;
        tank += diff;
        if (tank < 0) {            // can't reach i+1 from start: skip s..i entirely
            start = i + 1;
            tank = 0;
        }
    }
    return total >= 0 ? start : -1;
}
```

```text
gas  = [1,2,3,4,5], cost = [3,4,5,1,2]
diff = [-2,-2,-2,3,3]
i=0 tank -2 < 0 -> start 1, tank 0
i=1 tank -2 < 0 -> start 2, tank 0
i=2 tank -2 < 0 -> start 3, tank 0
i=3 tank 3
i=4 tank 6
total = 0 >= 0 -> answer 3
```

```diagram
{"type":"array","title":"Gas Station: diff = gas − cost = [-2,-2,-2,3,3]","rows":[{"label":"diff","cells":[-2,-2,-2,3,3]},{"label":"tank","cells":[]}],
 "steps":[
  {"rows":[{"label":"diff","cells":[-2,-2,-2,3,3]},{"label":"tank","cells":[-2]}],"pointers":[{"at":0,"label":"start, i"}],"note":"Candidate start 0. After station 0 the tank is −2 < 0: we cannot even reach station 1."},
  {"rows":[{"label":"diff","cells":[-2,-2,-2,3,3],"bad":[0]},{"label":"tank","cells":["-",-2]}],"pointers":[{"at":1,"label":"start, i"}],"note":"Jump start to 1, tank = 0. Station 1 also leaves −2: fail again."},
  {"rows":[{"label":"diff","cells":[-2,-2,-2,3,3],"bad":[0,1]},{"label":"tank","cells":["-","-",-2]}],"pointers":[{"at":2,"label":"start, i"}],"note":"Start 2 fails the same way. Key fact: every station between a failed start and its failure point would fail too, so none is retried."},
  {"rows":[{"label":"diff","cells":[-2,-2,-2,3,3],"bad":[0,1,2],"ok":[3]},{"label":"tank","cells":["-","-","-",3]}],"pointers":[{"at":3,"label":"start, i"}],"window":{"from":3,"to":3,"label":"tank 3"},"note":"Start 3, tank = 3 ≥ 0: keep driving."},
  {"rows":[{"label":"diff","cells":[-2,-2,-2,3,3],"bad":[0,1,2],"ok":[3,4]},{"label":"tank","cells":["-","-","-",3,6]}],"pointers":[{"at":3,"label":"start"},{"at":4,"label":"i"}],"window":{"from":3,"to":4,"label":"tank 6"},"note":"Station 4: tank = 6. The scan ends with start = 3."},
  {"rows":[{"label":"diff","cells":[-2,-2,-2,3,3],"ok":[3,4,0,1,2]},{"label":"tank","cells":[4,2,0,3,6]}],"pointers":[{"at":3,"label":"answer"}],"note":"total = sum(diff) = 0 ≥ 0, so a full circuit exists and it must start at 3: tank 3, 6, then 4, 2, 0 around the loop. One pass, O(n)."}]}
```

## Variations & traps

- **Task Scheduler:** the most frequent task dictates the frame: `max(n_tasks, (maxFreq - 1) * (gap + 1) + countOfMaxFreq)`.
- **Partition Labels:** record each letter's last index; extend the current piece's end to the max last index seen; cut when `i == end`.
- **Hand of Straights:** always start a group at the smallest remaining card (ordered map of counts).
- **Maximum Subarray (Kadane):** greedy/DP hybrid: drop the running prefix when it goes negative.
- **Candy:** two passes (left-to-right for rising slopes, right-to-left for falling), take the max.
- **Valid Parenthesis String:** track the range `[lo, hi]` of possible open counts.

> [!PITFALL] Traps
> - **Greedy fails:** coin change with arbitrary denominations, 0/1 knapsack (fractional knapsack is greedy). If a quick counterexample exists, switch to DP.
> - **Sort key matters:** interval scheduling sorts by end, not start or length.
> - **"It passed the examples":** greedy bugs hide in cases the examples skip; always try 2–3 adversarial tiny inputs (ties, equal values, one element).
> - **Gas Station without the total check:** the scan always returns some start; only `total >= 0` makes it valid.

> [!DEEP] Proof techniques beyond the exchange argument
> - **Greedy stays ahead:** show by induction that after every step, greedy's partial solution is at least as good as any other algorithm's after the same number of steps (Jump Game II: after k jumps greedy's reach is the maximum possible).
> - **Matroids:** when feasible sets form a matroid (e.g. forests in a graph for MST), "sort by weight, add if still feasible" is provably optimal. This is why Kruskal is greedy and correct.
> - **Greedy + heap** ("regret" greedy): Minimum Number of Refueling Stops (LC 871) and IPO push passed options into a heap and take the best only when forced; you defer the choice instead of committing early. A FAANG favourite.
> - **Gas Station proof:** if total ≥ 0, the start after the last failure has a non-negative running sum to the end, and the deficit from the failed prefix is at most the surplus of the suffix, so it completes the loop.

### Practice

- [Assign Cookies](https://leetcode.com/problems/assign-cookies/) — Easy
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) — Medium
- [Jump Game](https://leetcode.com/problems/jump-game/) — Medium
- [Jump Game II](https://leetcode.com/problems/jump-game-ii/) — Medium
- [Gas Station](https://leetcode.com/problems/gas-station/) — Medium
- [Hand of Straights](https://leetcode.com/problems/hand-of-straights/) — Medium
- [Partition Labels](https://leetcode.com/problems/partition-labels/) — Medium
- [Task Scheduler](https://leetcode.com/problems/task-scheduler/) — Medium
- [Valid Parenthesis String](https://leetcode.com/problems/valid-parenthesis-string/) — Medium
- [Candy](https://leetcode.com/problems/candy/) — Hard

> [!REMEMBER]
> - Greedy = locally best choice, never undone; correct only if that choice fits some optimal solution.
> - Prove with an exchange argument; disprove with a tiny counterexample (then use DP).
> - The sort key is the algorithm: by end for intervals, by farthest reach for jumps.

### Check yourself
- What does an exchange argument prove? :: That any optimal solution can be transformed, step by step, into the greedy one without getting worse, so greedy is optimal.
- In Gas Station, why can you skip all stations between start and the failure point? :: Each was reached with tank ≥ 0; starting at it with tank 0 is no better, so it also fails by the same point.
- Give a coin system where greedy coin change fails. :: Coins {1, 3, 4}, amount 6: greedy gives 4+1+1 (3 coins), optimal is 3+3 (2 coins).
- How does Jump Game II get O(n) without a queue? :: Treat reachable ranges as BFS levels: when i hits the current level's end, jump once and extend to the farthest reach.
- What is the quick routine before committing to greedy? :: Propose a rule, try to break it on tiny cases, then sketch an exchange argument or invariant.

### Flashcards
- Signal: maximise number of non-overlapping intervals → which pattern? :: Greedy by earliest end time (exchange argument).
- Signal: can you reach the end with jump lengths → which pattern? :: Greedy farthest-reach scan.
- Signal: circular route with gains/costs, find the start → which pattern? :: Greedy: reset start after any negative tank; check total ≥ 0.
- Signal: split string so each letter appears in one piece → which pattern? :: Greedy with last-occurrence indices (Partition Labels).
- Signal: greedy rule has a small counterexample → which pattern? :: Dynamic programming instead.
- Signal: tasks with cooldown, minimum total time → which pattern? :: Greedy counting formula around the most frequent task.

# 26. Dynamic programming 1: how to think
<!-- mins: 16 | tags: dsa, patterns, dynamic-programming, recursion -->

> [!TLDR]
> Signal: "number of ways", "min/max cost", "is it possible" over a sequence of choices where the brute-force recursion repeats calls. Pattern: dynamic programming.
> Key insight: define the state in one sentence, write the transition from the LAST decision, then cache it; time = number of states × work per state.

> [!DEF] Dynamic programming (DP)
> A method for problems built from overlapping, smaller subproblems: solve each distinct subproblem once, store its answer, and combine stored answers to solve bigger ones. It turns an exponential recursion into time proportional to the number of distinct subproblems.
> *Example:* Fibonacci by plain recursion makes about 2^n calls; storing fib(0..n) makes it n steps.

> [!DEF] DP state
> The minimal set of parameters that identifies one subproblem in a DP, written as a sentence that says what the stored value means, such as "dp[i] = most money from houses 0..i". The transition is the formula computing a state from smaller states.

> [!DEF] Overlapping subproblems
> The situation where a brute-force recursion calls itself with the same arguments many times, so caching those answers saves work. Without overlap, caching gains nothing (as in merge sort).
> *Example:* rob(4) calls rob(2) twice and rob(1) three times.

> [!DEF] Optimal substructure
> The property that an optimal answer to a problem can be built from optimal answers to its subproblems, so the best overall choice only needs the best result of each smaller piece.
> *Example:* the best robbery of houses 0..i uses the best robbery of 0..i−1 or of 0..i−2.

Dynamic programming is recursion that refuses to solve the same subproblem twice. It feels mysterious because people jump straight to the table. Instead, derive it: write the brute-force recursion, notice repeated calls, cache them, then (optionally) turn the cache into a loop.

## When to reach for it

> [!KEY] Signals for dynamic programming
> - "**Number of ways**", "**minimum/maximum** cost/profit/length", "is it possible" over sequences of choices.
> - Each decision affects later options (take/skip, split here, step 1 or 2).
> - The brute-force recursion makes **overlapping** calls (the same arguments recur).
> - **Optimal substructure:** the best answer for a problem is built from best answers to smaller ones.
> - Greedy has a counterexample. Constraints like n ≤ 1000–5000 suggest O(n^2) DP; n ≤ 10^5 suggests O(n) or O(n log n) DP.

## Core idea

**The DP recipe:**

1. **State:** define `dp[i]` *in words*. "dp[i] = max money robbing houses 0..i." If you cannot say it in one sentence, the state is wrong.
2. **Transition:** consider the **last decision**. For house i: rob it (`dp[i-2] + a[i]`) or skip it (`dp[i-1]`). `dp[i]` = best of the options.
3. **Base cases:** the smallest states you can answer directly.
4. **Order:** compute states so dependencies are ready (usually increasing i).
5. **Answer:** which state holds the final answer (`dp[n-1]`, or max over all).
6. **Optimise space:** if `dp[i]` only uses the last few states, keep only those.

> [!DEF] Memoisation
> Top-down DP: keep the natural recursion but store each call's result in a table keyed by its arguments (the memo), and return the stored result whenever the same arguments come up again.
> *Example:* memo[i] = −1 means "not computed yet"; otherwise return memo[i] directly.

> [!DEF] Tabulation
> Bottom-up DP: fill a table of answers in an order where every state's dependencies are already filled (usually increasing index), using loops instead of recursion.
> *Example:* for i from 2 to n: dp[i] = max(dp[i−1], dp[i−2] + a[i]).

**The four stages:**

- **Recursion:** correct but exponential because subproblems repeat.
- **Memoisation (top-down):** same recursion plus a cache. Each state is solved once: time = states × work per state.
- **Tabulation (bottom-up):** fill an array in dependency order. No recursion overhead or stack limits.
- **Space optimisation:** rolling variables or a single row.

Memoisation is easier to derive and only visits reachable states. Tabulation is easier to space-optimise. Either is acceptable in interviews.

## Template

```cpp
// Top-down memoisation
vector<long long> memo;                     // -1 = not computed
long long solve(int i) {
    if (i < 0) return BASE;                 // base case(s)
    if (memo[i] != -1) return memo[i];      // reuse
    long long best = /* combine solve(smaller states) via the last decision */ 0;
    return memo[i] = best;
}

// Bottom-up tabulation
vector<long long> dp(n + 1);
dp[0] = BASE0;                              // base cases
for (int i = 1; i <= n; ++i)
    dp[i] = /* transition from dp[i-1], dp[i-2], ... */ 0;
// answer: dp[n]
```

## Worked example

**House Robber** ([LeetCode 198](https://leetcode.com/problems/house-robber/)): maximise money from non-adjacent houses.

Greedy check first: "take every other house" fails on `[2, 1, 1, 2]` (best is 2+2 = 4, alternating gives 3). So DP.

**Stage 1, recursion.** `rob(i)` = best using houses 0..i. Last decision: rob house i (then i−1 is forbidden) or not.

```cpp
int rob(const vector<int>& a, int i) {
    if (i < 0) return 0;
    return max(rob(a, i - 1), rob(a, i - 2) + a[i]);   // O(2^n): rob(i-2) recomputed
}
```

```diagram
{"type":"tree","title":"Plain recursion for rob(4): the same calls repeat","root":{"id":"r4","label":"rob(4)","children":[
  {"id":"r3","label":"rob(3)","children":[{"id":"r2","label":"rob(2)","children":[{"id":"r1","label":"rob(1)"},{"id":"r0","label":"rob(0)"}]},{"id":"r1a","label":"rob(1)"}]},
  {"id":"r2a","label":"rob(2)","hl":true,"children":[{"id":"r1b","label":"rob(1)","hl":true},{"id":"r0b","label":"rob(0)","hl":true}]}]},
 "caption":"The highlighted rob(2) subtree is solved twice, and rob(1) three times; caching each rob(i) once collapses 2^n calls to n."}
```

**Stage 2, memo.** Cache `rob(i)`: n states, O(1) each, O(n) total.

**Stage 3, table.** `dp[i] = max(dp[i-1], dp[i-2] + a[i])`.

**Stage 4, space.** Only two previous values are used.

```cpp
int rob(vector<int>& a) {
    int prev2 = 0, prev1 = 0;            // dp[i-2], dp[i-1]
    for (int x : a) {
        int cur = max(prev1, prev2 + x); // skip house vs rob house
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}
```

```text
a = [2, 7, 9, 3, 1]
i=0: max(0, 0+2)  = 2
i=1: max(2, 0+7)  = 7
i=2: max(7, 2+9)  = 11
i=3: max(11, 7+3) = 11
i=4: max(11, 11+1)= 12
answer 12 (2 + 9 + 1)
```

```diagram
{"type":"array","title":"House Robber table: dp[i] = max(dp[i−1], dp[i−2] + a[i])","rows":[{"label":"a","cells":[2,7,9,3,1]},{"label":"dp","cells":[]}],
 "steps":[
  {"rows":[{"label":"a","cells":[2,7,9,3,1],"hl":[0]},{"label":"dp","cells":[2]}],"pointers":[{"at":0,"label":"i"}],"note":"i=0: only one house. Rob it: dp[0] = max(0, 0 + 2) = 2."},
  {"rows":[{"label":"a","cells":[2,7,9,3,1],"hl":[1]},{"label":"dp","cells":[2,7]}],"pointers":[{"at":1,"label":"i"}],"note":"i=1: skip (dp[0] = 2) or rob 7 with nothing before it (0 + 7). dp[1] = 7."},
  {"rows":[{"label":"a","cells":[2,7,9,3,1],"hl":[2]},{"label":"dp","cells":[2,7,11]}],"pointers":[{"at":2,"label":"i"}],"note":"i=2: skip gives 7; rob 9 forbids house 1, so 9 + dp[0] = 11. dp[2] = 11."},
  {"rows":[{"label":"a","cells":[2,7,9,3,1],"hl":[3]},{"label":"dp","cells":[2,7,11,11]}],"pointers":[{"at":3,"label":"i"}],"note":"i=3: skip gives 11; rob 3 gives 3 + dp[1] = 10. Skipping wins: dp[3] = 11."},
  {"rows":[{"label":"a","cells":[2,7,9,3,1],"hl":[4]},{"label":"dp","cells":[2,7,11,11,12]}],"pointers":[{"at":4,"label":"i"}],"note":"i=4: skip gives 11; rob 1 gives 1 + dp[2] = 12. dp[4] = 12."},
  {"rows":[{"label":"a","cells":[2,7,9,3,1],"ok":[0,2,4]},{"label":"dp","cells":[2,7,11,11,12],"ok":[4]}],"note":"Answer dp[4] = 12. Walking back through the 'rob' choices recovers houses 0, 2, 4 (2 + 9 + 1). Each cell used only the two before it, hence O(1) space."}]}
```

**Decode Ways** ([LeetCode 91](https://leetcode.com/problems/decode-ways/)) with the same recipe. State: `dp[i]` = ways to decode the first i characters. Last decision: the final letter used one digit (valid if not `'0'`) or two digits (valid if 10..26).

```cpp
int numDecodings(const string& s) {
    int prev2 = 1;                         // dp[0]: empty prefix, one way
    int prev1 = s[0] != '0';               // dp[1]
    for (int i = 2; i <= (int)s.size(); ++i) {
        int cur = 0;
        if (s[i - 1] != '0') cur += prev1;                         // one digit
        int two = (s[i - 2] - '0') * 10 + (s[i - 1] - '0');
        if (s[i - 2] != '0' && two <= 26) cur += prev2;            // two digits
        prev2 = prev1; prev1 = cur;
    }
    return prev1;
}
```

## Variations & traps

- **Climbing Stairs:** `dp[i] = dp[i-1] + dp[i-2]` (Fibonacci). Counting ways usually *adds* options; optimising takes *min/max*.
- **Min Cost Climbing Stairs:** `dp[i] = cost[i] + min(dp[i-1], dp[i-2])`.
- **House Robber II (circular):** run the linear version on `[0, n-2]` and `[1, n-1]`, take the max.
- **Maximum Product Subarray:** track both max and min ending here (a negative flips them).
- **Delete and Earn:** bucket values, then it is House Robber over values.

> [!PITFALL] Traps
> - **Wrong state = wrong DP.** If the transition needs information the state lacks (e.g. "was the previous house robbed?"), add it to the state.
> - **Memo sentinel:** use a value impossible as an answer (−1 for counts, or a separate visited array).
> - **Stack depth:** deep memoised recursion (n = 10^5) can overflow; prefer tabulation.
> - **Base cases:** Decode Ways must return 0 for a leading `'0'`; an off-by-one between "first i characters" and "index i" is the most common DP bug.

> [!DEEP] DP as a shortest path on a DAG of states
> Every DP is a DAG: states are nodes, transitions are edges, and the recurrence is a longest/shortest path or path count over it. That view explains the rules: no cycles allowed among states (otherwise you need Dijkstra/Bellman-Ford), evaluation order = a topological order, and complexity = nodes + edges.
>
> - **Pull vs push:** "pull" computes dp[i] from its predecessors; "push" adds dp[i] into its successors. Same complexity; push is easier when successors are what you know (e.g. jump lengths).
> - **Reconstructing the answer:** store the argmax choice per state (or recompute which branch achieved dp[i]) and walk back from the final state.
> - **Interview move:** say the state sentence and the transition out loud before coding; interviewers grade that more than the loop.
> - **Matrix exponentiation** turns linear recurrences (Fibonacci, tribonacci) into O(k^3 log n), useful when n is 10^18.

### Practice

- [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) — Easy
- [Min Cost Climbing Stairs](https://leetcode.com/problems/min-cost-climbing-stairs/) — Easy
- [N-th Tribonacci Number](https://leetcode.com/problems/n-th-tribonacci-number/) — Easy
- [House Robber](https://leetcode.com/problems/house-robber/) — Medium
- [House Robber II](https://leetcode.com/problems/house-robber-ii/) — Medium
- [Decode Ways](https://leetcode.com/problems/decode-ways/) — Medium
- [Delete and Earn](https://leetcode.com/problems/delete-and-earn/) — Medium
- [Maximum Product Subarray](https://leetcode.com/problems/maximum-product-subarray/) — Medium

> [!REMEMBER]
> - State in one sentence; transition from the last decision; base cases; order; answer.
> - Recursion → memo → table → rolling variables.
> - Counting adds options; optimising takes min/max.

### Check yourself
- What two properties make DP applicable? :: Overlapping subproblems and optimal substructure.
- List the steps of the DP recipe. :: Define the state in words, derive the transition from the last decision, base cases, evaluation order, answer location, space optimisation.
- What is the time complexity of a memoised DP? :: Number of states × work per state.
- What is the House Robber transition? :: `dp[i] = max(dp[i-1], dp[i-2] + a[i])` (skip or rob house i).
- How do you handle the circular House Robber II? :: Solve linear robber on houses 0..n−2 and 1..n−1, take the max.

### Flashcards
- Signal: "number of ways" to reach/compose something, choices overlap → which pattern? :: DP (counting: add the options).
- Signal: min/max cost over a sequence of dependent choices → which pattern? :: DP (optimisation: min/max over the last decision).
- Signal: greedy has a counterexample on a choice sequence → which pattern? :: DP.
- Signal: pick non-adjacent elements to maximise sum → which pattern? :: House Robber DP: max(skip, take + dp[i−2]).
- Signal: count decodings of a digit string → which pattern? :: 1D DP over prefixes: one-digit and two-digit last decisions.
- First step when stuck on a DP? :: Write the brute-force recursion on "the last decision", then memoise it.

# 27. DP 2: the knapsack family
<!-- mins: 15 | tags: dsa, patterns, dynamic-programming, knapsack -->

> [!TLDR]
> Signal: pick items (once or unlimited) to hit, stay under, or count ways to a target sum; "partition into equal sums", "coins", "+/− signs". Pattern: knapsack DP over sums.
> Key insight: only the running sum matters, not which items made it, so `dp[sum]` replaces 2^n subsets; loop direction encodes "once" (downward) vs "reuse" (upward), and loop nesting encodes combinations vs sequences.

> [!DEF] 0/1 knapsack
> The problem of choosing a subset of items, each with a weight (and often a value), where every item is either taken once or not at all, to hit or stay within a capacity while optimising value or counting ways. DP over capacity solves it in O(n × capacity).
> *Example:* items of weight 1, 5, 11, 5 and capacity 11: take 11, or take 1 + 5 + 5.

> [!DEF] Unbounded knapsack
> The knapsack variant in which each item type can be taken any number of times, as with coins in unlimited supply.
> *Example:* fewest coins from {1, 2, 5} to make 11 is 5 + 5 + 1, three coins.

> [!DEF] Subset sum
> The yes/no question "does some subset of these numbers add up to exactly T?", the simplest member of the knapsack family.
> *Example:* [3, 34, 4, 12, 5, 2] with T = 9: yes, 4 + 5.

A huge number of interview DPs are knapsacks in disguise: pick items (each once, or unlimited times) to hit or optimise a target sum. Recognise the family and the only remaining question is the loop order, which encodes "once" vs "unlimited" and "combinations" vs "permutations".

## When to reach for it

> [!KEY] Signals for the knapsack family
> - "Choose a **subset** whose sum equals / is at most a target": 0/1 knapsack (each item once).
> - "Partition into two equal-sum subsets", "assign + or − signs to reach a target", "last stone weight II": subset sum after an algebra trick.
> - "**Coins** with unlimited supply": fewest coins (min) or number of ways (count): unbounded knapsack.
> - "Perfect squares summing to n", "combination sum IV": unbounded with different loop orders.
> - Target/capacity is moderate (≤ ~10^4) so a `dp[target+1]` array fits; n items × target fits in time.

## Core idea

State: `dp[s]` = best value / whether possible / number of ways to reach sum s using the items processed so far.

**0/1 knapsack (each item at most once):** for each item, update sums **from high to low**. When computing `dp[s]` from `dp[s - w]`, the downward order guarantees `dp[s - w]` still reflects the state *before* this item, so the item is not used twice.

**Unbounded (reuse allowed):** update sums **from low to high**. Now `dp[s - w]` may already include this item, which is exactly what allows reuse.

**Combinations vs permutations (counting):**

- Items in the **outer** loop, sums inner: each combination is counted once, in item order. (Coin Change II: {1,2} and {2,1} are the same.)
- Sums in the **outer** loop, items inner: every ordering is counted separately. (Combination Sum IV: sequences.)

Brute force for all of these is 2^n subsets (or worse with reuse). Knapsack DP is O(n × target) because only the sum matters, not which items produced it.

## Template

```cpp
// 0/1 knapsack, feasibility: can some subset sum to T?
vector<char> can(T + 1, 0); can[0] = 1;
for (int w : items)
    for (int s = T; s >= w; --s)            // DOWNWARD: each item used at most once
        can[s] = can[s] || can[s - w];

// Unbounded knapsack, minimum count (Coin Change)
vector<int> best(T + 1, INT_MAX); best[0] = 0;
for (int c : coins)
    for (int s = c; s <= T; ++s)            // UPWARD: coin may be reused
        if (best[s - c] != INT_MAX) best[s] = min(best[s], best[s - c] + 1);

// Counting combinations (order irrelevant): items outer
vector<long long> ways(T + 1, 0); ways[0] = 1;
for (int c : coins)
    for (int s = c; s <= T; ++s) ways[s] += ways[s - c];

// Counting sequences (order matters): sums outer
vector<long long> seq(T + 1, 0); seq[0] = 1;
for (int s = 1; s <= T; ++s)
    for (int c : coins) if (c <= s) seq[s] += seq[s - c];
```

## Worked example

**Partition Equal Subset Sum** ([LeetCode 416](https://leetcode.com/problems/partition-equal-subset-sum/)): can the array be split into two subsets with equal sums?

Brute force: try all 2^n subsets.

Insight: if the total is odd, impossible. Otherwise we need one subset summing to `total / 2`; the rest automatically sums to the other half. That is 0/1 subset sum with target `T = total / 2`: O(n·T).

```cpp
bool canPartition(vector<int>& nums) {
    int total = accumulate(nums.begin(), nums.end(), 0);
    if (total % 2) return false;
    int T = total / 2;
    vector<char> dp(T + 1, 0);
    dp[0] = 1;                                   // empty subset makes sum 0
    for (int x : nums)
        for (int s = T; s >= x; --s)             // downward: x used once
            dp[s] = dp[s] || dp[s - x];
    return dp[T];
}
```

```text
nums = [1,5,11,5], total 22, T = 11      reachable sums shown
start:     {0}
after 1:   {0,1}
after 5:   {0,1,5,6}
after 11:  {0,1,5,6,11}       dp[11] true already
after 5:   {0,1,5,6,10,11}
answer true  ([11] and [1,5,5])
```

```diagram
{"type":"matrix","title":"Partition [1,5,11,5], T = 11: dp[items][sum] (only columns that ever become true)","rows":["none","+1","+5","+11","+5"],"cols":["0","1","5","6","10","11"],
 "values":[[null,null,null,null,null,null],[null,null,null,null,null,null],[null,null,null,null,null,null],[null,null,null,null,null,null],[null,null,null,null,null,null]],
 "steps":[
  {"values":[["T","·","·","·","·","·"],[null,null,null,null,null,null],[null,null,null,null,null,null],[null,null,null,null,null,null],[null,null,null,null,null,null]],"hl":[[0,0]],"note":"Base case: with no items only sum 0 is reachable (the empty subset). Every other sum is false."},
  {"values":[["T","·","·","·","·","·"],["T","T","·","·","·","·"],[null,null,null,null,null,null],[null,null,null,null,null,null],[null,null,null,null,null,null]],"hl":[[1,1]],"note":"Item 1: dp[s] = dp[s] OR dp[s − 1] from the row above. Sum 1 becomes reachable."},
  {"values":[["T","·","·","·","·","·"],["T","T","·","·","·","·"],["T","T","T","T","·","·"],[null,null,null,null,null,null],[null,null,null,null,null,null]],"hl":[[2,2],[2,3]],"note":"Item 5: shift every old sum by 5: 0 → 5 and 1 → 6. Reading the OLD row is what 'loop s downward' achieves in 1D."},
  {"values":[["T","·","·","·","·","·"],["T","T","·","·","·","·"],["T","T","T","T","·","·"],["T","T","T","T","·","T"],[null,null,null,null,null,null]],"hl":[[3,5]],"note":"Item 11: 0 → 11. dp[11] is already true: the subset [11] works. (12, 16, 17 exceed T and are never stored.)"},
  {"values":[["T","·","·","·","·","·"],["T","T","·","·","·","·"],["T","T","T","T","·","·"],["T","T","T","T","·","T"],["T","T","T","T","T","T"]],"hl":[[4,4],[4,5]],"note":"Second 5: 5 → 10 and 6 → 11 ([1,5,5]). Answer dp[T] = true. Cost O(n · T) instead of 2^n subsets."}]}
```

**Why the loop direction matters.** With nums = [5] and an upward loop, `dp[5]` becomes true from `dp[0]`, then `dp[10]` becomes true from the freshly updated `dp[5]`: item 5 used twice. Downward, `dp[10]` reads `dp[5]` before it was updated.

**Combinations vs permutations, tiny check.** Coins {1, 2}, amount 3. Combinations: {1,1,1}, {1,2} = 2 (Coin Change II). Sequences: 1+1+1, 1+2, 2+1 = 3 (Combination Sum IV).

## Variations & traps

- **Target Sum (+/− signs):** let P = sum of positives, N = negatives. `P - N = target`, `P + N = total` ⇒ `P = (total + target) / 2`. Count subsets summing to P (0/1 counting, downward). Invalid if `total + target` is odd or `|target| > total`.
- **Last Stone Weight II:** split into two groups as equal as possible: largest reachable subset sum ≤ total/2; answer `total - 2·best`.
- **Ones and Zeroes:** 0/1 knapsack with **two** capacities (zeros, ones); loop both downward.
- **Perfect Squares:** unbounded min-count over squares ≤ n.
- **2D form:** `dp[i][s]` (first i items) is clearer to derive; the 1D version is its space optimisation, which is where loop direction comes from.

> [!PITFALL] Traps
> - **Loop direction:** upward in a 0/1 knapsack silently reuses items; downward in an unbounded one forbids reuse.
> - **Coin Change II:** coins in the outer loop. Putting amount outer counts permutations: wrong answer.
> - **Coin Change (min coins):** initialise with a large value, not 0; return −1 if unreachable. Guard `INT_MAX + 1` overflow.
> - **Target Sum validity:** if `total + target` is odd or `|target| > total`, the answer is 0; skipping this check indexes out of range.

> [!DEEP] Pseudo-polynomial time, bitsets, and when target is huge
> O(n · T) is **pseudo-polynomial**: polynomial in the *value* T, exponential in its bit length. Subset sum is NP-complete, so no algorithm is known that is polynomial in n and log T. That is why "values ≤ 10^4" in the constraints is the knapsack signal.
>
> - **Bitset speed-up:** for feasibility, `bitset<10001> b; b[0] = 1; for x: b |= b << x;` does the whole row in T/64 word operations, a 64× speed-up that interviewers love as a follow-up.
> - **Large T, small n (≤ 40):** meet in the middle: enumerate subset sums of each half (2^20 each), sort one, two-pointer or binary search the other.
> - **Bounded knapsack** (item i available c_i times): split counts into powers of two (1, 2, 4, ..., remainder) to turn it into O(log c_i) 0/1 items.
> - **Profitable Schemes** adds a second dimension (profit, capped at the target), the standard "knapsack with two constraints" FAANG hard.

### Practice

- [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/) — Medium
- [Target Sum](https://leetcode.com/problems/target-sum/) — Medium
- [Last Stone Weight II](https://leetcode.com/problems/last-stone-weight-ii/) — Medium
- [Ones and Zeroes](https://leetcode.com/problems/ones-and-zeroes/) — Medium
- [Coin Change](https://leetcode.com/problems/coin-change/) — Medium
- [Coin Change II](https://leetcode.com/problems/coin-change-ii/) — Medium
- [Perfect Squares](https://leetcode.com/problems/perfect-squares/) — Medium
- [Combination Sum IV](https://leetcode.com/problems/combination-sum-iv/) — Medium
- [Profitable Schemes](https://leetcode.com/problems/profitable-schemes/) — Hard

> [!REMEMBER]
> - Knapsack state = reachable sum; O(n · target).
> - Each item once → loop sums downward; unlimited → upward.
> - Count combinations → items outer; count sequences → sums outer.

### Check yourself
- In 1D 0/1 knapsack, why iterate the sum downward? :: So `dp[s - w]` still holds the value from before the current item, preventing the item from being used twice.
- Why does the unbounded version iterate upward? :: `dp[s - w]` may already include the current item, which permits reuse.
- Coin Change II vs Combination Sum IV: which loop is outer in each? :: Coin Change II (combinations): coins outer. Combination Sum IV (sequences): amount outer.
- How does Target Sum reduce to subset sum? :: P − N = target and P + N = total give P = (total + target) / 2; count subsets summing to P.
- How does Partition Equal Subset Sum become knapsack? :: Total must be even; check whether a subset sums to total/2.

### Flashcards
- Signal: choose a subset (each item once) to hit a target sum → which pattern? :: 0/1 knapsack DP, sum loop downward.
- Signal: unlimited coins, fewest coins for an amount → which pattern? :: Unbounded knapsack min-count DP, sum loop upward.
- Signal: number of coin combinations (order irrelevant) → which pattern? :: Unbounded counting DP with coins in the outer loop.
- Signal: number of ordered sequences summing to target → which pattern? :: Counting DP with the target in the outer loop.
- Signal: assign + / − to each number to reach target → which pattern? :: Target Sum: subset sum with P = (total + target) / 2.
- Signal: split array into two subsets with equal or closest sums → which pattern? :: Subset-sum knapsack up to total/2.

# 28. DP 3: subsequences and strings
<!-- mins: 16 | tags: dsa, patterns, dynamic-programming, strings -->

> [!TLDR]
> Signal: "longest/shortest subsequence", "edit/transform one string into another", "palindromic", "segment into words", "increasing subsequence". Pattern: prefix DP, `dp[i]` for one sequence or `dp[i][j]` for two.
> Key insight: only ask what happens to the **last characters** (match them, or drop one), so an exponential choice of subsequences collapses into an O(n·m) table of prefix pairs.

> [!DEF] Subsequence
> A sequence obtained from another by deleting zero or more elements without changing the order of the rest. Unlike a substring (or subarray), it need not be contiguous.
> *Example:* "ace" is a subsequence of "abcde" but not a substring; "bcd" is both.

> [!DEF] Longest common subsequence (LCS)
> The longest sequence that is a subsequence of both of two given sequences.
> *Example:* the LCS of "abcde" and "ace" is "ace", length 3.

> [!DEF] Edit distance (Levenshtein distance)
> The minimum number of single-character insertions, deletions and replacements needed to turn one string into another.
> *Example:* "horse" → "ros" takes 3: replace h with r, delete r, delete e.

> [!DEF] Longest increasing subsequence (LIS)
> The longest subsequence of an array whose values strictly increase from left to right (some problems allow equal values, "non-decreasing").
> *Example:* in [10, 9, 2, 5, 3, 7, 101, 18], one LIS is [2, 3, 7, 18], length 4.

String and sequence DPs look intimidating but follow two templates. One-sequence problems use `dp[i]` over prefixes or `dp[i][j]` over substrings. Two-sequence problems use `dp[i][j]` over a prefix of each. The transition always asks: what happens to the **last characters**?

## When to reach for it

> [!KEY] Signals for sequence and string DP
> - "Longest **increasing** subsequence", "number of LIS", "Russian doll envelopes".
> - Two strings: "longest **common** subsequence", "**edit distance**", "interleaving", "distinct subsequences", "minimum deletions to make equal".
> - One string: "longest **palindromic** substring/subsequence", "count palindromic substrings", "minimum cuts for palindrome partitioning".
> - "Can the string be **segmented** into dictionary words" (word break).
> - Lengths up to ~1000–5000 suggest O(n·m) or O(n^2).

## Core idea

**Subsequence ≠ substring.** A subsequence may skip characters; a substring is contiguous. Subsequence DPs have "skip" transitions; substring DPs need contiguity (expand around centres or `dp[i][j]` on intervals).

**Two strings, `dp[i][j]` = answer for prefixes `a[0..i)` and `b[0..j)`.** Look at the last characters:

- LCS: if `a[i-1] == b[j-1]`, `dp[i-1][j-1] + 1`; else `max(dp[i-1][j], dp[i][j-1])` (drop one last char).
- Edit distance: if equal, `dp[i-1][j-1]`; else `1 + min(replace dp[i-1][j-1], delete dp[i-1][j], insert dp[i][j-1])`.

The extra row/column for empty prefixes makes base cases trivial.

**LIS** has two solutions:

- O(n^2): `dp[i]` = LIS ending at i = 1 + max `dp[j]` over `j < i` with `a[j] < a[i]`.
- O(n log n) patience sorting: `tails[k]` = smallest possible tail of an increasing subsequence of length k+1. For each x, replace the first tail ≥ x (lower_bound), or append. Tails stay sorted, so binary search works. Its length is the LIS length (the array itself is not necessarily an actual LIS).

```diagram
{"type":"array","title":"LIS by patience sorting: nums = [10,9,2,5,3,7,101,18]","rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":["·","·","·","·"]}],
 "steps":[
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[10,"·","·","·"],"hl":[0]}],"pointers":[{"row":0,"at":0,"label":"x"}],"note":"x = 10: tails is empty, so 10 starts an increasing subsequence of length 1."},
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[9,"·","·","·"],"hl":[0]}],"pointers":[{"row":0,"at":1,"label":"x"},{"row":1,"at":0,"label":"lb"}],"note":"x = 9: lower_bound finds 10. Replace it: a length-1 run ending in 9 is easier to extend than one ending in 10."},
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[2,"·","·","·"],"hl":[0]}],"pointers":[{"row":0,"at":2,"label":"x"},{"row":1,"at":0,"label":"lb"}],"note":"x = 2: same story, the best length-1 tail is now 2."},
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[2,5,"·","·"],"hl":[1]}],"pointers":[{"row":0,"at":3,"label":"x"}],"note":"x = 5 is bigger than every tail: it extends the longest run, so append. Length 2."},
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[2,3,"·","·"],"hl":[1]}],"pointers":[{"row":0,"at":4,"label":"x"},{"row":1,"at":1,"label":"lb"}],"note":"x = 3: first tail ≥ 3 is 5. [2,3] is a better length-2 run than [2,5]; the length did not change, only the potential."},
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[2,3,7,"·"],"hl":[2]}],"pointers":[{"row":0,"at":5,"label":"x"}],"note":"x = 7 beats every tail: append. Length 3."},
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[2,3,7,101],"hl":[3]}],"pointers":[{"row":0,"at":6,"label":"x"}],"note":"x = 101: append. Length 4."},
  {"rows":[{"label":"nums","cells":[10,9,2,5,3,7,101,18]},{"label":"tails","cells":[2,3,7,18],"ok":[0,1,2,3]}],"pointers":[{"row":0,"at":7,"label":"x"},{"row":1,"at":3,"label":"lb"}],"note":"x = 18 replaces 101. Answer = tails.size() = 4, found with one binary search per element: O(n log n)."}]}
```

## Template

```cpp
// Two-sequence DP skeleton (LCS shown)
int lcs(const string& a, const string& b) {
    int n = a.size(), m = b.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));  // row/col 0 = empty prefix
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j)
            dp[i][j] = (a[i - 1] == b[j - 1]) ? dp[i - 1][j - 1] + 1
                                              : max(dp[i - 1][j], dp[i][j - 1]);
    return dp[n][m];
}

// LIS in O(n log n)
int lengthOfLIS(vector<int>& a) {
    vector<int> tails;                        // tails[k]: min tail of an IS of length k+1
    for (int x : a) {
        auto it = lower_bound(tails.begin(), tails.end(), x);  // strict increase
        if (it == tails.end()) tails.push_back(x);              // extends the longest
        else *it = x;                                           // better (smaller) tail
    }
    return tails.size();
}

// LIS in O(n^2), easier to adapt (counting, reconstruction)
// dp[i] = 1 + max(dp[j]) for j < i with a[j] < a[i]
```

## Worked example

**Edit Distance** ([LeetCode 72](https://leetcode.com/problems/edit-distance/)): minimum insertions, deletions and replacements to turn word1 into word2.

Brute force: recursively try all three operations at each mismatch: exponential, with the same `(i, j)` suffix pairs reached repeatedly.

Insight: the state is just "how much of each word is processed". `dp[i][j]` = edits to turn the first i chars of word1 into the first j chars of word2. Last characters equal: no cost, `dp[i-1][j-1]`. Otherwise one of three last operations: replace (`dp[i-1][j-1]`), delete from word1 (`dp[i-1][j]`), insert into word1 (`dp[i][j-1]`), plus 1. Base: `dp[i][0] = i`, `dp[0][j] = j`.

```cpp
int minDistance(const string& a, const string& b) {
    int n = a.size(), m = b.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1));
    for (int i = 0; i <= n; ++i) dp[i][0] = i;      // delete all i chars
    for (int j = 0; j <= m; ++j) dp[0][j] = j;      // insert all j chars
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j)
            if (a[i - 1] == b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
            else dp[i][j] = 1 + min({dp[i - 1][j - 1],   // replace
                                     dp[i - 1][j],       // delete a[i-1]
                                     dp[i][j - 1]});     // insert b[j-1]
    return dp[n][m];
}
```

```text
word1 = "horse", word2 = "ros"
        ""  r  o  s
   ""    0  1  2  3
   h     1  1  2  3
   o     2  2  1  2
   r     3  2  2  2
   s     4  3  3  2
   e     5  4  4  3
answer dp[5][3] = 3  (horse -> rorse -> rose -> ros)
```

```diagram
{"type":"matrix","title":"Edit distance horse → ros, filled row by row","rows":["∅","h","o","r","s","e"],"cols":["∅","r","o","s"],
 "values":[[null,null,null,null],[null,null,null,null],[null,null,null,null],[null,null,null,null],[null,null,null,null],[null,null,null,null]],
 "steps":[
  {"values":[[0,1,2,3],[1,null,null,null],[2,null,null,null],[3,null,null,null],[4,null,null,null],[5,null,null,null]],"hl":[[0,0]],"note":"Base cases: turning i letters into the empty string costs i deletions; building j letters from nothing costs j insertions."},
  {"values":[[0,1,2,3],[1,1,2,3],[2,null,null,null],[3,null,null,null],[4,null,null,null],[5,null,null,null]],"hl":[[1,1]],"note":"h vs r mismatch: 1 + min(replace 0, delete 1, insert 1) = 1. Replacing h with r is the cheapest last move."},
  {"values":[[0,1,2,3],[1,1,2,3],[2,2,1,2],[3,null,null,null],[4,null,null,null],[5,null,null,null]],"hl":[[2,2]],"note":"o == o: the last letters already agree, so copy the diagonal dp[1][1] = 1 for free."},
  {"values":[[0,1,2,3],[1,1,2,3],[2,2,1,2],[3,2,2,2],[4,null,null,null],[5,null,null,null]],"hl":[[3,2]],"note":"\"hor\" → \"ro\": r ≠ o, so 1 + min(2, 1, 2) = 2. The 1 comes from above: delete the r."},
  {"values":[[0,1,2,3],[1,1,2,3],[2,2,1,2],[3,2,2,2],[4,3,3,2],[5,null,null,null]],"hl":[[4,3]],"note":"s == s: copy the diagonal dp[3][2] = 2. \"hors\" → \"ros\" costs 2."},
  {"values":[[0,1,2,3],[1,1,2,3],[2,2,1,2],[3,2,2,2],[4,3,3,2],[5,4,4,3]],"hl":[[5,3]],"note":"e ≠ s: 1 + min(replace 3, delete 2, insert 4) = 3. Answer dp[5][3] = 3."},
  {"values":[[0,1,2,3],[1,1,2,3],[2,2,1,2],[3,2,2,2],[4,3,3,2],[5,4,4,3]],"hl":[[0,0],[1,1],[2,2],[3,2],[4,3],[5,3]],"note":"Walk back along the cells that produced each minimum: replace h→r, keep o, delete r, keep s, delete e."}]}
```

Only the previous row is used, so space can drop to O(m).

## Variations & traps

- **Longest Palindromic Substring:** expand around each of the 2n−1 centres: O(n^2) time, O(1) space. Simpler than the DP table.
- **Palindromic Substrings (count):** same expansion, count each successful step.
- **Longest Palindromic Subsequence:** LCS of s and reverse(s), or interval DP `dp[i][j]`.
- **Word Break:** `dp[i]` = prefix of length i is segmentable; `dp[i] = OR(dp[j] && s[j..i) in dict)`. Limit j by max word length.

```cpp
bool wordBreak(string s, vector<string>& words) {
    unordered_set<string> dict(words.begin(), words.end());
    int n = s.size();
    vector<char> dp(n + 1, 0); dp[0] = 1;
    for (int i = 1; i <= n; ++i)
        for (int j = 0; j < i && !dp[i]; ++j)
            if (dp[j] && dict.count(s.substr(j, i - j))) dp[i] = 1;
    return dp[n];
}
```

- **Non-decreasing LIS:** use `upper_bound` instead of `lower_bound`.
- **Russian Doll Envelopes:** sort by width ascending and height **descending** for equal widths, then LIS on heights.

> [!PITFALL] Traps
> - **Index shift:** with the empty-prefix row, character for row i is `a[i-1]`. Most bugs are here.
> - **Distinct Subsequences:** counts can overflow; use `unsigned long long` or the problem's guarantee.
> - **Strict vs non-strict LIS:** `lower_bound` gives strictly increasing; `upper_bound` allows equal values. Mixing them up is off by the duplicates.
> - **Russian dolls:** sorting equal widths by height *ascending* lets two envelopes of the same width nest, which is illegal.
> - **Substring vs subsequence:** a "skip" transition is only legal for subsequences; substring problems need contiguity.
> - **Reading `tails` as the answer:** it is not necessarily a real increasing subsequence; only its length is meaningful.

> [!DEEP] Why the recurrences are correct, and the expert variants
> - **Last-character argument (LCS / edit distance):** in any optimal alignment of `a[0..i)` and `b[0..j)`, the last column is either (a[i-1], b[j-1]) matched/replaced, a[i-1] deleted, or b[j-1] inserted. Removing that column leaves an optimal alignment of smaller prefixes (optimal substructure), so the min over the three cases is exact.
> - **LCS match is safe to take greedily:** if `a[i-1] == b[j-1]`, some optimal LCS uses that pair, so `dp[i-1][j-1] + 1` never loses to the skip options.
> - **Patience sorting invariant:** `tails` is strictly increasing and `tails[k]` is the minimum tail over all increasing subsequences of length k+1 seen so far. Replacing keeps the invariant; appending happens exactly when x extends the longest run. To reconstruct the LIS, store for each element the index of its predecessor (the element at `tails[k-1]` when it was placed).
> - **Space:** two rows suffice for LCS / edit distance. Hirschberg's algorithm (1975) recovers the actual alignment in O(n·m) time and O(min(n, m)) space by divide and conquer on the middle row.
> - **Faster special cases:** Manacher's algorithm finds the longest palindromic substring in O(n); Myers' O((n+m)·D) diff (1986), used by `git diff`, is fast when the edit distance D is small.
> - **LCS of two permutations** reduces to LIS (map b's values to positions in a), dropping O(n^2) to O(n log n).

### Practice

- [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) — Medium
- [Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/) — Medium
- [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) — Medium
- [Palindromic Substrings](https://leetcode.com/problems/palindromic-substrings/) — Medium
- [Word Break](https://leetcode.com/problems/word-break/) — Medium
- [Longest Palindromic Subsequence](https://leetcode.com/problems/longest-palindromic-subsequence/) — Medium
- [Edit Distance](https://leetcode.com/problems/edit-distance/) — Medium
- [Interleaving String](https://leetcode.com/problems/interleaving-string/) — Medium
- [Distinct Subsequences](https://leetcode.com/problems/distinct-subsequences/) — Hard
- [Russian Doll Envelopes](https://leetcode.com/problems/russian-doll-envelopes/) — Hard

> [!REMEMBER]
> - Two sequences → `dp[i][j]` over prefixes, with an empty-prefix row and column; decide by the last characters.
> - Edit distance mismatch = 1 + min(replace ↖, delete ↑, insert ←); LCS mismatch = max(↑, ←).
> - LIS in O(n log n): keep the smallest tail per length and `lower_bound` each value.

### Check yourself
- What does dp[i][j] mean in two-string DPs, and why the extra row/column? :: Answer for prefixes a[0..i) and b[0..j); index 0 represents the empty prefix so base cases are simple.
- State the edit distance transition on a mismatch. :: `1 + min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1])` for replace, delete, insert.
- What does `tails` store in O(n log n) LIS? :: tails[k] is the smallest possible tail value of an increasing subsequence of length k+1.
- Easiest way to find the longest palindromic substring? :: Expand around all 2n−1 centres, O(n^2) time and O(1) space.
- Word Break state and transition? :: dp[i] = prefix of length i segmentable; true if some j has dp[j] and s[j..i) in the dictionary.

### Flashcards
- Signal: longest increasing subsequence, n up to 10^5 → which pattern? :: Patience sorting: tails array + lower_bound, O(n log n).
- Signal: two strings, longest shared subsequence → which pattern? :: LCS DP over prefixes dp[i][j].
- Signal: minimum insert/delete/replace to transform a string → which pattern? :: Edit distance DP over prefixes.
- Signal: longest palindromic substring → which pattern? :: Expand around centres (2n−1 of them).
- Signal: can a string be split into dictionary words → which pattern? :: Word Break prefix DP (optionally with a trie).
- Signal: nest envelopes/boxes by two dimensions → which pattern? :: Sort by width asc, height desc, then LIS on height.

# 29. DP 4: grid, interval, tree, bitmask and state-machine DP
<!-- mins: 17 | tags: dsa, patterns, dynamic-programming -->

> [!TLDR]
> Signal: right/down grid moves, "burst/merge/cut" a sequence, parent–child choices in a tree, n ≤ 20 with "which items are used", or a process with modes (holding, cooldown). Pattern: grid, interval, tree, bitmask or state-machine DP.
> Key insight: name the **shape of the state** (cell, interval, node, subset, mode) and the order in which states become ready; the recurrence then writes itself.

> [!DEF] Interval DP
> A DP whose state is a contiguous range [l, r] of a sequence; each range's answer is computed from shorter ranges by trying every split point or every "last action" k inside it, so ranges are filled in increasing length. Typically O(n^3).
> *Example:* Burst Balloons: dp[l][r] = best over k of dp[l][k] + dp[k][r] + coins for bursting k last.

> [!DEF] Bitmask DP
> A DP whose state includes a set of chosen items stored as the bits of an integer (bit i = 1 means item i is used), so all 2^n subsets can index an array. Feasible only for n up to about 20.
> *Example:* with 3 items, mask 0b101 = 5 means items 0 and 2 are used.

> [!DEF] Tree DP
> A DP on a rooted tree where each node's state is computed from its children's states during a post-order DFS, often returning a small tuple per node (for example, best total if this node is taken vs skipped).

> [!DEF] State-machine DP
> A DP for step-by-step processes in which you are always in one of a few modes (such as holding a stock, just sold, resting); the state is (step, mode), and each allowed action is a transition between modes with a gain or cost.

Beyond 1D, knapsack and string DPs, five more shapes cover almost every remaining interview DP. Each is defined by what the **state** looks like: a cell, an interval, a tree node, a subset, or a mode you are in.

## When to reach for it

> [!KEY] Signals for the five DP shapes
> - **Grid DP:** move only right/down (or similar), count paths or min path cost, largest square.
> - **Interval DP:** the answer for `[l, r]` depends on splitting it at some k; "burst", "merge", "cut", "multiply a chain"; n ≤ ~500.
> - **Tree DP:** choose nodes with parent/child constraints (rob, cover with cameras, independent set).
> - **Bitmask DP:** n ≤ ~20 items, state must remember **which** items are used (assignment, TSP-like, partition into k groups).
> - **State machine DP:** a process with modes (holding stock / not / cooldown, number of transactions used).

```diagram
{"type":"mindmap","center":"What is the state?","branches":[
 {"label":"A cell (r, c)","items":["Paths right/down","Min path sum","Maximal square"]},
 {"label":"An interval [l, r]","items":["Burst / merge / cut","By increasing length","k = last action"],"hl":true},
 {"label":"A tree node","items":["Post-order DFS","Return {take, skip}"]},
 {"label":"A subset mask","items":["n ≤ 20","dp[mask][last]"]},
 {"label":"A mode","items":["hold / sold / rest","k transactions left"]}],
 "caption":"Pick the branch by asking what you must remember about the past to decide the future."}
```

## Core idea

**Grid:** `dp[r][c]` from `dp[r-1][c]` and `dp[r][c-1]`. Moves only go forward, so row-major order has dependencies ready. One row suffices for space.

**Interval:** `dp[l][r]` over all splits k in `(l, r)`. Iterate by **increasing length** so smaller intervals are ready. O(n^3). The hard part is choosing what k means. In Burst Balloons, k is the **last** balloon burst in `(l, r)`: then its neighbours are exactly l and r, and the two sides become independent. Choosing the *first* balloon fails because neighbours change.

**Tree:** post-order DFS returning a small tuple per node, e.g. `{best if node taken, best if not}`. The parent combines children's tuples. O(n).

**Bitmask:** `dp[mask]` (or `dp[mask][last]`) where bit i says item i is used. Transitions add one unused item. O(2^n · n) or O(2^n · n^2).

**State machine:** draw the modes as nodes and actions as edges. `dp[day][mode]`; each edge is a transition with its reward. Usually only the previous day is needed, so a few variables suffice.

## Template

```cpp
// Grid: unique paths with obstacles, one row of memory
int uniquePaths(vector<vector<int>>& g) {
    int m = g.size(), n = g[0].size();
    vector<long long> dp(n, 0);
    dp[0] = 1;
    for (int r = 0; r < m; ++r)
        for (int c = 0; c < n; ++c) {
            if (g[r][c] == 1) dp[c] = 0;            // obstacle
            else if (c > 0) dp[c] += dp[c - 1];     // from top (old dp[c]) + from left
        }
    return dp[n - 1];
}

// Interval DP skeleton
for (int len = 2; len <= n; ++len)
    for (int l = 0; l + len - 1 < n; ++l) {
        int r = l + len - 1;
        for (int k = l; k < r; ++k)                 // split point / last action
            dp[l][r] = best(dp[l][r], dp[l][k] + dp[k + 1][r] + cost(l, k, r));
    }

// Tree DP: {robbed, not robbed} per node (House Robber III)
pair<int, int> robTree(TreeNode* n) {
    if (!n) return {0, 0};
    auto [lt, ln] = robTree(n->left);
    auto [rt, rn] = robTree(n->right);
    int take = n->val + ln + rn;                    // children must be skipped
    int skip = max(lt, ln) + max(rt, rn);           // children free to choose
    return {take, skip};
}

// Bitmask DP skeleton: dp[mask] over subsets of n items
vector<int> dp(1 << n, INF); dp[0] = 0;
for (int mask = 0; mask < (1 << n); ++mask) {
    if (dp[mask] == INF) continue;
    for (int i = 0; i < n; ++i)
        if (!(mask & (1 << i)))
            dp[mask | (1 << i)] = min(dp[mask | (1 << i)], dp[mask] + cost(mask, i));
}
```

## Worked example

**Best Time to Buy and Sell Stock with Cooldown** ([LeetCode 309](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/)): unlimited transactions, one share at a time, after selling you must wait one day.

Brute force: at each day choose buy/sell/rest: 3^n.

Insight: what matters at the end of a day is only your **mode**:

```text
            buy (-p)                 sell (+p)
   REST  ------------->  HOLD  ------------------>  SOLD
    ^  \__ rest                \__ hold              |
    |                                                |
    +-------------- (cooldown: next day) ------------+
```

```diagram
{"type":"flow","title":"Cooldown stock: three modes","nodes":[
 {"id":"r","label":"REST","sub":"free to buy; may idle","col":0,"row":0},
 {"id":"h","label":"HOLD","sub":"own a share; may keep","col":1,"row":0,"hl":true},
 {"id":"s","label":"SOLD","sub":"sold today","col":2,"row":0}],
 "edges":[{"from":"r","to":"h","label":"buy: −p"},{"from":"h","to":"s","label":"sell: +p"},
 {"from":"s","to":"r","label":"cooldown day","style":"dashed","bend":60}],
 "caption":"No edge goes SOLD → HOLD: that missing edge is the cooldown rule."}
```

- `hold` = best profit while holding a share: keep holding, or buy today from `rest`.
- `sold` = best profit having sold today: previous `hold` + price.
- `rest` = best profit not holding and free to buy: previous `rest` or previous `sold` (cooldown passed).

```cpp
int maxProfit(vector<int>& prices) {
    const int NEG = INT_MIN / 2;              // "impossible", safe to add to
    int hold = NEG, sold = NEG, rest = 0;
    for (int p : prices) {
        int prevSold = sold;
        sold = hold + p;                      // sell today
        hold = max(hold, rest - p);           // keep or buy (rest: not in cooldown)
        rest = max(rest, prevSold);           // idle; yesterday's sale cools down
    }
    return max(sold, rest);
}
```

```text
prices [1,2,3,0,2]      (hold, sold, rest), start (-inf, -inf, 0)
p=1: sold=-inf  hold=max(-inf, 0-1)=-1   rest=0      -> (-1, -inf, 0)
p=2: sold=-1+2=1  hold=max(-1, 0-2)=-1   rest=0      -> (-1, 1, 0)
p=3: sold=2       hold=max(-1, 0-3)=-1   rest=max(0,1)=1   -> (-1, 2, 1)
p=0: sold=-1      hold=max(-1, 1-0)=1    rest=max(1,2)=2   -> (1, -1, 2)
p=2: sold=1+2=3   hold=max(1, 2-2)=1     rest=max(2,-1)=2  -> (1, 3, 2)
answer max(3, 2) = 3   (buy 1, sell 2, cooldown, buy 0, sell 2)
```

```diagram
{"type":"matrix","title":"Cooldown DP, prices [1,2,3,0,2]: one column per day","rows":["hold","sold","rest"],"cols":["start","p=1","p=2","p=3","p=0","p=2"],
 "values":[["−∞",null,null,null,null,null],["−∞",null,null,null,null,null],[0,null,null,null,null,null]],
 "steps":[
  {"values":[["−∞",null,null,null,null,null],["−∞",null,null,null,null,null],[0,null,null,null,null,null]],"hl":[[2,0]],"note":"Before day 1 you hold nothing and sold nothing: only REST is possible, with profit 0. −∞ marks impossible modes."},
  {"values":[["−∞",-1,null,null,null,null],["−∞","−∞",null,null,null,null],[0,0,null,null,null,null]],"hl":[[0,1]],"note":"p = 1: selling needs a share (impossible). Buying from rest gives hold = 0 − 1 = −1."},
  {"values":[["−∞",-1,-1,null,null,null],["−∞","−∞",1,null,null,null],[0,0,0,null,null,null]],"hl":[[1,2]],"note":"p = 2: sold = old hold + 2 = 1. Hold stays −1: buying at 2 (rest − 2 = −2) is worse than keeping the share bought at 1."},
  {"values":[["−∞",-1,-1,-1,null,null],["−∞","−∞",1,2,null,null],[0,0,0,1,null,null]],"hl":[[1,3],[2,3]],"note":"p = 3: sold = −1 + 3 = 2. Rest takes yesterday's sold (1): that sale has now cooled down."},
  {"values":[["−∞",-1,-1,-1,1,null],["−∞","−∞",1,2,-1,null],[0,0,0,1,2,null]],"hl":[[0,4]],"note":"p = 0: hold = max(−1, old rest 1 − 0) = 1. We buy using profit from a sale two days ago, never yesterday's."},
  {"values":[["−∞",-1,-1,-1,1,1],["−∞","−∞",1,2,-1,3],[0,0,0,1,2,2]],"hl":[[1,5]],"note":"p = 2: sold = 1 + 2 = 3. Answer max(sold, rest) = 3: buy 1, sell 2, cool down, buy 0, sell 2."}]}
```

Note that `hold` uses the old `rest` (updated after), which enforces the cooldown.

**Interval DP example, Burst Balloons** ([LeetCode 312](https://leetcode.com/problems/burst-balloons/)): pad with 1 at both ends; `dp[l][r]` = max coins from bursting everything strictly between l and r.

```cpp
int maxCoins(vector<int>& nums) {
    vector<int> a{1};
    a.insert(a.end(), nums.begin(), nums.end());
    a.push_back(1);
    int n = a.size();
    vector<vector<int>> dp(n, vector<int>(n, 0));
    for (int len = 2; len < n; ++len)               // distance between l and r
        for (int l = 0; l + len < n; ++l) {
            int r = l + len;
            for (int k = l + 1; k < r; ++k)          // k is burst LAST in (l, r)
                dp[l][r] = max(dp[l][r], dp[l][k] + a[l] * a[k] * a[r] + dp[k][r]);
        }
    return dp[0][n - 1];
}
```

## Variations & traps

- **Minimum Path Sum / Maximal Square:** grid DP; square uses `1 + min(top, left, diagonal)`.
- **Dungeon Game:** fill from the **bottom-right** backwards (needed health depends on the future).
- **Minimum Cost to Cut a Stick:** interval DP over sorted cut positions, cost = segment length.
- **Stock problems family:** with fee (subtract on sell), at most k transactions (`dp[k][hold]`), stock III (k = 2).
- **Partition to K Equal Sum Subsets / Shortest Path Visiting All Nodes:** bitmask states (the latter with BFS over `(node, mask)`).
- **Longest Increasing Path in a Matrix:** memoised DFS on cells (a DAG, so no cycles).

> [!PITFALL] Traps
> - **Interval DP order:** iterating l from 0 and r upward without length ordering reads uncomputed states.
> - **Bitmask limits:** 2^20 ≈ 10^6 states is fine; 2^30 is not.
> - **"First" instead of "last" action in interval DP:** choosing the first balloon leaves neighbours that change, so the subproblems are not independent.
> - **Updating state-machine variables in place:** `rest` must read yesterday's `sold`; save it before overwriting, or the cooldown silently disappears.
> - **Impossible states as 0:** use a large negative sentinel (`INT_MIN / 2`) so "sell without holding" can never win, and adding a price cannot overflow.
> - **Dungeon Game forwards:** the needed health depends on the future, so a forward fill gives wrong answers; fill from the end.

> [!DEEP] Why these orders work, and the expert extensions
> - **Topological order is the real rule:** every DP is a DAG of states. Row-major works for grids because edges only go down/right; increasing length works for intervals because `[l, k]` and `[k, r]` are strictly shorter than `[l, r]`; post-order works for trees because children finish first. When no simple order exists, memoised recursion finds it for you.
> - **Interval DP correctness (Burst Balloons):** fix k as the last balloon burst in `(l, r)`. Until then, l and r are present, and k separates the two sides, so the bursts in `(l, k)` never see anything in `(k, r)`. The coin for k is exactly `a[l]·a[k]·a[r]`; maximising over k covers every order.
> - **Knuth optimisation:** when the cost satisfies the quadrangle inequality (optimal binary search tree, some merge problems), the best split is monotone, `opt[l][r-1] ≤ opt[l][r] ≤ opt[l+1][r]`, cutting O(n^3) to O(n^2).
> - **Bitmask tricks:** iterate submasks with `for (s = m; s; s = (s - 1) & m)`, total O(3^n) over all masks. Held–Karp TSP is `dp[mask][last]` in O(2^n · n^2).
> - **Stock with at most k transactions:** `dp[t][hold]`; if k ≥ n/2 the limit never binds, so fall back to the unlimited greedy (sum of all positive day-to-day gains).
> - **Rerooting tree DP:** compute answers for every root in O(n) with one down pass and one up pass (Sum of Distances in Tree).

### Practice

- [Unique Paths](https://leetcode.com/problems/unique-paths/) — Medium
- [Minimum Path Sum](https://leetcode.com/problems/minimum-path-sum/) — Medium
- [Maximal Square](https://leetcode.com/problems/maximal-square/) — Medium
- [House Robber III](https://leetcode.com/problems/house-robber-iii/) — Medium
- [Best Time to Buy and Sell Stock with Cooldown](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/) — Medium
- [Best Time to Buy and Sell Stock with Transaction Fee](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-transaction-fee/) — Medium
- [Partition to K Equal Sum Subsets](https://leetcode.com/problems/partition-to-k-equal-sum-subsets/) — Medium
- [Burst Balloons](https://leetcode.com/problems/burst-balloons/) — Hard
- [Minimum Cost to Cut a Stick](https://leetcode.com/problems/minimum-cost-to-cut-a-stick/) — Hard
- [Shortest Path Visiting All Nodes](https://leetcode.com/problems/shortest-path-visiting-all-nodes/) — Hard

> [!REMEMBER]
> - Name the state's shape first: cell, interval, node, subset or mode.
> - Interval DP: increasing length, and let k be the **last** action so both sides become independent.
> - State machine DP: draw modes and actions; each day is one pass over the edges using yesterday's values.

### Check yourself
- In what order must interval DP be computed? :: By increasing interval length, so all sub-intervals are ready.
- Why choose the last balloon in Burst Balloons rather than the first? :: The last balloon's neighbours are fixed (l and r), making the left and right parts independent.
- What does each node return in House Robber III? :: A pair: best if the node is robbed (children skipped) and best if not robbed (children free).
- When is bitmask DP feasible? :: When n ≤ ~20, so 2^n states (times n or n^2 work) fits.
- In the cooldown stock DP, how is the cooldown enforced? :: Buying uses the previous `rest` state, which excludes having sold on the previous day.

### Flashcards
- Signal: count/min-cost paths moving right/down in a grid → which pattern? :: Grid DP from top and left (one row of memory).
- Signal: best way to burst/merge/cut a sequence, depends on split order → which pattern? :: Interval DP over [l, r] by increasing length, k as the last action.
- Signal: pick tree nodes with no parent-child both chosen → which pattern? :: Tree DP returning {take, skip} per node.
- Signal: n ≤ 20 and the state must remember which items are used → which pattern? :: Bitmask DP over subsets.
- Signal: stock trading with cooldown/fee/transaction limits → which pattern? :: State-machine DP (hold/sold/rest).
- Signal: required starting value depends on the future path (dungeon) → which pattern? :: Grid DP filled backwards from the end.

# 30. Tries and string algorithms
<!-- mins: 15 | tags: dsa, patterns, trie, strings, kmp, rolling-hash -->

> [!TLDR]
> Signal: many words with prefix queries, "find all dictionary words in a grid", wildcard search, pattern-in-text in O(n + m), repeated substrings. Pattern: trie for prefixes; KMP prefix function or rolling hash for substrings.
> Key insight: never redo matched work. A trie shares prefixes across words so one failing prefix prunes a whole family; KMP's border array lets a mismatch fall back instead of restarting.

> [!DEF] Trie (prefix tree)
> A tree for storing strings in which each edge is labelled with one character, so each node stands for the prefix spelled on the path from the root to it; nodes where a stored word ends are marked. Words with a common prefix share that path, and looking up a word or prefix of length L takes O(L).
> *Example:* "car" and "cat" share the nodes for "c" and "ca", then branch.

> [!DEF] Border (of a string)
> A string that is both a proper prefix and a suffix of another string ("proper" meaning shorter than the whole string).
> *Example:* "ab" is a border of "abab" (prefix "ab…", suffix "…ab"); the longest border of "aabaaab" is "aab".

> [!DEF] KMP algorithm (Knuth–Morris–Pratt)
> A linear-time substring search that first computes, for every prefix of the pattern, the length of its longest border (the prefix function, pi). On a mismatch it falls back to that shorter border instead of restarting, so the text is never re-scanned and the total work is O(n + m) for text length n and pattern length m.

> [!DEF] Rolling hash
> A hash of a fixed-length window of a sequence, usually the window read as a number in some base B modulo M, which can be updated in O(1) when the window slides by one: remove the leaving character's term, multiply by B, add the new character. Rabin-Karp search uses it to compare windows quickly.

Hash sets answer "is this exact word present?". They cannot answer "which words start with `ca`?" without scanning everything. A trie stores words by shared prefixes, so prefix questions cost O(length of the prefix). For substring search inside text, KMP and rolling hashes beat the naive O(n·m) scan.

## When to reach for it

> [!KEY] Signals for tries and string algorithms
> - Many words and **prefix** queries: autocomplete, "starts with", search suggestions, replace words with roots.
> - Searching **many words at once** in a grid or text (Word Search II): share work between words with common prefixes.
> - Wildcard search (`.` matches any letter): DFS over trie children.
> - XOR maximisation over numbers: a binary trie of bits.
> - Find a pattern in a text in O(n + m), periodicity, longest prefix that is also a suffix: **KMP prefix function**.
> - Compare many substrings for equality quickly, repeated substrings of length L: **rolling hash (Rabin-Karp)**.

## Core idea

**Trie.** Each node represents a prefix and has up to 26 children. Inserting or looking up a word walks one node per character: O(L). Words sharing a prefix share the path, so a DFS can prune an entire family of words as soon as a prefix fails.

**Why Word Search II needs a trie.** Running Word Search once per word costs O(words × cells × 4^L). With a trie, one DFS from each cell follows the board and the trie together, and stops the moment the current path is not a prefix of *any* word.

**KMP prefix function.** `pi[i]` = length of the longest proper prefix of `s[0..i]` that is also a suffix of it. When a mismatch happens, instead of restarting, fall back to the next shorter border `pi[j-1]`. Total O(n) because `j` increases at most n times overall. To find pattern p in text t, compute pi on `p + '#' + t`; every position where `pi == |p|` is a match.

```diagram
{"type":"array","title":"KMP prefix function for s = \"aabaaab\"","rows":[{"label":"s","cells":["a","a","b","a","a","a","b"]},{"label":"pi","cells":[0,"·","·","·","·","·","·"]}],
 "steps":[
  {"rows":[{"label":"s","cells":["a","a","b","a","a","a","b"]},{"label":"pi","cells":[0,1,"·","·","·","·","·"],"hl":[1]}],"pointers":[{"row":0,"at":1,"label":"i"},{"row":0,"at":0,"label":"j"}],"note":"pi[0] = 0 (a border must be proper). i = 1: s[1] = s[0] = a, so the border grows to 1."},
  {"rows":[{"label":"s","cells":["a","a","b","a","a","a","b"]},{"label":"pi","cells":[0,1,0,"·","·","·","·"],"hl":[2]}],"pointers":[{"row":0,"at":2,"label":"i"},{"row":0,"at":0,"label":"j"}],"note":"i = 2: s[2] = b ≠ s[1]. Fall back j = pi[0] = 0; still b ≠ a, so pi[2] = 0."},
  {"rows":[{"label":"s","cells":["a","a","b","a","a","a","b"]},{"label":"pi","cells":[0,1,0,1,"·","·","·"],"hl":[3]}],"pointers":[{"row":0,"at":3,"label":"i"},{"row":0,"at":0,"label":"j"}],"note":"i = 3: s[3] = a = s[0]. pi[3] = 1."},
  {"rows":[{"label":"s","cells":["a","a","b","a","a","a","b"]},{"label":"pi","cells":[0,1,0,1,2,"·","·"],"hl":[4]}],"pointers":[{"row":0,"at":4,"label":"i"},{"row":0,"at":1,"label":"j"}],"note":"i = 4: s[4] = a = s[1]. \"aa\" is both a prefix and a suffix of \"aabaa\": pi[4] = 2."},
  {"rows":[{"label":"s","cells":["a","a","b","a","a","a","b"]},{"label":"pi","cells":[0,1,0,1,2,2,"·"],"hl":[5],"dim":[2]}],"pointers":[{"row":0,"at":5,"label":"i"},{"row":0,"at":1,"label":"j"}],"note":"i = 5: s[5] = a ≠ s[2] = b. Instead of restarting, fall back to the next border j = pi[1] = 1; s[1] = a matches, so pi[5] = 2."},
  {"rows":[{"label":"s","cells":["a","a","b","a","a","a","b"]},{"label":"pi","cells":[0,1,0,1,2,2,3],"ok":[6]}],"pointers":[{"row":0,"at":6,"label":"i"},{"row":0,"at":2,"label":"j"}],"note":"i = 6: s[6] = b = s[2]. \"aab\" is a border of the whole string: pi[6] = 3. j only climbs by 1 per step, so all fall-backs total O(n)."}]}
```

**Rolling hash.** Treat a string as a number in base B modulo M. Sliding the window by one: remove the leading char's contribution, multiply by B, add the new char. Equal hashes suggest equal strings (verify, or use two moduli to make collisions negligible).

## Template

```cpp
// Trie with fixed 26 children
struct Trie {
    struct Node { int next[26]; bool end = false; Node() { fill(next, next + 26, -1); } };
    vector<Node> t{Node()};                       // node 0 = root (vector avoids leaks)
    void insert(const string& w) {
        int cur = 0;
        for (char ch : w) {
            int c = ch - 'a';
            if (t[cur].next[c] == -1) { t[cur].next[c] = t.size(); t.emplace_back(); }
            cur = t[cur].next[c];
        }
        t[cur].end = true;
    }
    int walk(const string& s) const {             // node for prefix s, or -1
        int cur = 0;
        for (char ch : s) { cur = t[cur].next[ch - 'a']; if (cur == -1) return -1; }
        return cur;
    }
    bool search(const string& w) const { int n = walk(w); return n != -1 && t[n].end; }
    bool startsWith(const string& p) const { return walk(p) != -1; }
};

// KMP prefix function
vector<int> prefixFunction(const string& s) {
    int n = s.size();
    vector<int> pi(n, 0);
    for (int i = 1; i < n; ++i) {
        int j = pi[i - 1];                         // current border length
        while (j > 0 && s[i] != s[j]) j = pi[j - 1]; // fall back to a shorter border
        if (s[i] == s[j]) ++j;
        pi[i] = j;
    }
    return pi;
}

// Rolling hash over windows of length L (mod 2^64 via unsigned overflow)
// h(window) = s[i]*B^(L-1) + ... + s[i+L-1]; slide: h = (h - s[i]*B^(L-1)) * B + s[i+L]
```

## Worked example

**Word Search II** ([LeetCode 212](https://leetcode.com/problems/word-search-ii/)): board of letters and a list of words; return the words that can be formed by adjacent cells without reusing a cell.

Brute force: run single-word backtracking for each word: O(W × mn × 4^L). With up to 3·10^4 words, far too slow.

Insight: words share prefixes. Build a trie of all words, then backtrack from every cell **walking the trie at the same time**. If the next letter is not a child of the current trie node, no word can continue: prune. Store the word at its end node; when found, record it and clear it to avoid duplicates.

```cpp
class Solution {
    struct Node { Node* next[26] = {}; const string* word = nullptr; };
    vector<string> res;
    void dfs(vector<vector<char>>& b, int r, int c, Node* node) {
        char ch = b[r][c];
        if (ch == '#' || !node->next[ch - 'a']) return;     // visited, or no word continues
        node = node->next[ch - 'a'];
        if (node->word) { res.push_back(*node->word); node->word = nullptr; } // dedupe
        b[r][c] = '#';                                       // choose
        static const int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr >= 0 && nc >= 0 && nr < (int)b.size() && nc < (int)b[0].size())
                dfs(b, nr, nc, node);                        // explore
        }
        b[r][c] = ch;                                        // unchoose
    }
public:
    vector<string> findWords(vector<vector<char>>& board, vector<string>& words) {
        Node root;                                           // nodes leak; fine for a sketch
        for (const string& w : words) {
            Node* cur = &root;
            for (char ch : w) {
                if (!cur->next[ch - 'a']) cur->next[ch - 'a'] = new Node();
                cur = cur->next[ch - 'a'];
            }
            cur->word = &w;
        }
        for (int r = 0; r < (int)board.size(); ++r)
            for (int c = 0; c < (int)board[0].size(); ++c)
                dfs(board, r, c, &root);
        return res;
    }
};
```

```text
board            words: oath, pea, eat, rain
o a a n          trie root children: o, p, e, r
e t a e
i h k r          from (0,0) 'o': trie o -> a (0,1) -> t (1,1) -> h (2,1)  => "oath"
i f l v          from (1,3) 'e': trie e -> a (1,2) -> t (1,1)             => "eat"
                 from any 'p': no 'p' on board; 'r' at (2,3): r -> a? neighbours
                 e, k, v: no 'a' -> pruned immediately
answer [oath, eat]
```

```diagram
{"type":"tree","title":"Word Search II: walking the trie of {oath, pea, eat, rain}","root":{"id":"root","label":"root","children":[
  {"id":"o","label":"o","children":[{"id":"oa","label":"a","children":[{"id":"oat","label":"t","children":[{"id":"oath","label":"h","sub":"oath"}]}]}]},
  {"id":"p","label":"p","children":[{"id":"pe","label":"e","children":[{"id":"pea","label":"a","sub":"pea"}]}]},
  {"id":"e","label":"e","children":[{"id":"ea","label":"a","children":[{"id":"eat","label":"t","sub":"eat"}]}]},
  {"id":"r","label":"r","children":[{"id":"ra","label":"a","children":[{"id":"rai","label":"i","children":[{"id":"rain","label":"n","sub":"rain"}]}]}]}]},
 "steps":[
  {"hl":["root"],"note":"All four words live in one trie. From every board cell we run ONE DFS that moves on the board and in the trie together."},
  {"hl":["root","o"],"note":"Cell (0,0) is 'o' and root has child o: enter. Any cell whose letter is not a root child dies after one check."},
  {"hl":["root","o","oa","oat"],"note":"Neighbours (0,1) 'a' and then (1,1) 't' are children of the current trie node, so the walk continues."},
  {"hl":["root","o","oa","oat","oath"],"ok":["oath"],"note":"(2,1) 'h' reaches a node that stores \"oath\": record it and clear the word so it is not reported twice."},
  {"hl":["root","e","ea","eat"],"ok":["oath","eat"],"note":"'e' at (1,0) has no neighbour 'a' and stops at once. 'e' at (1,3) → 'a' (1,2) → 't' (1,1) completes \"eat\"."},
  {"hl":["root","r"],"ok":["oath","eat"],"dim":["ra","rai","rain"],"note":"'r' at (2,3): its neighbours are e, k, v, none of them the trie child 'a'. The whole \"rain\" branch is pruned in one step."},
  {"ok":["oath","eat"],"dim":["p","pe","pea","ra","rai","rain"],"note":"No cell is 'p', so the \"pea\" subtree is never entered. Answer [oath, eat]; work was shared across all words."}]}
```

A further optimisation: remove leaf trie nodes after their word is found, so exhausted branches are never explored again.

## Variations & traps

- **Design Add and Search Words:** `.` means "try all 26 children" in a DFS over the trie.
- **Search Suggestions System:** walk the trie per typed prefix and collect up to 3 words in lexicographic DFS order (or sort + binary search).
- **Replace Words:** walk each word down the trie and stop at the first `end` node.
- **Maximum XOR of Two Numbers:** binary trie, greedily take the opposite bit.
- **Find the Index of the First Occurrence (strStr):** KMP on `needle + '#' + haystack`; or simple O(n·m) is accepted, but know KMP.
- **Repeated Substring Pattern:** with `p = pi[n-1]`, the string is periodic iff `p > 0 && n % (n - p) == 0`.
- **Longest Duplicate Substring:** binary search the length + rolling hash set.

> [!PITFALL] Traps
> - **Hash collisions:** compare actual substrings on a hash match, or double hashing.
> - **Memory:** 26 pointers per node is heavy; arrays of indices in a vector (template) are cache-friendly and leak-free.
> - **`search` vs `startsWith`:** reaching the node is not enough for `search`; the node must also be marked `end`.
> - **Word Search II duplicates:** the same word can be found from several starting cells; clear the stored word after the first hit.
> - **Forgetting to restore the board cell** after backtracking makes later searches miss valid paths.
> - **KMP separator:** in `p + '#' + t`, the separator must not occur in either string, or a border can straddle it.

> [!DEEP] Why KMP is linear, and the bigger string toolbox
> - **Amortised proof:** `j` increases by at most 1 per character, and every fall-back strictly decreases it while it stays ≥ 0. Total decreases ≤ total increases ≤ n, so the whole loop is O(n).
> - **Why the fall-back is correct:** the borders of `s[0..i]` are exactly the longest border, then the border of that border, and so on (`pi[j-1]` chain). Trying them longest first finds the longest extendable one.
> - **Aho–Corasick (1975):** a trie of all patterns plus KMP-style failure links; finds every occurrence of every pattern in O(text + total pattern length + matches). It is "KMP on a trie".
> - **Z-function:** `z[i]` = longest common prefix of s and s[i..]; an equivalent linear tool, often simpler for "pattern + separator + text".
> - **Rolling hash collision odds:** with a random base and a prime modulus p, two different length-L strings collide with probability ≤ L/p. If hashes behave like random values, n windows give about n^2/(2p) expected colliding pairs (birthday effect), so 10^5 windows mod 10^9+7 is risky; use mod 2^61 − 1 or two moduli. Plain mod 2^64 with a fixed base can be broken by Thue–Morse strings.
> - **Beyond interviews:** suffix arrays (with LCP) and suffix automata answer "number of distinct substrings" and "longest repeated substring" in O(n log n) or O(n).

### Practice

- [Find the Index of the First Occurrence in a String](https://leetcode.com/problems/find-the-index-of-the-first-occurrence-in-a-string/) — Easy
- [Repeated Substring Pattern](https://leetcode.com/problems/repeated-substring-pattern/) — Easy
- [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) — Medium
- [Design Add and Search Words Data Structure](https://leetcode.com/problems/design-add-and-search-words-data-structure/) — Medium
- [Replace Words](https://leetcode.com/problems/replace-words/) — Medium
- [Search Suggestions System](https://leetcode.com/problems/search-suggestions-system/) — Medium
- [Repeated DNA Sequences](https://leetcode.com/problems/repeated-dna-sequences/) — Medium
- [Word Search II](https://leetcode.com/problems/word-search-ii/) — Hard
- [Longest Happy Prefix](https://leetcode.com/problems/longest-happy-prefix/) — Hard
- [Longest Duplicate Substring](https://leetcode.com/problems/longest-duplicate-substring/) — Hard

> [!REMEMBER]
> - Trie: one node per prefix; lookups cost O(word length) and a failed prefix prunes every word below it.
> - Word Search II = build a trie of the words, then backtrack on the board while walking the trie.
> - KMP: `pi[i]` = longest proper border; on mismatch fall back to `pi[j-1]`, never restart.

### Check yourself
- What can a trie do that a hash set cannot? :: Answer prefix queries (startsWith, all words with a prefix) in O(prefix length) and prune searches by prefix.
- Why does Word Search II use a trie instead of one search per word? :: A single board DFS walks the trie, sharing work across words and pruning as soon as no word has the current prefix.
- What does pi[i] mean in KMP? :: Length of the longest proper prefix of s[0..i] that is also a suffix of s[0..i].
- How do you find all occurrences of p in t with the prefix function? :: Compute pi on p + '#' + t; positions where pi equals |p| are matches.
- How do you guard against rolling-hash collisions? :: Verify the substrings on a hash match, or use two independent hashes.

### Flashcards
- Signal: many prefix queries / autocomplete → which pattern? :: Trie.
- Signal: find many words in a letter grid → which pattern? :: Trie + backtracking (Word Search II).
- Signal: wildcard word search ('.' matches any letter) → which pattern? :: Trie with DFS over all children at wildcards.
- Signal: substring search in O(n + m), or longest prefix that is also a suffix → which pattern? :: KMP prefix function.
- Signal: repeated substrings of a given length, compare windows fast → which pattern? :: Rolling hash (Rabin-Karp), often with binary search on length.
- Signal: maximise XOR of two numbers → which pattern? :: Binary trie over bits, greedily choose the opposite bit.

# 31. Design-type DSA: LRU, LFU, min stack and friends
<!-- mins: 15 | tags: dsa, patterns, design, hashmap, linked-list -->

> [!TLDR]
> Signal: "design a class whose methods all run in O(1)", caches with eviction (LRU, LFU), stacks/queues with an extra query, "value at time t". Pattern: combine containers, one per need, linked by iterators or indices.
> Key insight: no single container does everything, so let a hashmap find the element and a list/vector keep the order, and update both on every call.

> [!DEF] Cache eviction policy
> The rule a fixed-size cache uses to choose which stored entry to throw out when a new entry arrives and the cache is full.
> *Example:* LRU evicts the entry unused for the longest time; FIFO evicts the oldest inserted.

> [!DEF] Least recently used (LRU) cache
> A fixed-capacity key-value store that, when full, evicts the entry whose last read or write is oldest. Every get or put of a key makes it the most recent.
> *Example:* capacity 2: put 1, put 2, get 1, put 3 evicts key 2.

> [!DEF] Least frequently used (LFU) cache
> A fixed-capacity key-value store that, when full, evicts the entry with the fewest accesses so far, breaking ties by evicting the least recently used among them.
> *Example:* if key A was read 5 times and key B once, B is evicted first.

> [!DEF] Min stack
> A stack that, besides push, pop and top, can report its current minimum element in O(1), typically by storing with each element the minimum of everything at or below it.

"Design a data structure" questions give you an API and complexity targets (usually O(1) per call). No single container meets them. The pattern is to **combine** two structures so each covers the other's weakness, and to keep them consistent on every operation.

## When to reach for it

> [!KEY] Signals for design-type DSA
> - "Implement a class with methods ... each in **O(1)** (average)".
> - Caches with eviction rules: least recently used (LRU), least frequently used (LFU).
> - A stack/queue with an extra query: get min, get max, built from other containers.
> - Versioned or time-stamped lookups: "value of key at time t".
> - O(1) insert, delete **and random element**.

## Core idea

List what each operation needs, then pick one structure per need:

| Need | Structure |
|---|---|
| Find by key in O(1) | `unordered_map` |
| Maintain an order (recency) with O(1) move/remove | doubly linked list (`std::list`) |
| Random index access / uniform random | `vector` |
| Sorted order or "largest ≤ t" | `map` / sorted vector + binary search |
| Min/max of a stack | store the running min alongside each element |

Then link them: the hashmap stores **iterators/indices** into the list or vector, so you can jump straight to an element and unlink it in O(1).

**`std::list::splice`** moves a node to another position without invalidating iterators. That is why `list` + `unordered_map<key, list::iterator>` is the canonical LRU.

**Amortised reasoning** is valid in these questions: a queue from two stacks moves each element at most once from `in` to `out`, so each operation is O(1) amortised even though one call might move many.

## Template

```cpp
// Min stack: each entry remembers the minimum at the time it was pushed
class MinStack {
    vector<pair<int, int>> st;                     // (value, min so far)
public:
    void push(int x) { st.push_back({x, st.empty() ? x : min(x, st.back().second)}); }
    void pop() { st.pop_back(); }
    int top() { return st.back().first; }
    int getMin() { return st.back().second; }
};

// Queue from two stacks: amortised O(1)
class MyQueue {
    stack<int> in, out;
    void shift() {                                 // only refill when out is empty
        if (out.empty()) while (!in.empty()) { out.push(in.top()); in.pop(); }
    }
public:
    void push(int x) { in.push(x); }
    int pop() { shift(); int x = out.top(); out.pop(); return x; }
    int peek() { shift(); return out.top(); }
    bool empty() { return in.empty() && out.empty(); }
};

// Time-based key-value store: timestamps for a key arrive increasing
class TimeMap {
    unordered_map<string, vector<pair<int, string>>> m;
public:
    void set(const string& key, const string& value, int timestamp) {
        m[key].push_back({timestamp, value});
    }
    string get(const string& key, int timestamp) {
        auto it = m.find(key);
        if (it == m.end()) return "";
        auto& v = it->second;
        auto p = upper_bound(v.begin(), v.end(), timestamp,     // first time > timestamp
                             [](int t, const pair<int, string>& e) { return t < e.first; });
        return p == v.begin() ? "" : prev(p)->second;           // latest time <= timestamp
    }
};
```

## Worked example

**LRU Cache** ([LeetCode 146](https://leetcode.com/problems/lru-cache/)): `get(key)` and `put(key, value)` in O(1); when full, evict the least recently used key.

Brute force: a vector of (key, value, lastUsed) and scan for lookups and for the oldest entry: O(n) per operation.

Needs: O(1) lookup by key (hashmap), O(1) "mark as most recent" and O(1) "remove least recent" (doubly linked list ordered by recency). Link them: the map stores the list iterator for each key.

```cpp
class LRUCache {
    int cap;
    list<pair<int, int>> items;                                // front = most recent
    unordered_map<int, list<pair<int, int>>::iterator> pos;    // key -> node
public:
    LRUCache(int capacity) : cap(capacity) {}
    int get(int key) {
        auto it = pos.find(key);
        if (it == pos.end()) return -1;
        items.splice(items.begin(), items, it->second);        // move to front, O(1)
        return it->second->second;
    }
    void put(int key, int value) {
        auto it = pos.find(key);
        if (it != pos.end()) {                                  // update + refresh
            it->second->second = value;
            items.splice(items.begin(), items, it->second);
            return;
        }
        if ((int)items.size() == cap) {                        // evict least recent
            pos.erase(items.back().first);
            items.pop_back();
        }
        items.emplace_front(key, value);
        pos[key] = items.begin();
    }
};
```

```text
capacity 2                   list (front = most recent)
put(1,1)                     [1]
put(2,2)                     [2,1]
get(1) -> 1                  [1,2]
put(3,3) full, evict 2       [3,1]
get(2) -> -1
put(4,4) full, evict 1       [4,3]
get(1) -> -1;  get(3) -> 3   [3,4];  get(4) -> 4   [4,3]
```

```diagram
{"type":"flow","title":"LRU cache, capacity 2: map + recency list","gap":[170,110],
 "nodes":[{"id":"m","label":"unordered_map","sub":"keys {1}","kind":"cache","col":1,"row":0},{"id":"n1","label":"1 : 1","sub":"MRU = LRU","col":0,"row":1,"hl":true}],
 "edges":[{"from":"m","to":"n1","label":"iter","style":"dashed"}],
 "steps":[
  {"nodes":[{"id":"m","label":"unordered_map","sub":"keys {1}","kind":"cache","col":1,"row":0},{"id":"n1","label":"1 : 1","sub":"MRU = LRU","col":0,"row":1,"hl":true}],
   "edges":[{"from":"m","to":"n1","label":"iter","style":"dashed"}],"note":"put(1,1): key missing and cache not full, so emplace_front and store the node's iterator in the map."},
  {"nodes":[{"id":"m","label":"unordered_map","sub":"keys {1, 2}","kind":"cache","col":1,"row":0},{"id":"n2","label":"2 : 2","sub":"MRU","col":0,"row":1,"hl":true},{"id":"n1","label":"1 : 1","sub":"LRU","col":1,"row":1}],
   "edges":[{"from":"m","to":"n2","style":"dashed"},{"from":"m","to":"n1","style":"dashed"},{"from":"n2","to":"n1","dir":"both"}],"note":"put(2,2): new keys always enter at the front. The back of the list is always the eviction victim."},
  {"nodes":[{"id":"m","label":"unordered_map","sub":"keys {1, 2}","kind":"cache","col":1,"row":0},{"id":"n1","label":"1 : 1","sub":"MRU","col":0,"row":1,"hl":true},{"id":"n2","label":"2 : 2","sub":"LRU","col":1,"row":1}],
   "edges":[{"from":"m","to":"n1","style":"dashed","hl":true},{"from":"m","to":"n2","style":"dashed"},{"from":"n1","to":"n2","dir":"both"}],"note":"get(1) → 1: the map jumps straight to node 1, and splice moves it to the front in O(1). The stored iterator stays valid."},
  {"nodes":[{"id":"m","label":"unordered_map","sub":"keys {1, 3}","kind":"cache","col":1,"row":0},{"id":"n3","label":"3 : 3","sub":"MRU","col":0,"row":1,"hl":true},{"id":"n1","label":"1 : 1","sub":"LRU","col":1,"row":1},{"id":"n2","label":"2 : 2","sub":"evicted","kind":"external","col":2,"row":1}],
   "edges":[{"from":"m","to":"n3","style":"dashed"},{"from":"m","to":"n1","style":"dashed"},{"from":"n3","to":"n1","dir":"both"}],"note":"put(3,3) on a full cache: read the victim key from items.back(), erase it from the map FIRST, pop_back, then insert 3 at the front."},
  {"nodes":[{"id":"m","label":"unordered_map","sub":"2 not found","kind":"cache","col":1,"row":0,"hl":true},{"id":"n3","label":"3 : 3","sub":"MRU","col":0,"row":1},{"id":"n1","label":"1 : 1","sub":"LRU","col":1,"row":1}],
   "edges":[{"from":"m","to":"n3","style":"dashed"},{"from":"m","to":"n1","style":"dashed"},{"from":"n3","to":"n1","dir":"both"}],"note":"get(2) → −1: a map miss. A miss does not touch the list, so recency is unchanged."},
  {"nodes":[{"id":"m","label":"unordered_map","sub":"keys {3, 4}","kind":"cache","col":1,"row":0},{"id":"n4","label":"4 : 4","sub":"MRU","col":0,"row":1,"hl":true},{"id":"n3","label":"3 : 3","sub":"LRU","col":1,"row":1},{"id":"n1","label":"1 : 1","sub":"evicted","kind":"external","col":2,"row":1}],
   "edges":[{"from":"m","to":"n4","style":"dashed"},{"from":"m","to":"n3","style":"dashed"},{"from":"n4","to":"n3","dir":"both"}],"note":"put(4,4): full again. Key 1 was used before key 3, so 1 sits at the back and is evicted."},
  {"nodes":[{"id":"m","label":"unordered_map","sub":"keys {3, 4}","kind":"cache","col":1,"row":0},{"id":"n3","label":"3 : 3","sub":"MRU","col":0,"row":1,"hl":true},{"id":"n4","label":"4 : 4","sub":"LRU","col":1,"row":1}],
   "edges":[{"from":"m","to":"n3","style":"dashed","hl":true},{"from":"m","to":"n4","style":"dashed"},{"from":"n3","to":"n4","dir":"both"}],"note":"get(1) → −1 (miss). get(3) → 3: splice 3 to the front; 4 becomes least recent."},
  {"nodes":[{"id":"m","label":"unordered_map","sub":"keys {3, 4}","kind":"cache","col":1,"row":0},{"id":"n4","label":"4 : 4","sub":"MRU","col":0,"row":1,"hl":true},{"id":"n3","label":"3 : 3","sub":"LRU","col":1,"row":1}],
   "edges":[{"from":"m","to":"n4","style":"dashed","hl":true},{"from":"m","to":"n3","style":"dashed"},{"from":"n4","to":"n3","dir":"both"}],"note":"get(4) → 4: every call was one hash lookup plus at most one splice/pop: O(1) each."}]}
```

Writing your own doubly linked list with head/tail sentinels is also fine and is what some interviewers expect; the logic is identical.

## Variations & traps

- **LFU Cache:** evict the least frequently used, ties broken by least recent. Keep `key → {value, freq, iterator}`, `freq → list of keys` (front = most recent), and `minFreq`. On access, move the key from list `f` to list `f+1`; if list `f` empties and `f == minFreq`, increment `minFreq`. On insert, `minFreq = 1`.

```cpp
class LFUCache {
    struct Entry { int val, freq; list<int>::iterator it; };
    int cap, minFreq = 0;
    unordered_map<int, Entry> info;               // key -> value, freq, position
    unordered_map<int, list<int>> byFreq;         // freq -> keys, front = most recent
    void touch(int key) {                         // bump frequency by one
        Entry& e = info[key];
        byFreq[e.freq].erase(e.it);
        if (byFreq[e.freq].empty()) {
            byFreq.erase(e.freq);
            if (minFreq == e.freq) ++minFreq;
        }
        ++e.freq;
        byFreq[e.freq].push_front(key);
        e.it = byFreq[e.freq].begin();
    }
public:
    LFUCache(int capacity) : cap(capacity) {}
    int get(int key) {
        auto f = info.find(key);
        if (f == info.end()) return -1;
        touch(key);
        return f->second.val;
    }
    void put(int key, int value) {
        if (cap == 0) return;
        auto f = info.find(key);
        if (f != info.end()) { f->second.val = value; touch(key); return; }
        if ((int)info.size() == cap) {
            int victim = byFreq[minFreq].back();  // least frequent, then least recent
            byFreq[minFreq].pop_back();
            if (byFreq[minFreq].empty()) byFreq.erase(minFreq);
            info.erase(victim);
        }
        byFreq[1].push_front(key);
        info[key] = {value, 1, byFreq[1].begin()};
        minFreq = 1;
    }
};
```

- **Insert Delete GetRandom O(1):** vector of values + map value → index. To delete, swap the element with the last, update the moved element's index, pop back.
- **Max Stack / Min Queue:** min stack trick, or monotonic deque for a queue.

> [!PITFALL] Traps
> - **Iterator invalidation:** `vector` iterators die on reallocation; `list` iterators survive splices and other erasures. Store list iterators, vector indices.
> - **Update path:** `put` on an existing key must refresh recency (LRU) or frequency (LFU); a common bug is treating it as a new insert.
> - **Capacity 0:** handle explicitly.
> - **Eviction order:** read `items.back().first` and erase it from the map *before* `pop_back`, or you lose the key you need to erase.
> - **LFU `minFreq`:** only an insert resets it to 1; a touch increments it only when the old bucket empties and was the minimum.

> [!INTERVIEW]
> Say the required complexities, list the needs, map needs to structures, *then* code. Interviewers often stop you once the design is right.

> [!DEEP] Why it is O(1), and what real systems do
> - **Cost accounting for LRU:** `get` = one hash lookup + one `splice` (pointer relinking); `put` adds at most one `pop_back` and one map erase. All are O(1); hashing is O(1) on average, O(n) worst case under adversarial keys (use `reserve`, or a randomised hash).
> - **LFU in O(1)** follows Shah, Mitra and Matani (2010): frequency buckets in a list, each holding a recency list; `minFreq` works because frequencies only grow by 1 and new keys start at 1.
> - **Production caches approximate LRU:** Redis samples a few keys and evicts the oldest of the sample; the Linux page cache keeps active and inactive lists (a CLOCK-like second-chance scheme); ARC (Megiddo and Modha, 2003) balances recency and frequency adaptively.
> - **Concurrency:** a single mutex around map + list is correct but serialises everything; sharding by key hash into N independent LRUs is the usual fix.
> - **RandomizedCollection (duplicates allowed):** map value → set of indices; delete swaps any one index with the last slot and fixes both index sets.

### Practice

- [Implement Queue using Stacks](https://leetcode.com/problems/implement-queue-using-stacks/) — Easy
- [Implement Stack using Queues](https://leetcode.com/problems/implement-stack-using-queues/) — Easy
- [Design HashMap](https://leetcode.com/problems/design-hashmap/) — Easy
- [Min Stack](https://leetcode.com/problems/min-stack/) — Medium
- [LRU Cache](https://leetcode.com/problems/lru-cache/) — Medium
- [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/) — Medium
- [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) — Medium
- [Design Twitter](https://leetcode.com/problems/design-twitter/) — Medium
- [LFU Cache](https://leetcode.com/problems/lfu-cache/) — Hard
- [All O'one Data Structure](https://leetcode.com/problems/all-oone-data-structure/) — Hard

> [!REMEMBER]
> - One structure per need: hashmap to find, linked list to order, vector for random access.
> - LRU = `unordered_map<key, list::iterator>` + `list`; splice to front on access, evict from the back.
> - Keep every structure consistent on every operation, including updates of existing keys.

### Check yourself
- Which two structures make an O(1) LRU cache and how are they linked? :: A doubly linked list ordered by recency and a hashmap from key to list iterator.
- Why use `list::splice` in LRU? :: It moves a node to the front in O(1) without invalidating its iterator stored in the map.
- How does a min stack return the minimum in O(1)? :: Each entry stores the minimum of the stack at the time it was pushed.
- Why is a queue from two stacks amortised O(1)? :: Each element moves from the in-stack to the out-stack at most once.
- How does Insert Delete GetRandom delete in O(1)? :: Swap the target with the last vector element, update the moved element's index in the map, pop back.

### Flashcards
- Signal: O(1) get/put with least-recently-used eviction → which pattern? :: Hashmap of key → iterator + doubly linked list ordered by recency.
- Signal: O(1) eviction by least frequency, ties by recency → which pattern? :: LFU: key → entry map, freq → list map, and minFreq.
- Signal: stack with O(1) getMin → which pattern? :: Store (value, min so far) pairs.
- Signal: value of a key as of time t → which pattern? :: Per-key list of (time, value) + binary search (upper_bound, step back).
- Signal: O(1) insert, delete and getRandom → which pattern? :: Vector + value→index map, delete by swapping with last.
- Signal: FIFO queue using only stacks → which pattern? :: Two stacks, refill output only when empty (amortised O(1)).

# 32. Segment trees and Fenwick trees
<!-- mins: 13 | tags: dsa, patterns, segment-tree, fenwick-tree, advanced -->

> [!TLDR]
> Signal: range sum/min/max queries **interleaved** with updates, or "count smaller elements to the right". Pattern: Fenwick tree (sums, counts) or segment tree (min/max, lazy range updates), O(log n) per operation.
> Key insight: precompute sums over O(n) blocks of power-of-two sizes so any prefix or range is a union of O(log n) blocks, and any point lies in only O(log n) blocks to update.

> [!DEF] Range query
> A question about a contiguous stretch a[l..r] of an array, such as its sum, minimum or maximum. "Dynamic" range queries are interleaved with updates that change array values.
> *Example:* sum of a[2..5], then set a[3] = 7, then sum of a[1..4].

> [!DEF] Fenwick tree (binary indexed tree, BIT)
> An array-based structure for prefix sums under updates: entry i stores the sum of a block of elements ending at i whose length is the lowest set bit of i (1-indexed). Both "add to one element" and "sum of a prefix" touch only O(log n) entries.
> *Example:* t[6] covers a[5..6] because 6 = 0b110 has lowest set bit 2.

> [!DEF] Segment tree
> A binary tree over an array in which each node stores an aggregate (sum, min, max) of one segment and its two children split that segment in half. Any range is covered by O(log n) nodes, so range queries and point updates cost O(log n), even for min/max.
> *Example:* over [2, 1, 5, 3], the root stores 11, its children store 3 (for [2, 1]) and 8 (for [5, 3]).

Prefix sums answer range sums in O(1) but an update costs O(n) to rebuild. A plain array updates in O(1) but sums in O(n). When **both** updates and range queries are frequent, Fenwick trees and segment trees do each in O(log n). They are uncommon in SDE-1/SDE-2 interviews, but recognising when they are needed (and when they are not) matters.

## When to reach for it

> [!KEY] Signals for Fenwick and segment trees
> - "**Range sum/min/max query**" **interleaved with point updates** (Range Sum Query - Mutable).
> - "For each element, count elements to its right that are smaller/larger" (inversion-style counting): Fenwick over value ranks.
> - Range updates + range queries (segment tree with lazy propagation, rarely asked).
> - Interval booking counts at scale (My Calendar III) or skyline-type problems: often solvable with a sweep + ordered map instead.
> - If there are **no updates**, use prefix sums. If queries come only at the end, use a difference array. Reach for these trees only when updates and queries interleave.

## Core idea

**Fenwick tree (Binary Indexed Tree).** `t[i]` stores the sum of a block of length `lowbit(i) = i & -i` ending at i (1-indexed). A prefix query jumps down by removing the lowest set bit: O(log n) blocks. An update jumps up by adding the lowest set bit, touching every block that covers the index: O(log n). It supports any **invertible** operation (sums, counts, XOR). Tiny code, tiny constant.

```diagram
{"type":"array","title":"Fenwick blocks: prefix(7) over a[1..8]","rows":[{"label":"i","cells":[1,2,3,4,5,6,7,8],"indices":false,"dim":[0,1,2,3,4,5,6,7]},{"label":"a","cells":[3,2,-1,6,5,4,-3,3],"indices":false}],
 "steps":[
  {"window":{"row":1,"from":6,"to":6,"label":"t[7] = −3"},"note":"i = 7 = 0b111, lowest set bit 1: t[7] covers just a[7]. Add −3, then strip that bit."},
  {"window":{"row":1,"from":4,"to":5,"label":"t[6] = 9"},"note":"i = 6 = 0b110, lowest set bit 2: t[6] covers a[5..6]. Running sum −3 + 9 = 6."},
  {"window":{"row":1,"from":0,"to":3,"label":"t[4] = 10"},"note":"i = 4 = 0b100, lowest set bit 4: t[4] covers a[1..4]. Running sum 6 + 10 = 16."},
  {"rows":[{"label":"i","cells":[1,2,3,4,5,6,7,8],"indices":false,"dim":[0,1,2,3,4,5,6,7]},{"label":"a","cells":[3,2,-1,6,5,4,-3,3],"indices":false,"ok":[0,1,2,3,4,5,6]}],"note":"i = 0: stop. prefix(7) = 16 from 3 blocks, one per set bit of 7, so at most log2(n) blocks."},
  {"rows":[{"label":"i","cells":[1,2,3,4,5,6,7,8],"indices":false,"dim":[0,1,2,3,4,5,6,7]},{"label":"a","cells":[3,2,-1,6,5,4,-3,3],"indices":false,"hl":[2,3,7]}],"note":"Update at position 3 climbs the other way: i = 3 → 3 + 1 = 4 → 4 + 4 = 8. Exactly t[3], t[4], t[8] contain a[3]."}]}
```

**Segment tree.** A binary tree over the array; each node stores the aggregate (sum, min, max, gcd) of a segment, children split it in half. A query decomposes `[l, r]` into O(log n) fully covered nodes. An update changes one leaf and its O(log n) ancestors. Works for non-invertible operations like min/max, and extends to lazy range updates.

```diagram
{"type":"tree","title":"Segment tree over [2,1,5,3]: query sum[1..3]","root":{"id":"r","label":"11","sub":"[0..3]","children":[
  {"id":"L","label":"3","sub":"[0..1]","children":[{"id":"L0","label":"2","sub":"[0]"},{"id":"L1","label":"1","sub":"[1]"}]},
  {"id":"R","label":"8","sub":"[2..3]","children":[{"id":"R2","label":"5","sub":"[2]"},{"id":"R3","label":"3","sub":"[3]"}]}]},
 "steps":[
  {"hl":["r"],"note":"[0..3] only partly overlaps the query [1..3], so we cannot use 11; recurse into both children."},
  {"hl":["r","L"],"dim":["L0"],"ok":["L1"],"note":"[0..1] is partial too. Leaf [0] has no overlap (return 0); leaf [1] is fully covered (return 1)."},
  {"hl":["r","R"],"ok":["L1","R"],"dim":["L0","R2","R3"],"note":"[2..3] lies fully inside the query: return its stored 8 without descending."},
  {"ok":["L1","R"],"dim":["L0","R2","R3"],"note":"Answer 1 + 8 = 9. Any range splits into O(log n) fully covered nodes, at most two per level."}]}
```

Rule of thumb: sums and counts → Fenwick. Min/max or anything fancy → segment tree.

## Template

```cpp
// Fenwick tree, 0-based public interface
struct Fenwick {
    int n; vector<long long> t;
    Fenwick(int n) : n(n), t(n + 1, 0) {}
    void add(int i, long long delta) {                 // a[i] += delta
        for (++i; i <= n; i += i & -i) t[i] += delta;  // climb to covering blocks
    }
    long long prefix(int i) {                          // sum of a[0..i]
        long long s = 0;
        for (++i; i > 0; i -= i & -i) s += t[i];       // strip lowest set bit
        return s;
    }
    long long range(int l, int r) { return prefix(r) - (l ? prefix(l - 1) : 0); }
};

// Segment tree for range sum with point assignment (swap + for min/max as needed)
struct SegTree {
    int n; vector<long long> t;
    SegTree(const vector<int>& a) : n(a.size()), t(4 * a.size()) { build(a, 1, 0, n - 1); }
    void build(const vector<int>& a, int node, int l, int r) {
        if (l == r) { t[node] = a[l]; return; }
        int m = (l + r) / 2;
        build(a, 2 * node, l, m); build(a, 2 * node + 1, m + 1, r);
        t[node] = t[2 * node] + t[2 * node + 1];
    }
    void update(int node, int l, int r, int pos, long long val) {
        if (l == r) { t[node] = val; return; }
        int m = (l + r) / 2;
        if (pos <= m) update(2 * node, l, m, pos, val);
        else update(2 * node + 1, m + 1, r, pos, val);
        t[node] = t[2 * node] + t[2 * node + 1];
    }
    long long query(int node, int l, int r, int ql, int qr) {
        if (qr < l || r < ql) return 0;                // no overlap
        if (ql <= l && r <= qr) return t[node];        // fully covered
        int m = (l + r) / 2;
        return query(2 * node, l, m, ql, qr) + query(2 * node + 1, m + 1, r, ql, qr);
    }
};
// usage: seg.update(1, 0, n-1, i, v); seg.query(1, 0, n-1, l, r);
```

## Worked example

**Range Sum Query - Mutable** ([LeetCode 307](https://leetcode.com/problems/range-sum-query-mutable/)): `update(i, val)` sets `nums[i] = val`; `sumRange(l, r)` returns the sum. Up to 3·10^4 calls.

Brute force A: array, O(1) update, O(n) query. Brute force B: prefix sums, O(1) query, O(n) update. Either is O(n) per call in the worst mix.

Insight: we need both in O(log n). Sums are invertible, so a Fenwick tree suffices. An assignment becomes an add of `val - nums[i]`; keep a copy of nums to know the old value.

```cpp
class NumArray {
    vector<int> a;
    Fenwick fw;
public:
    NumArray(vector<int>& nums) : a(nums), fw(nums.size()) {
        for (int i = 0; i < (int)a.size(); ++i) fw.add(i, a[i]);  // O(n log n) build
    }
    void update(int i, int val) { fw.add(i, val - a[i]); a[i] = val; }
    int sumRange(int l, int r) { return (int)fw.range(l, r); }
};
```

```text
nums = [1,3,5]      Fenwick t[1..3] covers: t1=[0], t2=[0..1], t3=[2]
build: add(0,1): t1=1, t2=1    add(1,3): t2=4    add(2,5): t3=5
sumRange(0,2) = prefix(2): i=3 -> t3=5; i=2 -> t2=4; total 9
update(1,2): delta -1 -> i=2: t2=3 (i=4 > n stop)
sumRange(0,2): t3 + t2 = 5 + 3 = 8
```

```diagram
{"type":"array","title":"NumArray on [1,3,5]: Fenwick t[1..3]","rows":[{"label":"nums","cells":[1,3,5]},{"label":"t[1..3]","cells":[0,0,0],"indices":false}],
 "steps":[
  {"note":"Empty tree. Coverage by lowbit: t1 = nums[0], t2 = nums[0..1], t3 = nums[2]."},
  {"rows":[{"label":"nums","cells":[1,3,5]},{"label":"t[1..3]","cells":[1,1,0],"indices":false,"hl":[0,1]}],"pointers":[{"row":0,"at":0,"label":"add"}],"note":"add(0, 1): i = 1 → t1 = 1; i = 1 + 1 = 2 → t2 = 1; i = 4 > n, stop."},
  {"rows":[{"label":"nums","cells":[1,3,5]},{"label":"t[1..3]","cells":[1,4,0],"indices":false,"hl":[1]}],"pointers":[{"row":0,"at":1,"label":"add"}],"note":"add(1, 3): i = 2 → t2 = 4; i = 2 + 2 = 4 > n, stop. t1 is untouched because it does not cover index 1."},
  {"rows":[{"label":"nums","cells":[1,3,5]},{"label":"t[1..3]","cells":[1,4,5],"indices":false,"hl":[2]}],"pointers":[{"row":0,"at":2,"label":"add"}],"note":"add(2, 5): i = 3 → t3 = 5; i = 3 + 1 = 4 > n, stop. Build done."},
  {"rows":[{"label":"nums","cells":[1,3,5]},{"label":"t[1..3]","cells":[1,4,5],"indices":false,"ok":[1,2]}],"note":"sumRange(0, 2) = prefix(2): i = 3 → +t3 = 5; i = 3 − 1 = 2 → +t2 = 4; i = 0 stop. Total 9."},
  {"rows":[{"label":"nums","cells":[1,2,5],"hl":[1]},{"label":"t[1..3]","cells":[1,3,5],"indices":false,"hl":[1]}],"pointers":[{"row":0,"at":1,"label":"set"}],"note":"update(1, 2): an assignment becomes add(1, 2 − 3 = −1). i = 2 → t2 = 3; i = 4, stop. Keep nums to know the old value."},
  {"rows":[{"label":"nums","cells":[1,2,5]},{"label":"t[1..3]","cells":[1,3,5],"indices":false,"ok":[1,2]}],"note":"sumRange(0, 2) = t3 + t2 = 5 + 3 = 8. Both update and query touched O(log n) cells."}]}
```

## Variations & traps

> [!DEF] Coordinate compression
> Replacing each value by its rank among the distinct values present (0, 1, 2, ...), so huge or sparse values can index a small array while keeping their order.
> *Example:* [1000, 5, 10^9, 5] becomes [1, 0, 2, 0].

- **Count of Smaller Numbers After Self:** coordinate-compress values to ranks; scan right to left; answer for i is `prefix(rank - 1)`, then `add(rank, 1)`. Merge sort counting also works.
- **Reverse Pairs / Count of Range Sum:** Fenwick over compressed values (or prefix sums), or merge sort.
- **Range min with updates:** segment tree (min is not invertible, so plain Fenwick does not work).
- **Range update + point query:** Fenwick over the difference array.
- **Coordinate compression:** sort unique values, map with `lower_bound`. Needed whenever values are large but few.

> [!PITFALL] Traps
> - **Off-by-one:** Fenwick is 1-indexed internally; the template shifts by one. Index 0 in a raw BIT loops forever (`0 & -0 == 0`).
> - **Segment tree size:** allocate 4n nodes for the recursive version.
> - **Assignment vs add:** a Fenwick tree only adds; "set a[i] = v" must add `v - old`, so keep the old values.
> - **Min/max in a Fenwick tree:** prefix min works only if values only decrease; a general range min needs a segment tree.
> - **Overflow:** sums of 10^5 values up to 10^9 need `long long`.

> [!INTERVIEW]
> First mention simpler options (prefix sums, sorting + two pointers, ordered map). Bring out these trees when updates and queries truly interleave.

> [!DEEP] Why O(log n), and the advanced variants
> - **Fenwick correctness:** t[i] covers `(i − lowbit(i), i]`. Stripping the lowest set bit moves to the block just left of the current one, so prefix(i) is a disjoint union of one block per set bit of i: ≤ ⌊log2 n⌋ + 1 blocks. Adding lowbit climbs to the next block whose range contains i; each step raises the lowest set bit, so ≤ log2 n steps.
> - **O(n) build:** for i = 1..n, `t[i] += a[i]`, then push `t[i]` into `t[i + lowbit(i)]` if it exists, instead of n separate adds.
> - **Segment tree query bound:** at each level, at most two nodes are partially covered (the ones containing the query's ends), so a query visits O(4 log n) nodes.
> - **Lazy propagation:** for range updates, store a pending tag at a fully covered node and push it to the children only when a later call descends there; both range update and range query stay O(log n).
> - **Range update + range query with two BITs:** maintain B1 and B2 so that prefix(i) = B1(i)·i − B2(i); a classic trick that avoids a segment tree.
> - **Other relatives:** iterative bottom-up segment tree (2n array, faster), persistent segment trees (versions), sparse tables for static range min in O(1) per query after O(n log n) build.

### Practice

- [Range Sum Query - Immutable](https://leetcode.com/problems/range-sum-query-immutable/) — Easy
- [Range Sum Query - Mutable](https://leetcode.com/problems/range-sum-query-mutable/) — Medium
- [Queries on a Permutation With Key](https://leetcode.com/problems/queries-on-a-permutation-with-key/) — Medium
- [Count of Smaller Numbers After Self](https://leetcode.com/problems/count-of-smaller-numbers-after-self/) — Hard
- [Reverse Pairs](https://leetcode.com/problems/reverse-pairs/) — Hard
- [Count of Range Sum](https://leetcode.com/problems/count-of-range-sum/) — Hard
- [Create Sorted Array through Instructions](https://leetcode.com/problems/create-sorted-array-through-instructions/) — Hard
- [My Calendar III](https://leetcode.com/problems/my-calendar-iii/) — Hard
- [The Skyline Problem](https://leetcode.com/problems/the-skyline-problem/) — Hard

> [!REMEMBER]
> - Updates and range queries interleaved → Fenwick (sums/counts) or segment tree (min/max/lazy); otherwise prefix sums.
> - Fenwick: query strips the lowest set bit (`i -= i & -i`), update adds it (`i += i & -i`).
> - "Count smaller to the right" = compress to ranks, scan right to left, query then add.

### Check yourself
- When do you need a Fenwick/segment tree instead of prefix sums? :: When point updates and range queries are interleaved; prefix sums need O(n) per update.
- What does t[i] cover in a Fenwick tree? :: The sum of the last `i & -i` elements ending at index i (1-indexed).
- Why can't a plain Fenwick tree answer range minimum with updates? :: Min is not invertible, so range answers cannot be formed by subtracting prefixes.
- How do you count smaller elements to the right with a Fenwick tree? :: Compress values to ranks, scan right to left, query prefix(rank−1), then add 1 at rank.
- How do you turn "set nums[i] = val" into a Fenwick operation? :: Add the delta `val - old` at i and store the new value.

### Flashcards
- Signal: range sums with interleaved point updates → which pattern? :: Fenwick tree (BIT), O(log n) per operation.
- Signal: range min/max with interleaved updates → which pattern? :: Segment tree.
- Signal: for each element count smaller elements to its right → which pattern? :: Fenwick over compressed ranks scanning right to left (or merge sort).
- Signal: range sums, no updates → which pattern? :: Prefix sums (no tree needed).
- Signal: many range additions, read only at the end → which pattern? :: Difference array (no tree needed).
- Fenwick update and query loops? :: Update: i += i & −i. Query: i −= i & −i.

# 33. Pattern recognition drill
<!-- mins: 20 | tags: dsa, patterns, drill, recognition -->

> [!TLDR]
> Signal: any unseen problem. Pattern: read signal words and constraints, map them to a pattern, and check that pattern's precondition.
> Key insight: recognition is a lookup you can train. Each pattern exists to remove one specific waste in the brute force, so name the waste and the pattern follows.

> [!DEF] Problem signal
> A word, phrase or constraint in a problem statement that hints at which pattern applies, such as "contiguous", "sorted", "k-th largest", "minimum steps" or "n ≤ 20". A signal suggests a pattern; the pattern's precondition still has to be checked.
> *Example:* "longest substring with at most 2 distinct characters" signals a variable sliding window.

> [!DEF] Pattern recognition (in problem solving)
> The skill of mapping a new problem to a known algorithmic pattern by reading its signals and constraints, then confirming the match by checking the pattern's precondition, instead of inventing a solution from scratch.

This lesson is practice in the one skill that matters on interview day: reading a statement and naming the pattern, with a one-line reason. For each problem, cover the answer, say the pattern and the key insight out loud, then reveal.

Aim for under 30 seconds each. If you hesitate, reread the matching lesson's "When to reach for it" section. Repeat the drill until every answer is instant.

## How to answer each one

> [!KEY] The four-step read
> 1. Underline the signal words (contiguous, sorted, k-th, all, minimum steps, dependencies).
> 2. Check the constraints: what complexity do they allow?
> 3. Name the pattern **and** the precondition that makes it valid.
> 4. State the one-line insight that removes the brute force's waste.

## The signal map

```diagram
{"type":"mindmap","center":"Signals → patterns: arrays and strings","branches":[
 {"label":"Sorted / pair or triple sums","items":["Two pointers","Binary search","Min max / max min → BS on answer"]},
 {"label":"Contiguous subarray","items":["Monotone → sliding window","Negatives → prefix sum + map","Window max → monotonic deque"],"hl":true},
 {"label":"Next greater / span","items":["Monotonic stack"]},
 {"label":"Top k / stream / median","items":["Heap of size k","Two heaps","Quickselect / buckets"]},
 {"label":"Values in [1, n], O(1) space","items":["Cyclic sort","Index as hash","Fast/slow on indices"]},
 {"label":"Prefixes / words / text","items":["Trie","KMP prefix function","Rolling hash"]}],
 "caption":"Read the statement for these phrases first; each branch is one lesson's 'When to reach for it'."}
```

```diagram
{"type":"mindmap","center":"Signals → patterns: graphs, trees, search, DP","branches":[
 {"label":"Fewest steps / nearest","items":["Unweighted → BFS","Many sources → multi-BFS","Weights → Dijkstra","≤ k edges → Bellman-Ford"],"hl":true},
 {"label":"Dependencies / ordering","items":["Topological sort (Kahn)","Cycle check → DFS colours"]},
 {"label":"Connectivity, edges arrive","items":["Union-Find","Kruskal MST"]},
 {"label":"Tree paths / levels","items":["Bottom-up DFS","Level-order BFS","BST → in-order"]},
 {"label":"All / every arrangement","items":["Backtracking","Prune early"]},
 {"label":"Count ways / best choice","items":["Greedy if exchange works","Else DP: 1D, knapsack","Strings, interval, bitmask"]}],
 "caption":"'All solutions' means backtracking; 'how many' or 'best' with overlapping choices means DP."}
```

## The drill

1. For each day's temperature, find how many days you wait until a warmer day.
   <details><summary>Answer</summary>Monotonic stack (decreasing). Days still waiting sit on the stack; a warmer day pops them and the answer is the index difference.</details>

2. Find the length of the longest substring with at most two distinct characters.
   <details><summary>Answer</summary>Variable sliding window. "At most k distinct" is monotone, so extend right and shrink left while distinct count exceeds 2.</details>

3. Given n courses and prerequisite pairs, decide whether all courses can be finished.
   <details><summary>Answer</summary>Topological sort (Kahn's). Possible iff the processed count reaches n; otherwise a cycle blocks some courses.</details>

4. Split an array of positive integers into m contiguous parts so that the largest part sum is as small as possible.
   <details><summary>Answer</summary>Binary search on the answer. "Can every part be at most X?" is monotone in X and checkable by greedy packing in O(n).</details>

5. Count subarrays whose sum is divisible by k; numbers may be negative.
   <details><summary>Answer</summary>Prefix sums + hashmap of remainders. Two equal prefix remainders bound a divisible subarray; normalise negative mod.</details>

6. Numbers arrive one at a time; after each, report the median.
   <details><summary>Answer</summary>Two heaps. Max-heap for the lower half, min-heap for the upper half, balanced within one; median from the tops.</details>

7. In a 0/1 grid, compute each cell's distance to the nearest 0.
   <details><summary>Answer</summary>Multi-source BFS. Push every 0 at distance 0; the first time BFS reaches a cell is its nearest-zero distance.</details>

8. Return all arrangements of n queens on an n×n board with no two attacking.
   <details><summary>Answer</summary>Backtracking. Place one queen per row; O(1) conflict checks with column, r−c and r+c sets.</details>

9. Given intervals, find the minimum number to remove so the rest do not overlap.
   <details><summary>Answer</summary>Greedy by earliest end. Keeping the interval that finishes first leaves the most room (exchange argument); removals = n − kept.</details>

10. Count the ways to make an amount from unlimited coins, where order does not matter.
    <details><summary>Answer</summary>Unbounded knapsack counting DP with coins in the outer loop, so each combination is counted once.</details>

11. A linked list may contain a cycle; return the node where the cycle starts using O(1) memory.
    <details><summary>Answer</summary>Fast and slow pointers (Floyd). After they meet, reset one to head and advance both by one; they meet at the entrance.</details>

12. An array of n integers in [1, n] has some values twice and some missing; return the missing ones with O(1) extra space.
    <details><summary>Answer</summary>Index as hash. Negate a[v−1] for every value v (or cyclic sort); indices still positive are missing values.</details>

13. Return the maximum of every window of size k.
    <details><summary>Answer</summary>Monotonic deque. Older smaller elements can never be the max again, so keep a decreasing deque; expire the front by index.</details>

14. Given equations like a==b and b!=c over variables, decide whether they can all hold.
    <details><summary>Answer</summary>Union-Find. Union all equalities first, then every inequality must join different groups.</details>

15. Find the cheapest flight route from src to dst using at most k stops.
    <details><summary>Answer</summary>Bellman-Ford limited to k+1 rounds, copying the distance array each round so paths grow by one edge per round.</details>

16. Return the k most frequent words.
    <details><summary>Answer</summary>Hashmap counts + heap of size k (or bucket sort by frequency). The heap's top is the weakest of the current top k.</details>

17. Find the minimum number of insertions, deletions and replacements to turn one string into another.
    <details><summary>Answer</summary>Two-sequence DP (edit distance) over prefixes; on mismatch take 1 + min of replace, delete, insert.</details>

18. In a binary tree, find the maximum sum of any path between two nodes.
    <details><summary>Answer</summary>Bottom-up tree DFS. Record node + left + right globally (path bends here); return node + max(left, right), clamping negatives to 0.</details>

19. A sorted array was rotated at an unknown pivot; find a target in O(log n).
    <details><summary>Answer</summary>Binary search. At any mid one half is sorted; check if the target lies within the sorted half's range and discard the other.</details>

20. Given a board of letters and a dictionary, find every dictionary word that can be traced through adjacent cells.
    <details><summary>Answer</summary>Trie + backtracking. One DFS per cell walks the trie, pruning as soon as no word has the current prefix.</details>

21. Build a cache with O(1) get and put that evicts the least recently used entry.
    <details><summary>Answer</summary>Hashmap of key → list iterator + doubly linked list ordered by recency; splice to front on access, evict from back.</details>

22. Each element tells the maximum jump length from that position; find the minimum jumps to reach the last index.
    <details><summary>Answer</summary>Greedy BFS by levels. Track the current reach and the farthest next reach; jump when you hit the current reach.</details>

23. Given bar heights, compute how much rainwater is trapped.
    <details><summary>Answer</summary>Two pointers. Move the side with the smaller max; its water is bounded by its own max since the other side is at least as tall.</details>

24. Find the length of the longest strictly increasing subsequence for n up to 10^5.
    <details><summary>Answer</summary>Patience sorting: maintain the smallest tail for each length and lower_bound each value, O(n log n).</details>

25. An array receives point updates interleaved with queries for the sum of a range.
    <details><summary>Answer</summary>Fenwick tree (or segment tree). Prefix sums would need O(n) per update; a BIT does both in O(log n).</details>

## Patterns that are easy to confuse

| Looks like | But actually | Deciding question |
|---|---|---|
| Sliding window | Prefix sum + hashmap | Can values be negative? |
| Greedy | DP | Is there a small counterexample? |
| DFS | BFS | Do you need the shortest path? |
| BFS | Dijkstra | Are edge weights different? |
| Backtracking | DP | Do you need all solutions or just a count/optimum? |
| Heap | Quickselect / bucket sort | Is the data static, and is O(n) needed? |
| Binary search on index | Binary search on answer | Are you searching positions or candidate values? |
| Union-Find | DFS components | Do edges arrive over time with queries in between? |

> [!PITFALL] How recognition goes wrong
> - **Matching on topic words, not structure:** "array" does not mean two pointers; look for sorted, contiguous, monotone.
> - **Skipping the precondition:** sliding window needs monotonicity (no negatives for sums); greedy needs an exchange argument; binary search needs a monotone predicate.
> - **Ignoring constraints:** n ≤ 20 is a loud hint for bitmask/backtracking; n = 10^5 rules out O(n^2).
> - **Stopping at the first pattern:** many hards are two patterns stacked (binary search + greedy check, trie + backtracking, sort + heap).

> [!DEEP] Constraints → target complexity (about 10^8 simple operations per second)
> | n up to | Allowed time | Typical patterns |
> |---|---|---|
> | 10–12 | O(n!) | permutations, backtracking |
> | 20–25 | O(2^n · n) | bitmask DP, subsets, meet in the middle at 40 |
> | 100–500 | O(n^3) | interval DP, Floyd–Warshall |
> | 1,000–5,000 | O(n^2) | two-sequence DP, O(n^2) LIS |
> | 10^5–10^6 | O(n log n) or O(n) | sorting, heaps, binary search, two pointers, prefix sums, Fenwick |
> | ≥ 10^9 (a value, not a length) | O(log V) or O(√V) | binary search on the answer, math |
>
> Experts run this table *before* reading the story of the problem: it removes most candidate patterns in seconds. A value bound (like "sum ≤ 10^4") rather than a length bound often signals pseudo-polynomial DP such as knapsack.

### Practice

- [Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) — Medium
- [Subarray Sums Divisible by K](https://leetcode.com/problems/subarray-sums-divisible-by-k/) — Medium
- [01 Matrix](https://leetcode.com/problems/01-matrix/) — Medium
- [Satisfiability of Equality Equations](https://leetcode.com/problems/satisfiability-of-equality-equations/) — Medium
- [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/) — Medium
- [Split Array Largest Sum](https://leetcode.com/problems/split-array-largest-sum/) — Hard
- [Word Search II](https://leetcode.com/problems/word-search-ii/) — Hard
- [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) — Hard

> [!REMEMBER]
> - Signals + constraints first, pattern second, precondition third, insight fourth.
> - Every pattern removes one waste of the brute force; name the waste to find the pattern.
> - When two patterns look alike, ask the deciding question from the confusion table.

### Check yourself
- What single question decides between sliding window and prefix sum + hashmap for subarray sums? :: Whether values can be negative; negatives break window monotonicity.
- What decides between DFS and BFS on an unweighted graph? :: Whether you need shortest paths (BFS) or just reachability/structure (either, DFS often simpler).
- What decides between backtracking and DP? :: Listing all solutions needs backtracking; a count or optimum with repeated subproblems suggests DP.
- What decides between binary search on index and on the answer? :: Whether you search positions in a sorted structure or candidate values with a monotone feasibility check.
- What four steps should you run on every new problem statement? :: Underline signals, check constraints for target complexity, name pattern plus precondition, state the insight that removes the brute force's waste.

### Flashcards
- Signal: "how many days until a warmer day" → which pattern? :: Monotonic decreasing stack.
- Signal: split into m parts minimising the largest sum → which pattern? :: Binary search on the answer + greedy check.
- Signal: distance from every cell to the nearest 0 → which pattern? :: Multi-source BFS.
- Signal: equalities and inequalities between variables → which pattern? :: Union-Find (equalities first, then check inequalities).
- Signal: cheapest route with at most k stops → which pattern? :: Bellman-Ford with k+1 rounds.
- Signal: find many dictionary words on a letter board → which pattern? :: Trie + backtracking.
- Signal: minimum jumps to reach the end → which pattern? :: Greedy BFS-by-levels over reach ranges.
- Signal: LIS with n = 10^5 → which pattern? :: Patience sorting (tails + lower_bound), O(n log n).
