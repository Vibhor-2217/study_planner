# Python for a C++ developer: the mental model
<!-- mins: 9 | tags: python, basics, references, mutability -->

## Why this exists

Almost all ML code is written in Python. Not because Python is fast (it is roughly 10–100x slower than C++ for plain loops), but because Python is a convenient *steering wheel* over fast engines written in C, C++ and CUDA: NumPy, PyTorch, scikit-learn.

So the job of Python in ML is orchestration: load data, call a library function that does the heavy maths in compiled code, print results. If you find yourself writing a Python `for` loop over a million numbers, that is usually a smell.

Your C++ knowledge transfers well. What changes is the *memory model*: how variables, objects and copying work. Get that right and most "weird" Python bugs disappear.

## Interpreted and dynamically typed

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

## How arguments are passed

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

This matters in ML: a function that "normalises" an array in place will silently change the caller's data.

## Copying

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

## Try it

Paste into a Google Colab cell and run it (Shift+Enter).

```python
a = [1, 2, 3]
b = a                    # alias, not copy
c = a.copy()             # real (shallow) copy
a.append(4)
print(a, b, c)           # [1, 2, 3, 4] [1, 2, 3, 4] [1, 2, 3]
print(a is b, a is c)    # True False
print(id(a), id(b), id(c))  # id() is like the address of the object

def double_in_place(xs):
    for i in range(len(xs)):
        xs[i] *= 2       # mutates the caller's list

double_in_place(c)
print(c)                 # [2, 4, 6]
print(7 / 2, 7 // 2, -7 // 2, 2 ** 100)
```

### Interview angle

"What is the difference between `is` and `==`?" and "Are Python arguments passed by value or by reference?" are standard warm-ups. The precise answer: names are references; the reference is passed by value; mutation is visible, rebinding is not.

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

## Why this exists

ML code constantly shuffles small collections around: lists of file paths, dicts of hyperparameters, sets of vocabulary words, tuples of `(image, label)`. Knowing which structure to use, and what each operation costs, is the same skill as choosing between `std::vector` and `std::unordered_map`.

Python has four built-in workhorses. All of them store *references* to objects, so they can mix types freely.

## list: a dynamic array

A `list` is essentially `std::vector<PyObject*>`: contiguous array of pointers, grows by over-allocating.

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

A classic speed bug: checking `if word in big_list` inside a loop is O(n) per check. Converting to a set first makes it O(1).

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

## Try it

```python
from collections import Counter
labels = ["cat", "dog", "cat", "bird", "cat", "dog"]
counts = Counter(labels)                 # class balance check
print(counts)                            # Counter({'cat': 3, 'dog': 2, 'bird': 1})

classes = sorted(set(labels))            # unique, sorted
class_to_idx = {c: i for i, c in enumerate(classes)}  # dict comprehension
print(class_to_idx)                      # {'bird': 0, 'cat': 1, 'dog': 2}

y = [class_to_idx[c] for c in labels]    # encode labels as ints
print(y)                                 # [1, 2, 1, 0, 1, 2]

cache = {}
cache[(2, 3)] = 6                        # tuple as key: fine
try:
    cache[[2, 3]] = 6                    # list as key: error
except TypeError as e:
    print("Error:", e)
```

### Interview angle

Expect "Why can't a list be a dict key?" (unhashable because mutable) and "What is the complexity of `x in list` vs `x in set`?" (O(n) vs O(1) average). The `class_to_idx` pattern above appears in nearly every classification codebase.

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

## Why this exists

AI-generated and research ML code is dense with Python idioms. A single line like `xs, ys = zip(*[(a[::2], b) for a, b in pairs if b])` is unreadable until you know the four or five building blocks. This lesson covers them.

## List, dict and set comprehensions

A comprehension builds a collection from a loop in one expression. Read it as "collect EXPRESSION for each ITEM in ITERABLE if CONDITION".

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

- Over-nested comprehensions are unreadable. If you need two `for`s and an `if`, a normal loop is often clearer.
- `zip` silently truncates to the shortest input. In Python 3.10+ use `zip(a, b, strict=True)` to raise an error on length mismatch, which catches data bugs.
- `a[::-1]` on a list is a reversed copy; it does not reverse in place (`a.reverse()` does).

## Try it

```python
data = [("img1.png", "cat"), ("img2.png", "dog"), ("img3.png", "cat"), ("img4.png", "bird")]

paths, labels = zip(*data)                       # unzip into two tuples
print(paths, labels)

cats = [p for p, lab in data if lab == "cat"]    # filter with a comprehension
print(cats)                                      # ['img1.png', 'img3.png']

train, val = data[:3], data[3:]                  # simple split with slicing
print(len(train), len(val))                      # 3 1

for epoch, (p, lab) in enumerate(train, start=1):  # enumerate can start at 1
    print(f"{epoch:02d} {p:>10} -> {lab.upper()}")

losses = [2.3, 1.1, 0.71234, 0.5]
print(f"best={min(losses):.3f} at step {losses.index(min(losses))}")
```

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

## Lambdas

A `lambda` is a small anonymous function limited to a single expression. It is the C++ `[](auto x) { return ...; }`.

```python
square = lambda x: x * x
pairs = [(1, "b"), (0, "a")]
pairs.sort(key=lambda p: p[0])     # most common use: a key function
```

Closures capture variables by reference to the enclosing scope (like `[&]`), and they see the value at call time, not at creation time:

```python
fns = [lambda: i for i in range(3)]
print([f() for f in fns])           # [2, 2, 2]  -- all see the final i
fns = [lambda i=i: i for i in range(3)]
print([f() for f in fns])           # [0, 1, 2]  -- default freezes the value
```

## Decorators

A decorator is a function that takes a function and returns a (usually wrapped) function. `@deco` above a `def` is shorthand for `f = deco(f)`.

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

Under the hood, a `for` loop calls `iter(obj)` once, then `next()` repeatedly until a `StopIteration` exception. Any object implementing that protocol is iterable.

A generator can be consumed only once. If you `list(gen)` it, it is exhausted.

## Scope rule in one line

Python looks up names Local, then Enclosing function, then Global, then Built-in (LEGB). Assigning to a name inside a function makes it local unless declared `global` or `nonlocal`. Loops and `if` blocks do **not** create a new scope: a variable defined inside a `for` is still visible after it.

## Try it

```python
import functools

def count_calls(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1                 # functions are objects: attach an attribute
        return fn(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@count_calls
def mse(y_true, y_pred, *, reduction="mean"):
    errs = [(t - p) ** 2 for t, p in zip(y_true, y_pred)]
    return sum(errs) / len(errs) if reduction == "mean" else sum(errs)

print(mse([1, 2, 3], [1, 2, 5]))                    # 1.333...
print(mse([1, 2, 3], [1, 2, 5], reduction="sum"))   # 4
print("calls:", mse.calls)                           # 2

def batches(xs, bs):
    for i in range(0, len(xs), bs):
        yield xs[i:i + bs]

for b in batches(list(range(7)), 3):
    print(b)                                         # [0,1,2] [3,4,5] [6]
```

### Interview angle

The mutable default argument is a favourite Python trick question. Also common: "What is a decorator?" and "Generator vs list: when and why?" (memory: lazy, one item at a time; single pass).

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

## Dunder methods: operator overloading by protocol

Python calls special methods when you use built-in syntax. This is the equivalent of C++ operator overloading.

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

A property is a method accessed like an attribute, used for derived values:

```python
class Rect:
    def __init__(self, w, h):
        self.w, self.h = w, h
    @property
    def area(self):            # rect.area, no parentheses
        return self.w * self.h
```

## Try it

```python
from dataclasses import dataclass

@dataclass
class Config:
    n: int = 5
    scale: float = 2.0

class LinearDataset:
    def __init__(self, cfg: Config):
        self.xs = [float(i) for i in range(cfg.n)]
        self.scale = cfg.scale
    def __len__(self) -> int:
        return len(self.xs)
    def __getitem__(self, i: int):
        x = self.xs[i]
        return x, self.scale * x + 1.0       # y = 2x + 1

class Model:
    def __init__(self):
        self.w, self.b = 0.0, 0.0
    def __call__(self, x: float) -> float:
        return self.w * x + self.b
    def __repr__(self):
        return f"Model(w={self.w:.2f}, b={self.b:.2f})"

cfg = Config()
ds = LinearDataset(cfg)
model = Model()
print(len(ds), ds[2], model)                 # 5 (2.0, 5.0) Model(w=0.00, b=0.00)
for x, y in ds:                              # works thanks to __getitem__ + IndexError
    print(x, y, model(x))
```

### Interview angle

"How does `model(x)` end up calling `forward`?" (`nn.Module.__call__`) and "What must a PyTorch Dataset implement?" (`__len__`, `__getitem__`) are common in ML engineering screens. Knowing that type hints are not enforced also comes up.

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

## Why this exists

A Python list of a million floats is a million separate heap objects plus a million pointers. Adding two such lists in a loop costs a type check and a dynamic dispatch per element.

NumPy's `ndarray` stores numbers the C++ way: **one contiguous typed buffer** plus a little metadata. Operations run as compiled C loops over that buffer. It is the foundation of pandas, scikit-learn, and the design model for PyTorch tensors (`torch.Tensor` copies almost every NumPy idea).

## Anatomy of an ndarray

Think of it as a struct:

```text
ndarray
  data    -> pointer to raw bytes  [1.0][2.0][3.0][4.0][5.0][6.0]
  dtype   = float64 (8 bytes per element)
  shape   = (2, 3)       2 rows, 3 columns
  strides = (24, 8)      bytes to jump for next row / next column
```

The shape is how the same flat buffer is interpreted. Changing shape (reshape) usually just changes metadata, no copying.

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
x = np.array([1, 2, 3])            # dtype int64 (int32 on some Windows builds)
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

Basic slicing returns a **view**: a new header pointing into the same buffer. Writing through the view changes the original.

```python
a = np.arange(5)
v = a[1:4]          # view
v[0] = 100
print(a)            # [  0 100   2   3   4]  -- original changed!
c = a[1:4].copy()   # explicit copy when you need independence
```

This is the opposite of Python list slicing, and a frequent source of silent data corruption.

## Boolean masks and fancy indexing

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

For images in PyTorch, shape `(batch, channels, height, width)` is common, so `x.mean(axis=(2, 3))` averages over all pixels and leaves `(batch, channels)`.

`argmax(axis=1)` on a `(n_samples, n_classes)` score matrix gives the predicted class for each sample. You will write this line hundreds of times.

## Pitfalls

- `a[row][col]` vs `a[row, col]`: same result for single elements, but `a[:][0]` is the first row, while `a[:, 0]` is the first column.
- Modifying a slice modifies the original (view).
- Shape `(n,)` vs `(n, 1)`: broadcasting behaves very differently (next lesson).
- Integer arrays truncate floats assigned into them.

## Try it

```python
import numpy as np

rng = np.random.default_rng(0)
scores = rng.normal(size=(4, 3))          # 4 samples, 3 class scores each
print(scores.round(2))
print("shape:", scores.shape, "dtype:", scores.dtype)

preds = scores.argmax(axis=1)             # predicted class per sample, shape (4,)
labels = np.array([0, 2, 1, 1])
print("preds:", preds, "accuracy:", (preds == labels).mean())  # mean of booleans = fraction True

col_means = scores.mean(axis=0)           # per-class mean, shape (3,)
row_sums = scores.sum(axis=1, keepdims=True)  # shape (4, 1)
print(col_means.shape, row_sums.shape)

v = scores[:2]                            # view
v[:] = 0                                  # writes through to scores
print(scores[:2])                         # zeros now
print(np.arange(12).reshape(3, -1).T.shape)  # (4, 3)
```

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

Typically the NumPy version is 50–500x faster. Reasons:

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

## Common operations you will meet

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

- `*` vs `@`: elementwise vs matrix product. Both may run without error on square matrices, giving silently wrong results.
- Unintended broadcasting: `(n,)` minus `(n, 1)` gives `(n, n)`, not `(n,)`. Example: `y_pred` of shape `(n, 1)` minus `y` of shape `(n,)` makes an n-by-n matrix and a wrong loss. Always check shapes.
- Float comparisons: never `==` on computed floats; use `np.allclose`.

## Try it

```python
import numpy as np
rng = np.random.default_rng(0)

y = rng.normal(size=5)                 # shape (5,)
y_pred = y[:, None] + 0.1              # shape (5, 1) -- the classic bug setup
bad = ((y_pred - y) ** 2).mean()       # broadcasts to (5, 5)!
good = ((y_pred.ravel() - y) ** 2).mean()
print((y_pred - y).shape, bad, good)   # (5, 5) ... 0.01

X = rng.normal(10, 3, size=(1000, 4))
Xs = (X - X.mean(axis=0)) / X.std(axis=0)
print(Xs.mean(axis=0).round(6), Xs.std(axis=0).round(6))  # ~0 and 1

W = rng.normal(size=(4, 2)); b = np.array([0.5, -0.5])
out = Xs @ W + b                       # (1000,4)@(4,2) + (2,) -> (1000,2)
print(out.shape, np.maximum(out, 0).min())   # ReLU output is >= 0
```

### Interview angle

"Explain broadcasting" and "why is vectorised NumPy faster than a Python loop" are standard. Also expect a shape puzzle: "what is the shape of `(32, 1, 5) + (4, 1)`?" Answer: pad to `(1, 4, 1)`, result `(32, 4, 5)`.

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

## Why this exists

Real data arrives as tables: CSV files, SQL exports, spreadsheets, with mixed column types and missing values. NumPy wants a single dtype and no labels. **pandas** gives you a labelled, mixed-type table (a `DataFrame`) for loading, cleaning and exploring data before handing a clean NumPy array to a model.

Mental model: a `DataFrame` is a dict of columns, where each column is a `Series` (a NumPy array plus an index of row labels). It is like a SQL table living in memory.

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

## merge: joins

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

Most scikit-learn models crash on `NaN`, so you must decide: drop, impute, or use a model that handles it. Important: compute imputation statistics (like the median) on the **training split only**, or you leak information from the test set.

## Getting to NumPy

```python
X = df[["rooms", "price_per_room"]].to_numpy()   # 2-D float array for a model
y = df["price_k"].to_numpy()                     # 1-D target
```

## Pitfalls

- **Chained assignment**: `df[df.a > 0]["b"] = 1` may modify a temporary copy and do nothing. Use `df.loc[df.a > 0, "b"] = 1`.
- `loc` slicing includes the end label; `iloc` excludes it.
- Numbers stored as strings (`dtype: object`) because of one bad value like `"N/A"`. Fix with `pd.to_numeric(col, errors="coerce")`.
- Row order and index are not reset after filtering. Use `reset_index(drop=True)` when positions matter.

## Try it

```python
import pandas as pd, numpy as np

df = pd.DataFrame({
    "city":  ["Pune", "Delhi", "Pune", "Mumbai", "Delhi", "Pune"],
    "rooms": [2, 3, np.nan, 2, 4, 3],
    "price": [50, 90, 65, 120, 110, 70],
})
print(df.info())
print(df.isna().sum())

df["rooms"] = df["rooms"].fillna(df["rooms"].median())   # impute
df["ppr"] = df["price"] / df["rooms"]                   # new feature
print(df.groupby("city").agg(mean_price=("price", "mean"), n=("price", "size")))

expensive = df.loc[df["price"] > 80, ["city", "price"]]
print(expensive)

onehot = pd.get_dummies(df["city"], prefix="city", dtype=int)  # one-hot encode
print(pd.concat([df, onehot], axis=1).head())
```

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

## Why this exists

You cannot debug a model by staring at numbers. A loss curve shows in one glance whether training diverged, plateaued or overfit. A scatter plot shows whether classes are separable. A histogram shows skew and outliers. matplotlib is the standard plotting library; most others (seaborn, pandas `.plot()`) are built on it.

## Two interfaces: use the object-oriented one

matplotlib has a quick "state machine" API (`plt.plot(...)`) and an explicit object-oriented API. Prefer the explicit one; it scales to multi-panel figures.

```text
Figure  (the whole window / image)
 +-- Axes  (one plot area with its own x and y axis)
 +-- Axes
```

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

- `imshow` puts row 0 at the top and expects `(H, W)` or `(H, W, 3)`. PyTorch images are `(C, H, W)`; transpose with `img.transpose(1, 2, 0)` first.
- Plotting a million points freezes the notebook. Subsample first.
- Forgetting labels and legends makes your own plots unreadable a week later.

## Try it

```python
import numpy as np, matplotlib.pyplot as plt
rng = np.random.default_rng(1)

x = rng.uniform(0, 10, 60)
y = 2 * x + 1 + rng.normal(0, 2, 60)          # noisy line
w, b = np.polyfit(x, y, deg=1)                # least-squares fit of a line

fig, axes = plt.subplots(1, 2, figsize=(10, 4))
axes[0].scatter(x, y, s=12, label="data")
xs = np.linspace(0, 10, 100)
axes[0].plot(xs, w * xs + b, "r", label=f"fit: y={w:.2f}x+{b:.2f}")
axes[0].legend()
axes[1].hist(y - (w * x + b), bins=15)        # residuals should look roughly Gaussian
axes[1].set_title("residuals")
fig.tight_layout()
plt.show()
```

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

## Why this exists

"It works on my machine" is worse in ML than elsewhere, because ML stacks combine Python packages with compiled C++/CUDA binaries that must match your GPU driver. Knowing how environments work saves hours of broken installs.

## Packages and pip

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

## Try it

```python
import sys, platform
import numpy as np, sklearn, pandas as pd
print(sys.version.split()[0], platform.system())
print("numpy", np.__version__, "| sklearn", sklearn.__version__, "| pandas", pd.__version__)

try:
    import torch
    print("torch", torch.__version__, "| CUDA available:", torch.cuda.is_available())
except ImportError:
    print("PyTorch not installed here")

import time
x = np.random.default_rng(0).random((2000, 2000))
t = time.perf_counter(); x @ x; print(f"2000x2000 matmul on CPU: {time.perf_counter() - t:.2f}s")
```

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

## Why this exists

Whether written by a researcher, a colleague or an AI assistant, almost every ML training script has the same skeleton. Once you can see the skeleton, a 500-line file reduces to "which data, which model, which loss, which optimiser, how evaluated". You can then spot bugs by checking each part against a short list.

## The nine parts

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

## An annotated example (PyTorch)

You have not learnt neural networks yet. Read this for structure; every concept returns in later tracks. It runs as-is on Colab (CPU or GPU).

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

## Try it

Run the annotated script above in Colab. Then break it on purpose, one change at a time, and observe:

```python
# Experiments to try (edit the script):
# 1. comment out optimizer.zero_grad()          -> loss behaves erratically
# 2. set lr=10.0                                -> loss explodes or accuracy stalls
# 3. replace the model with nn.Linear(2, 2)     -> accuracy stuck near 0.5 (no non-linearity)
# 4. set epochs=1                               -> underfit
print("Run each variant and compare the val accuracy")
```

### Interview angle

"Walk me through a training loop" and "what happens if you forget `zero_grad`?" are standard ML engineering questions. Being able to list the red flags above signals real hands-on experience.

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
