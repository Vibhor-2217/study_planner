# Python for a C++ developer: the mental model
<!-- mins: 9 | tags: python, basics, references, mutability -->

> [!TLDR]
> Python is a slow, convenient steering wheel over fast C/C++/CUDA engines. Every value is a heap object and every variable is a reference to one, like a `std::shared_ptr`: assignment copies the pointer, never the object. Mutation is visible through every alias; rebinding a name is not.

> [!DEF] Dynamic typing
> A language rule where types belong to values at run time rather than to variables at compile time, so one name can refer to an int now and a string later. Type errors surface only when the offending line runs.
> *Example:* `x = 3` then `x = "three"` is legal Python; the equivalent with `int x` is a compile error in C++.

> [!DEF] Name binding
> In Python, a variable is a name attached to an object that lives elsewhere in memory, like a pointer; binding (with `=`, argument passing or `return`) points the name at an object without copying it. Rebinding moves the name; it never changes the object.
> *Example:* after `b = a`, both names point at the same list.

> [!DEF] Mutable object
> An object whose contents can be changed in place after it is created, so every name pointing at it sees the change. An immutable object can never change; any "change" builds a new object instead.
> *Example:* `list`, `dict` and `set` are mutable; `int`, `str` and `tuple` are immutable.

## Why this exists

Almost all ML code is written in Python. Not because Python is fast (it is roughly 10–100x slower than C++ for plain loops), but because Python is a convenient *steering wheel* over fast engines written in C, C++ and CUDA: NumPy, PyTorch, scikit-learn.

So the job of Python in ML is orchestration: load data, call a library function that does the heavy maths in compiled code, print results. If you find yourself writing a Python `for` loop over a million numbers, that is usually a smell.

Your C++ knowledge transfers well. What changes is the *memory model*: how variables, objects and copying work. Get that right and most "weird" Python bugs disappear.

## Interpreted and dynamically typed

> [!DEF] Bytecode
> A compact, low-level instruction format that an interpreter's virtual machine executes, sitting between source code and machine code. CPython turns each `.py` file into bytecode (cached as `.pyc` files) and then interprets it one instruction at a time.

CPython (the standard interpreter) compiles your `.py` file to bytecode and runs it in a virtual machine. There is no separate compile step and no linker. Errors such as a typo in a function name show up only when that line actually runs.

Dynamic typing means the *type lives on the object, not on the variable*. A variable is just a name.

```python
x = 3          # x names an int object
x = "three"    # now x names a str object; legal
print(type(x)) # <class 'str'>
```

In C++, `int x` is a box of 4 bytes that can only hold ints. In Python, `x` is a label you can stick on any object.

## Indentation is syntax

Blocks are defined by indentation (4 spaces by convention), not braces. A colon opens a block.

```python
for i in range(3):        # range(3) yields 0, 1, 2
    if i % 2 == 0:        # colon opens a block
        print(i, "even")  # indented = inside the if
    else:
        print(i, "odd")
print("done")             # dedented = after the loop
```

Mixing tabs and spaces causes `IndentationError`. Configure your editor to insert 4 spaces.

## Everything is an object; names are references

Every value in Python is a heap object with a type, a reference count and a value: ints, floats, strings, lists, functions, classes, modules. Even `3` is an object.

The best C++ analogy: **every Python variable behaves like a `std::shared_ptr<Object>`**. Assignment copies the pointer, never the object.

```python
a = [1, 2, 3]   # create a list object; a points to it
b = a           # b points to the SAME list (no copy)
b.append(4)     # mutate through b
print(a)        # [1, 2, 3, 4]  -- a sees the change
print(a is b)   # True: same object (pointer equality)
print(a == b)   # True: equal values
```

`is` compares identity (same object, like comparing pointers). `==` compares values (calls `__eq__`, like `operator==`). Use `is` only for `None`: `if x is None:`.

Step through what happens in memory. Predict each frame before pressing Next.

```diagram
{"type":"flow","title":"Names are references to heap objects","gap":[230,70],
 "nodes":[{"id":"a","label":"a","kind":"tensor","col":0,"row":0},{"id":"L1","label":"list object","sub":"[1, 2, 3]   refcount 1","col":1,"row":0}],
 "edges":[{"from":"a","to":"L1"}],
 "steps":[
  {"note":"a = [1, 2, 3]: Python allocates a list object on the heap and binds the name a to it."},
  {"nodes":[{"id":"a","label":"a","kind":"tensor","col":0,"row":0},{"id":"b","label":"b","kind":"tensor","col":0,"row":1},{"id":"L1","label":"list object","sub":"[1, 2, 3]   refcount 2","col":1,"row":0.5}],
   "edges":[{"from":"a","to":"L1"},{"from":"b","to":"L1","hl":true}],"note":"b = a copies the reference, not the list: one object, two names, refcount 2."},
  {"nodes":[{"id":"a","label":"a","kind":"tensor","col":0,"row":0},{"id":"b","label":"b","kind":"tensor","col":0,"row":1},{"id":"c","label":"c","kind":"tensor","col":0,"row":2},{"id":"L1","label":"list object","sub":"[1, 2, 3]   refcount 2","col":1,"row":0.5},{"id":"L2","label":"new list object","sub":"[1, 2, 3]   refcount 1","col":1,"row":2}],
   "edges":[{"from":"a","to":"L1"},{"from":"b","to":"L1"},{"from":"c","to":"L2","hl":true}],"note":"c = a.copy() allocates a second list (its slots still point at the same int objects: a shallow copy)."},
  {"nodes":[{"id":"a","label":"a","kind":"tensor","col":0,"row":0},{"id":"b","label":"b","kind":"tensor","col":0,"row":1},{"id":"c","label":"c","kind":"tensor","col":0,"row":2},{"id":"L1","label":"list object","sub":"[1, 2, 3, 4]   refcount 2","col":1,"row":0.5,"hl":true},{"id":"L2","label":"new list object","sub":"[1, 2, 3]   refcount 1","col":1,"row":2}],
   "edges":[{"from":"a","to":"L1","hl":true},{"from":"b","to":"L1","hl":true},{"from":"c","to":"L2"}],"note":"a.append(4) mutates the shared object, so a and b both see 4; c is a different object and does not."}],
 "caption":"Variables are arrows, objects are boxes. Assignment draws a new arrow; only mutation changes a box."}
```

> [!KEY]
> A Python variable is a name bound to an object. Assignment, argument passing and `return` all copy the *reference*. Nothing is ever copied unless you ask for a copy.

> [!ANALOGY]
> Names are luggage tags tied to suitcases. `b = a` ties a second tag to the same suitcase. Packing a shirt into it (mutation) is visible whichever tag you follow; moving a tag to another suitcase (rebinding) does not touch the first one.

## Mutable vs immutable

Some types can be changed in place, others cannot.

| Immutable (cannot change) | Mutable (can change in place) |
|---|---|
| `int`, `float`, `bool`, `str`, `tuple`, `frozenset`, `None` | `list`, `dict`, `set`, NumPy arrays, most user classes |

With immutable objects, "changing" a variable actually rebinds the name to a new object:

```python
x = 10
y = x       # both name the int 10
x += 1      # creates a new int 11 and rebinds x
print(y)    # 10 -- y still names the old object
```

With mutable objects, `+=` mutates in place, so every alias sees it:

```python
a = [1, 2]
b = a
a += [3]    # list += extends in place
print(b)    # [1, 2, 3]
```

```diagram
{"type":"compare","title":"Rebinding vs mutating","cols":[
 {"title":"Rebind: x = x + 1, s = s + 'a'","points":["Builds a NEW object","Moves only this one name","Aliases keep the old object"],"verdict":"Invisible to aliases"},
 {"title":"Mutate: xs.append(1), xs[0] = 9, arr += 1","points":["Changes the object in place","Every name bound to it sees the change","Only possible for mutable types"],"verdict":"Visible to aliases","hl":true}]}
```

## How arguments are passed

> [!DEF] Call by sharing
> Python's argument-passing rule: the function receives a copy of the reference, so caller and callee point at the same object. Mutating that object is visible to the caller; rebinding the parameter name is not.

Python passes *object references by value* (often called "call by sharing"). Think: the function receives a copy of the `shared_ptr`.

- Mutating the object inside the function is visible to the caller.
- Rebinding the parameter name inside the function is not.

```python
def add_item(lst):
    lst.append(99)   # mutates caller's list
    lst = [0]        # rebinds local name only; caller unaffected

data = [1]
add_item(data)
print(data)          # [1, 99]
```

> [!PITFALL] In-place helpers corrupt the caller's data
> A helper that does `x -= x.mean()` on a NumPy array you passed in rewrites the caller's array. If that array was your raw training data, every later experiment silently runs on modified data. Either document "in place" loudly or start with `x = x.copy()`.

## Copying

> [!DEF] Shallow copy
> A copy that creates a new outer container but fills it with references to the same inner objects; a deep copy instead recursively copies every nested object too.
> *Example:* `list(a)` on `[[1, 2], [3, 4]]` makes a new outer list whose two rows are still shared with `a`.

Because assignment never copies, you copy explicitly:

```python
import copy
a = [[1, 2], [3, 4]]
shallow = list(a)          # new outer list, same inner lists (also a[:] or a.copy())
deep = copy.deepcopy(a)    # recursively copies everything
a[0].append(5)
print(shallow[0])          # [1, 2, 5] -- shared inner list
print(deep[0])             # [1, 2]
```

## Small things that trip C++ people

- `/` is always true division: `7 / 2 == 3.5`. Integer division is `//`: `7 // 2 == 3`. Note `-7 // 2 == -4` (floors, unlike C++ which truncates to -3).
- `int` has arbitrary precision: `2**100` just works. `float` is a C `double`.
- Truthiness: `0`, `0.0`, `""`, `[]`, `{}`, `None` are falsy. `if my_list:` means "if non-empty".
- Logical operators are words: `and`, `or`, `not`.
- No `++`. Use `i += 1`.
- `None` is the null value; functions without `return` return `None`.

## Common pitfall: the aliased grid

```python
grid = [[0] * 3] * 3   # outer list holds 3 references to ONE inner list
grid[0][0] = 1
print(grid)            # [[1, 0, 0], [1, 0, 0], [1, 0, 0]]
grid = [[0] * 3 for _ in range(3)]  # correct: 3 separate inner lists
```

> [!TRY]
> Paste into a Google Colab cell and run it (Shift+Enter).
>
> ```python
> a = [1, 2, 3]
> b = a                    # alias, not copy
> c = a.copy()             # real (shallow) copy
> a.append(4)
> print(a, b, c)           # [1, 2, 3, 4] [1, 2, 3, 4] [1, 2, 3]
> print(a is b, a is c)    # True False
> print(id(a), id(b), id(c))  # id() is like the address of the object
>
> def double_in_place(xs):
>     for i in range(len(xs)):
>         xs[i] *= 2       # mutates the caller's list
>
> double_in_place(c)
> print(c)                 # [2, 4, 6]
> print(7 / 2, 7 // 2, -7 // 2, 2 ** 100)
> ```

> [!INTERVIEW]
> "What is the difference between `is` and `==`?" and "Are Python arguments passed by value or by reference?" are standard warm-ups. The precise answer: names are references; the reference is passed by value; mutation is visible, rebinding is not.

> [!DEEP] What CPython actually does
> - **Object header.** Every object starts with a reference count and a pointer to its type (16 bytes on 64-bit). That is why `sys.getsizeof(3)` is 28 bytes and a list of a million floats costs about 32 MB (8-byte pointer + 24-byte float each) versus 8 MB in a NumPy `float64` array.
> - **Memory management.** Reference counting frees most objects the instant the last name lets go (deterministic, like `shared_ptr`). A generational cycle collector (`gc` module) handles reference cycles that refcounting cannot. Since Python 3.12, objects such as `None`, `True` and small ints are *immortal* (PEP 683): their refcount is never touched.
> - **Caches that fool `is`.** Ints from -5 to 256 are pre-allocated singletons and many short strings are interned, so `a is b` can be `True` for equal small values and `False` for equal large ones. Never use `is` for value comparison.
> - **`+=` is two operations.** `x += y` calls `x.__iadd__(y)` (mutate if supported) and then *rebinds* `x` to the result. Famous consequence: `t = ([1],); t[0] += [2]` raises `TypeError` (tuples cannot rebind a slot) yet `t` is now `([1, 2],)`, because the list was already mutated.
> - **The GIL.** Only one thread executes Python bytecode at a time in standard CPython, which is why ML libraries release the GIL inside their C/CUDA kernels and why data loading uses worker *processes*. Python 3.13 ships an experimental free-threaded build (PEP 703).

> [!REMEMBER]
> - Every variable is a reference; assignment and argument passing never copy objects.
> - Mutation is visible through all aliases; rebinding (including `+=` on immutables) is not.
> - Use `is` only for `None`; use `==` for values; copy explicitly with `.copy()` or `copy.deepcopy`.

### Check yourself
- What does `b = a` do when `a` is a list? :: It makes `b` a second name for the same list object; no copy is made.
- Why does `x += 1` on an int not affect another name bound to the old value? :: Ints are immutable, so `+=` creates a new int object and rebinds only `x`.
- If a function appends to a list parameter, does the caller see it? :: Yes, the function mutates the shared object; only rebinding the parameter would be invisible.
- What is wrong with `[[0] * 3] * 3`? :: The outer list holds three references to the same inner list, so changing one row changes all rows.
- What is `-7 // 2` in Python? :: `-4`, because `//` floors toward negative infinity (C++ truncates to -3).

### Flashcards
- C++ analogy for a Python variable :: A `shared_ptr` to a heap object; assignment copies the pointer, never the object.
- `is` vs `==` :: `is` checks identity (same object); `==` checks value equality via `__eq__`.
- Immutable built-in types :: `int`, `float`, `bool`, `str`, `tuple`, `frozenset`, `None`.
- Mutable built-in types :: `list`, `dict`, `set` (and NumPy arrays, most user classes).
- Argument passing model :: Call by sharing: the reference is passed by value; mutations are visible to the caller, rebinding is not.
- Shallow vs deep copy :: Shallow copies the outer container only (`list(a)`, `a.copy()`); `copy.deepcopy` copies nested objects too.
- Falsy values :: `0`, `0.0`, `""`, empty containers, `None`, `False`.

# Core data structures: list, dict, set, tuple
<!-- mins: 9 | tags: python, data-structures, complexity -->

> [!TLDR]
> `list` is a growable array of pointers (`std::vector<PyObject*>`), `dict` and `set` are hash tables (`unordered_map`/`unordered_set`, but `dict` keeps insertion order), and `tuple` is an immutable, hashable sequence. Pick by the operation you do most: index → list, lookup/membership → dict/set, fixed record or dict key → tuple.

> [!DEF] Hash table
> A data structure that stores items in an array of buckets, using a hash function to turn each key into a bucket position, so lookup, insert and delete take constant time on average regardless of size. Python's `dict` and `set` are hash tables.
> *Example:* `cfg["lr"]` hashes the string `"lr"` and jumps straight to its slot instead of scanning every key.

> [!DEF] Amortised time complexity
> The average cost per operation over a long sequence of operations, which can be low even when an occasional single operation is expensive.
> *Example:* `list.append` sometimes copies the whole array (O(n)), but capacity doubles geometrically, so appends cost O(1) each on average.

> [!DEF] Hashable
> A property of an object that has a hash value which never changes during its lifetime and agrees with equality (equal objects have equal hashes). Only hashable objects can be dict keys or set members.
> *Example:* `(2, 3)` and `"cat"` are hashable; a list is not, because mutating it would change its hash.

## Why this exists

ML code constantly shuffles small collections around: lists of file paths, dicts of hyperparameters, sets of vocabulary words, tuples of `(image, label)`. Knowing which structure to use, and what each operation costs, is the same skill as choosing between `std::vector` and `std::unordered_map`.

Python has four built-in workhorses. All of them store *references* to objects, so they can mix types freely.

## list: a dynamic array

A `list` is essentially `std::vector<PyObject*>`: contiguous array of pointers, grows by over-allocating.

```diagram
{"type":"array","title":"Same four numbers: Python list vs NumPy array","rows":[
 {"label":"list slots","cells":["ptr","ptr","ptr","ptr"],"hl":[0,1,2,3]},
 {"label":"heap objects","cells":["int 3","int 1","int 2","int 5"],"indices":false,"dim":[0,1,2,3]},
 {"label":"ndarray buffer","cells":[3,1,2,5],"ok":[0,1,2,3],"indices":true}],
 "caption":"A list stores pointers to separately allocated objects (28+ bytes each, scattered); a NumPy int64 array stores the raw 8-byte values back to back."}
```

`append` is amortised O(1) because the list keeps spare capacity and only reallocates when it runs out:

```diagram
{"type":"array","title":"Why append is amortised O(1)","rows":[{"label":"capacity 4","cells":["a","b","c",""],"dim":[3]}],
 "note":"len 3, capacity 4: one spare slot.",
 "steps":[
  {"rows":[{"label":"capacity 4","cells":["a","b","c",""],"dim":[3]}],"note":"len 3, capacity 4: one spare slot."},
  {"rows":[{"label":"capacity 4","cells":["a","b","c","d"],"ok":[3]}],"note":"append(d): fits in the spare slot, O(1)."},
  {"rows":[{"label":"capacity 8","cells":["a","b","c","d","e","","",""],"hl":[0,1,2,3],"ok":[4],"dim":[5,6,7]}],"note":"append(e): full, so allocate a bigger block, copy 4 pointers, then write e. Rare O(n) step."},
  {"rows":[{"label":"capacity 8","cells":["a","b","c","d","e","f","g",""],"ok":[5,6],"dim":[7]}],"note":"The next appends are O(1) again. Geometric growth makes the copying cost O(1) per append on average."}]}
```

```python
xs = [3, 1, 2]        # literal
xs.append(5)          # amortised O(1), like push_back
xs[0]                 # O(1) index -> 3
xs[-1]                # negative index counts from the end -> 5
xs.pop()              # O(1) remove last -> 5
xs.insert(0, 9)       # O(n), shifts everything
xs.pop(0)             # O(n), shifts everything
2 in xs               # O(n) linear scan -> True
xs.sort()             # in place, O(n log n), stable (Timsort)
ys = sorted(xs, reverse=True)  # returns a new list
len(xs)               # O(1)
```

If you need fast pops from the front (a queue, BFS), use `collections.deque`, which is O(1) at both ends.

## dict: a hash map

A `dict` is like `std::unordered_map`, with one bonus: since Python 3.7 it **preserves insertion order**.

```python
cfg = {"lr": 0.001, "epochs": 10}   # literal
cfg["batch_size"] = 32              # insert/update, O(1) average
cfg["lr"]                           # lookup, O(1) average -> 0.001
cfg.get("dropout", 0.0)             # lookup with default, no KeyError
"epochs" in cfg                     # key membership, O(1) average
del cfg["epochs"]                   # delete
for key, value in cfg.items():      # iterate pairs in insertion order
    print(key, value)
```

`cfg["missing"]` raises `KeyError` (C++ `operator[]` would silently insert a default; Python does not).

## set: a hash set

A `set` is `std::unordered_set`: unique elements, O(1) average membership.

```python
vocab = {"the", "cat", "sat"}
vocab.add("the")             # no effect, already present
"cat" in vocab               # O(1) average -> True
a, b = {1, 2, 3}, {2, 3, 4}
a | b, a & b, a - b          # union {1,2,3,4}, intersection {2,3}, difference {1}
unique = set([3, 3, 1])      # dedupe a list -> {1, 3}
empty = set()                # NOT {} -- that is an empty dict
```

> [!PITFALL] Membership tests on a list inside a loop
> Checking `if word in big_list` inside a loop is O(n) per check, so the loop is O(n·m). Converting to a set first (`big = set(big_list)`) makes each check O(1) on average. This one-line fix routinely turns minutes into milliseconds in tokenisation and dedup code.

> [!KEY]
> Choose the container by its hot operation: positional access and append → `list`; "have I seen this?" or key lookup → `set`/`dict`; an immutable record or a composite key → `tuple`.

> [!ANALOGY]
> A list is a numbered shelf: instant if you know the slot number, slow if you must look at every item. A dict is a coat check: hand over the ticket (key) and the attendant goes straight to the right hook (hash bucket).

## tuple: an immutable sequence

A `tuple` is a fixed, immutable sequence, like a `const std::tuple` or a small `struct` without names.

```python
shape = (32, 3, 224, 224)  # batch, channels, height, width
shape[0]                   # 32
single = (5,)              # one-element tuple needs the trailing comma
x, y = (1, 2)              # unpacking
```

Why tuples matter:

- They are **hashable** (if their elements are), so they can be dict keys or set members. Lists cannot: `{[1, 2]: "a"}` raises `TypeError: unhashable type: 'list'`.
- Functions return multiple values as a tuple: `return loss, accuracy`.
- NumPy and PyTorch shapes are tuples.

## Complexity cheat sheet

| Operation | list | dict / set | C++ equivalent |
|---|---|---|---|
| index `x[i]` | O(1) | n/a | `vector[i]` |
| append / add | O(1) amortised | O(1) avg | `push_back` / `insert` |
| membership `in` | O(n) | O(1) avg | `find` |
| insert/delete at front | O(n) | n/a | `vector::insert` |
| delete by key | n/a | O(1) avg | `erase` |
| sort | O(n log n) | n/a | `std::stable_sort` |

## Hashability, precisely

A dict key must be hashable: it has a `__hash__` that never changes during its lifetime, and equal objects have equal hashes. Immutable built-ins are hashable. Mutable containers are not, because their hash would change if you mutated them, and the dict would lose track of them.

## Useful helpers from `collections`

```python
from collections import Counter, defaultdict, deque

words = "the cat sat on the mat".split()
counts = Counter(words)            # dict subclass counting occurrences
print(counts.most_common(2))       # [('the', 2), ('cat', 1)]

by_len = defaultdict(list)         # missing keys get a default list()
for w in words:
    by_len[len(w)].append(w)       # no KeyError on first access
print(dict(by_len))                # {3: ['the', 'cat', 'sat', 'the', 'mat'], 2: ['on']}

q = deque([1, 2, 3])
q.appendleft(0)                    # O(1)
q.popleft()                        # O(1) -> 0
```

`Counter` is how you build a vocabulary or check class balance in one line.

## Sorting with a key

```python
people = [("ana", 31), ("bo", 25), ("cy", 40)]
people.sort(key=lambda p: p[1])    # sort by age; key function like a projection
print(people)                      # [('bo', 25), ('ana', 31), ('cy', 40)]
```

`key=` replaces the C++ custom comparator. It is called once per element.

> [!TRY]
> ```python
> from collections import Counter
> labels = ["cat", "dog", "cat", "bird", "cat", "dog"]
> counts = Counter(labels)                 # class balance check
> print(counts)                            # Counter({'cat': 3, 'dog': 2, 'bird': 1})
>
> classes = sorted(set(labels))            # unique, sorted
> class_to_idx = {c: i for i, c in enumerate(classes)}  # dict comprehension
> print(class_to_idx)                      # {'bird': 0, 'cat': 1, 'dog': 2}
>
> y = [class_to_idx[c] for c in labels]    # encode labels as ints
> print(y)                                 # [1, 2, 1, 0, 1, 2]
>
> cache = {}
> cache[(2, 3)] = 6                        # tuple as key: fine
> try:
>     cache[[2, 3]] = 6                    # list as key: error
> except TypeError as e:
>     print("Error:", e)
> ```

> [!INTERVIEW]
> Expect "Why can't a list be a dict key?" (unhashable because mutable) and "What is the complexity of `x in list` vs `x in set`?" (O(n) vs O(1) average). The `class_to_idx` pattern above appears in nearly every classification codebase.

> [!DEEP] Inside the hash tables, and a reproducibility trap
> - **Compact dict (CPython 3.6+).** A dict is two arrays: a sparse *index table* of small integers and a dense *entries* array of `(hash, key, value)` rows in insertion order. Lookups hash into the index table (open addressing with perturbed probing), then jump to the entry. Insertion order is a free by-product of appending to the dense array; it became a language guarantee in 3.7.
> - **Load factor.** The table resizes when it is about 2/3 full, so a dict uses noticeably more memory than its contents. Millions of tiny dicts (one per sample) are a classic memory hog; use arrays, a DataFrame, or `__slots__` classes instead.
> - **Hash randomisation.** `str` and `bytes` hashes are salted per process (`PYTHONHASHSEED`) to resist hash-flooding attacks. So iteration order of a `set` of strings can differ between runs. If you build `class_to_idx` by iterating `set(labels)`, class ids can change from run to run and a saved model's output layer silently means something else. Always `sorted(set(labels))`.
> - **Worst case.** Average O(1) assumes a good hash spread; adversarial or degenerate hashes make lookups O(n).
> - **Timsort** (lists' sort) is stable, finds existing sorted runs and merges them, so already sorted or nearly sorted data sorts in about O(n).

> [!REMEMBER]
> - `list` = dynamic array of references; `in` on a list is O(n), on a `set`/`dict` O(1) average.
> - Dict keys must be hashable: immutable built-ins and tuples of them, never lists.
> - Build label maps from `sorted(set(labels))` so ids are stable across runs.

### Check yourself
- Which C++ containers correspond to `list`, `dict`, `set`? :: `std::vector` (of pointers), `std::unordered_map`, `std::unordered_set`.
- Why can a tuple be a dict key but a list cannot? :: Tuples are immutable and hashable (if their elements are); lists are mutable so their hash could change.
- What is the cost of `list.pop(0)` and what should you use instead? :: O(n) because elements shift; use `collections.deque.popleft()` which is O(1).
- How do you write an empty set? :: `set()`; `{}` is an empty dict.
- What does `cfg["missing"]` do vs `cfg.get("missing", 0)`? :: The first raises `KeyError`; the second returns the default `0`.

### Flashcards
- Python `list` internals :: Dynamic array of object references; append amortised O(1), index O(1), membership O(n).
- `dict` ordering guarantee :: Insertion order is preserved since Python 3.7.
- Membership test complexity in `set`/`dict` :: O(1) average (hash table).
- One-element tuple syntax :: `(5,)` with a trailing comma; `(5)` is just the int 5.
- `Counter` use in ML :: Counting labels or tokens in one line; `most_common(k)` gives the top k.
- `defaultdict(list)` :: A dict that creates an empty list for missing keys on first access.
- Requirement for a dict key :: Hashable: stable `__hash__` and consistent with `__eq__`; immutable built-ins qualify.

# Idiomatic Python: comprehensions, slicing, unpacking, f-strings
<!-- mins: 8 | tags: python, idioms, slicing -->

> [!TLDR]
> Five building blocks decode almost every dense line of ML code: comprehensions (a loop in one expression), half-open slicing `[start:stop:step]`, unpacking (`a, *rest = xs`), `enumerate`/`zip`, and f-strings. Learn to read them left to right and the one-liners stop being scary.

> [!DEF] Comprehension
> A Python expression that builds a list, dict or set by running a loop, optionally with a filter, inside the brackets themselves, replacing a create-empty-then-append loop.
> *Example:* `[x * x for x in range(5) if x % 2 == 0]` gives `[0, 4, 16]`.

> [!DEF] Slicing
> Extracting a contiguous or regularly spaced sub-sequence with `seq[start:stop:step]`, where `start` is included, `stop` is excluded, and negative numbers count from the end.
> *Example:* for `a = [0, 1, 2, 3, 4, 5]`, `a[1:4]` is `[1, 2, 3]` and `a[::-1]` is the reversed list.

> [!DEF] Unpacking
> Assigning the items of a sequence or other iterable to several names in one statement, matched by position; a starred name collects whatever is left over into a list.
> *Example:* `first, *rest = [1, 2, 3]` sets `first = 1` and `rest = [2, 3]`.

> [!DEF] f-string
> A string literal prefixed with `f` in which expressions inside `{}` are evaluated and formatted in place, with optional format specs after a colon (decimals, padding, percentages).
> *Example:* `f"loss={0.123456:.3f}"` gives `"loss=0.123"`.

## Why this exists

AI-generated and research ML code is dense with Python idioms. A single line like `xs, ys = zip(*[(a[::2], b) for a, b in pairs if b])` is unreadable until you know the four or five building blocks. This lesson covers them.

## List, dict and set comprehensions

A comprehension builds a collection from a loop in one expression. Read it as "collect EXPRESSION for each ITEM in ITERABLE if CONDITION".

> [!ANALOGY]
> A comprehension is a tiny SQL query: `[x.name for x in rows if x.age > 30]` is `SELECT name FROM rows WHERE age > 30`. The expression is the SELECT, the `for` is the FROM, the `if` is the WHERE.

```python
squares = [x * x for x in range(5)]            # [0, 1, 4, 9, 16]
evens = [x for x in range(10) if x % 2 == 0]   # [0, 2, 4, 6, 8]
lengths = {w: len(w) for w in ["hi", "there"]} # {'hi': 2, 'there': 5}
first_letters = {w[0] for w in ["ab", "ac", "b"]}  # {'a', 'b'}
pairs = [(i, j) for i in range(2) for j in range(2)]  # nested: outer loop first
# [(0, 0), (0, 1), (1, 0), (1, 1)]
```

The equivalent loop for `evens`:

```python
evens = []
for x in range(10):
    if x % 2 == 0:
        evens.append(x)
```

> [!DEF] Generator expression
> A comprehension written with round brackets that produces its values lazily, one at a time as they are requested, instead of building the whole collection in memory first.
> *Example:* `sum(x * x for x in range(10**6))` never holds a million-element list.

Use round brackets for a *generator expression*, which produces values lazily without building a list: `sum(x * x for x in range(10**6))`.

## Slicing

`seq[start:stop:step]` takes elements from `start` up to but **not including** `stop`. Any part can be omitted. Negative numbers count from the end.

```python
a = [0, 1, 2, 3, 4, 5]
a[1:4]    # [1, 2, 3]      indices 1, 2, 3
a[:3]     # [0, 1, 2]      first 3
a[3:]     # [3, 4, 5]      from index 3 to end
a[-2:]    # [4, 5]         last 2
a[::2]    # [0, 2, 4]      every second element
a[::-1]   # [5, 4, 3, 2, 1, 0]  reversed
a[:]      # shallow copy of the whole list
```

Half-open intervals behave like C++ iterators `[begin, end)`: `a[:k] + a[k:] == a` always holds.

```diagram
{"type":"array","title":"Slicing a = [0, 1, 2, 3, 4, 5]","rows":[{"label":"a","cells":[0,1,2,3,4,5]},{"label":"negative","cells":[-6,-5,-4,-3,-2,-1],"indices":false,"dim":[0,1,2,3,4,5]}],
 "window":{"row":0,"from":1,"to":3,"label":"a[1:4]"},"note":"a[1:4] takes indices 1, 2, 3: stop is excluded.",
 "steps":[
  {"window":{"row":0,"from":1,"to":3,"label":"a[1:4]"},"note":"a[1:4] takes indices 1, 2, 3: stop is excluded, so the length is 4 - 1 = 3."},
  {"window":{"row":0,"from":0,"to":2,"label":"a[:3]"},"note":"a[:3] = first 3 elements. a[:k] + a[k:] rebuilds a exactly."},
  {"window":{"row":0,"from":4,"to":5,"label":"a[-2:]"},"note":"Negative indices count from the end: -2 is index 4, so a[-2:] = [4, 5]."},
  {"window":null,"rows":[{"label":"a","cells":[0,1,2,3,4,5],"hl":[0,2,4]},{"label":"negative","cells":[-6,-5,-4,-3,-2,-1],"indices":false,"dim":[0,1,2,3,4,5]}],"note":"a[::2] steps by 2: indices 0, 2, 4."},
  {"window":null,"rows":[{"label":"a","cells":[0,1,2,3,4,5],"hl":[5,4,3,2,1,0]},{"label":"a[::-1]","cells":[5,4,3,2,1,0],"indices":false,"ok":[0,1,2,3,4,5]}],"note":"A negative step walks backwards: a[::-1] is a reversed copy."}]}
```

> [!KEY]
> Slices are half-open `[start, stop)`: the length is `stop - start`, and splitting at `k` with `a[:k]`, `a[k:]` never loses or duplicates an element.

Crucial difference for later: **slicing a list copies; slicing a NumPy array returns a view** that shares memory. You will meet this again in the NumPy lesson.

## Unpacking

Python can destructure any iterable into names.

```python
x, y = 3, 4                   # tuple packing then unpacking
x, y = y, x                   # swap without a temp
first, *rest = [1, 2, 3, 4]   # first=1, rest=[2, 3, 4]
*init, last = [1, 2, 3, 4]    # init=[1, 2, 3], last=4
(a, b), c = (1, 2), 3         # nested unpacking
```

In ML loops you will see this constantly:

```python
for images, labels in loader:        # each batch is a (images, labels) pair
    ...
```

## enumerate and zip

`enumerate` gives you an index alongside each item (no manual `i += 1`). `zip` walks several sequences in lockstep and stops at the shortest.

```python
names = ["a", "b", "c"]
scores = [0.9, 0.7, 0.8]
for i, name in enumerate(names):          # (0,'a'), (1,'b'), (2,'c')
    print(i, name)
for name, s in zip(names, scores):        # ('a',0.9), ('b',0.7), ('c',0.8)
    print(name, s)
for i, (name, s) in enumerate(zip(names, scores)):  # combine both
    print(i, name, s)
```

The "unzip" trick uses `*` to spread a list into separate arguments:

```python
pairs = [("a", 1), ("b", 2)]
letters, nums = zip(*pairs)   # zip(("a",1), ("b",2)) -> ('a','b'), (1,2)
```

## f-strings

An f-string evaluates expressions inside `{}` and formats them. The part after `:` is a format spec, much like `printf`.

```python
loss, acc, n = 0.123456, 0.8765, 1234567
print(f"loss={loss:.4f}")     # loss=0.1235   (4 decimals)
print(f"acc={acc:.1%}")       # acc=87.7%     (percentage)
print(f"n={n:,}")             # n=1,234,567   (thousands separator)
print(f"{loss=}")             # loss=0.123456 (debug form, Python 3.8+)
print(f"{'epoch':>8}|")       # right-align in 8 chars: '   epoch|'
print(f"{3:03d}")             # 003           (zero-pad)
```

A typical training log line: `print(f"epoch {epoch:3d} | train {tr:.4f} | val {va:.4f}")`.

## Other everyday idioms

> [!DEF] Context manager
> An object used with Python's `with` statement that runs setup code on entry and guaranteed cleanup code on exit, even if an exception is raised; it plays the role of RAII (resource acquisition is initialisation) in C++.
> *Example:* `with open("data.txt") as f:` closes the file automatically when the block ends.

```python
any(x > 0 for x in [-1, 2])        # True: at least one
all(x > 0 for x in [-1, 2])        # False
max(["aa", "b"], key=len)          # 'aa'
value = a if condition else b      # ternary (C++: condition ? a : b)
with open("data.txt") as f:        # context manager: file closed automatically (RAII)
    lines = f.read().splitlines()
```

The `with` statement is Python's RAII: cleanup runs on exit even when an exception is raised.

## Pitfalls

> [!PITFALL] `zip` silently truncates
> `zip(images, labels)` with 1000 images and 999 labels yields 999 pairs and no error, so one sample vanishes and, worse, every pair after a missing item may be misaligned. Use `zip(images, labels, strict=True)` (Python 3.10+) in data pipelines.

- Over-nested comprehensions are unreadable. If you need two `for`s and an `if`, a normal loop is often clearer.
- `zip` silently truncates to the shortest input. In Python 3.10+ use `zip(a, b, strict=True)` to raise an error on length mismatch, which catches data bugs.
- `a[::-1]` on a list is a reversed copy; it does not reverse in place (`a.reverse()` does).

> [!TRY]
> ```python
> data = [("img1.png", "cat"), ("img2.png", "dog"), ("img3.png", "cat"), ("img4.png", "bird")]
>
> paths, labels = zip(*data)                       # unzip into two tuples
> print(paths, labels)
>
> cats = [p for p, lab in data if lab == "cat"]    # filter with a comprehension
> print(cats)                                      # ['img1.png', 'img3.png']
>
> train, val = data[:3], data[3:]                  # simple split with slicing
> print(len(train), len(val))                      # 3 1
>
> for epoch, (p, lab) in enumerate(train, start=1):  # enumerate can start at 1
>     print(f"{epoch:02d} {p:>10} -> {lab.upper()}")
>
> losses = [2.3, 1.1, 0.71234, 0.5]
> print(f"best={min(losses):.3f} at step {losses.index(min(losses))}")
> ```

> [!DEEP] What the syntax compiles to
> - **Slices are objects.** `a[1:4:2]` calls `a.__getitem__(slice(1, 4, 2))`. That is how NumPy and PyTorch receive tuples of slices like `x[:, 1:3, ::2]` and turn them into strided views. `slice.indices(len)` normalises negative and missing bounds.
> - **Slice assignment can resize** a list: `a[1:3] = [9, 9, 9, 9]` replaces 2 elements with 4. `del a[::2]` removes every other element. NumPy arrays cannot resize this way.
> - **Comprehensions are faster than append loops** because they use a dedicated `LIST_APPEND` bytecode and avoid the `.append` attribute lookup per item; since Python 3.12 they are also inlined rather than run as a hidden function (PEP 709). They have their own scope: the loop variable does not leak, unlike a `for` loop.
> - **Generators compose lazily.** `sum(len(l) for l in open(path))` streams a file of any size in constant memory. `itertools` (`islice`, `chain`, `groupby`, `product`) gives C-speed building blocks for such pipelines.
> - **`zip(*rows)` materialises everything.** Unzipping a million pairs builds two million-element tuples at once; fine for metadata, wrong for tensors (use `np.stack` or keep arrays separate).

> [!REMEMBER]
> - Read a comprehension as EXPRESSION / for ITEM in ITERABLE / if CONDITION.
> - Slices are half-open `[start, stop)`; list slices copy, NumPy slices are views.
> - `zip` stops at the shortest input; use `strict=True` when lengths must match.

### Check yourself
- What does `a[-3:]` return? :: The last three elements of `a`.
- What does `first, *rest = [1, 2, 3]` assign? :: `first = 1`, `rest = [2, 3]`.
- What is the difference between `[x*x for x in xs]` and `(x*x for x in xs)`? :: The first builds a list now; the second is a lazy generator that yields values on demand.
- How do you format a float to 4 decimal places in an f-string? :: `f"{value:.4f}"`.
- What does `zip(*pairs)` do? :: Transposes a list of tuples, e.g. `[(a,1),(b,2)]` becomes `(a,b)` and `(1,2)`.

### Flashcards
- Comprehension reading order :: "EXPRESSION for ITEM in ITERABLE if CONDITION"; multiple `for`s nest left to right.
- Slice `a[start:stop:step]` :: Half-open `[start, stop)`; negatives count from the end; `a[::-1]` reverses.
- List slice vs NumPy slice :: List slicing copies; NumPy slicing returns a view sharing memory.
- Swap two variables in Python :: `x, y = y, x`
- `enumerate(xs, start=1)` :: Yields `(index, item)` pairs with the index starting at 1.
- `zip(a, b, strict=True)` :: Iterates in lockstep and raises if lengths differ (3.10+).
- f-string debug form :: `f"{x=}"` prints `x=` followed by the value.
- Python's RAII equivalent :: The `with` statement (context manager) guarantees cleanup on exit.

# Functions: arguments, lambdas, decorators, generators
<!-- mins: 10 | tags: python, functions, decorators, generators -->

> [!TLDR]
> Python functions are objects: you can pass them, store them, and wrap them. Defaults are evaluated once (so never use a mutable default), `*args/**kwargs` collect and spread arguments, a decorator is just `f = deco(f)`, and a generator (`yield`) produces values lazily, which is how data loaders stream datasets that do not fit in memory.

> [!DEF] First-class function
> A function that the language treats as an ordinary value: it can be stored in a variable or container, passed as an argument and returned from another function. All Python functions are first-class.
> *Example:* `sorted(words, key=len)` passes the built-in `len` function as an argument.

> [!DEF] Decorator
> A function that takes a function and returns a replacement, usually a wrapper that adds behaviour (timing, caching, disabling gradients) before or after calling the original. Writing `@deco` above `def f` means `f = deco(f)`.

> [!DEF] Generator
> A function containing `yield`; calling it returns an object that produces values one at a time, pausing after each `yield` and resuming where it left off on the next request, so only the current item needs to be in memory.
> *Example:* a `batches(data, 4)` generator hands out one batch per `next()` call.

## Why this exists

ML libraries expose huge functions with dozens of optional keyword arguments, wrap your code with decorators like `@torch.no_grad()`, and stream data through generators. Reading them requires understanding Python's flexible function machinery.

## Defining functions

```python
def scale(x, factor=2.0):      # factor has a default value
    """Multiply x by factor."""  # docstring: shown by help(scale)
    return x * factor

scale(3)                # 6.0  (positional, default used)
scale(3, 10)            # 30   (positional)
scale(3, factor=0.5)    # 1.5  (keyword argument)
scale(factor=0.5, x=3)  # 1.5  (keywords in any order)
```

Functions are objects: you can store them in variables, put them in dicts, and pass them as arguments, like function pointers or `std::function`.

```python
activations = {"double": lambda v: 2 * v, "neg": lambda v: -v}
print(activations["neg"](5))   # -5
```

## `*args` and `**kwargs`

`*args` collects extra positional arguments into a tuple. `**kwargs` collects extra keyword arguments into a dict.

```python
def log(*args, **kwargs):
    print("args:", args)       # tuple
    print("kwargs:", kwargs)   # dict

log(1, 2, lr=0.1, epochs=5)
# args: (1, 2)
# kwargs: {'lr': 0.1, 'epochs': 5}
```

The same stars *spread* a sequence or dict at the call site:

```python
cfg = {"factor": 3}
scale(2, **cfg)                # same as scale(2, factor=3) -> 6
nums = [2, 4]
scale(*nums)                   # same as scale(2, 4) -> 8
```

You will see `**kwargs` used to forward options to an inner function: `def make_model(**kwargs): return Model(**kwargs)`. This is why reading a library function's signature sometimes does not tell you all valid options: they are forwarded deeper.

Arguments after a bare `*` are keyword-only: `def f(x, *, verbose=False)` must be called `f(1, verbose=True)`.

## The mutable default pitfall

Default values are evaluated **once**, when the `def` statement runs, not on each call.

```python
def append_bad(item, bucket=[]):   # one list shared by every call
    bucket.append(item)
    return bucket

print(append_bad(1))   # [1]
print(append_bad(2))   # [1, 2]  -- surprise: state leaked between calls

def append_good(item, bucket=None):
    if bucket is None:             # create a fresh list per call
        bucket = []
    bucket.append(item)
    return bucket
```

Rule: never use a mutable object (`[]`, `{}`, an array) as a default. Use `None` and create it inside.

> [!PITFALL] The default is shared state
> `def f(x, cache={})` creates ONE dict when the module loads, and every call shares it. It looks like a fresh empty dict per call and behaves like a global. Linters flag this (`B006` in ruff/flake8-bugbear); turn that rule on.

## Lambdas

A `lambda` is a small anonymous function limited to a single expression. It is the C++ `[](auto x) { return ...; }`.

```python
square = lambda x: x * x
pairs = [(1, "b"), (0, "a")]
pairs.sort(key=lambda p: p[0])     # most common use: a key function
```

> [!DEF] Closure
> A function bundled with the variables it uses from the enclosing function where it was defined, so it can still read them after that outer function has returned. Python closures keep a live link to each variable, not a snapshot of its value.

Closures capture variables by reference to the enclosing scope (like `[&]`), and they see the value at call time, not at creation time:

```python
fns = [lambda: i for i in range(3)]
print([f() for f in fns])           # [2, 2, 2]  -- all see the final i
fns = [lambda i=i: i for i in range(3)]
print([f() for f in fns])           # [0, 1, 2]  -- default freezes the value
```

## Decorators

A decorator is a function that takes a function and returns a (usually wrapped) function. `@deco` above a `def` is shorthand for `f = deco(f)`.

```diagram
{"type":"flow","title":"What @timed builds","gap":[180,86],"nodes":[
 {"id":"c","label":"caller","sub":"slow_sum(10**6)","kind":"actor","col":0,"row":0},
 {"id":"w","label":"wrapper","sub":"start timer","col":1,"row":0,"hl":true},
 {"id":"f","label":"original slow_sum","sub":"does the work","col":2,"row":0},
 {"id":"p","label":"print elapsed","sub":"then return result","kind":"note","col":1,"row":1}],
 "edges":[{"from":"c","to":"w","label":"1. call"},{"from":"w","to":"f","label":"2. fn(*args)"},{"from":"f","to":"p","label":"3. result","style":"dashed"},{"from":"p","to":"c","label":"4. result","style":"dashed"}],
 "caption":"After decoration the name slow_sum points at wrapper; the original survives inside wrapper's closure."}
```

> [!ANALOGY]
> A decorator is gift wrapping: the present (your function) is unchanged inside, but whoever receives it must go through the wrapping first. Middleware in a web framework is the same idea.

```python
import time
import functools

def timed(fn):
    @functools.wraps(fn)                 # keep fn's name and docstring
    def wrapper(*args, **kwargs):        # accept any arguments
        start = time.perf_counter()
        result = fn(*args, **kwargs)     # call the original
        print(f"{fn.__name__} took {time.perf_counter() - start:.4f}s")
        return result
    return wrapper

@timed                                   # same as: slow_sum = timed(slow_sum)
def slow_sum(n):
    return sum(range(n))

slow_sum(10**6)                          # prints timing, returns the sum
```

Decorators you will meet in ML code:

- `@torch.no_grad()` turns off gradient tracking inside a function (used for evaluation).
- `@functools.lru_cache` memoises a function (caches results by arguments).
- `@staticmethod`, `@classmethod`, `@property` inside classes.
- `@dataclass` generates class boilerplate (next lesson).

## Generators

A function containing `yield` is a generator: calling it returns an iterator that runs the body lazily, pausing at each `yield` and resuming on the next request. State (local variables) is kept between yields.

```python
def batches(data, batch_size):
    for start in range(0, len(data), batch_size):
        yield data[start:start + batch_size]   # pause here, hand out one batch

gen = batches(list(range(10)), 4)
print(next(gen))       # [0, 1, 2, 3]
print(next(gen))       # [4, 5, 6, 7]
print(list(gen))       # [[8, 9]] -- the rest
```

Why generators matter in ML: a dataset may not fit in memory. A generator reads and yields one batch at a time, so memory stays constant. PyTorch's `DataLoader` is iterated exactly like this: `for x, y in loader:`.

```diagram
{"type":"sequence","title":"for b in batches(list(range(10)), 4)","actors":["for loop","batches()"],"reveal":true,"messages":[
 {"from":"for loop","to":"batches()","label":"call: build generator","why":"Calling a generator function runs NO body code; it returns a paused generator object."},
 {"from":"for loop","to":"batches()","label":"next()","why":"The for loop asks for the first item; the body runs until the first yield."},
 {"from":"batches()","to":"for loop","label":"yield [0, 1, 2, 3]","why":"Execution pauses; the local variable start = 0 is kept in the frame."},
 {"from":"for loop","to":"batches()","label":"next()","why":"Resume right after the yield, with start advanced to 4."},
 {"from":"batches()","to":"for loop","label":"yield [4, 5, 6, 7]","why":"Only one batch exists in memory at any moment."},
 {"from":"for loop","to":"batches()","label":"next()","why":"Resume again with start = 8."},
 {"from":"batches()","to":"for loop","label":"yield [8, 9]","why":"The last, shorter batch."},
 {"from":"for loop","to":"batches()","label":"next()","why":"The loop asks once more."},
 {"from":"batches()","to":"for loop","label":"StopIteration","hl":true,"why":"The body returned, so the generator raises StopIteration and the for loop ends cleanly."}]}
```

> [!KEY]
> A generator is a paused function. Each `next()` resumes it until the next `yield`. Memory holds one item at a time, which is why streaming data pipelines are built from generators and iterators.

> [!DEF] Iterator
> An object that hands out the items of a sequence one at a time through `next()` and raises `StopIteration` when there are none left; an iterable is anything that can produce an iterator via `iter()`, such as a list, dict, file or generator.

Under the hood, a `for` loop calls `iter(obj)` once, then `next()` repeatedly until a `StopIteration` exception. Any object implementing that protocol is iterable.

A generator can be consumed only once. If you `list(gen)` it, it is exhausted.

## Scope rule in one line

Python looks up names Local, then Enclosing function, then Global, then Built-in (LEGB). Assigning to a name inside a function makes it local unless declared `global` or `nonlocal`. Loops and `if` blocks do **not** create a new scope: a variable defined inside a `for` is still visible after it.

> [!TRY]
> ```python
> import functools
>
> def count_calls(fn):
>     @functools.wraps(fn)
>     def wrapper(*args, **kwargs):
>         wrapper.calls += 1                 # functions are objects: attach an attribute
>         return fn(*args, **kwargs)
>     wrapper.calls = 0
>     return wrapper
>
> @count_calls
> def mse(y_true, y_pred, *, reduction="mean"):
>     errs = [(t - p) ** 2 for t, p in zip(y_true, y_pred)]
>     return sum(errs) / len(errs) if reduction == "mean" else sum(errs)
>
> print(mse([1, 2, 3], [1, 2, 5]))                    # 1.333...
> print(mse([1, 2, 3], [1, 2, 5], reduction="sum"))   # 4
> print("calls:", mse.calls)                           # 2
>
> def batches(xs, bs):
>     for i in range(0, len(xs), bs):
>         yield xs[i:i + bs]
>
> for b in batches(list(range(7)), 3):
>     print(b)                                         # [0,1,2] [3,4,5] [6]
> ```

> [!INTERVIEW]
> The mutable default argument is a favourite Python trick question. Also common: "What is a decorator?" and "Generator vs list: when and why?" (memory: lazy, one item at a time; single pass).

> [!DEEP] Closures, decorator factories and generator plumbing
> - **Closures store cells, not values.** An inner function that uses an outer variable holds a reference to a *cell* (`fn.__closure__[0].cell_contents`). All lambdas created in one loop share the same cell, which is why they all see the final `i`. A default argument (`i=i`) copies the current value instead.
> - **Decorators with arguments are factories.** `@torch.no_grad()` has parentheses: `no_grad()` builds an object, and *that* object decorates your function. Writing your own needs three levels: `def retry(n): def deco(fn): def wrapper(*a, **k): ...`. `functools.wraps` also sets `wrapper.__wrapped__`, so tools can reach the original.
> - **`torch.no_grad` is both** a context manager (`with torch.no_grad():`) and a decorator; `contextlib.contextmanager` lets you build the same thing from a generator with one `yield` (code before the yield is `__enter__`, after it is `__exit__`).
> - **Generators are coroutines.** `gen.send(v)` resumes the generator with `yield` evaluating to `v`; `yield from sub` delegates to a sub-generator; `gen.close()` raises `GeneratorExit` inside it so `finally` blocks run. Async `await` grew out of this machinery.
> - **Multiprocessing caveat.** A `DataLoader` with `num_workers > 0` pickles the dataset to send it to worker processes. Lambdas, local functions and live generators cannot be pickled, so prefer module-level functions and map-style datasets.

> [!REMEMBER]
> - Defaults are evaluated once at `def` time: use `None`, then create the object inside.
> - `@deco` means `f = deco(f)`; use `functools.wraps` in every wrapper you write.
> - Generators yield lazily, keep their state between `next()` calls, and can be consumed only once.

### Check yourself
- When are default argument values evaluated? :: Once, when the `def` statement executes; so a mutable default is shared across calls.
- What do `*args` and `**kwargs` collect? :: Extra positional arguments into a tuple and extra keyword arguments into a dict.
- What does `@deco` above `def f` mean? :: `f = deco(f)`: f is replaced by whatever the decorator returns.
- Why use a generator for loading data? :: It yields one item or batch at a time, so the whole dataset never needs to be in memory.
- What does `[lambda: i for i in range(3)]` return when each is called? :: All return 2, because closures look up `i` at call time.

### Flashcards
- Mutable default fix :: Use `None` as the default and create the list/dict inside the function.
- `f(**cfg)` :: Spreads dict `cfg` as keyword arguments.
- Keyword-only arguments :: Parameters after a bare `*` in the signature must be passed by name.
- `functools.wraps` :: Copies the wrapped function's name and docstring onto the decorator's wrapper.
- `@torch.no_grad()` :: Decorator/context manager that disables gradient tracking, used for evaluation and inference.
- `yield` :: Turns a function into a generator that pauses and resumes, producing values lazily.
- Iterator protocol :: `iter(obj)` returns an iterator; `next()` gives items until `StopIteration`.
- LEGB :: Name lookup order: Local, Enclosing, Global, Built-in.

# Classes, dunder methods, type hints, dataclasses
<!-- mins: 10 | tags: python, oop, dunder, pytorch -->

> [!TLDR]
> Python syntax is a set of protocols: `len(x)` calls `x.__len__()`, `x[i]` calls `__getitem__`, `x(...)` calls `__call__`. PyTorch is built on them: a Dataset is anything with `__len__` and `__getitem__`, and `model(x)` runs `nn.Module.__call__`, which then calls your `forward`. Type hints document intent but are not enforced; dataclasses give you configs for free.

> [!DEF] Dunder method
> A specially named method, written with double underscores on both sides (like `__len__`), that Python calls automatically when built-in syntax or functions are used on an object; it is Python's form of operator overloading.
> *Example:* `len(ds)` calls `ds.__len__()` and `model(x)` calls `model.__call__(x)`.

> [!DEF] Duck typing
> A style of typing where an object is accepted wherever it supports the needed methods, regardless of which class it inherits from ("if it walks like a duck and quacks like a duck, it is a duck").
> *Example:* any class with `__len__` and `__getitem__` works with PyTorch's `DataLoader`.

> [!DEF] Type hint
> An optional annotation on a variable, parameter or return value that states the intended type, such as `def f(x: int) -> float`. Python ignores it at run time; editors and checkers like mypy use it to catch mistakes.

> [!DEF] Dataclass
> A Python class marked with `@dataclass` whose constructor, printable representation and equality check are generated automatically from its annotated fields, making it a convenient typed record for things like training configs.

## Why this exists

Every PyTorch model is a class. Every custom dataset is a class. Configs are often dataclasses. And the magic that makes `model(x)` call `forward`, or `len(dataset)` work, comes from *dunder* (double underscore) methods. This lesson decodes them.

## Classes in Python vs C++

```python
class Counter:
    total_instances = 0              # class attribute (like a static member)

    def __init__(self, start=0):     # constructor; self is like `this`, but explicit
        self.value = start           # instance attribute, created by assignment
        Counter.total_instances += 1

    def increment(self, by=1):       # method; first parameter is always self
        self.value += by
        return self.value

c = Counter(5)                       # no `new`; calling the class constructs
c.increment()                        # 6; Python passes c as self automatically
print(c.value, Counter.total_instances)
```

Key differences from C++:

- `self` is explicit in every method signature.
- Attributes are not declared; they come into existence when assigned (usually in `__init__`).
- Everything is public. A leading underscore `_name` is a convention for "internal".
- No overloading by signature. Use default arguments instead.
- Memory is garbage-collected (reference counting plus a cycle collector). No destructors to write in practice.

## Inheritance and `super()`

```python
class Base:
    def __init__(self, name):
        self.name = name
    def describe(self):
        return f"I am {self.name}"

class Child(Base):                 # inherit from Base
    def __init__(self, name, age):
        super().__init__(name)     # call the parent constructor
        self.age = age
    def describe(self):            # override; all methods are "virtual"
        return super().describe() + f", age {self.age}"
```

In PyTorch, forgetting `super().__init__()` in a model's `__init__` raises an error as soon as you assign a layer, because `nn.Module` sets up its internal registries there.

> [!PITFALL] Forgetting `super().__init__()`
> `nn.Module` overrides attribute assignment so that `self.fc = nn.Linear(...)` registers the layer's parameters. That machinery is created in `nn.Module.__init__`. Skip the `super()` call and the first layer assignment fails with "cannot assign module before Module.__init__() call". Make it the first line of every model's `__init__`.

## Dunder methods: operator overloading by protocol

Python calls special methods when you use built-in syntax. This is the equivalent of C++ operator overloading.

> [!KEY]
> Every piece of built-in syntax is a call to a dunder method on the object's type. Implement the method and your class plugs into the syntax: that is how NumPy arrays support `+`, `@` and `[...]`, and how PyTorch models become callable.

> [!ANALOGY]
> Dunder methods are standard sockets in a wall. `len()`, `for`, `[]` and `()` are plugs that fit any object exposing the right socket; nobody checks the object's family tree (duck typing).

| You write | Python calls | C++ analogue |
|---|---|---|
| `Obj(...)` | `__init__` | constructor |
| `print(obj)`, REPL display | `__repr__` / `__str__` | `operator<<` |
| `len(obj)` | `__len__` | `size()` |
| `obj[i]` | `__getitem__` | `operator[]` |
| `obj(x)` | `__call__` | `operator()` (functor) |
| `a + b` | `__add__` | `operator+` |
| `a == b` | `__eq__` | `operator==` |
| `for x in obj` | `__iter__` | `begin()/end()` |
| `with obj:` | `__enter__` / `__exit__` | RAII |

## Why PyTorch's Dataset uses `__len__` and `__getitem__`

PyTorch's `DataLoader` needs only two things from a dataset: how many items there are, and how to fetch item `i`. That is exactly `len(ds)` and `ds[i]`. Any class implementing both works. This is **duck typing**: "if it walks like a duck"; no interface inheritance needed for the protocol itself.

```python
class SquaresDataset:
    def __init__(self, n):
        self.n = n
    def __len__(self):              # enables len(ds)
        return self.n
    def __getitem__(self, i):       # enables ds[i]
        if i >= self.n:
            raise IndexError(i)     # lets for-loops know when to stop
        x = float(i)
        return x, x * x             # (input, target) pair

ds = SquaresDataset(4)
print(len(ds), ds[3])               # 4 (3.0, 9.0)
```

In real PyTorch you subclass `torch.utils.data.Dataset`, but the methods you write are exactly these two.

## Why `model(x)` calls `forward`

`nn.Module` defines `__call__`. When you write `model(x)`, Python calls `model.__call__(x)`, which runs hooks and then calls your `forward(x)`. That is why you always write `model(x)`, not `model.forward(x)`: calling `forward` directly skips the hooks.

```diagram
{"type":"flow","title":"What model(x) really runs","gap":[180,84],"nodes":[
 {"id":"u","label":"model(x)","kind":"actor","col":0,"row":0},
 {"id":"c","label":"nn.Module.__call__","sub":"type(model).__call__","col":1,"row":0,"hl":true},
 {"id":"pre","label":"forward pre-hooks","col":2,"row":0},
 {"id":"f","label":"your forward(x)","sub":"layers, maths","col":2,"row":1},
 {"id":"post","label":"forward hooks","sub":"logging, feature grabs","col":1,"row":1},
 {"id":"o","label":"output tensor","kind":"tensor","col":0,"row":1}],
 "edges":[{"from":"u","to":"c"},{"from":"c","to":"pre","label":"1"},{"from":"pre","to":"f","label":"2"},{"from":"f","to":"post","label":"3"},{"from":"post","to":"o","label":"4"}],
 "caption":"Calling forward directly skips steps 1 and 3, which tools like profilers, quantisation and feature extractors rely on."}
```

```python
class Linear1D:
    def __init__(self, w, b):
        self.w, self.b = w, b
    def forward(self, x):
        return self.w * x + self.b
    def __call__(self, x):          # makes instances callable like functions
        return self.forward(x)

layer = Linear1D(2.0, 1.0)
print(layer(3.0))                   # 7.0
```

## Type hints

Type hints annotate expected types. They are **not enforced at runtime**; they serve editors, linters (`mypy`) and human readers.

```python
from typing import Optional

def accuracy(preds: list[int], labels: list[int]) -> float:
    correct = sum(p == t for p, t in zip(preds, labels))
    return correct / len(labels)

def load(path: str, limit: Optional[int] = None) -> list[str]:  # Optional[int] = int or None
    ...
```

`accuracy("abc", "abd")` still runs. Treat hints as documentation that tools can check. In modern code you will also see `int | None` (Python 3.10+) instead of `Optional[int]`.

## Dataclasses

`@dataclass` generates `__init__`, `__repr__` and `__eq__` from annotated fields. It is ideal for configs: like a C++ aggregate struct with a free constructor and printer.

```python
from dataclasses import dataclass, field, asdict

@dataclass
class TrainConfig:
    lr: float = 1e-3
    epochs: int = 10
    batch_size: int = 32
    layers: list[int] = field(default_factory=lambda: [64, 64])  # mutable default done right

cfg = TrainConfig(lr=3e-4)
print(cfg)          # TrainConfig(lr=0.0003, epochs=10, batch_size=32, layers=[64, 64])
print(asdict(cfg))  # plain dict, e.g. for logging
```

Note `field(default_factory=...)`: dataclasses refuse a plain mutable default for exactly the reason from the previous lesson.

## `@property`

> [!DEF] Property
> A method that is read like a plain attribute (no parentheses), created with the `@property` decorator; it is used to expose a value computed from other attributes.

A property is a method accessed like an attribute, used for derived values:

```python
class Rect:
    def __init__(self, w, h):
        self.w, self.h = w, h
    @property
    def area(self):            # rect.area, no parentheses
        return self.w * self.h
```

> [!TRY]
> ```python
> from dataclasses import dataclass
>
> @dataclass
> class Config:
>     n: int = 5
>     scale: float = 2.0
>
> class LinearDataset:
>     def __init__(self, cfg: Config):
>         self.xs = [float(i) for i in range(cfg.n)]
>         self.scale = cfg.scale
>     def __len__(self) -> int:
>         return len(self.xs)
>     def __getitem__(self, i: int):
>         x = self.xs[i]
>         return x, self.scale * x + 1.0       # y = 2x + 1
>
> class Model:
>     def __init__(self):
>         self.w, self.b = 0.0, 0.0
>     def __call__(self, x: float) -> float:
>         return self.w * x + self.b
>     def __repr__(self):
>         return f"Model(w={self.w:.2f}, b={self.b:.2f})"
>
> cfg = Config()
> ds = LinearDataset(cfg)
> model = Model()
> print(len(ds), ds[2], model)                 # 5 (2.0, 5.0) Model(w=0.00, b=0.00)
> for x, y in ds:                              # works thanks to __getitem__ + IndexError
>     print(x, y, model(x))
> ```

> [!INTERVIEW]
> "How does `model(x)` end up calling `forward`?" (`nn.Module.__call__`) and "What must a PyTorch Dataset implement?" (`__len__`, `__getitem__`) are common in ML engineering screens. Knowing that type hints are not enforced also comes up.

> [!DEEP] Attribute lookup, descriptors and how nn.Module registers parameters
> - **Lookup order.** `obj.attr` checks data descriptors on the class (like `@property`), then the instance `__dict__`, then the class and its bases in MRO order (`Cls.__mro__`, C3 linearisation for multiple inheritance), and finally `__getattr__` if defined.
> - **Methods are descriptors.** A function stored on a class has a `__get__` method; `c.increment` calls it and returns a *bound method* with `self` pre-filled. That is the whole mechanism behind the explicit `self`.
> - **nn.Module's trick.** It overrides `__setattr__`: assigning an `nn.Parameter` or sub-module stores it in `self._parameters` / `self._modules` instead of the plain `__dict__`, and `__getattr__` finds it there later. This is how `model.parameters()` discovers every weight recursively, and why a plain Python list of layers is invisible to the optimiser (use `nn.ModuleList`).
> - **`__slots__`** replaces the per-instance `__dict__` with fixed slots: less memory and faster attribute access for millions of small objects. `@dataclass(slots=True, frozen=True)` (3.10+) gives immutable, slotted records.
> - **Checking hints for real.** `mypy`/`pyright` check statically; `pydantic` validates at runtime (common for configs and APIs); `jaxtyping` lets you annotate tensor shapes like `Float[Tensor, "batch dim"]`.

> [!REMEMBER]
> - Built-in syntax dispatches to dunder methods; a Dataset needs only `__len__` and `__getitem__`.
> - Call `model(x)`, never `model.forward(x)`; start every `__init__` with `super().__init__()`.
> - Type hints are documentation for tools, not runtime checks.

### Check yourself
- What two methods must a map-style PyTorch Dataset implement? :: `__len__` (number of items) and `__getitem__` (return item `i`).
- Why should you call `model(x)` rather than `model.forward(x)`? :: `model(x)` goes through `nn.Module.__call__`, which runs hooks and then `forward`; calling `forward` directly skips them.
- Are type hints checked at runtime? :: No; they are annotations used by editors, linters and readers.
- What does `@dataclass` generate? :: `__init__`, `__repr__` and `__eq__` from the annotated fields.
- Why must a PyTorch model's `__init__` call `super().__init__()`? :: `nn.Module.__init__` sets up the registries for parameters and submodules; assigning layers before that fails.

### Flashcards
- `self` :: Explicit first parameter of every method, referring to the instance (C++ `this`).
- `__call__` :: Makes an instance callable like a function: `obj(x)`.
- `__getitem__` :: Implements `obj[key]`; with `IndexError` at the end it also makes the object iterable.
- `__repr__` :: Returns the developer-facing string shown when printing or in the REPL.
- Duck typing :: An object is usable wherever its methods fit the protocol; no explicit interface needed.
- Dataclass mutable default :: Use `field(default_factory=list)` instead of `= []`.
- `@property` :: Exposes a method as a read-only attribute: `rect.area`.

# NumPy 1: arrays, shape, dtype, indexing, axes
<!-- mins: 11 | tags: numpy, arrays, indexing, axis -->

> [!TLDR]
> A NumPy array is one contiguous typed buffer plus metadata (`dtype`, `shape`, `strides`), so whole-array operations run as compiled C loops. Master three things: shapes (`(n,)` is not `(n, 1)`), views vs copies (basic slices share memory), and the axis rule: **the axis you reduce over disappears**.

> [!DEF] NumPy array (ndarray)
> NumPy's core data structure: an n-dimensional grid of numbers that all share one type, stored in a single contiguous block of memory, so whole-array operations run as compiled loops instead of Python loops.

> [!DEF] Shape
> The tuple giving an array's size along each axis; its length is the number of dimensions.
> *Example:* a batch of 32 RGB images of 224×224 pixels has shape `(32, 3, 224, 224)`; a plain vector of 5 numbers has shape `(5,)`.

> [!DEF] Data type (dtype)
> The single element type shared by every value in an array, which fixes how many bytes each element uses and how those bytes are read.
> *Example:* `float32` uses 4 bytes per number, `float64` uses 8, `uint8` (common for images) uses 1 and holds only 0 to 255.

> [!DEF] Axis
> One of the dimensions of an array, numbered from 0; axis 0 indexes the first entry of the shape. Reductions like `sum(axis=k)` combine values along axis k, removing it from the result.
> *Example:* for shape `(n_samples, n_features)`, axis 0 runs over samples and axis 1 over features.

## Why this exists

A Python list of a million floats is a million separate heap objects plus a million pointers. Adding two such lists in a loop costs a type check and a dynamic dispatch per element.

NumPy's `ndarray` stores numbers the C++ way: **one contiguous typed buffer** plus a little metadata. Operations run as compiled C loops over that buffer. It is the foundation of pandas, scikit-learn, and the design model for PyTorch tensors (`torch.Tensor` copies almost every NumPy idea).

## Anatomy of an ndarray

> [!DEF] Stride
> The number of bytes to skip in memory to move one step along a given axis of an array. Changing strides lets one buffer be read as a different shape, a transpose or a slice without copying any data.
> *Example:* a `(2, 3)` float64 array has strides `(24, 8)`: next row is 24 bytes on, next column 8.

Think of it as a struct:

```text
ndarray
  data    -> pointer to raw bytes  [1.0][2.0][3.0][4.0][5.0][6.0]
  dtype   = float64 (8 bytes per element)
  shape   = (2, 3)       2 rows, 3 columns
  strides = (24, 8)      bytes to jump for next row / next column
```

The shape is how the same flat buffer is interpreted. Changing shape (reshape) usually just changes metadata, no copying.

```diagram
{"type":"stack","title":"Anatomy of a (2, 3) float64 ndarray","layers":[
 {"label":"header: ndim = 2, size = 6","sub":"tiny Python object","tag":"meta"},
 {"label":"dtype = float64","sub":"8 bytes per element"},
 {"label":"shape = (2, 3)","sub":"rows, columns"},
 {"label":"strides = (24, 8)","sub":"bytes per step on each axis","hl":true},
 {"label":"data → [1.0][2.0][3.0][4.0][5.0][6.0]","sub":"48 contiguous bytes","tag":"buffer","h":46}],
 "caption":"Element [i, j] lives at byte offset i·24 + j·8. Reshape, transpose and slicing only rewrite the metadata."}
```

> [!ANALOGY]
> The buffer is a long tape of numbers; shape and strides are the instructions for folding it into a table. Refolding (reshape, transpose) does not move any numbers, it just changes how you read the tape.

```python
import numpy as np

a = np.array([[1.0, 2.0, 3.0],
              [4.0, 5.0, 6.0]])  # from nested lists
print(a.shape)    # (2, 3)  -- a tuple
print(a.ndim)     # 2       -- number of axes
print(a.size)     # 6       -- total elements
print(a.dtype)    # float64
```

## Creating arrays

```python
np.zeros((3, 4))              # 3x4 of 0.0
np.ones(5)                    # [1. 1. 1. 1. 1.]
np.full((2, 2), 7)            # all 7s
np.arange(0, 10, 2)           # [0 2 4 6 8]  like range, end exclusive
np.linspace(0, 1, 5)          # [0. 0.25 0.5 0.75 1.]  5 evenly spaced, end inclusive
np.eye(3)                     # 3x3 identity matrix
rng = np.random.default_rng(seed=0)   # modern random generator, seeded for reproducibility
rng.normal(0, 1, size=(2, 3)) # samples from a Gaussian
rng.integers(0, 10, size=4)   # random ints in [0, 10)
```

## dtype

Every element has the same type. Common ones: `float64` (NumPy's default float), `float32` (the deep learning default, half the memory), `int64`, `bool`.

```python
x = np.array([1, 2, 3])            # dtype int64 (int32 on Windows before NumPy 2.0)
y = x.astype(np.float32)           # explicit conversion, returns a new array
print(np.array([1, 2.5]).dtype)    # float64: mixed values are upcast
```

A classic bug: assigning `0.7` into an integer array truncates it to `0` silently.

## Indexing and slicing

Use one bracket with commas: `a[row, col]`, not `a[row][col]` (that works but is slower and creates an intermediate).

```python
a = np.arange(12).reshape(3, 4)
# [[ 0  1  2  3]
#  [ 4  5  6  7]
#  [ 8  9 10 11]]
a[1, 2]        # 6          single element
a[0]           # [0 1 2 3]  first row
a[:, 1]        # [1 5 9]    second column (":" = everything on that axis)
a[1:, :2]      # [[4 5] [8 9]]  rows 1.., columns 0..1
a[-1]          # last row
a[::2, ::-1]   # rows 0 and 2, columns reversed
```

## Views vs copies (the big trap)

> [!DEF] View
> An array object that has its own shape and strides but reads and writes another array's memory, so changes through either are visible in both. A copy, by contrast, owns a separate buffer.
> *Example:* `v = a[1:4]` is a view; `v[0] = 100` also changes `a[1]`.

Basic slicing returns a **view**: a new header pointing into the same buffer. Writing through the view changes the original.

```python
a = np.arange(5)
v = a[1:4]          # view
v[0] = 100
print(a)            # [  0 100   2   3   4]  -- original changed!
c = a[1:4].copy()   # explicit copy when you need independence
```

This is the opposite of Python list slicing, and a frequent source of silent data corruption.

```diagram
{"type":"array","title":"A view is a window onto the same buffer","rows":[{"label":"a buffer","cells":[0,1,2,3,4]}],
 "window":{"row":0,"from":1,"to":3,"label":"v = a[1:4]"},"note":"v is a new header pointing at a's memory, offset 1 element.",
 "steps":[
  {"note":"v = a[1:4] creates a new header (offset 1, shape (3,)) over a's buffer. No numbers are copied."},
  {"rows":[{"label":"a buffer","cells":[0,100,2,3,4],"bad":[1]}],"note":"v[0] = 100 writes into the shared buffer, so a[1] is now 100 as well."},
  {"rows":[{"label":"a buffer","cells":[0,100,2,3,4]},{"label":"c = copy","cells":[100,2,3],"ok":[0,1,2],"indices":false}],"window":null,"note":"a[1:4].copy() allocates a separate buffer; writing to c can never touch a."}]}
```

> [!PITFALL] Views write through
> Basic slicing (`a[1:4]`, `a[:, 0]`, `a[::2]`) returns a view. Code like `x = data[:100]; x -= x.mean()` modifies `data`. Boolean masks and integer-array indexing return copies, so the same code with `data[mask]` does not. Check with `np.shares_memory(x, data)` when unsure.

## Boolean masks and fancy indexing

> [!DEF] Boolean mask
> An array of `True`/`False` values with the same shape as the data, used as an index to select (or assign to) exactly the elements where it is `True`.
> *Example:* `x[x > 0]` keeps only the positive entries of `x`.

```python
x = np.array([3, -1, 4, -1, 5])
mask = x > 0              # [ True False  True False  True]
print(x[mask])            # [3 4 5]   select where True
x[x < 0] = 0              # set negatives to zero (in place)
idx = np.array([4, 0])
print(x[idx])             # [5 3]     "fancy" indexing with an integer array
```

Boolean and integer-array indexing always return a **copy**. Combine conditions with `&`, `|`, `~` and parentheses: `x[(x > 0) & (x < 5)]`. Python's `and`/`or` do not work elementwise.

## reshape, transpose, adding axes

```python
a = np.arange(6)            # shape (6,)
b = a.reshape(2, 3)         # shape (2, 3)
c = a.reshape(3, -1)        # -1 = "infer this one": shape (3, 2)
d = b.T                     # transpose: shape (3, 2)
e = a[:, None]              # add an axis: shape (6, 1), a column
f = a[None, :]              # shape (1, 6), a row
g = b.ravel()               # flatten to 1-D (view when possible)
```

Shape `(6,)` is a 1-D array, neither a row nor a column. `(1, 6)` and `(6, 1)` are 2-D. Mixing them up is the number one shape bug.

## Axis semantics

Most reductions (`sum`, `mean`, `max`, `argmax`) take an `axis` argument. The rule: **the axis you name is the one that disappears**.

For a data matrix `X` of shape `(n_samples, n_features)`:

```python
X = np.array([[1, 2, 3],
              [4, 5, 6]])     # 2 samples, 3 features; shape (2, 3)
X.sum()            # 21          everything
X.sum(axis=0)      # [5 7 9]     collapse rows -> one value per column (feature); shape (3,)
X.sum(axis=1)      # [ 6 15]     collapse columns -> one value per row (sample); shape (2,)
X.mean(axis=0)     # [2.5 3.5 4.5]  per-feature mean
X.sum(axis=1, keepdims=True)  # [[ 6] [15]]  shape (2, 1): axis kept with size 1
```

Worked by hand: `axis=0` walks *down* each column: `1+4=5`, `2+5=7`, `3+6=9`. `axis=1` walks *across* each row: `1+2+3=6`, `4+5+6=15`.

```diagram
{"type":"matrix","title":"X.sum(axis=0) vs X.sum(axis=1)","ops":["→"],"items":[
 {"label":"X (2, 3)","rows":["s0","s1"],"cols":["f0","f1","f2"],"values":[[1,2,3],[4,5,6]],"hl":[[0,0],[1,0]]},
 {"label":"sum(axis=0) (3,)","values":[[5,null,null]],"hl":[[0,0]]}],
 "steps":[
  {"items":[{"label":"X (2, 3)","rows":["s0","s1"],"cols":["f0","f1","f2"],"values":[[1,2,3],[4,5,6]],"hl":[[0,0],[1,0]]},{"label":"sum(axis=0) (3,)","values":[[5,null,null]],"hl":[[0,0]]}],"note":"axis=0 runs down the rows: column f0 gives 1 + 4 = 5."},
  {"items":[{"label":"X (2, 3)","rows":["s0","s1"],"cols":["f0","f1","f2"],"values":[[1,2,3],[4,5,6]],"hl":[[0,1],[1,1]]},{"label":"sum(axis=0) (3,)","values":[[5,7,null]],"hl":[[0,1]]}],"note":"Column f1: 2 + 5 = 7."},
  {"items":[{"label":"X (2, 3)","rows":["s0","s1"],"cols":["f0","f1","f2"],"values":[[1,2,3],[4,5,6]],"hl":[[0,2],[1,2]]},{"label":"sum(axis=0) (3,)","values":[[5,7,9]],"hl":[[0,2]]}],"note":"Column f2: 3 + 6 = 9. Axis 0 (2 samples) vanished; shape (2, 3) became (3,): one number per feature."},
  {"items":[{"label":"X (2, 3)","rows":["s0","s1"],"cols":["f0","f1","f2"],"values":[[1,2,3],[4,5,6]],"hl":[[0,0],[0,1],[0,2]]},{"label":"sum(axis=1) (2,)","values":[[6],[null]],"hl":[[0,0]]}],"note":"axis=1 runs across the columns: row s0 gives 1 + 2 + 3 = 6."},
  {"items":[{"label":"X (2, 3)","rows":["s0","s1"],"cols":["f0","f1","f2"],"values":[[1,2,3],[4,5,6]],"hl":[[1,0],[1,1],[1,2]]},{"label":"sum(axis=1) (2,)","values":[[6],[15]],"hl":[[1,0]]}],"note":"Row s1: 4 + 5 + 6 = 15. Axis 1 (3 features) vanished: one number per sample. keepdims=True would give shape (2, 1)."}]}
```

> [!KEY]
> Name the axis you want to **collapse**, not the one you want to keep. For `(n_samples, n_features)` data, `axis=0` gives per-feature statistics and `axis=1` gives per-sample statistics.

For images in PyTorch, shape `(batch, channels, height, width)` is common, so `x.mean(axis=(2, 3))` averages over all pixels and leaves `(batch, channels)`.

`argmax(axis=1)` on a `(n_samples, n_classes)` score matrix gives the predicted class for each sample. You will write this line hundreds of times.

## Pitfalls

- `a[row][col]` vs `a[row, col]`: same result for single elements, but `a[:][0]` is the first row, while `a[:, 0]` is the first column.
- Modifying a slice modifies the original (view).
- Shape `(n,)` vs `(n, 1)`: broadcasting behaves very differently (next lesson).
- Integer arrays truncate floats assigned into them.

> [!TRY]
> ```python
> import numpy as np
>
> rng = np.random.default_rng(0)
> scores = rng.normal(size=(4, 3))          # 4 samples, 3 class scores each
> print(scores.round(2))
> print("shape:", scores.shape, "dtype:", scores.dtype)
>
> preds = scores.argmax(axis=1)             # predicted class per sample, shape (4,)
> labels = np.array([0, 2, 1, 1])
> print("preds:", preds, "accuracy:", (preds == labels).mean())  # mean of booleans = fraction True
>
> col_means = scores.mean(axis=0)           # per-class mean, shape (3,)
> row_sums = scores.sum(axis=1, keepdims=True)  # shape (4, 1)
> print(col_means.shape, row_sums.shape)
>
> v = scores[:2]                            # view
> v[:] = 0                                  # writes through to scores
> print(scores[:2])                         # zeros now
> print(np.arange(12).reshape(3, -1).T.shape)  # (4, 3)
> ```

> [!DEEP] Strides, memory order and the dtype traps experts watch for
> - **Transpose is free.** `a.T` swaps the shape *and* the strides: `(2, 3)` with strides `(24, 8)` becomes `(3, 2)` with strides `(8, 24)`. No data moves, but the result is no longer C-contiguous (row-major), so a later `reshape` may have to copy and some kernels run slower. `np.ascontiguousarray` forces a compact copy.
> - **C vs Fortran order.** NumPy and PyTorch default to row-major (last axis fastest), so iterating over the last axis is cache-friendly. Summing along `axis=1` of a C-ordered matrix streams memory; along `axis=0` it strides, which is why the two can differ in speed on big arrays.
> - **`reshape` vs `view` in PyTorch.** `tensor.view` refuses non-contiguous inputs; `reshape` silently copies when needed. "View or copy?" is the question to ask for every reshape after a transpose.
> - **Integer wrap-around.** Images arrive as `uint8`: `np.uint8(250) + np.uint8(10)` is `4`, not 260. Convert with `.astype(np.float32)` before arithmetic.
> - **Precision.** `float32` keeps about 7 significant decimal digits, `float64` about 16. Summing millions of `float32` values can lose small terms; NumPy uses pairwise summation to limit the error.
> - **Mixed indexing moves axes.** With `x` of shape `(5, 6, 7)`, `x[:, [0, 1], :]` is `(5, 2, 7)`, but `x[[0, 1], :, [0, 1]]` is `(2, 6)`: separated advanced indices are broadcast together and their axis goes first.

> [!REMEMBER]
> - An ndarray is buffer + dtype + shape + strides; reshape and transpose usually just rewrite metadata.
> - Basic slices are views (writes go through); masks and integer arrays are copies.
> - Reductions remove the axis you name; `keepdims=True` keeps it as size 1.

### Check yourself
- What do `shape`, `dtype` and `ndim` tell you? :: The size along each axis, the element type, and the number of axes.
- For `X` of shape `(100, 5)`, what is the shape of `X.mean(axis=0)`? :: `(5,)`: one mean per feature; axis 0 (samples) disappears.
- Does `b = a[2:5]` copy data? :: No, basic slicing returns a view; writes to `b` change `a`. Use `.copy()` for independence.
- How do you select elements of `x` between 0 and 5 exclusive? :: `x[(x > 0) & (x < 5)]` with parentheses and `&`.
- What does `reshape(3, -1)` mean? :: Make 3 rows and infer the number of columns from the total size.

### Flashcards
- Why NumPy is fast :: Contiguous typed buffer processed by compiled C loops, not per-element Python objects.
- Axis rule :: The axis you reduce over disappears; `axis=0` gives per-column results, `axis=1` per-row.
- `keepdims=True` :: Keeps the reduced axis with size 1 so the result still broadcasts against the input.
- Basic slice vs fancy/boolean index :: Basic slicing gives a view; boolean or integer-array indexing gives a copy.
- `a[:, None]` :: Adds a new axis, turning shape `(n,)` into a column `(n, 1)`.
- Default float dtypes :: NumPy defaults to `float64`; deep learning usually uses `float32`.
- Predicted class from a score matrix :: `scores.argmax(axis=1)`
- Seeded random generator :: `rng = np.random.default_rng(0)`

# NumPy 2: broadcasting, vectorisation, matrix multiply
<!-- mins: 11 | tags: numpy, broadcasting, vectorization, linear-algebra -->

> [!TLDR]
> Broadcasting lets arrays of different shapes combine without copying: align shapes from the right, and each pair of sizes must be equal or contain a 1, which stretches. Vectorisation replaces Python loops with one call into compiled code, typically 100–1000x faster. `*` is elementwise; `@` is matrix multiplication with `(n, k) @ (k, m) -> (n, m)`.

> [!DEF] Elementwise operation
> An operation applied independently to each position of same-shaped arrays, so the output has the same shape and entry i depends only on entry i of each input.
> *Example:* `np.array([1, 2, 3]) * np.array([10, 20, 30])` gives `[10, 40, 90]`.

> [!DEF] Broadcasting
> NumPy's rule for combining arrays of different shapes: shapes are compared from the right, and any axis of size 1 (or missing) is treated as if repeated to match the other array, without copying memory.
> *Example:* adding a `(3,)` bias to a `(100, 3)` matrix adds it to every one of the 100 rows.

> [!DEF] Vectorisation
> Rewriting a computation as a few whole-array operations instead of an explicit Python loop over elements, so the work runs inside fast compiled code.
> *Example:* `np.dot(x, x)` instead of `for v in x: s += v * v`.

> [!DEF] Matrix multiplication (matmul)
> The product of an \( n \times k \) matrix and a \( k \times m \) matrix: an \( n \times m \) matrix whose entry (i, j) is the dot product of row i of the first with column j of the second. Written `@` in Python.
> *Example:* the \( 1 \times 2 \) matrix `[[1, 2]]` times the \( 2 \times 1 \) matrix `[[3], [4]]` is the \( 1 \times 1 \) matrix `[[1·3 + 2·4]] = [[11]]`.

## Why this exists

ML maths is written as operations on whole arrays: "subtract the mean from every column", "add the bias to every row", "multiply inputs by weights". NumPy (and PyTorch) express these without loops through two ideas: **broadcasting** and **vectorisation**.

## Elementwise operations

Arithmetic between same-shape arrays is elementwise:

```python
a = np.array([1, 2, 3])
b = np.array([10, 20, 30])
a + b        # [11 22 33]
a * b        # [10 40 90]   elementwise product, NOT a dot product
a ** 2       # [1 4 9]
np.exp(a)    # e^1, e^2, e^3 elementwise
a > 1        # [False  True  True]
```

## Broadcasting: the rules

Broadcasting lets arrays of different shapes combine as if the smaller one were copied along missing axes, without actually copying memory.

The rules, applied by comparing shapes **from the right**:

1. If the arrays have different numbers of dimensions, pad the shorter shape with 1s on the left.
2. Two dimensions are compatible if they are equal or one of them is 1.
3. A dimension of size 1 is stretched to match the other. Otherwise: error.

Worked examples:

```text
(3, 4) + (4,)      ->  (3, 4) + (1, 4)  ->  (3, 4)   OK: row added to every row
(3, 4) + (3,)      ->  (3, 4) + (1, 3)  ->  4 vs 3   ERROR
(3, 4) + (3, 1)    ->  (3, 4)                       OK: column added to every column
(3, 1) + (1, 4)    ->  (3, 4)                       OK: "outer" combination
(2, 3, 4) + (3, 1) ->  (2, 3, 4) + (1, 3, 1) -> (2, 3, 4)  OK
```

Picture `(3, 1) + (1, 4)`:

```text
[[0],      [[10, 20, 30, 40]]      [[10, 20, 30, 40],
 [1],   +                      =    [11, 21, 31, 41],
 [2]]                               [12, 22, 32, 42]]
```

Now step through a smaller case, then a failure and its fix:

```diagram
{"type":"matrix","title":"Broadcasting (3, 1) + (1, 3)","ops":["+","="],"items":[
 {"label":"a (3, 1)","values":[[0],[10],[20]]},
 {"label":"b (1, 3)","values":[[1,2,3]]},
 {"label":"result","values":[[null,null,null],[null,null,null],[null,null,null]]}],
 "steps":[
  {"note":"Align shapes from the right: (3, 1) vs (1, 3). Each pair is equal or contains a 1, so they are compatible and the result is (3, 3)."},
  {"items":[{"label":"a stretched","values":[[0,0,0],[10,10,10],[20,20,20]],"hl":[[0,0],[1,0],[2,0]]},{"label":"b stretched","values":[[1,2,3],[1,2,3],[1,2,3]],"hl":[[0,0],[0,1],[0,2]]},{"label":"result","values":[[null,null,null],[null,null,null],[null,null,null]]}],"note":"Size-1 axes are virtually repeated (highlighted = the real data). No memory is copied: the stretched axis just has stride 0."},
  {"items":[{"label":"a stretched","values":[[0,0,0],[10,10,10],[20,20,20]],"hl":[[1,2]]},{"label":"b stretched","values":[[1,2,3],[1,2,3],[1,2,3]],"hl":[[1,2]]},{"label":"result","values":[[1,2,3],[11,12,13],[21,22,23]],"hl":[[1,2]]}],"note":"Then it is plain elementwise addition: result[1, 2] = 10 + 3 = 13."},
  {"items":[{"label":"X (3, 4)","values":[[1,1,1,1],[1,1,1,1],[1,1,1,1]]},{"label":"v (3,) as (1, 3)","values":[[5,6,7]],"hl":[[0,0],[0,1],[0,2]]},{"label":"error","values":[["4 vs 3"]],"hl":[[0,0]]}],"note":"(3, 4) + (3,): v is padded to (1, 3); trailing sizes 4 and 3 differ and neither is 1, so NumPy raises a ValueError."},
  {"items":[{"label":"X (3, 4)","values":[[1,1,1,1],[1,1,1,1],[1,1,1,1]]},{"label":"v[:, None] (3, 1)","values":[[5],[6],[7]],"hl":[[0,0],[1,0],[2,0]]},{"label":"result (3, 4)","values":[[6,6,6,6],[7,7,7,7],[8,8,8,8]],"hl":[[1,0],[1,1],[1,2],[1,3]]}],"note":"Fix: make v a column with v[:, None] (or keepdims=True). Now (3, 4) + (3, 1) adds one value per row."}]}
```

> [!KEY]
> Compare shapes right to left; sizes must match or be 1. When you mean "one value per row", your array must be shaped `(n, 1)`, not `(n,)`.

> [!ANALOGY]
> Broadcasting is a rubber stamp: a single row (or column) is stamped down along the missing direction as many times as needed, without carving a bigger stamp.

## Broadcasting in real ML code

Standardising features (each column to mean 0, std 1):

```python
X = rng.normal(5, 2, size=(100, 3))   # 100 samples, 3 features
mu = X.mean(axis=0)                   # shape (3,)
sd = X.std(axis=0)                    # shape (3,)
Xs = (X - mu) / sd                    # (100,3) - (3,) -> broadcast per column
```

Adding a bias in a linear layer: `X @ W + b` where `X @ W` is `(batch, out)` and `b` is `(out,)`.

Pairwise squared distances between every point in `A (n, d)` and `B (m, d)`:

```python
diff = A[:, None, :] - B[None, :, :]  # (n,1,d) - (1,m,d) -> (n,m,d)
D = (diff ** 2).sum(axis=2)           # (n, m)
```

The trap: if you want to subtract a per-row value from a `(3, 4)` matrix, a `(3,)` array fails (or worse, a `(4,)` array silently does the wrong thing on a `(4, 4)` matrix). Use `keepdims=True` or `[:, None]` to make it `(3, 1)`.

## Vectorisation and why it is faster

Vectorisation means replacing Python loops with whole-array operations.

```python
import time
x = rng.random(1_000_000)

t = time.perf_counter()
s = 0.0
for v in x:                 # Python loop: one interpreted iteration per element
    s += v * v
print("loop", time.perf_counter() - t)

t = time.perf_counter()
s2 = np.dot(x, x)           # one call into compiled code
print("numpy", time.perf_counter() - t)
```

Typically the NumPy version is 100–1000x faster. One measured run on a laptop (sum of squares of a million floats, best of 3):

```diagram
{"type":"bars","title":"Sum of squares of 1,000,000 floats (log scale)","unit":"ms","log":true,"items":[
 {"label":"for loop over ndarray","value":177},
 {"label":"sum(v*v for v in list)","value":46},
 {"label":"for loop over list","value":32},
 {"label":"(x * x).sum()","value":4.7},
 {"label":"np.dot(x, x)","value":0.16,"hl":true}],
 "caption":"Looping over a NumPy array in Python is the worst option (each element is boxed into a new object); np.dot calls BLAS with SIMD and no temporary array."}
```

> [!DEF] Single instruction, multiple data (SIMD)
> A CPU feature where one machine instruction performs the same operation on several numbers packed side by side in a wide register (for example 8 float32 values with AVX), multiplying throughput for array work.

> [!DEF] Basic Linear Algebra Subprograms (BLAS)
> A standard interface for low-level vector and matrix routines such as dot products and matrix multiplication, implemented by heavily tuned, multi-threaded libraries like OpenBLAS and Intel MKL that NumPy calls under the hood.

Reasons:

- **No interpreter overhead per element**: one Python call, then a tight C loop.
- **No boxing**: raw `double`s, not Python float objects with refcounts.
- **SIMD**: the C loop uses vector instructions (AVX) processing several numbers per instruction.
- **Cache-friendly**: contiguous memory streams through the CPU cache.
- **BLAS**: matrix products call heavily optimised, multi-threaded libraries (OpenBLAS, MKL).

GPUs push the same idea further: thousands of cores running the same operation over a tensor.

## Matrix multiplication: `@`

`*` is elementwise. `@` is matrix multiplication (same as `np.matmul`). Shapes must satisfy `(n, k) @ (k, m) -> (n, m)`: inner dimensions match and disappear.

```python
X = np.array([[1, 2],
              [3, 4],
              [5, 6]])          # (3, 2): 3 samples, 2 features
W = np.array([[1, 0, 2],
              [0, 1, 3]])       # (2, 3): 2 inputs -> 3 outputs
Y = X @ W                       # (3, 3)
# row 0: [1*1+2*0, 1*0+2*1, 1*2+2*3] = [1, 2, 8]
print(Y)
v = np.array([1, 1])
print(X @ v)                    # (3,2) @ (2,) -> (3,): [3 7 11]
print(v @ v)                    # 1-D @ 1-D = dot product: 2
```

With 3-D arrays, `@` treats leading axes as a batch: `(b, n, k) @ (b, k, m) -> (b, n, m)`. Attention in transformers is written exactly this way.

```diagram
{"type":"matrix","title":"Y = X @ W: (3, 2) @ (2, 3) → (3, 3)","ops":["@","="],"items":[
 {"label":"X (3, 2)","values":[[1,2],[3,4],[5,6]],"hl":[[0,0],[0,1]]},
 {"label":"W (2, 3)","values":[[1,0,2],[0,1,3]],"hl":[[0,2],[1,2]]},
 {"label":"Y (3, 3)","values":[[1,2,8],[3,4,18],[5,6,28]],"hl":[[0,2]]}],
 "caption":"Y[0, 2] = row 0 of X · column 2 of W = 1·2 + 2·3 = 8. The shared size 2 disappears."}
```

## Common operations you will meet

> [!DEF] Rectified linear unit (ReLU)
> A function used inside neural networks that passes positive inputs through unchanged and replaces negative inputs with zero: \( \text{ReLU}(x) = \max(x, 0) \).
> *Example:* ReLU of `[-2, 0.5, 3]` is `[0, 0.5, 3]`.

```python
np.maximum(x, 0)                 # elementwise max: ReLU
np.clip(p, 1e-7, 1 - 1e-7)       # bound values (avoid log(0))
np.where(x > 0, x, 0.01 * x)     # elementwise if/else: leaky ReLU
np.concatenate([a, b], axis=0)   # join along an existing axis
np.stack([a, b], axis=0)         # join along a NEW axis
np.argsort(x)                    # indices that would sort x
np.unique(y, return_counts=True) # classes and their counts
np.allclose(a, b)                # float comparison with tolerance
np.linalg.norm(v)                # vector length
np.linalg.solve(A, b)            # solve A x = b (better than inverting A)
```

## Pitfalls

> [!PITFALL] The silent (n, n) loss
> `y_pred` from a model is often `(n, 1)` while `y` is `(n,)`. Then `y_pred - y` broadcasts to `(n, n)`: every prediction minus every target. The loss is a finite, plausible-looking number, training "works", and the model is wrong. Assert shapes (`assert y_pred.shape == y.shape`) right before every loss.

- `*` vs `@`: elementwise vs matrix product. Both may run without error on square matrices, giving silently wrong results.
- Unintended broadcasting: `(n,)` minus `(n, 1)` gives `(n, n)`, not `(n,)`. Example: `y_pred` of shape `(n, 1)` minus `y` of shape `(n,)` makes an n-by-n matrix and a wrong loss. Always check shapes.
- Float comparisons: never `==` on computed floats; use `np.allclose`.

> [!TRY]
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> y = rng.normal(size=5)                 # shape (5,)
> y_pred = y[:, None] + 0.1              # shape (5, 1) -- the classic bug setup
> bad = ((y_pred - y) ** 2).mean()       # broadcasts to (5, 5)!
> good = ((y_pred.ravel() - y) ** 2).mean()
> print((y_pred - y).shape, bad, good)   # (5, 5) ... 0.01
>
> X = rng.normal(10, 3, size=(1000, 4))
> Xs = (X - X.mean(axis=0)) / X.std(axis=0)
> print(Xs.mean(axis=0).round(6), Xs.std(axis=0).round(6))  # ~0 and 1
>
> W = rng.normal(size=(4, 2)); b = np.array([0.5, -0.5])
> out = Xs @ W + b                       # (1000,4)@(4,2) + (2,) -> (1000,2)
> print(out.shape, np.maximum(out, 0).min())   # ReLU output is >= 0
> ```

> [!INTERVIEW]
> "Explain broadcasting" and "why is vectorised NumPy faster than a Python loop" are standard. Also expect a shape puzzle: "what is the shape of `(32, 1, 5) + (4, 1)`?" Answer: pad to `(1, 4, 1)`, result `(32, 4, 5)`.

> [!DEEP] Stride-0 views, memory-bound kernels and einsum
> - **How broadcasting is free.** `np.broadcast_to(b, (3, 3))` returns a read-only view whose stretched axis has stride 0: every "row" points at the same bytes. The C loop just never advances the pointer along that axis.
> - **But intermediates are not free.** `A[:, None, :] - B[None, :, :]` materialises an `(n, m, d)` array: with n = m = 10,000 and d = 512 in float32 that is 200 GB. Use the identity \( \lVert a-b \rVert^2 = \lVert a \rVert^2 + \lVert b \rVert^2 - 2\,a\cdot b \), which needs only one `(n, m)` matmul (`A @ B.T`), or `scipy.spatial.distance.cdist`.
> - **Memory-bound vs compute-bound.** Elementwise ops do about one flop per 8–16 bytes moved, so they run at memory bandwidth no matter how many cores you have. Matmul does about \( 2nkm \) flops on \( nk + km \) numbers, so it can saturate the FPUs. That is why fusing chains of elementwise ops (numexpr, `torch.compile`, XLA) matters, and why `np.dot` beat `(x * x).sum()` above: the latter writes and re-reads an 8 MB temporary.
> - **einsum** names axes explicitly: `np.einsum("bik,bkj->bij", A, B)` is a batched matmul, `"ij,ij->i"` a row-wise dot product. Repeated letters are multiplied, letters missing from the output are summed. It is the clearest way to write attention-style code.
> - **`np.dot` vs `@`.** For 2-D they agree; for N-D, `@` (matmul) broadcasts batch axes while `np.dot` does a sum-product over the last axis of the first and second-to-last of the second, producing a different shape. Prefer `@`.

> [!REMEMBER]
> - Broadcasting: align right, sizes equal or 1, size-1 stretches; otherwise error.
> - Never loop in Python over array elements; one vectorised call beats it by orders of magnitude.
> - `*` is elementwise, `@` is matmul: `(n, k) @ (k, m) -> (n, m)`; assert shapes before every loss.

### Check yourself
- State the broadcasting rules. :: Align shapes from the right, pad missing dims with 1; each pair must be equal or contain a 1; size-1 dims stretch.
- What is the result shape of `(3, 1) + (1, 4)`? :: `(3, 4)`.
- What is the difference between `A * B` and `A @ B`? :: `*` is elementwise; `@` is matrix multiplication with `(n,k) @ (k,m) -> (n,m)`.
- Give three reasons vectorised NumPy beats a Python loop. :: No per-element interpreter overhead, unboxed contiguous data with SIMD, and optimised BLAS libraries.
- What goes wrong with `y_pred` of shape `(n, 1)` minus `y` of shape `(n,)`? :: It broadcasts to `(n, n)`, silently producing a wrong loss.

### Flashcards
- Broadcasting compatibility :: Two dims are compatible if equal or one is 1, compared right to left.
- `(3, 4) + (3,)` :: Error: trailing dims 4 and 3 differ; reshape to `(3, 1)` to add per row.
- Matmul shape rule :: `(n, k) @ (k, m) -> (n, m)`; inner dims must match.
- Batched matmul :: `(b, n, k) @ (b, k, m) -> (b, n, m)`; leading axes act as a batch.
- ReLU in NumPy :: `np.maximum(x, 0)`
- `np.stack` vs `np.concatenate` :: `stack` creates a new axis; `concatenate` joins along an existing one.
- Solving linear systems :: Use `np.linalg.solve(A, b)` rather than computing `inv(A) @ b`.

# pandas essentials
<!-- mins: 10 | tags: pandas, dataframe, data-cleaning -->

> [!TLDR]
> pandas gives you a labelled, mixed-type table (a `DataFrame` = dict of named columns, each a NumPy-backed `Series`) for loading, inspecting, cleaning and joining data before it becomes a NumPy array for a model. The core verbs are select (`loc`/`iloc`), filter (boolean masks), transform columns, `groupby` (split-apply-combine) and `merge` (SQL joins).

> [!DEF] DataFrame
> pandas' two-dimensional table: a set of named columns that share one set of row labels, where each column has its own type, so numbers, text and dates can sit side by side like an in-memory SQL table.

> [!DEF] Series
> pandas' one-dimensional labelled array: a NumPy-backed column of values of a single type, paired with an index that names each row.

> [!DEF] Index (pandas)
> The row labels attached to a Series or DataFrame. Selection with `loc`, arithmetic between Series and joins match rows by these labels rather than by position.
> *Example:* after filtering, the remaining rows may have labels 0, 2 and 4 even though they are now at positions 0, 1 and 2.

> [!DEF] Split-apply-combine
> The pattern behind `groupby`: split rows into groups that share a key, apply a calculation (such as a mean or count) to each group separately, then combine the results into one table indexed by the key. It is SQL's `GROUP BY`.

## Why this exists

Real data arrives as tables: CSV files, SQL exports, spreadsheets, with mixed column types and missing values. NumPy wants a single dtype and no labels. **pandas** gives you a labelled, mixed-type table (a `DataFrame`) for loading, cleaning and exploring data before handing a clean NumPy array to a model.

Mental model: a `DataFrame` is a dict of columns, where each column is a `Series` (a NumPy array plus an index of row labels). It is like a SQL table living in memory.

```diagram
{"type":"matrix","title":"df: an index plus typed columns","rows":["0","1","2","3","4"],"cols":["city (str)","rooms (float)","price (int)"],
 "values":[["Pune",2,50],["Delhi",3,90],["Pune","NaN",65],["Mumbai",2,120],["Delhi",4,110]],"hl":[[2,1]],
 "caption":"Each column is one Series with one dtype; the row labels on the left are the index. The highlighted NaN is a missing value you must handle."}
```

> [!ANALOGY]
> A DataFrame is a spreadsheet where every column has a strict type and every row has a name tag (the index). Operations line rows up by name tag, not by position, which is powerful and occasionally surprising.

## Creating and loading

```python
import pandas as pd
import numpy as np

df = pd.DataFrame({
    "city":  ["Pune", "Delhi", "Pune", "Mumbai", "Delhi"],
    "rooms": [2, 3, np.nan, 2, 4],          # np.nan marks a missing value
    "price": [50, 90, 65, 120, 110],
})
# df = pd.read_csv("houses.csv")            # from a file or a URL
```

`read_csv` has many options worth knowing: `sep=";"`, `usecols=[...]`, `parse_dates=["date"]`, `na_values=["?"]`, `nrows=1000`.

## First look

```python
df.head()          # first 5 rows
df.shape           # (5, 3)
df.info()          # column names, dtypes, non-null counts (spot missing data)
df.describe()      # count, mean, std, min, quartiles, max for numeric columns
df["city"].value_counts()   # frequency of each category
df.columns         # Index(['city', 'rooms', 'price'], ...)
```

Run these four lines on every new dataset. `info()` reveals missing values and wrong dtypes (numbers read as strings). `describe()` reveals impossible values (negative ages, a max that is 1000x the median).

> [!KEY]
> Never model data you have not looked at. `head()`, `info()`, `describe()` and `value_counts()` take ten seconds and catch most data bugs: missing values, wrong dtypes, impossible values and class imbalance.

## Selecting columns and rows

```python
df["price"]                    # one column -> Series
df[["city", "price"]]          # list of columns -> DataFrame
df.loc[0, "price"]             # by LABEL: row label 0, column "price" -> 50
df.loc[1:3, ["city", "price"]] # label slicing is INCLUSIVE of the end: rows 1,2,3
df.iloc[0, 2]                  # by POSITION: row 0, column 2 -> 50
df.iloc[:2]                    # first two rows (position slicing is exclusive)
```

`loc` = labels, `iloc` = integer positions. After filtering or shuffling, row labels and positions diverge, and mixing them up is a common bug.

## Filtering with boolean masks

Same idea as NumPy masks:

```python
df[df["price"] > 80]                              # rows where price > 80
df[(df["city"] == "Pune") & (df["price"] < 60)]   # & | ~ with parentheses
df[df["city"].isin(["Pune", "Delhi"])]            # membership
df.query("price > 80 and city != 'Delhi'")        # SQL-like string alternative
```

## Creating and transforming columns

```python
df["price_per_room"] = df["price"] / df["rooms"]   # vectorised, NaN propagates
df["is_pune"] = (df["city"] == "Pune").astype(int)  # boolean -> 0/1 feature
df["log_price"] = np.log(df["price"])               # NumPy functions work on Series
df = df.rename(columns={"price": "price_k"})        # rename
df = df.drop(columns=["is_pune"])                   # drop a column
df = df.sort_values("price_k", ascending=False)     # sort rows
```

Prefer vectorised column arithmetic. `df.apply(func, axis=1)` runs a Python function per row and is slow on large data.

## groupby: split, apply, combine

`groupby` is SQL's `GROUP BY`: split rows into groups by a key, compute something per group, combine the results.

```python
df.groupby("city")["price_k"].mean()
# city
# Delhi     100.0
# Mumbai    120.0
# Pune       57.5

df.groupby("city").agg(
    avg_price=("price_k", "mean"),   # named aggregations
    n=("price_k", "size"),
    max_rooms=("rooms", "max"),
)
```

Worked by hand: Pune rows have prices 50 and 65, mean 57.5. Delhi: 90 and 110, mean 100.

```diagram
{"type":"flow","title":"df.groupby(\"city\")[\"price_k\"].mean()","gap":[168,70],"nodes":[
 {"id":"df","label":"df","sub":"5 rows","kind":"tensor","col":0,"row":1},
 {"id":"gp","label":"Pune","sub":"50, 65","col":1,"row":0},
 {"id":"gd","label":"Delhi","sub":"90, 110","col":1,"row":1},
 {"id":"gm","label":"Mumbai","sub":"120","col":1,"row":2},
 {"id":"out","label":"Series","sub":"Delhi 100 · Mumbai 120 · Pune 57.5","col":2,"row":1}],
 "edges":[{"from":"df","to":"gp"},{"from":"df","to":"gd"},{"from":"df","to":"gm"}],
 "steps":[
  {"edges":[{"from":"df","to":"gp","hl":true,"label":"split"},{"from":"df","to":"gd","hl":true},{"from":"df","to":"gm","hl":true}],"note":"Split: rows are partitioned by the key column city (like SQL GROUP BY)."},
  {"nodes":[{"id":"df","label":"df","sub":"5 rows","kind":"tensor","col":0,"row":1},{"id":"gp","label":"Pune","sub":"mean = 57.5","col":1,"row":0,"hl":true},{"id":"gd","label":"Delhi","sub":"mean = 100","col":1,"row":1,"hl":true},{"id":"gm","label":"Mumbai","sub":"mean = 120","col":1,"row":2,"hl":true},{"id":"out","label":"Series","sub":"Delhi 100 · Mumbai 120 · Pune 57.5","col":2,"row":1}],"note":"Apply: the aggregation runs independently on each group's price values."},
  {"nodes":[{"id":"df","label":"df","sub":"5 rows","kind":"tensor","col":0,"row":1},{"id":"gp","label":"Pune","sub":"mean = 57.5","col":1,"row":0},{"id":"gd","label":"Delhi","sub":"mean = 100","col":1,"row":1},{"id":"gm","label":"Mumbai","sub":"mean = 120","col":1,"row":2},{"id":"out","label":"Series","sub":"Delhi 100 · Mumbai 120 · Pune 57.5","col":2,"row":1,"hl":true}],
   "edges":[{"from":"df","to":"gp"},{"from":"df","to":"gd"},{"from":"df","to":"gm"},{"from":"gp","to":"out","hl":true},{"from":"gd","to":"out","hl":true,"label":"combine"},{"from":"gm","to":"out","hl":true}],"note":"Combine: results become one Series indexed by the group key (sorted by default)."}]}
```

## merge: joins

> [!DEF] Join
> Combining two tables into one by matching rows that share a key value. An inner join keeps only keys found in both tables; a left join keeps every row of the left table and fills missing matches with NaN.

```python
cities = pd.DataFrame({"city": ["Pune", "Delhi"], "state": ["MH", "DL"]})
merged = df.merge(cities, on="city", how="left")   # SQL LEFT JOIN on city
# Mumbai has no match -> state is NaN
```

`how` can be `"inner"`, `"left"`, `"right"`, `"outer"`. After a merge, always check the row count: duplicate keys on the right side multiply rows silently.

`pd.concat([df1, df2])` stacks tables vertically (like SQL `UNION ALL`).

## Missing values

pandas uses `NaN` (and `None`/`pd.NA`) for missing data.

```python
df.isna().sum()                    # missing count per column
df.dropna()                        # drop rows with any missing value
df.dropna(subset=["rooms"])        # only consider some columns
df["rooms"].fillna(df["rooms"].median())   # impute with the median
```

> [!DEF] Imputation
> Filling in missing values with estimates computed from the data, such as a column's median or most common value, so that models which cannot handle gaps can still use the row.

> [!DEF] Data leakage
> When information that would not be available at prediction time, most often from the data held back for final evaluation (the test set) or from the answer the model must predict (the target), slips into training or preprocessing, making evaluation scores look better than real-world performance will be.
> *Example:* computing the imputation median over all rows lets test data influence the training features.

Most scikit-learn models crash on `NaN`, so you must decide: drop, impute, or use a model that handles it. Important: compute imputation statistics (like the median) on the **training split only**, or you leak information from the test set.

## Getting to NumPy

```python
X = df[["rooms", "price_per_room"]].to_numpy()   # 2-D float array for a model
y = df["price_k"].to_numpy()                     # 1-D target
```

## Pitfalls

> [!PITFALL] Chained assignment does nothing
> `df[df.a > 0]["b"] = 1` indexes twice: the first `[...]` produces an intermediate object and the assignment lands on it. Since pandas 3.0 (Copy-on-Write always on) this **never** updates `df` and raises a `ChainedAssignmentError` warning; in older versions it sometimes did and sometimes did not. Always write one `loc`: `df.loc[df.a > 0, "b"] = 1`.

- **Chained assignment**: `df[df.a > 0]["b"] = 1` modifies a temporary copy, not `df`. Use `df.loc[df.a > 0, "b"] = 1`.
- `loc` slicing includes the end label; `iloc` excludes it.
- Numbers stored as strings (`dtype: object`) because of one bad value like `"N/A"`. Fix with `pd.to_numeric(col, errors="coerce")`.
- Row order and index are not reset after filtering. Use `reset_index(drop=True)` when positions matter.

> [!TRY]
> ```python
> import pandas as pd, numpy as np
>
> df = pd.DataFrame({
>     "city":  ["Pune", "Delhi", "Pune", "Mumbai", "Delhi", "Pune"],
>     "rooms": [2, 3, np.nan, 2, 4, 3],
>     "price": [50, 90, 65, 120, 110, 70],
> })
> print(df.info())
> print(df.isna().sum())
>
> df["rooms"] = df["rooms"].fillna(df["rooms"].median())   # impute
> df["ppr"] = df["price"] / df["rooms"]                   # new feature
> print(df.groupby("city").agg(mean_price=("price", "mean"), n=("price", "size")))
>
> expensive = df.loc[df["price"] > 80, ["city", "price"]]
> print(expensive)
>
> onehot = pd.get_dummies(df["city"], prefix="city", dtype=int)  # one-hot encode
> print(pd.concat([df, onehot], axis=1).head())
> ```

> [!DEEP] Index alignment, Copy-on-Write and leakage-safe pandas
> - **Arithmetic aligns on labels.** `s1 + s2` matches rows by index label, not position: `pd.Series([1, 2], index=["x", "y"]) + pd.Series([10, 20], index=["y", "z"])` gives `x: NaN, y: 12, z: NaN`. After filtering or shuffling one side, positional intuition breaks; use `.to_numpy()` or `reset_index(drop=True)` when you mean "by position".
> - **Copy-on-Write (default since pandas 3.0).** Every derived object behaves like a copy, but the copy is made lazily only when one side is written. Result: no more `SettingWithCopyWarning` guesswork, and fewer accidental copies.
> - **dtypes and memory.** pandas 3 stores text in a dedicated string dtype (Arrow-backed when `pyarrow` is installed) instead of generic Python objects. A low-cardinality text column converted with `.astype("category")` stores small integer codes plus one lookup table, often cutting memory 10x and speeding up `groupby`.
> - **`merge(..., validate="many_to_one")`** raises if the right table has duplicate keys, turning the silent row explosion into an error. `indicator=True` adds a column telling you which side each row came from.
> - **Leakage-safe features.** `df.groupby("city")["price"].transform("mean")` (target encoding) computed on all rows leaks each row's own label into its feature. Compute statistics on the training fold only, then map them onto validation/test rows; scikit-learn `Pipeline`s enforce this for imputation and scaling.

> [!REMEMBER]
> - A DataFrame is a dict of typed Series sharing an index; `loc` = labels (end-inclusive), `iloc` = positions.
> - One `loc` per assignment: `df.loc[mask, "col"] = v`; chained assignment never works in pandas 3.
> - Fit imputation and encoding statistics on the training split only; check row counts after every merge.

### Check yourself
- What is a DataFrame, conceptually? :: A table of named columns, each a Series (NumPy array plus row index); like an in-memory SQL table.
- What is the difference between `loc` and `iloc`? :: `loc` selects by label (end-inclusive slices); `iloc` by integer position (end-exclusive).
- How do you count missing values per column? :: `df.isna().sum()`
- Why is `df[mask]["col"] = v` dangerous? :: Chained indexing may assign into a temporary copy; use `df.loc[mask, "col"] = v`.
- What should you check after a `merge`? :: The row count, because duplicate keys can multiply rows.

### Flashcards
- First four calls on a new dataset :: `head()`, `info()`, `describe()`, `value_counts()` on categoricals.
- `groupby` :: Split rows by key, aggregate each group, combine: SQL `GROUP BY`.
- `df.merge(other, on="k", how="left")` :: SQL left join on column `k`.
- Filtering rows by multiple conditions :: `df[(cond1) & (cond2)]` with parentheses; `|` for or, `~` for not.
- Converting a DataFrame to model input :: `df[cols].to_numpy()`
- Fix numbers read as strings :: `pd.to_numeric(col, errors="coerce")` turns bad values into NaN.
- One-hot encoding in pandas :: `pd.get_dummies(df["col"])`

# Plotting with matplotlib
<!-- mins: 7 | tags: matplotlib, visualization -->

> [!TLDR]
> You debug models with your eyes: loss curves show divergence and overfitting, scatters show separability, histograms show skew, `imshow` shows images and confusion matrices. Use the object-oriented API (`fig, ax = plt.subplots()`) and always label axes.

> [!DEF] Loss curve
> A line plot of a model's error measure (the loss) against training time, usually one point per epoch (one full pass over the training data), drawn for both the training data and held-out validation data so the two can be compared.

> [!DEF] Overfitting
> When a model fits the noise and quirks of its training data as well as the real pattern, so its training error keeps falling while its error on new data stops improving or rises.
> *Example:* training loss goes 0.5 → 0.33 while validation loss goes 0.72 → 0.85.

> [!DEF] Axes (matplotlib)
> One plotting area inside a matplotlib Figure (the whole canvas), with its own x and y axis, title and legend; a Figure can hold many Axes as panels.

> [!DEF] Histogram
> A bar chart of how values of one variable are distributed: the range is cut into equal-width bins and each bar's height counts the values falling in that bin.

## Why this exists

You cannot debug a model by staring at numbers. A loss curve shows in one glance whether training diverged, plateaued or overfit. A scatter plot shows whether classes are separable. A histogram shows skew and outliers. matplotlib is the standard plotting library; most others (seaborn, pandas `.plot()`) are built on it.

## Two interfaces: use the object-oriented one

matplotlib has a quick "state machine" API (`plt.plot(...)`) and an explicit object-oriented API. Prefer the explicit one; it scales to multi-panel figures.

```text
Figure  (the whole window / image)
 +-- Axes  (one plot area with its own x and y axis)
 +-- Axes
```

```diagram
{"type":"stack","title":"The matplotlib object tree","layers":[
 {"label":"Figure","sub":"canvas: size, dpi, savefig()","tag":"fig"},
 {"label":"Axes (one per panel)","sub":"plot(), scatter(), hist()","tag":"ax","hl":true},
 {"label":"Axis objects","sub":"ticks, limits, scale"},
 {"label":"Artists","sub":"lines, points, text, images"}],
 "caption":"plt.subplots() returns the Figure and its Axes; every drawing call is a method on an Axes."}
```

> [!ANALOGY]
> The Figure is a sheet of paper; each Axes is a panel drawn on it, like panels in a comic strip. You draw into a specific panel (`ax.plot`), not onto "the current page".

```python
import matplotlib.pyplot as plt
import numpy as np

fig, ax = plt.subplots(figsize=(6, 4))   # one Figure with one Axes; size in inches
x = np.linspace(0, 10, 100)
ax.plot(x, np.sin(x), label="sin")       # line plot
ax.plot(x, np.cos(x), "--", label="cos") # dashed line
ax.set_xlabel("x")
ax.set_ylabel("value")
ax.set_title("Two curves")
ax.legend()                              # uses the label= strings
plt.show()                               # display (Colab shows figures automatically too)
```

## The four plots you need for ML

**1. Loss curves (line plot).** Train and validation loss per epoch. The single most useful diagnostic.

```python
train_loss = [2.0, 1.2, 0.8, 0.6, 0.5, 0.42, 0.37, 0.33]
val_loss   = [2.1, 1.3, 0.9, 0.75, 0.72, 0.74, 0.79, 0.85]
fig, ax = plt.subplots()
ax.plot(train_loss, label="train")       # x defaults to 0, 1, 2, ...
ax.plot(val_loss, label="val")
ax.set_xlabel("epoch"); ax.set_ylabel("loss"); ax.legend()
```

Reading it: validation loss stops improving around epoch 4 and then rises while training loss keeps falling. That is overfitting; the best checkpoint is around epoch 4.

```diagram
{"type":"plot","title":"What the loss-curve plot shows","x":[0,7],"y":[0,2.2],"xlabel":"epoch","ylabel":"loss","series":[
 {"label":"train","kind":"line","points":[[0,2.0],[1,1.2],[2,0.8],[3,0.6],[4,0.5],[5,0.42],[6,0.37],[7,0.33]]},
 {"label":"val","kind":"line","points":[[0,2.1],[1,1.3],[2,0.9],[3,0.75],[4,0.72],[5,0.74],[6,0.79],[7,0.85]]}],
 "marks":[{"x":4,"label":"best checkpoint"},{"at":[4,0.72],"label":"val min"}],
 "caption":"After epoch 4 the gap between the curves widens: the model memorises training data instead of generalising."}
```

> [!KEY]
> Plot train and validation loss on the same Axes every time you train. Divergence (`nan` or a jump), a plateau, and overfitting (val rising while train falls) are each obvious in a picture and nearly invisible in a log of numbers.

**2. Scatter plot.** Two features, coloured by class:

```python
rng = np.random.default_rng(0)
X = rng.normal(size=(200, 2))
y = (X[:, 0] + X[:, 1] > 0).astype(int)
fig, ax = plt.subplots()
sc = ax.scatter(X[:, 0], X[:, 1], c=y, cmap="coolwarm", s=15)  # c= colours by label
fig.colorbar(sc, ax=ax)
```

**3. Histogram.** Distribution of one variable:

```python
fig, ax = plt.subplots()
ax.hist(rng.lognormal(size=1000), bins=50)   # skewed: consider a log transform
```

> [!DEF] Confusion matrix
> A square table for a classifier in which the entry at row i, column j counts the examples whose true class is i and whose predicted class is j; correct predictions sit on the diagonal.
> *Example:* `[[50, 3], [7, 40]]` means 7 actual positives were wrongly predicted as negative.

**4. Image / matrix (imshow).** Images, confusion matrices, attention maps:

```python
cm = np.array([[50, 3], [7, 40]])
fig, ax = plt.subplots()
im = ax.imshow(cm, cmap="Blues")
for i in range(2):
    for j in range(2):
        ax.text(j, i, cm[i, j], ha="center", va="center")  # note: text(x=col, y=row)
ax.set_xlabel("predicted"); ax.set_ylabel("actual")
```

## Multiple panels

```python
fig, axes = plt.subplots(1, 3, figsize=(12, 3))  # 1 row, 3 columns -> array of 3 Axes
for ax, bins in zip(axes, [5, 20, 100]):
    ax.hist(rng.normal(size=1000), bins=bins)
    ax.set_title(f"bins={bins}")
fig.tight_layout()                               # avoid overlapping labels
fig.savefig("hists.png", dpi=150)                # write to a file
```

## Useful options

- `ax.set_yscale("log")`: loss curves spanning orders of magnitude become readable.
- `ax.set_xlim(a, b)`, `ax.set_ylim(a, b)`: zoom.
- `alpha=0.3`: transparency for dense scatters.
- `ax.grid(True)`: grid lines.
- `df.plot(...)` and `df["col"].hist()`: pandas shortcuts that return matplotlib Axes.

## Pitfalls

> [!PITFALL] Channel order in imshow
> `imshow` expects `(H, W)` or `(H, W, 3)` with floats in [0, 1] or ints in [0, 255]. A PyTorch image tensor is `(C, H, W)` and usually normalised (mean 0, std 1). Transpose with `img.permute(1, 2, 0)` (or `.transpose(1, 2, 0)` in NumPy) and undo the normalisation, or you get an error or a psychedelic mess.

- `imshow` puts row 0 at the top and expects `(H, W)` or `(H, W, 3)`. PyTorch images are `(C, H, W)`; reorder first with `img.permute(1, 2, 0)` on a tensor or `arr.transpose(1, 2, 0)` on a NumPy array.
- Plotting a million points freezes the notebook. Subsample first.
- Forgetting labels and legends makes your own plots unreadable a week later.

> [!TRY]
> ```python
> import numpy as np, matplotlib.pyplot as plt
> rng = np.random.default_rng(1)
>
> x = rng.uniform(0, 10, 60)
> y = 2 * x + 1 + rng.normal(0, 2, 60)          # noisy line
> w, b = np.polyfit(x, y, deg=1)                # least-squares fit of a line
>
> fig, axes = plt.subplots(1, 2, figsize=(10, 4))
> axes[0].scatter(x, y, s=12, label="data")
> xs = np.linspace(0, 10, 100)
> axes[0].plot(xs, w * xs + b, "r", label=f"fit: y={w:.2f}x+{b:.2f}")
> axes[0].legend()
> axes[1].hist(y - (w * x + b), bins=15)        # residuals should look roughly Gaussian
> axes[1].set_title("residuals")
> fig.tight_layout()
> plt.show()
> ```

> [!DEEP] Plotting like a practitioner
> - **Headless backends.** On a server or in a training job there is no display: call `matplotlib.use("Agg")` before importing `pyplot` and only `savefig`. In loops, `plt.close(fig)` after saving, or every figure stays in memory (matplotlib warns after 20 open figures).
> - **Smoothing noisy losses.** Mini-batch loss is noisy. Dashboards (TensorBoard, Weights & Biases) plot an exponential moving average \( s_t = \beta s_{t-1} + (1-\beta) x_t \). Smoothing hides spikes, so also look at the raw curve when debugging divergence.
> - **Colour maps.** Use perceptually uniform maps (`viridis`, `magma`) for magnitudes and diverging maps (`coolwarm`, `RdBu`) centred with `vmin=-m, vmax=m` for signed values such as weights or correlation. `jet` invents edges that are not in the data.
> - **Comparable panels.** Pass the same `vmin`/`vmax` to every `imshow` in a grid (or `sharex=True, sharey=True` in `subplots`), otherwise each panel autoscales and visual comparison lies.
> - **Big data.** For 10^6 points, subsample, use `ax.hexbin` or `ax.hist2d` (density instead of dots), or `rasterized=True` so a saved PDF does not contain a million vector circles.

> [!REMEMBER]
> - `fig, ax = plt.subplots()` then draw on `ax`; label axes and add a legend every time.
> - Train vs val loss on one plot is the first diagnostic for any model.
> - `imshow` wants `(H, W, C)`; PyTorch gives `(C, H, W)`.

### Check yourself
- What is the difference between a Figure and an Axes? :: The Figure is the whole canvas; an Axes is one plot area inside it with its own axes.
- What does rising validation loss with falling training loss indicate? :: Overfitting; the best model is near the validation minimum.
- Which plot do you use to see the distribution of one variable? :: A histogram (`ax.hist`).
- How do you show a PyTorch `(C, H, W)` image with `imshow`? :: Convert to NumPy and transpose to `(H, W, C)` with `transpose(1, 2, 0)`.

### Flashcards
- Create a figure with one plot area :: `fig, ax = plt.subplots()`
- Most important ML diagnostic plot :: Train and validation loss per epoch on one Axes.
- Colour a scatter by class :: `ax.scatter(x1, x2, c=y, cmap="coolwarm")`
- Plot a confusion matrix :: `ax.imshow(cm)` plus `ax.text` for each cell's count.
- Save a figure :: `fig.savefig("name.png", dpi=150)`
- Loss spanning orders of magnitude :: Use `ax.set_yscale("log")`.

# Environment: pip, venv, conda, Jupyter, Colab, GPUs
<!-- mins: 8 | tags: tooling, colab, jupyter, gpu -->

> [!TLDR]
> ML stacks mix Python packages with compiled C++/CUDA binaries that must match your hardware driver, so isolate every project in its own environment (venv or conda) and pin versions. Notebooks are great for exploration but carry hidden state; Colab gives you a free GPU on a disposable machine; models and tensors must live on the same device.

> [!DEF] Virtual environment (venv)
> A self-contained project folder holding its own Python interpreter link and its own installed packages, so each project can pin different library versions without affecting the system or other projects.

> [!DEF] Jupyter notebook
> An interactive document made of code and text cells that run inside a live Python process (the kernel); variables persist between cells and results such as plots appear directly under each cell.

> [!DEF] Graphics processing unit (GPU)
> A processor with thousands of simple cores built to run the same arithmetic on many numbers at once; this makes it far faster than a CPU for the large matrix multiplications inside neural networks.

> [!DEF] CUDA
> NVIDIA's platform for running general-purpose programs on its GPUs: a programming model plus the runtime and libraries (such as cuBLAS and cuDNN) that PyTorch calls to do maths on the GPU. It works only with a compatible NVIDIA driver.

## Why this exists

"It works on my machine" is worse in ML than elsewhere, because ML stacks combine Python packages with compiled C++/CUDA binaries that must match your GPU driver. Knowing how environments work saves hours of broken installs.

```diagram
{"type":"stack","title":"What runs when you call model(x) on a GPU","layers":[
 {"label":"your train.py","sub":"Python"},
 {"label":"torch, numpy, pandas","sub":"pip / conda packages","hl":true},
 {"label":"cuBLAS, cuDNN, NCCL, MKL","sub":"compiled libraries"},
 {"label":"CUDA runtime","sub":"bundled in torch wheels"},
 {"label":"NVIDIA driver","sub":"installed on the OS"},
 {"label":"GPU hardware","sub":"e.g. T4, A100"}],
 "side":[{"label":"your environment","from":0,"to":3},{"label":"the machine","from":4,"to":5}],
 "caption":"Everything above the driver lives in your environment; the driver must be new enough for the CUDA version your torch build expects."}
```

> [!KEY]
> One isolated environment per project, with versions pinned in a file (`requirements.txt`, `environment.yml` or a lockfile). That file, not your memory, is what makes a result reproducible.

## Packages and pip

> [!DEF] pip
> Python's standard package installer: a command-line tool that downloads libraries and their dependencies from PyPI (the Python Package Index, the public online repository) and installs them into the active environment.

`pip` installs packages from PyPI (the Python package index), like a package manager for libraries.

```bash
pip install numpy pandas scikit-learn matplotlib   # install
pip install "torch==2.4.0"                          # pin an exact version
pip list                                            # what is installed
pip freeze > requirements.txt                       # snapshot exact versions
pip install -r requirements.txt                     # recreate elsewhere
```

Use `python -m pip install ...` to be sure the pip matches the Python you are running.

## Virtual environments (venv)

Installing everything globally means project A's `numpy 1.x` fights project B's `numpy 2.x`. A virtual environment is an isolated folder with its own Python and its own packages. Think of it as a per-project `node_modules` or a per-project install prefix.

> [!ANALOGY]
> A virtual environment is a separate toolbox per job. Upgrading the hammer in one box never breaks the job that uses the other box.

```bash
python -m venv .venv               # create the environment in folder .venv
source .venv/bin/activate          # activate on macOS/Linux
.venv\Scripts\activate             # activate on Windows
pip install -r requirements.txt    # installs into .venv only
deactivate                         # leave it
```

## conda

conda is a different package and environment manager (Anaconda / Miniconda / Mamba). Its advantage: it also manages **non-Python** dependencies such as CUDA libraries, MKL and compilers. Many research repos ship an `environment.yml`.

```bash
conda create -n ml python=3.11     # new environment named ml
conda activate ml
conda install numpy pandas
conda env create -f environment.yml
```

Rule of thumb: pick one manager per environment. Mixing conda and pip inside one environment works, but install conda packages first and pip ones last.

## Jupyter notebooks

A notebook is a document of cells (code or markdown) attached to a running Python process called the **kernel**. Running a cell executes it in that process; variables persist across cells.

Pros: fast experimentation, inline plots, good for exploration.

The big pitfall is **hidden state**: cells can run in any order, and deleting a cell does not delete the variables it created. A notebook that "works" may fail when run top to bottom. Before trusting a result, use "Restart and run all".

> [!PITFALL] A notebook result you cannot reproduce
> You ran cell 7, edited cell 3, ran cell 9, deleted cell 5. The variables in memory now come from a program that no longer exists on screen. Execution counters out of order (`[12]` above `[4]`) are the warning sign. Restart the kernel and run all before you report a number or copy code into a script.

Notebook-only syntax you will see:

```text
!pip install transformers     # "!" runs a shell command
%timeit np.dot(x, x)          # "%" is a magic command: time one line
%%time                        # "%%" applies to the whole cell
```

## Google Colab

Colab is a hosted Jupyter notebook running on a Google cloud VM. NumPy, pandas, scikit-learn, matplotlib and PyTorch are preinstalled.

- **Free GPU**: Runtime -> Change runtime type -> select a GPU (typically a T4). Check with `!nvidia-smi`.
- **Ephemeral disk**: files you create vanish when the runtime disconnects (idle timeout or session limits). Save to Google Drive:

```python
from google.colab import drive
drive.mount("/content/drive")          # then save to /content/drive/MyDrive/...
```

- **Upload files**: the folder icon in the left sidebar, or `from google.colab import files; files.upload()`.
- Install extra packages per session with `!pip install package`.

## Using the GPU from PyTorch

> [!DEF] Device (PyTorch)
> The piece of hardware where a tensor (PyTorch's version of a NumPy array) is stored and where operations on it run, such as `"cpu"` or `"cuda"` (an NVIDIA GPU). Operations need all their inputs on the same device; `.to(device)` moves data or a model.

```python
import torch
device = "cuda" if torch.cuda.is_available() else "cpu"   # pick GPU if present
print(device, torch.cuda.get_device_name(0) if device == "cuda" else "")
x = torch.randn(1000, 1000, device=device)   # tensor created on that device
y = x @ x                                    # runs on the GPU
model = torch.nn.Linear(1000, 10).to(device) # move model parameters to the device
```

Rule: the model and every tensor it consumes must be on the same device, or you get `Expected all tensors to be on the same device`.

Why GPUs: a GPU has thousands of simple cores ideal for the large matrix multiplications that dominate neural networks. Classic scikit-learn models run on CPU and gain nothing from a Colab GPU.

## Reproducibility

> [!DEF] Random seed
> The starting value given to a pseudo-random number generator; the same seed always produces the same sequence of "random" numbers, which makes shuffles, splits and weight initialisation repeatable.
> *Example:* `np.random.default_rng(0).integers(0, 10, 3)` returns the same three numbers every run.

Random number generators drive weight initialisation, shuffling, dropout and data splits. Seed them:

```python
import random, numpy as np
random.seed(0)
np.random.seed(0)                     # legacy global NumPy RNG
rng = np.random.default_rng(0)        # preferred NumPy generator
# torch.manual_seed(0)                # PyTorch
# train_test_split(..., random_state=0)  # scikit-learn functions take random_state
```

Even with seeds, some GPU operations are nondeterministic, so expect tiny run-to-run differences.

## Pitfalls

- Installing into the wrong Python: `pip` and `python` from different environments. Use `python -m pip`.
- Restarting the Colab runtime wipes variables and installed packages.
- Version drift: code written for `numpy<2` or an older `transformers` breaks. Pin versions in `requirements.txt`.

> [!TRY]
> ```python
> import sys, platform
> import numpy as np, sklearn, pandas as pd
> print(sys.version.split()[0], platform.system())
> print("numpy", np.__version__, "| sklearn", sklearn.__version__, "| pandas", pd.__version__)
>
> try:
>     import torch
>     print("torch", torch.__version__, "| CUDA available:", torch.cuda.is_available())
> except ImportError:
>     print("PyTorch not installed here")
>
> import time
> x = np.random.default_rng(0).random((2000, 2000))
> t = time.perf_counter(); x @ x; print(f"2000x2000 matmul on CPU: {time.perf_counter() - t:.2f}s")
> ```

> [!DEEP] How the pieces really fit
> - **A venv is tiny.** It is a folder with a `pyvenv.cfg`, a link or copy of the interpreter, and its own `site-packages`. "Activating" only prepends its `bin`/`Scripts` folder to `PATH`; running `.venv/bin/python` directly works without activation. `sys.prefix` tells you which environment is live.
> - **Wheels and ABIs.** Packages with C/CUDA code ship pre-compiled *wheels* tagged by Python version, OS and CPU architecture (for example `cp312-manylinux_x86_64`). No matching wheel means pip tries to compile from source, which is where most install failures come from. PyTorch publishes separate wheel indexes per CUDA version.
> - **Driver vs runtime.** `nvidia-smi` shows the driver and the *highest* CUDA version that driver supports, not what is installed. A torch build for CUDA 12.x runs on any driver new enough for 12.x, because drivers are backward compatible.
> - **Modern tooling.** `uv` (Astral) is a much faster pip/venv replacement with lockfiles (`uv lock`) that pin every transitive dependency with hashes; lockfiles are what make "same environment next year" realistic.
> - **Full determinism on GPU** needs more than seeds: `torch.use_deterministic_algorithms(True)`, the `CUBLAS_WORKSPACE_CONFIG=:4096:8` environment variable for cuBLAS, fixed `num_workers` seeding via `worker_init_fn`, and the same hardware and library versions. Expect a speed cost.

> [!REMEMBER]
> - One environment per project; install with `python -m pip`; pin versions.
> - Restart and run all before trusting any notebook result.
> - Model and every input tensor must be on the same device; check with `torch.cuda.is_available()`.

### Check yourself
- What problem does a virtual environment solve? :: Isolates each project's Python packages and versions so projects do not conflict.
- What does conda manage that pip does not? :: Non-Python binary dependencies such as CUDA libraries, MKL and compilers.
- What is the hidden-state pitfall in notebooks? :: Cells can run out of order and deleted cells leave variables behind; use Restart and run all.
- How do you enable and check a GPU in Colab? :: Runtime -> Change runtime type -> GPU, then `!nvidia-smi` or `torch.cuda.is_available()`.
- What error do you get if the model is on GPU and the input on CPU? :: A device mismatch error: tensors must be on the same device.

### Flashcards
- Create and activate a venv on Windows :: `python -m venv .venv` then `.venv\Scripts\activate`
- Snapshot installed versions :: `pip freeze > requirements.txt`
- `!` vs `%` in notebooks :: `!` runs a shell command; `%` is an IPython magic like `%timeit`.
- Colab file persistence :: Local files vanish on disconnect; mount Google Drive to keep them.
- Pick a PyTorch device :: `device = "cuda" if torch.cuda.is_available() else "cpu"`
- Why GPUs suit deep learning :: Thousands of cores parallelise the large matrix multiplications.
- Seeding for reproducibility :: Seed `random`, NumPy, PyTorch and pass `random_state` to scikit-learn.

# How to read ML code: anatomy of a training script
<!-- mins: 12 | tags: pytorch, training-loop, code-reading -->

> [!TLDR]
> Almost every training script has the same nine parts: imports, config, data, model, loss, optimizer, training loop, evaluation, save. Inside the loop five lines do all the learning: forward, loss, `zero_grad`, `backward`, `step`. Read unfamiliar code by locating those parts and annotating tensor shapes; most bugs hide in shapes, modes and devices.

> [!DEF] Loss function
> A function that scores how wrong a model's predictions are on some examples, returning one number that training tries to make as small as possible.
> *Example:* mean squared error averages \( (\text{prediction} - \text{target})^2 \); predicting 3 when the answer is 5 costs 4.

> [!DEF] Gradient
> For a loss that depends on many parameters, the collection of slopes, one per parameter, saying how fast the loss would rise if that parameter were nudged up slightly. It points in the direction of steepest increase, so stepping against it lowers the loss.

> [!DEF] Backpropagation
> The algorithm that computes the gradient of the loss with respect to every parameter of a network in one backward sweep, applying the chain rule of calculus layer by layer from the output back to the input. In PyTorch it runs when you call `loss.backward()`.

> [!DEF] Optimizer
> The update rule that uses the gradients to change a model's parameters after each batch, for example plain gradient descent (subtract learning rate × gradient) or Adam, which adapts the step size per parameter.

## Why this exists

Whether written by a researcher, a colleague or an AI assistant, almost every ML training script has the same skeleton. Once you can see the skeleton, a 500-line file reduces to "which data, which model, which loss, which optimiser, how evaluated". You can then spot bugs by checking each part against a short list.

## The nine parts

> [!DEF] Hyperparameter
> A setting chosen by the engineer before training rather than learnt from the data, such as the learning rate (how large each update step is), batch size or number of epochs.

```text
1. imports        libraries
2. config         hyperparameters: lr, batch size, epochs, seed, paths
3. data           load, split, preprocess, wrap in Dataset/DataLoader
4. model          the function with learnable parameters
5. loss           a number measuring how wrong the model is
6. optimizer      rule that updates parameters using gradients
7. training loop  for each epoch, for each batch: forward, loss, backward, step
8. evaluation     measure on held-out data with gradients off
9. save           write weights (and config) to disk
```

The analogy: training is a feedback loop. The model guesses, the loss scores the guess, backpropagation computes which direction to nudge each parameter, and the optimiser nudges. Repeat thousands of times.

```diagram
{"type":"stack","title":"The skeleton of a training script","layers":[
 {"label":"1. imports","tag":"setup"},
 {"label":"2. config","sub":"lr, batch size, epochs, seed"},
 {"label":"3. data","sub":"split, Dataset, DataLoader"},
 {"label":"4. model","sub":"parameters live here"},
 {"label":"5. loss","sub":"one number: how wrong"},
 {"label":"6. optimizer","sub":"update rule"},
 {"label":"7. training loop","sub":"forward, loss, backward, step","hl":true,"tag":"repeat"},
 {"label":"8. evaluation","sub":"eval mode, no_grad"},
 {"label":"9. save","sub":"state_dict + config","tag":"after"}],
 "side":[{"label":"built once","from":0,"to":5},{"label":"per epoch","from":6,"to":7}],
 "caption":"Parts 1–6 set the stage once; parts 7–8 repeat every epoch; part 9 persists the result."}
```

> [!ANALOGY]
> An archer adjusting aim: shoot (forward), see how far off the arrow landed (loss), work out which way to shift the elbow and wrist (backward), shift a little (step), and shoot again. The learning rate is how bold each adjustment is.

## An annotated example (PyTorch)

You have not learnt neural networks yet. Read this for structure; every concept returns in later tracks. It runs as-is on Colab (CPU or GPU).

> [!DEF] Mini-batch
> A small random subset of the training examples (often 32 to 256) processed together in one training step; the gradient is averaged over the batch, which is cheaper than using the whole dataset and less noisy than using one example.

> [!DEF] Logit
> A raw, unnormalised score a classification model outputs for each class before any conversion to probabilities; higher means more likely, and softmax turns a row of logits into probabilities that sum to 1.
> *Example:* logits `[2.0, 0.5]` become probabilities of about `[0.82, 0.18]`.

```python
# ---- 1. imports ----
import torch                                   # tensors (GPU-capable NumPy) + autograd
from torch import nn                           # layers and losses
from torch.utils.data import TensorDataset, DataLoader

# ---- 2. config ----
cfg = dict(lr=1e-2, batch_size=64, epochs=20, seed=0)
torch.manual_seed(cfg["seed"])                 # reproducible init and shuffling
device = "cuda" if torch.cuda.is_available() else "cpu"

# ---- 3. data ----
X = torch.randn(2000, 2)                       # 2000 points, 2 features each
y = (X[:, 0] * X[:, 1] > 0).long()             # label 1 if in quadrant I or III: not linearly separable
X_train, y_train = X[:1600], y[:1600]          # 80/20 split (data is already random)
X_val, y_val = X[1600:], y[1600:]
train_loader = DataLoader(TensorDataset(X_train, y_train),
                          batch_size=cfg["batch_size"], shuffle=True)  # shuffle every epoch
val_loader = DataLoader(TensorDataset(X_val, y_val), batch_size=256)

# ---- 4. model ----
model = nn.Sequential(                         # layers applied in order
    nn.Linear(2, 32),                          # 2 inputs -> 32 hidden units: x @ W + b
    nn.ReLU(),                                 # non-linearity max(0, z)
    nn.Linear(32, 2),                          # 32 -> 2 class scores (logits)
).to(device)                                   # move parameters to GPU/CPU

# ---- 5. loss ----
loss_fn = nn.CrossEntropyLoss()                # expects raw logits + integer class labels

# ---- 6. optimizer ----
optimizer = torch.optim.Adam(model.parameters(), lr=cfg["lr"])

# ---- 7. training loop ----
for epoch in range(cfg["epochs"]):
    model.train()                              # training mode (matters for dropout/batchnorm)
    total = 0.0
    for xb, yb in train_loader:                # one mini-batch at a time
        xb, yb = xb.to(device), yb.to(device)  # same device as the model
        logits = model(xb)                     # forward pass: shape (batch, 2)
        loss = loss_fn(logits, yb)             # scalar tensor
        optimizer.zero_grad()                  # clear gradients from the previous step
        loss.backward()                        # backprop: fill p.grad for every parameter p
        optimizer.step()                       # update parameters using p.grad
        total += loss.item() * len(xb)         # .item() -> Python float

    # ---- 8. evaluation ----
    model.eval()                               # evaluation mode
    correct = 0
    with torch.no_grad():                      # no graph building: faster, less memory
        for xb, yb in val_loader:
            xb, yb = xb.to(device), yb.to(device)
            pred = model(xb).argmax(dim=1)     # predicted class per row
            correct += (pred == yb).sum().item()
    if epoch % 5 == 4:
        print(f"epoch {epoch+1:2d} | train loss {total/len(X_train):.4f} "
              f"| val acc {correct/len(X_val):.3f}")

# ---- 9. save ----
torch.save(model.state_dict(), "model.pt")    # dict of parameter tensors
# later: model.load_state_dict(torch.load("model.pt"))
```

Expected output: validation accuracy climbing to roughly 0.95 or higher.

## The five lines at the heart of every loop

```text
logits = model(xb)          forward: compute predictions
loss = loss_fn(logits, yb)  score them
optimizer.zero_grad()       reset accumulated gradients
loss.backward()             compute d(loss)/d(parameter) for all parameters
optimizer.step()            parameter -= lr * gradient (or a smarter variant like Adam)
```

`zero_grad` can come before `backward` anywhere in the iteration; it just must happen once per step. PyTorch *accumulates* gradients by default, so forgetting it adds up gradients from all previous batches.

```diagram
{"type":"flow","title":"One iteration of the batch loop","gap":[180,92],"nodes":[
 {"id":"x","label":"xb, yb","sub":"(64, 2), (64,)","kind":"tensor","col":0,"row":0},
 {"id":"m","label":"model","sub":"weights W, b","col":1,"row":0},
 {"id":"z","label":"logits","sub":"(64, 2)","kind":"tensor","col":2,"row":0},
 {"id":"l","label":"loss","sub":"scalar","kind":"tensor","col":2,"row":1},
 {"id":"g","label":"p.grad","sub":"one per parameter","col":1,"row":1},
 {"id":"o","label":"optimizer","sub":"Adam","col":0,"row":1}],
 "edges":[{"from":"x","to":"m"},{"from":"m","to":"z"},{"from":"z","to":"l"},{"from":"l","to":"g","style":"dashed"},{"from":"g","to":"o"},{"from":"o","to":"m","style":"dashed"}],
 "steps":[
  {"edges":[{"from":"x","to":"m","hl":true},{"from":"m","to":"z","hl":true,"label":"forward"},{"from":"z","to":"l"},{"from":"l","to":"g","style":"dashed"},{"from":"g","to":"o"},{"from":"o","to":"m","style":"dashed"}],"note":"logits = model(xb): autograd records every operation in a graph as it computes."},
  {"edges":[{"from":"x","to":"m"},{"from":"m","to":"z"},{"from":"z","to":"l","hl":true,"label":"loss_fn"},{"from":"l","to":"g","style":"dashed"},{"from":"g","to":"o"},{"from":"o","to":"m","style":"dashed"}],"note":"loss = loss_fn(logits, yb): the whole batch is summarised by one number."},
  {"nodes":[{"id":"x","label":"xb, yb","sub":"(64, 2), (64,)","kind":"tensor","col":0,"row":0},{"id":"m","label":"model","sub":"weights W, b","col":1,"row":0},{"id":"z","label":"logits","sub":"(64, 2)","kind":"tensor","col":2,"row":0},{"id":"l","label":"loss","sub":"scalar","kind":"tensor","col":2,"row":1},{"id":"g","label":"p.grad = None","sub":"cleared","col":1,"row":1,"hl":true},{"id":"o","label":"optimizer","sub":"Adam","col":0,"row":1}],"note":"optimizer.zero_grad(): wipe last step's gradients, because backward() adds into .grad."},
  {"nodes":[{"id":"x","label":"xb, yb","sub":"(64, 2), (64,)","kind":"tensor","col":0,"row":0},{"id":"m","label":"model","sub":"weights W, b","col":1,"row":0},{"id":"z","label":"logits","sub":"(64, 2)","kind":"tensor","col":2,"row":0},{"id":"l","label":"loss","sub":"scalar","kind":"tensor","col":2,"row":1},{"id":"g","label":"p.grad","sub":"dLoss/dp, same shape as p","col":1,"row":1,"hl":true},{"id":"o","label":"optimizer","sub":"Adam","col":0,"row":1}],
   "edges":[{"from":"x","to":"m"},{"from":"m","to":"z"},{"from":"z","to":"l"},{"from":"l","to":"g","hl":true,"label":"backward"},{"from":"g","to":"o"},{"from":"o","to":"m","style":"dashed"}],"note":"loss.backward(): the chain rule runs through the recorded graph in reverse and fills p.grad."},
  {"edges":[{"from":"x","to":"m"},{"from":"m","to":"z"},{"from":"z","to":"l"},{"from":"l","to":"g","style":"dashed"},{"from":"g","to":"o","hl":true},{"from":"o","to":"m","hl":true,"label":"step"}],"note":"optimizer.step(): each parameter moves a little against its gradient. Next batch, repeat."}]}
```

> [!KEY]
> Forward, loss, zero_grad, backward, step. Every PyTorch training loop is these five lines plus bookkeeping; when a loop misbehaves, check each one in order.

> [!PITFALL] Softmax before `CrossEntropyLoss`
> `nn.CrossEntropyLoss` applies `log_softmax` to raw logits internally. Adding your own softmax first computes the loss on probabilities squashed twice: training still runs but learns slowly and plateaus. Feed raw logits; apply softmax only when you need probabilities for reporting.

## The same skeleton in scikit-learn

scikit-learn hides steps 5–7 inside `fit`:

```python
from sklearn.linear_model import LogisticRegression
model = LogisticRegression()        # 4 (model) + 5 (loss) + 6 (optimizer) chosen for you
model.fit(X_train, y_train)         # 7: the whole training loop
acc = model.score(X_val, y_val)     # 8: evaluation
```

## How to read an unfamiliar script

1. Find the **data**: what is `X`, what is `y`, what are their shapes? How is the split made?
2. Find the **model**: input size, output size, what the output means (logits, probabilities, values).
3. Find the **loss**: does it match the task (cross-entropy for classes, MSE for numbers)?
4. Find the **loop**: the forward / loss / zero_grad / backward / step pattern.
5. Find the **evaluation**: on which data, which metric, with gradients off?
6. Annotate shapes as comments while reading: `# (B, 2)`. Most bugs are shape bugs.

## Red flags in AI-generated or hurried ML code

- **No `zero_grad`**: gradients accumulate across steps; training is erratic.
- **Softmax before `CrossEntropyLoss`**: that loss applies log-softmax internally; adding softmax squashes gradients.
- **Evaluation without `model.eval()` / `torch.no_grad()`**: dropout stays on, memory blows up.
- **Data leakage**: scaler or vocabulary fitted on all data before splitting; test set used for tuning.
- **Shape broadcasting bugs**: `(B, 1)` predictions vs `(B,)` targets in an MSE loss.
- **Device mismatch**: model on GPU, batch on CPU.
- **Wrong label dtype**: `CrossEntropyLoss` needs integer class indices (`long`), not floats or one-hot (in the common usage).
- **`loss` accumulated without `.item()`**: keeps every computation graph alive, leaking memory.
- **No shuffling** of training data, or shuffling of time-series data that must stay ordered.

> [!TRY]
> Run the annotated script above in Colab. Then break it on purpose, one change at a time, and observe:
>
> ```python
> # Experiments to try (edit the script):
> # 1. comment out optimizer.zero_grad()          -> loss behaves erratically
> # 2. set lr=10.0                                -> loss explodes or accuracy stalls
> # 3. replace the model with nn.Linear(2, 2)     -> accuracy stuck near 0.5 (no non-linearity)
> # 4. set epochs=1                               -> underfit
> print("Run each variant and compare the val accuracy")
> ```

> [!INTERVIEW]
> "Walk me through a training loop" and "what happens if you forget `zero_grad`?" are standard ML engineering questions. Being able to list the red flags above signals real hands-on experience.

> [!DEEP] The production version of the same loop
> - **Gradient accumulation on purpose.** To simulate batch 256 with memory for 64, call `backward()` on `loss / 4` for four mini-batches and `step()` + `zero_grad()` only every fourth: the "bug" of accumulation becomes a feature.
> - **Mixed precision.** Wrap forward and loss in `torch.autocast(device_type="cuda", dtype=torch.bfloat16)` to run matmuls in 16-bit (roughly 2x faster, half the activation memory). With `float16` you also need a `torch.amp.GradScaler` to avoid gradient underflow; `bfloat16` has float32's exponent range and usually does not.
> - **Order of the extras.** Gradient clipping goes between `backward()` and `step()` (`torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)`); a per-step LR scheduler's `scheduler.step()` goes after `optimizer.step()`.
> - **`zero_grad(set_to_none=True)`** is the default since PyTorch 2.0: gradients become `None` instead of zero tensors, which saves memory and a kernel launch.
> - **Checkpoints that can resume.** Save `model.state_dict()`, `optimizer.state_dict()` (Adam's moment estimates), the scheduler, the epoch and the RNG states. Saving only the model lets you run inference but not continue training identically.
> - **Input pipeline.** `DataLoader(..., num_workers=4, pin_memory=True)` plus `xb.to(device, non_blocking=True)` overlaps data loading and host-to-GPU copies with compute; a GPU waiting on data is the most common hidden bottleneck.

> [!REMEMBER]
> - Nine parts: imports, config, data, model, loss, optimizer, loop, evaluation, save.
> - Five loop lines: forward, loss, `zero_grad`, `backward`, `step`; gradients accumulate unless cleared.
> - Evaluate with `model.eval()` and `torch.no_grad()`; feed raw logits to `CrossEntropyLoss`.

### Check yourself
- Name the nine parts of a typical training script. :: Imports, config, data, model, loss, optimizer, training loop, evaluation, save.
- What are the five core lines inside the batch loop? :: Forward (`model(xb)`), loss, `optimizer.zero_grad()`, `loss.backward()`, `optimizer.step()`.
- Why call `optimizer.zero_grad()` every step? :: PyTorch accumulates gradients across `backward` calls; without resetting, old gradients add up.
- What do `model.eval()` and `torch.no_grad()` each do? :: `eval()` switches layers like dropout/batchnorm to inference behaviour; `no_grad()` stops building the autograd graph.
- What input does `nn.CrossEntropyLoss` expect? :: Raw logits of shape `(B, C)` and integer class labels of shape `(B,)`.

### Flashcards
- Training loop in one sentence :: Forward, compute loss, zero gradients, backward, optimizer step; repeat per batch and epoch.
- `loss.backward()` :: Computes the gradient of the loss with respect to every parameter and stores it in `.grad`.
- `optimizer.step()` :: Updates each parameter using its `.grad` according to the optimiser rule.
- `model.state_dict()` :: Dict of parameter and buffer tensors; what you save and load.
- `.item()` :: Converts a one-element tensor to a Python number, detaching it from the graph.
- Softmax before CrossEntropyLoss :: A bug: the loss already applies log-softmax to logits.
- Reading strategy for ML code :: Find data shapes, model output meaning, loss, loop, evaluation; annotate shapes.
- scikit-learn's `fit` :: Hides the loss, optimiser and training loop in one call.
