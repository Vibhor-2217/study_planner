# Map of the OOP and LLD track
<!-- mins: 5 | tags: oop, lld, overview -->

> [!TLDR]
> LLD (low-level design) asks how you structure the **code inside one service**: classes, ownership, interfaces and how the design survives new requirements. OOP is the vocabulary, SOLID the rules, design patterns the reusable shapes, and case studies the practice. Machine-coding rounds grade structure as much as correctness.

> [!DEF] Low-level design (LLD)
> The part of software design that decides how the code inside one component is organised: which classes and interfaces exist, what each one is responsible for, and how they depend on and talk to each other.
> *Example:* deciding that a parking lot has `ParkingLot`, `Floor`, `Spot` and `Ticket` classes and that pricing sits behind a `PricingStrategy` interface.

> [!DEF] High-level design (HLD)
> The part of software design that decides how a whole system is split into services, databases, caches and queues, and how those pieces communicate, without going into the classes inside any one of them.

> [!DEF] Object-oriented programming (OOP)
> A style of programming that organises code around objects: bundles of data plus the functions allowed to act on that data. Its core ideas are encapsulation, abstraction, inheritance and polymorphism.

> [!DEF] Machine-coding round
> An interview round, usually 60 to 120 minutes, in which you design and write working, runnable code for a small system such as a parking lot, and are graded on code structure and extensibility as well as correctness.

## Why this track exists

Product companies test design in two ways. High-level design (HLD) asks how services, databases and caches fit together. Low-level design (LLD) asks how you would structure the *code* inside one service: which classes exist, what they own, how they talk, and how the design survives new requirements.

LLD rounds are often called "machine coding" rounds. You get 60 to 120 minutes to design and write working, extensible code for something like a parking lot or a ticket booking system. The interviewer is judging structure as much as correctness.

Object-oriented programming (OOP) is the vocabulary of LLD. If you cannot explain encapsulation, polymorphism or why composition beats inheritance, you cannot defend a design.

## The mental model

> [!ANALOGY]
> Think of a design as a small company. Classes are employees with clear job descriptions. Interfaces are job contracts: "anyone who can do X may fill this role". Design patterns are proven org charts for recurring situations. SOLID is the HR handbook that keeps the company from becoming a mess as it grows.

## How the track is ordered

```diagram
{"type":"mindmap","title":"The OOP and LLD track","center":"OOP + LLD","width":540,"branches":[
 {"label":"1. OOP foundations","items":["Classes, objects","Encapsulation, abstraction","Inheritance, polymorphism","Interfaces, composition"]},
 {"label":"2. Principles","items":["S, O, L, I, D","DRY, KISS, YAGNI","Coupling, cohesion"],"hl":true},
 {"label":"3. Patterns","items":["Creational","Structural","Behavioral I and II"]},
 {"label":"4. Communicating","items":["UML class diagrams","LLD interview framework"]},
 {"label":"5. Case studies","items":["Parking Lot, LRU Cache","Rate Limiter, Elevator","BookMyShow, Splitwise","Snake and Ladder, Tic-Tac-Toe"]},
 {"label":"6. Revision","items":["Rapid-fire"]}],
 "caption":"Principles sit in the middle on purpose: patterns are principles applied, and case studies are patterns applied."}
```

## How to use it

Read the foundations in order; each lesson builds vocabulary used later. Patterns make sense only after SOLID, because most patterns are SOLID applied to a specific problem.

For case studies, try sketching the entities yourself before reading. Two minutes of your own attempt makes the solution far more memorable than passive reading.

All code is C++17. Case study code is deliberately compact: enough to show the shape of the design, not a production system.

## What interviewers actually grade

- **Requirement clarification**: did you ask before designing?
- **Entity modelling**: are the nouns sensible and responsibilities clear?
- **Extensibility**: can a new vehicle type, payment mode or pricing rule be added without editing old code?
- **Correctness under concurrency**: for booking-style problems, can two users get the same seat?
- **Code quality**: naming, small methods, no god classes, runnable demo.

> [!INTERVIEW]
> The strongest signal in an LLD round is **extensibility you can demonstrate**: "to add an electric-vehicle spot, I add one class and register it; no existing class changes." Practise saying that sentence for every case study.

> [!DEEP] What separates a senior LLD answer
> - **Explicit ownership**: who creates, owns and destroys each object (in C++: `unique_ptr` members vs raw observer pointers), and which objects are shared across threads.
> - **Concurrency named up front**: which operations race (two users booking one seat, two cars taking one spot) and the chosen mechanism (lock per entity, optimistic version check, DB unique constraint).
> - **Trade-offs stated**: "Strategy here costs one extra interface but lets pricing change without touching `ParkingLot`"; "I am not adding a Factory yet (YAGNI) because there is one implementation."
> - **Testability**: dependencies injected through interfaces so a fake clock, fake payment gateway or fixed random seed can drive deterministic tests.

> [!REMEMBER]
> - HLD = services and storage; LLD = classes, interfaces and relationships inside one service.
> - Learn in order: OOP → SOLID → patterns → case studies.
> - Graded on clarification, modelling, extensibility, concurrency and code quality.

### Check yourself
- What is the difference between HLD and LLD? :: HLD designs the system of services, storage and communication; LLD designs the classes, interfaces and relationships inside one component.
- What is a machine-coding round? :: A 60-120 minute round where you design and write working, extensible code for a small system, graded on structure as well as correctness.
- Why study SOLID before design patterns? :: Most patterns are SOLID principles applied to a recurring problem, so the principles explain why the patterns look the way they do.

### Flashcards
- LLD stands for :: Low-level design: class-level structure of code inside a component.
- Five things graded in an LLD round :: Requirement clarification, entity modelling, extensibility, concurrency correctness, code quality.
- Analogy for interfaces :: A job contract: anyone who can perform the listed duties can fill the role.

# Classes, objects, constructors and destructors
<!-- mins: 8 | tags: oop, cpp, basics -->

> [!TLDR]
> A class bundles data with the operations allowed on it; an object is one instance with its own data. Member functions exist once in code and receive the object as a hidden `this` pointer. Constructors establish a valid state (members initialised in **declaration** order), destructors release resources in **reverse** order: the foundation of RAII.

> [!DEF] Class
> A user-defined type that bundles data members (the state) with member functions (the operations allowed on that state) and controls which of them outside code may access.
> *Example:* `class Account { long long balance_; public: void deposit(long long); };`

> [!DEF] Object
> One concrete instance of a class, occupying its own memory with its own values for the class's data members, while sharing the class's member-function code with every other instance.

> [!DEF] Constructor
> A special member function, named after the class and with no return type, that runs automatically when an object is created and is responsible for putting it into a valid starting state.

> [!DEF] Destructor
> A special member function, written `~ClassName()`, that runs automatically when an object's lifetime ends and releases whatever the object holds, such as heap memory, file handles or locks.

## The problem

Without classes, data and the functions that operate on it drift apart. A `balance` variable can be changed from anywhere, and nothing guarantees it is valid. Classes bundle data with the operations allowed on it, so the rules live next to the data.

## Intuition

> [!ANALOGY]
> A class is a blueprint; an object is a house built from it. The blueprint says "three rooms, one door". Each house has its own furniture (member variable values) but the same layout (member functions).

## Precise mechanism

A `class` declares data members and member functions. In C++, `class` and `struct` are identical except the default access: `class` members are `private` by default, `struct` members are `public`.

> [!KEY]
> Member functions are not stored per object. There is one copy of the code; each call secretly receives a pointer to the object, called `this`. So `acc.deposit(50)` is conceptually `Account::deposit(&acc, 50)`.

```diagram
{"type":"flow","title":"Two Account objects, one copy of the code","gap":[172,92],"nodes":[
 {"id":"a","label":"Account a","sub":"owner_ \"asha\" | balance_ 150","kind":"tensor","col":0,"row":0},
 {"id":"b","label":"Account b","sub":"owner_ \"ravi\" | balance_ 20","kind":"tensor","col":0,"row":1},
 {"id":"d","label":"Account::deposit","sub":"(Account* this, long long amt)","col":1,"row":0.5,"hl":true},
 {"id":"t","label":".text segment","sub":"code, shared by all objects","kind":"store","col":2,"row":0.5}],
 "edges":[{"from":"a","to":"d","label":"this = &a"},{"from":"b","to":"d","label":"this = &b"},{"from":"d","to":"t","label":"lives in","style":"dashed"}],
 "caption":"Objects hold only data (plus a vptr if the class has virtual functions). Calling a.deposit(50) passes &a as the hidden first argument."}
```

`sizeof` an object is roughly the sum of its data members plus padding for alignment, plus a hidden vtable pointer if the class has virtual functions.

## Constructors

A constructor runs when an object is created and must leave it in a valid state. Key kinds:

- **Default constructor**: no arguments.
- **Parameterized constructor**: takes arguments.
- **Copy constructor**: `T(const T&)`, builds from another object.
- **Move constructor**: `T(T&&)`, steals resources from a temporary.

Use the **member initializer list**. Members are initialized *before* the constructor body runs, in the order they are declared in the class, not the order written in the list.

```cpp
#include <iostream>
#include <string>

class Account {
    std::string owner_;
    long long balance_;   // declared second, initialized second
public:
    Account(std::string owner, long long initial)
        : owner_(std::move(owner)), balance_(initial) {
        if (balance_ < 0) balance_ = 0;
    }
    ~Account() { std::cout << "closing " << owner_ << "\n"; }

    void deposit(long long amt) { if (amt > 0) balance_ += amt; }
    long long balance() const { return balance_; }
};

int main() {
    Account a("asha", 100);
    a.deposit(50);
    std::cout << a.balance() << "\n";   // 150
}   // destructor prints "closing asha"
```

`const` members and reference members *must* be set in the initializer list, because they cannot be assigned later.

## Destructors

A destructor `~T()` runs when an object's lifetime ends: when a stack object goes out of scope, or when `delete` is called on a heap object. It releases resources: memory, file handles, locks.

> [!DEF] Resource Acquisition Is Initialization (RAII)
> A C++ idiom in which a resource (memory, file, lock, socket) is acquired in an object's constructor and released in its destructor, so the resource's lifetime is tied to the object's scope and cleanup happens automatically, even when an exception is thrown.
> *Example:* `std::lock_guard<std::mutex> g(m);` locks `m` and unlocks it when `g` goes out of scope.

Destruction order is the reverse of construction. Members are destroyed in reverse declaration order; local objects are destroyed in reverse order of creation. This guarantee is the basis of RAII.

## Worked example: order of events

```cpp
struct A { A(){ puts("A+"); } ~A(){ puts("A-"); } };
struct B { B(){ puts("B+"); } ~B(){ puts("B-"); } };
struct C { A a; B b; C(){ puts("C+"); } ~C(){ puts("C-"); } };
// Creating and destroying a C prints: A+ B+ C+ C- B- A-
```

```diagram
{"type":"array","title":"Lifetime of one C object","rows":[{"label":"output","cells":["A+"],"indices":false}],
 "steps":[
  {"rows":[{"label":"output","cells":["A+"],"hl":[0],"indices":false}],"note":"Member a is constructed first (declared first)."},
  {"rows":[{"label":"output","cells":["A+","B+"],"hl":[1],"indices":false}],"note":"Then member b, in declaration order."},
  {"rows":[{"label":"output","cells":["A+","B+","C+"],"hl":[2],"indices":false}],"note":"Only now does C's constructor body run: all members are ready to use."},
  {"rows":[{"label":"output","cells":["A+","B+","C+","C-"],"hl":[3],"indices":false}],"note":"Scope ends: C's destructor body runs first, while members are still alive."},
  {"rows":[{"label":"output","cells":["A+","B+","C+","C-","B-","A-"],"ok":[4,5],"indices":false}],"note":"Then members are destroyed in reverse declaration order: b, then a. A mirror image."}]}
```

Members are built first (in declaration order), then the body runs. Destruction runs the body first, then members in reverse.

## Pitfalls

> [!PITFALL]
> **Initializer-list order trap**: if `balance_` were declared before `owner_` and you initialized `balance_` from `owner_.size()`, you would read an unconstructed string. Compilers warn with `-Wreorder`.

- **Implicit conversions**: a single-argument constructor allows `Account x = "bob";`-style conversions. Mark such constructors `explicit` unless conversion is intended.
- **Forgetting that writing any constructor removes the implicit default constructor.** Add `T() = default;` if needed.
- **Throwing from a destructor** terminates the program if it happens during stack unwinding. Destructors are implicitly `noexcept`.

> [!DEEP] Object layout, padding and initialisation forms
> - **Padding**: each member is aligned to its own alignment, and `sizeof` is rounded up to the largest alignment. `struct { char c; double d; int i; }` is 24 bytes (1 + 7 pad + 8 + 4 + 4 pad); reordering to `{ double d; int i; char c; }` gives 16. Order members from largest to smallest alignment when objects are numerous.
> - **Empty class**: `sizeof` is 1 so two objects have distinct addresses; as a base class it can take 0 bytes (empty base optimisation).
> - **Default vs value initialisation**: `Account* p = new Account;` and `int x;` leave built-in members indeterminate if there is no constructor setting them; `T{}` value-initialises (zeroes) them. Give members default initialisers (`long long balance_ = 0;`) so every constructor starts from a valid state.
> - **Delegating constructors** (C++11): `Account() : Account("guest", 0) {}` reuses validation logic instead of duplicating it.
> - **Most vexing parse**: `Account a();` declares a *function* returning `Account`. Use `Account a;` or `Account a{};`.
> - **Constructors cannot be virtual** in C++, but the "virtual constructor" idiom is a `virtual std::unique_ptr<Base> clone() const` method (the Prototype pattern).

> [!REMEMBER]
> - One copy of member-function code; the object arrives as `this`.
> - Members initialise in declaration order; destruction is the exact reverse.
> - Use initialiser lists, mark single-argument constructors `explicit`, never throw from destructors.

### Interview angle

Common questions: "What is `this`?", "In what order are members initialized?", "Can a constructor be virtual?" (No: the vtable pointer is set up by the constructor, so there is nothing to dispatch on yet.) "Can a destructor be virtual?" (Yes, and it must be for polymorphic base classes.)

### Check yourself
- What is the only difference between `class` and `struct` in C++? :: Default access: `class` members and bases are private by default, `struct` ones are public.
- In what order are data members initialized? :: In the order they are declared in the class, regardless of the order in the initializer list.
- Why can't a constructor be virtual? :: Virtual dispatch needs the vptr, which the constructor itself sets up; also you always know the exact type you are constructing.
- What must be initialized in the member initializer list? :: `const` members, reference members, and members or bases without a default constructor.

### Flashcards
- `this` pointer :: A hidden pointer to the current object passed to every non-static member function.
- Destruction order :: Reverse of construction: destructor body first, then members in reverse declaration order, then bases.
- Purpose of `explicit` on a constructor :: Prevents implicit conversions through single-argument constructors.
- Effect of declaring any constructor :: The compiler no longer generates the implicit default constructor.
- Are member functions stored per object? :: No. One copy of code exists; the object is passed via `this`.
- Why are destructors noexcept by default? :: A throw during stack unwinding would call std::terminate.

# Encapsulation and abstraction
<!-- mins: 7 | tags: oop, encapsulation, abstraction -->

> [!TLDR]
> **Encapsulation** = keep data private and expose behaviour, so the class alone guards its **invariants** and can change its representation freely. **Abstraction** = present a simple model of *what* something does and hide *how*, usually via an interface. Getters and setters for every field are neither.

> [!DEF] Encapsulation
> The practice of bundling an object's data with the functions that operate on it and blocking direct outside access to that data, so the class alone can keep its state valid and can change how the data is stored without breaking callers.
> *Example:* `balance_` is `private`; outside code can only call `withdraw()`, which refuses to go below zero.

> [!DEF] Abstraction
> A design technique of presenting only what something does through a small, simple interface while hiding how it does it, so callers depend on the idea rather than on the details.
> *Example:* checkout code calls `gateway.charge(user, amount)` without knowing about HTTP calls, retries or tokens.

> [!DEF] Class invariant
> A condition on an object's data that must be true for every valid object whenever no member function is in the middle of running; the class's public functions are written to preserve it.
> *Example:* "balance is never negative" or "size_ equals the number of stored elements".

> [!DEF] Access specifier
> A C++ keyword (`public`, `protected` or `private`) that sets which code may name a class member: anyone, the class plus its derived classes, or only the class itself (and its friends).

## The problem

If every part of a program can reach into an object and change its fields, then every part of the program is responsible for keeping that object valid. Bugs spread, and changing a field's representation breaks code everywhere.

## Intuition

> [!ANALOGY]
> **Encapsulation** is a vending machine's locked case: you cannot grab a can directly, you must go through the coin slot and buttons, which enforce the rules. **Abstraction** is the vending machine's front panel: you see "press B4 for cola" and nothing about motors and sensors.

Encapsulation is about *protecting* state. Abstraction is about *hiding complexity* behind a simple model. They work together but are different ideas.

```diagram
{"type":"compare","title":"Two different ideas that work together","cols":[
 {"title":"Encapsulation","points":["A mechanism: private, protected, public","Protects state and invariants","Lets internals change without touching callers","Example: paise_ is private; withdraw() checks rules"],"verdict":"Guard the data"},
 {"title":"Abstraction","points":["A design goal: model what, hide how","Hides complexity behind a small interface","Lets implementations be swapped","Example: PaymentGateway::charge() hides HTTP, retries, tokens"],"verdict":"Hide the complexity","hl":true}]}
```

## Precise mechanism

Encapsulation in C++ uses access specifiers:

| Specifier | Accessible from |
|---|---|
| `private` | the class itself and its friends |
| `protected` | the class, its friends, and derived classes |
| `public` | anywhere |

> [!KEY]
> The goal is an **invariant**: a condition that is always true for a valid object, such as "balance is never negative" or "size equals number of stored elements". Private data plus public methods that check rules let the class guarantee its invariant.

```diagram
{"type":"flow","title":"Every path to the data goes through a guard","gap":[185,92],"nodes":[
 {"id":"c","label":"Checkout code","kind":"actor","col":0,"row":0},
 {"id":"r","label":"Refund job","kind":"actor","col":0,"row":1},
 {"id":"api","label":"public interface","sub":"withdraw() deposit() balance()","col":1,"row":0.5,"hl":true},
 {"id":"d","label":"private paise_","sub":"invariant: paise_ >= 0","kind":"store","col":2,"row":0.5}],
 "edges":[{"from":"c","to":"api","label":"calls"},{"from":"r","to":"api","label":"calls"},{"from":"api","to":"d","label":"checks, then changes"},{"from":"r","to":"d","label":"no direct access","style":"dashed","bend":-60}],
 "caption":"Because only the interface touches paise_, the invariant is enforced in one place and the representation can change freely."}
```

Abstraction is achieved by designing the public interface around *what* the object does, not *how*. Abstract classes and interfaces (pure virtual functions) take this further by hiding even which concrete class is in use.

## Worked example: bad vs good

```cpp
// Bad: fields exposed, invariant cannot be enforced
struct BankAccountBad {
    double balance;   // anyone can set balance = -500
};

// Good: invariant enforced in one place
class BankAccount {
    long long paise_ = 0;          // representation hidden; money in paise
public:
    bool withdraw(long long amt) {
        if (amt <= 0 || amt > paise_) return false;
        paise_ -= amt;
        return true;
    }
    void deposit(long long amt) { if (amt > 0) paise_ += amt; }
    long long balance() const { return paise_; }
};
```

Notice the good version switched from `double` to integer paise. Because the field is private, that representation change touched no caller. This is the practical payoff of encapsulation: freedom to change internals.

## Getters and setters are not automatically encapsulation

> [!PITFALL]
> A class with a private field plus `getX()` and `setX()` for every field is a struct in disguise. Real encapsulation exposes *behaviour* ("withdraw") rather than raw state ("setBalance"). This idea is called "Tell, don't ask": tell the object to do the work instead of pulling its data out and deciding for it.

## Abstraction example

```cpp
class PaymentGateway {
public:
    virtual bool charge(const std::string& user, long long amount) = 0;
    virtual ~PaymentGateway() = default;
};
```

The checkout code calls `charge` and knows nothing about HTTP calls, retries or tokens inside a concrete `RazorpayGateway`. The details are abstracted away.

## Pitfalls

- Returning a non-const reference or pointer to private data (`std::vector<int>& items()`) breaks encapsulation; callers can modify state without checks. Return a const reference or a copy.
- Making everything `protected` "for future subclasses" leaks internals to every subclass and couples them to your representation.
- Confusing the two terms in interviews. Encapsulation: bundle data and methods, restrict access. Abstraction: expose essential features, hide implementation.

> [!DEEP] Stronger encapsulation: pimpl, Law of Demeter and struct-vs-class
> - **`private` is compile-time only**: it hides names, not bytes. Private members still appear in the header, so changing them forces every includer to recompile and changes `sizeof` (an ABI break for shared libraries).
> - **Pimpl idiom** ("pointer to implementation"): the header holds only `class Widget { struct Impl; std::unique_ptr<Impl> p_; ... };` and the `.cpp` defines `Impl`. Internals can change without recompiling clients and without breaking ABI; the cost is one heap allocation and an indirection per call. Declare the destructor in the header and define it in the `.cpp` (where `Impl` is complete), or `unique_ptr` fails to compile.
> - **Law of Demeter** ("talk only to your friends"): `order.customer().wallet().debit(x)` couples the caller to three classes' internals; `order.chargeCustomer(x)` keeps the chain inside. Violations are a smell of missing behaviour on the first object.
> - **C++ Core Guidelines C.2**: use `class` when there is an invariant to protect, `struct` when members can vary independently (a plain aggregate like `Point{x, y}`). Getters/setters on a struct without invariants add ceremony, not safety.

> [!REMEMBER]
> - Encapsulation protects invariants; abstraction hides complexity.
> - Expose behaviour (`withdraw`), not representation (`setBalance`): tell, don't ask.
> - Never hand out non-const references to private state.

### Interview angle

"Difference between encapsulation and abstraction?" is a classic. A crisp answer: encapsulation is a mechanism (access control) that protects invariants; abstraction is a design goal (simple model of a complex thing) achieved with interfaces. Follow-up: "Does a class with getters and setters for all fields have good encapsulation?" Answer: no, it exposes representation.

### Check yourself
- Define encapsulation in one sentence. :: Bundling data with the methods that operate on it and restricting direct access so the class can enforce its invariants.
- Define abstraction in one sentence. :: Exposing only the essential behaviour of something through a simple interface while hiding how it is implemented.
- What is a class invariant? :: A condition that holds for every valid object between public method calls, like "balance is never negative".
- Why is returning a non-const reference to a private member risky? :: Callers can mutate internal state directly, bypassing checks and breaking invariants.

### Flashcards
- `protected` access :: Visible to the class, its friends and derived classes.
- Tell, don't ask :: Ask objects to perform behaviour instead of extracting their data and deciding outside.
- Practical payoff of encapsulation :: You can change internal representation without changing any caller.
- Encapsulation vs abstraction in five words each :: Encapsulation: hide data, guard invariants. Abstraction: hide complexity, show essentials.
- Getter/setter for every field :: A struct in disguise; it exposes representation, not behaviour.

# Inheritance: types, the diamond problem and virtual inheritance
<!-- mins: 9 | tags: oop, inheritance, cpp -->

> [!TLDR]
> Public inheritance models **is-a**: a derived object contains a base sub-object and can be used wherever the base is expected. Multiple inheritance from two classes with a common base creates the **diamond**: two copies of the base. `virtual` inheritance shares one copy, constructed by the most-derived class. Prefer shallow hierarchies; inherit for substitutability, not for code reuse.

> [!DEF] Inheritance
> A language mechanism by which a new class (the derived class) is built on an existing one (the base class), automatically containing the base's data and functions and able to add to or replace its behaviour. Public inheritance additionally lets a derived object be used wherever a base object is expected.
> *Example:* `class Car : public Vehicle` gives every `Car` a plate number and lets a `Car` be passed to a function taking `Vehicle&`.

> [!DEF] Multiple inheritance
> A form of inheritance in which one class derives directly from two or more base classes at once, receiving the members of all of them. C++ allows it for classes; Java and C# allow it only for interfaces.

> [!DEF] Diamond problem
> The ambiguity that arises in multiple inheritance when two base classes share a common ancestor: the most-derived object ends up with two separate copies of that ancestor, so a name inherited from it is ambiguous and the copies can disagree.
> *Example:* `Copier : Printer, Scanner`, where both inherit `Device`, holds two `Device::id` values.

> [!DEF] Virtual inheritance
> A C++ form of inheritance, written `class B : virtual A`, which tells the compiler that every path to `A` in a later multiple-inheritance hierarchy should share one single `A` sub-object; the most-derived class constructs that shared base.

## The problem

Many types share structure and behaviour. A `Car` and a `Bike` both have a registration number and a size. Inheritance lets a derived class reuse and extend a base class, and, more importantly, lets code treat a `Car` *as* a `Vehicle`.

## Intuition

> [!KEY]
> Inheritance models **is-a**. A car is a vehicle. If the sentence "every X is a Y, and can be used anywhere a Y is expected" is false, inheritance is the wrong tool.

```diagram
{"type":"flow","title":"A small is-a hierarchy","gap":[180,100],"nodes":[
 {"id":"v","label":"Vehicle","sub":"plate()  size()  ~Vehicle() virtual","col":1,"row":0,"hl":true},
 {"id":"c","label":"Car","sub":"Car(plate)","col":0,"row":1},
 {"id":"b","label":"Bike","sub":"Bike(plate)","col":1,"row":1},
 {"id":"t","label":"Truck","sub":"Truck(plate, axles)","col":2,"row":1}],
 "edges":[{"from":"c","to":"v","label":"inherits"},{"from":"b","to":"v","label":"inherits"},{"from":"t","to":"v","label":"inherits"}],
 "caption":"Arrows point from derived to base, as in UML. Code written against Vehicle& works for every box below it."}
```

## Precise mechanism

```cpp
class Vehicle {
protected:
    std::string plate_;
public:
    explicit Vehicle(std::string p) : plate_(std::move(p)) {}
    virtual ~Vehicle() = default;
    const std::string& plate() const { return plate_; }
};

class Car : public Vehicle {
public:
    explicit Car(std::string p) : Vehicle(std::move(p)) {}
};
```

A `Car` object physically contains a `Vehicle` sub-object. Construction runs the base constructor first, then derived members, then the derived body. Destruction is the reverse.

## Access modes of inheritance

| Inheritance | base public becomes | base protected becomes |
|---|---|---|
| `public` | public | protected |
| `protected` | protected | protected |
| `private` | private | private |

> [!KEY]
> Private members of the base are never accessible in the derived class, whatever the mode. Only `public` inheritance means is-a; `private` inheritance means "implemented in terms of" and is usually better replaced by composition.

## Types of inheritance

- **Single**: `B : A`.
- **Multilevel**: `C : B`, `B : A`.
- **Hierarchical**: `B : A` and `C : A`.
- **Multiple**: `C : A, B`. Supported in C++, not for classes in Java.
- **Hybrid**: a combination, which can create a diamond.

## The diamond problem

```diagram
{"type":"flow","title":"struct Copier : Printer, Scanner","gap":[180,92],"nodes":[
 {"id":"d1","label":"Device","sub":"id (copy 1)","col":0,"row":0,"hl":true},
 {"id":"d2","label":"Device","sub":"id (copy 2)","col":2,"row":0,"hl":true},
 {"id":"p","label":"Printer","col":0,"row":1},
 {"id":"s","label":"Scanner","col":2,"row":1},
 {"id":"c","label":"Copier","sub":"c.id is ambiguous","col":1,"row":2}],
 "edges":[{"from":"p","to":"d1","label":"inherits"},{"from":"s","to":"d2","label":"inherits"},{"from":"c","to":"p","label":"inherits"},{"from":"c","to":"s","label":"inherits"}],
 "steps":[
  {"note":"Ordinary inheritance: each path brings its own Device sub-object, so a Copier holds two ids that can disagree."},
  {"nodes":[
   {"id":"d1","label":"Device","sub":"one shared id","col":1,"row":0,"hl":true},
   {"id":"p","label":"Printer","sub":": virtual Device","col":0,"row":1},
   {"id":"s","label":"Scanner","sub":": virtual Device","col":2,"row":1},
   {"id":"c","label":"Copier","sub":"constructs Device itself","col":1,"row":2}],
   "edges":[{"from":"p","to":"d1","label":"virtual"},{"from":"s","to":"d1","label":"virtual"},{"from":"c","to":"p","label":"inherits"},{"from":"c","to":"s","label":"inherits"},{"from":"c","to":"d1","label":"initialises","style":"dashed","hl":true}],
   "note":"Virtual inheritance: both paths share a single Device, and the most-derived class (Copier) is responsible for constructing it."}]}
```

Without special handling, `Copier` contains *two* `Device` sub-objects, one through each path. Accessing `copier.id` is ambiguous, and the two copies can disagree.

```cpp
struct Device  { int id = 0; };
struct Printer : Device {};
struct Scanner : Device {};
struct Copier  : Printer, Scanner {};

void demo() {
    Copier c;
    // c.id = 5;            // error: ambiguous
    c.Printer::id = 5;      // legal, but there are two ids
}
```

## Virtual inheritance

Declaring the base `virtual` makes all paths share a single `Device` sub-object:

```cpp
struct Device  { int id; Device(int i) : id(i) {} };
struct Printer : virtual Device { Printer() : Device(1) {} };
struct Scanner : virtual Device { Scanner() : Device(2) {} };
struct Copier  : Printer, Scanner {
    Copier() : Device(42), Printer(), Scanner() {}
};
// Copier c; c.id == 42
```

> [!KEY]
> Key rule: the **most-derived class constructs the virtual base**. The `Device(1)` and `Device(2)` calls inside `Printer` and `Scanner` are ignored when building a `Copier`. If `Copier` does not call `Device(...)` and `Device` has no default constructor, compilation fails.

Cost: virtual bases are located through an extra offset (usually stored in or near the vtable), so access is slightly slower and object layout is more complex.

## Worked example: method ambiguity

If both `Printer` and `Scanner` define `void start()`, calling `copier.start()` is ambiguous even with virtual inheritance. Fix it by overriding `start()` in `Copier` or with `using Printer::start;`.

## Pitfalls

> [!PITFALL]
> **Missing virtual destructor**: `Vehicle* v = new Car(...); delete v;` is undefined behaviour unless `~Vehicle` is virtual.

> [!DEF] Object slicing
> The loss of a derived object's extra data and overridden behaviour that happens when it is copied by value into a variable of its base-class type; only the base part is copied.

- **Object slicing**: `Vehicle v = car;` copies only the `Vehicle` part; the derived part and its overrides are lost. Pass polymorphic objects by reference or pointer.
- **Inheritance for code reuse only**: if `Stack : public std::vector<int>`, users can call `insert` in the middle and break stack semantics. Use composition.
- **Deep hierarchies** (more than 2-3 levels) become fragile; a change in a base ripples everywhere.

> [!DEEP] Slicing, pointer adjustment and what multiple inheritance costs
> - **Slicing in detail**: `Vehicle v = car;` calls `Vehicle`'s copy constructor with a `const Vehicle&` bound to the base sub-object. The new object's vptr is `Vehicle`'s, so virtual calls on `v` run base versions. Worse is *partial assignment*: `Vehicle& r = car2; r = car1;` assigns only the base part, leaving `car2` half-updated. Defences: make polymorphic bases non-copyable (`= delete` copy operations) or give them a protected copy constructor, and offer `clone()` instead.
> - **`this` adjustment**: with `struct Copier : Printer, Scanner`, a `Copier*` converted to `Scanner*` points to the Scanner sub-object, a few bytes *into* the Copier. So `static_cast` can change the address, `(void*)` comparisons across bases can fail, and virtual calls through `Scanner*` go via **thunks** that subtract the offset before entering `Copier`'s override.
> - **Virtual bases** are found through a *virtual base offset* stored in the vtable, because their position differs between the most-derived types. Each access costs an extra load; construction order is: virtual bases first (depth-first, left-to-right), then direct bases, then members, then the body.
> - **Private inheritance's one legitimate niche**: inheriting from an empty policy class (allocator, comparator) to get the empty base optimisation. C++20 `[[no_unique_address]]` on a member now gives the same saving with composition.
> - **Java/C# comparison**: single class inheritance plus multiple interfaces (with default methods since Java 8, which reintroduce a mild diamond resolved by "class wins, then most specific interface, else must override").

> [!REMEMBER]
> - Public inheritance = is-a and substitutable; otherwise compose.
> - Diamond → two base copies; `virtual` inheritance shares one, built by the most-derived class.
> - Polymorphic bases need a virtual destructor; pass them by pointer/reference to avoid slicing.

### Interview angle

Expect: "What is the diamond problem and how does C++ solve it?", "Why does Java not allow multiple inheritance of classes?" (to avoid this ambiguity; Java allows multiple interfaces, which carry no state). Follow-up trap: "Who constructs the virtual base?" Answer: the most-derived class.

### Check yourself
- What does public inheritance model? :: An is-a relationship: a derived object can be used anywhere the base is expected.
- What is the diamond problem? :: With multiple inheritance from two classes sharing a base, the most-derived object gets two copies of the base, causing ambiguity and duplicated state.
- How does virtual inheritance fix it? :: The base is declared `virtual` in intermediate classes so all paths share one base sub-object.
- Who calls the virtual base constructor? :: The most-derived class; intermediate classes' calls to it are ignored.
- What is object slicing? :: Copying a derived object into a base object by value, which drops the derived part and its overrides.

### Flashcards
- Can derived classes access base private members? :: Never, regardless of inheritance mode; only protected and public.
- Private inheritance means :: Implemented-in-terms-of, not is-a; usually prefer composition.
- Deleting derived via base pointer without virtual destructor :: Undefined behaviour.
- Cost of virtual inheritance :: Extra indirection via an offset to find the shared base, more complex layout.
- Java and the diamond problem :: Java disallows multiple class inheritance; it allows multiple interfaces, which hold no instance state.
- Resolve ambiguous inherited method :: Override it in the derived class or add `using Base::method;`.

# Polymorphism: overloading, overriding and how vtables work
<!-- mins: 10 | tags: oop, polymorphism, vtable, cpp -->

> [!TLDR]
> Polymorphism lets one call do the right thing for many types. **Overloading** is chosen at compile time from argument types; **overriding** a `virtual` function is chosen at runtime from the object's real type. Under the hood each polymorphic class has a **vtable** (array of function pointers) and each object a hidden **vptr** to it; a virtual call is load vptr → load slot → indirect call.

> [!DEF] Polymorphism
> The ability of one piece of calling code to work with objects of many different types, with each type supplying its own behaviour for the same operation. In C++ it comes in a compile-time form (overloading, templates) and a runtime form (virtual functions).
> *Example:* `shape->area()` computes a circle's area for a `Circle` and a rectangle's for a `Rect`.

> [!DEF] Virtual function
> A member function marked `virtual` in a base class, so that a call made through a base pointer or reference runs the version belonging to the object's actual (runtime) type rather than the pointer's declared type.

> [!DEF] Function overloading
> Declaring several functions with the same name in the same scope but different parameter lists; the compiler picks which one to call from the argument types at compile time.
> *Example:* `area(int side)`, `area(int w, int h)` and `area(double radius)`.

> [!DEF] Method overriding
> A derived class supplying its own implementation of a base-class virtual function with the same name and parameters, so that runtime calls on derived objects use the new version.

## The problem

A payment service must handle cards, UPI and wallets. Without polymorphism you write `if (type == CARD) ... else if (type == UPI) ...` everywhere. Every new type means editing every such branch. Polymorphism lets one call, `method->pay()`, do the right thing for each type.

## Intuition

> [!ANALOGY]
> "Polymorphism" means "many forms". You press the same "play" button on a phone, a TV and a car stereo, and each device plays in its own way. The caller knows the button, not the device internals.

## Two kinds

| | Compile-time (static) | Runtime (dynamic) |
|---|---|---|
| Mechanisms | function overloading, operator overloading, templates | virtual functions and overriding |
| Decided by | compiler, from static types | the object's actual type at runtime |
| Cost | zero at runtime | one indirect call; blocks inlining |

## Overloading vs overriding

**Overloading**: same name, different parameter lists, in the same scope. The compiler picks one by argument types. Return type alone cannot distinguish overloads.

```cpp
int area(int side);              // square
int area(int w, int h);          // rectangle
double area(double radius);      // circle
```

**Overriding**: a derived class provides its own version of a base class `virtual` function with the same signature. The choice is made at runtime.

```cpp
class Shape {
public:
    virtual double area() const = 0;
    virtual ~Shape() = default;
};
class Circle : public Shape {
    double r_;
public:
    explicit Circle(double r) : r_(r) {}
    double area() const override { return 3.14159265 * r_ * r_; }
};
class Rect : public Shape {
    double w_, h_;
public:
    Rect(double w, double h) : w_(w), h_(h) {}
    double area() const override { return w_ * h_; }
};

double total(const std::vector<std::unique_ptr<Shape>>& v) {
    double s = 0;
    for (auto& p : v) s += p->area();   // dispatched at runtime
    return s;
}
```

> [!PITFALL]
> Always write `override`. If you misspell the name or the `const`, the compiler errors instead of silently creating a new, unrelated function.

## How vtables and vptr work

The standard does not mandate vtables, but every mainstream compiler uses them.

> [!DEF] Virtual table (vtable)
> A compiler-generated, read-only array of function pointers, one per class that has virtual functions, with one slot per virtual function pointing at that class's version of it.

> [!DEF] Virtual pointer (vptr)
> A hidden pointer stored inside every object of a class with virtual functions, set by the constructor to point at that class's vtable; virtual calls follow it to find the right function.

1. For each class with virtual functions, the compiler builds one **vtable**: a static array of function pointers, one slot per virtual function.
2. Each object of such a class gets a hidden pointer, the **vptr**, usually at offset 0, pointing to its class's vtable.
3. A virtual call `p->area()` compiles to: load `p->vptr`, load the slot for `area`, call through that pointer.

```diagram
{"type":"flow","title":"for (auto& p : v) s += p->area();","gap":[180,88],"nodes":[
 {"id":"p","label":"unique_ptr<Shape> p","sub":"points to some Shape","kind":"tensor","col":0,"row":0.5},
 {"id":"co","label":"Circle object","sub":"vptr | r_","col":1,"row":0},
 {"id":"ro","label":"Rect object","sub":"vptr | w_ | h_","col":1,"row":1},
 {"id":"cv","label":"Circle vtable","sub":"[0] Circle::area  [1] ~Circle","kind":"store","col":2,"row":0},
 {"id":"rv","label":"Rect vtable","sub":"[0] Rect::area  [1] ~Rect","kind":"store","col":2,"row":1}],
 "edges":[{"from":"p","to":"co","label":"1st element"},{"from":"p","to":"ro","label":"2nd element","style":"dashed"},{"from":"co","to":"cv","label":"vptr"},{"from":"ro","to":"rv","label":"vptr"}],
 "steps":[
  {"note":"Each object carries a hidden vptr (8 bytes, usually at offset 0). Each class has one shared vtable in read-only memory."},
  {"edges":[{"from":"p","to":"co","label":"1. load object","hl":true},{"from":"p","to":"ro","label":"2nd element","style":"dashed"},{"from":"co","to":"cv","label":"vptr"},{"from":"ro","to":"rv","label":"vptr"}],"note":"Step 1: follow p to the object and read its vptr."},
  {"edges":[{"from":"p","to":"co","label":"1. load object"},{"from":"p","to":"ro","label":"2nd element","style":"dashed"},{"from":"co","to":"cv","label":"2. vptr → vtable","hl":true},{"from":"ro","to":"rv","label":"vptr"}],
   "nodes":[
    {"id":"p","label":"unique_ptr<Shape> p","sub":"points to some Shape","kind":"tensor","col":0,"row":0.5},
    {"id":"co","label":"Circle object","sub":"vptr | r_","col":1,"row":0},
    {"id":"ro","label":"Rect object","sub":"vptr | w_ | h_","col":1,"row":1},
    {"id":"cv","label":"Circle vtable","sub":"[0] Circle::area  [1] ~Circle","kind":"store","col":2,"row":0,"hl":true},
    {"id":"rv","label":"Rect vtable","sub":"[0] Rect::area  [1] ~Rect","kind":"store","col":2,"row":1}],
   "note":"Step 2: load slot 0 (area) from that vtable. The slot index was fixed at compile time from Shape's declaration."},
  {"edges":[{"from":"p","to":"co","label":"2nd element","style":"dashed"},{"from":"p","to":"ro","label":"now this one","hl":true},{"from":"co","to":"cv","label":"vptr"},{"from":"ro","to":"rv","label":"same slot 0","hl":true}],"note":"Step 3: call through the pointer. Next iteration, the same three instructions reach Rect::area, because Rect's vptr leads to Rect's vtable."}]}
```

Costs: one pointer per object (8 bytes on 64-bit), one vtable per class, and an indirect call that the compiler usually cannot inline.

## Worked example: virtual call inside a constructor

```cpp
struct Base {
    Base() { hello(); }
    virtual void hello() { puts("Base"); }
    virtual ~Base() = default;
};
struct Derived : Base {
    void hello() override { puts("Derived"); }
};
// Derived d;   prints "Base"
```

While `Base`'s constructor runs, the vptr points to `Base`'s vtable, because the `Derived` part does not exist yet. The same applies during destructors. Never rely on virtual dispatch from constructors or destructors.

```diagram
{"type":"stack","title":"Derived d; the vptr is rewritten as construction proceeds","layers":[
 {"label":"vptr → Base vtable","sub":"during Base()","tag":"step 1","hl":true},
 {"label":"Base members","sub":"constructed"},
 {"label":"Derived members","sub":"not yet constructed","tag":""}],
 "steps":[
  {"note":"Inside Base(): the vptr points to Base's vtable, so hello() prints \"Base\". Derived's members are still raw memory."},
  {"layers":[
   {"label":"vptr → Derived vtable","sub":"during Derived()","tag":"step 2","hl":true},
   {"label":"Base members","sub":"constructed"},
   {"label":"Derived members","sub":"constructed"}],"note":"After Base() returns, Derived's constructor sets the vptr to Derived's vtable. Only now does hello() reach the override."},
  {"layers":[
   {"label":"vptr → Base vtable","sub":"during ~Base()","tag":"step 3","hl":true},
   {"label":"Base members","sub":"alive"},
   {"label":"Derived members","sub":"already destroyed"}],"note":"Destruction mirrors it: once ~Derived() finishes, the vptr is reset to Base's vtable before ~Base() runs."}]}
```

## Static vs dynamic binding

> [!DEF] Dynamic dispatch
> Choosing which function body to run at runtime, based on the actual type of the object, instead of at compile time from the declared type (static binding). In C++ it happens only for virtual calls made through a pointer or reference.

Dispatch happens only when calling through a **pointer or reference**. Calling on an object by value (`Circle c; c.area();`) is resolved statically. A qualified call `p->Shape::area()` also bypasses dispatch.

## Pitfalls

- **Name hiding**: if `Derived` declares `void f(int)`, it hides *all* `Base::f` overloads, such as `f(double)`. Bring them back with `using Base::f;`.
- **Default arguments are static**: a virtual function's default argument comes from the static type of the pointer, not the dynamic type. Avoid default arguments on virtual functions.
- **Slicing** destroys polymorphism: store `unique_ptr<Shape>`, not `Shape` by value.
- **Forgetting `virtual ~Base()`** leaks or corrupts when deleting through a base pointer.
- Use `final` on a class or function to stop further overriding; it also lets the compiler devirtualize calls.

> [!DEEP] What experts know about virtual dispatch
> - **Real cost**: the indirect call itself is cheap when the branch predictor guesses the target (a loop over same-typed objects); the bigger cost is the **lost inlining** and the extra cache line for the vtable. In a hot loop over mixed types, sorting objects by type or storing them in per-type vectors can be several times faster.
> - **Devirtualisation**: compilers turn virtual calls into direct ones when the dynamic type is known: object created locally, `final` class or method, or whole-program analysis with LTO. GCC also speculates ("if vptr == Circle's vtable, inline Circle::area").
> - **Vtable contents** (Itanium ABI, used by GCC/Clang): before slot 0 sit the *offset-to-top* and a pointer to the class's `type_info` (that is how `typeid` and `dynamic_cast` work); a virtual destructor occupies two slots (complete-object and deleting destructors). `dynamic_cast` walks the type hierarchy and can cost tens to hundreds of nanoseconds; frequent use hints at a missing virtual function.
> - **Covariant return types**: an override may return a pointer/reference to a more-derived type: `Circle* clone() const override` overriding `Shape* clone() const`.
> - **Alternatives to vtables**: CRTP (compile-time dispatch, no common runtime base), `std::variant<Circle, Rect>` + `std::visit` (closed set of types, values stored inline, no heap), and type erasure (`std::function`-style) for value-semantic polymorphism.

> [!REMEMBER]
> - Overloading: compile time, by parameters. Overriding: runtime, by the object's dynamic type.
> - Virtual call = load vptr, load slot, indirect call; one vptr per object, one vtable per class.
> - No virtual dispatch to derived overrides inside constructors or destructors; always write `override`.

### Interview angle

"Explain how virtual functions work internally" is near-certain in C++ interviews. Describe the per-class vtable, per-object vptr, the three-step call, and the constructor caveat. Follow-ups: "What is the size of an empty class?" (1 byte, so distinct objects have distinct addresses). "Size of a class with one virtual function and no data?" (8 on 64-bit: just the vptr).

### Check yourself
- Difference between overloading and overriding? :: Overloading: same name, different parameters, chosen at compile time. Overriding: derived class redefines a base virtual function with the same signature, chosen at runtime.
- What is stored in a vtable and in a vptr? :: The vtable is a per-class array of virtual function pointers; the vptr is a per-object hidden pointer to its class's vtable.
- What does a virtual call compile to? :: Load the object's vptr, load the function pointer from the right slot, call it indirectly.
- Why does calling a virtual function in a base constructor not reach the derived override? :: During base construction the vptr points to the base vtable because the derived part does not exist yet.

### Flashcards
- Can overloads differ only by return type? :: No; the parameter list must differ.
- Purpose of `override` :: Compiler error if the function does not actually override a base virtual function.
- Size of empty class :: 1 byte.
- Size of class with only a virtual function (64-bit) :: 8 bytes, the vptr.
- Name hiding fix :: `using Base::f;` in the derived class to un-hide base overloads.
- Virtual function default arguments :: Taken from the static type; avoid them.
- When does dynamic dispatch happen? :: Only for virtual calls through a pointer or reference, not on objects by value or qualified calls.
- `final` :: Prevents further overriding or inheritance; enables devirtualization.

# Abstract classes and interfaces
<!-- mins: 7 | tags: oop, interfaces, cpp -->

> [!TLDR]
> A class with at least one **pure virtual** function (`= 0`) is **abstract**: it cannot be instantiated, only derived from. C++ has no `interface` keyword; an interface is an abstract class with only pure virtual functions, a virtual destructor and no data. Use interfaces for capabilities and contracts, abstract classes when a family shares real state and code.

> [!DEF] Pure virtual function
> A virtual function declared with `= 0`, meaning the base class provides no usable default and every concrete derived class must override it.
> *Example:* `virtual double area() const = 0;`

> [!DEF] Abstract class
> A class that cannot be instantiated on its own because it has at least one pure virtual function; it exists to be derived from, and may still hold data and implemented methods that subclasses share.

> [!DEF] Interface
> A type that lists only the operations an implementer must provide, with no data and no implementation. C++ has no keyword for it; by convention it is an abstract class containing only pure virtual functions and a virtual destructor.
> *Example:* `Notifier` with just `send(to, msg) = 0`, implemented by `EmailNotifier` and `SmsNotifier`.

## The problem

Sometimes a base class has no sensible default behaviour. What is the `area()` of a generic `Shape`? You want to force every subclass to provide it, and forbid creating a plain `Shape`.

## Intuition

> [!ANALOGY]
> An abstract class is a partially written form: some fields are filled in, some say "subclass must complete". An interface is a blank contract listing only the clauses; it says nothing about how they are fulfilled.

## Precise mechanism

A **pure virtual function** is declared with `= 0`. A class with at least one pure virtual function is **abstract**: you cannot instantiate it, but you can have pointers and references to it.

A derived class that does not override every pure virtual function is also abstract.

C++ has no `interface` keyword. By convention, an **interface** is an abstract class with only pure virtual functions, a virtual destructor, and no data members.

```cpp
// Interface: pure contract
class Notifier {
public:
    virtual void send(const std::string& to, const std::string& msg) = 0;
    virtual ~Notifier() = default;
};

// Abstract class: shared state and partial behaviour
class Employee {
protected:
    std::string name_;
public:
    explicit Employee(std::string n) : name_(std::move(n)) {}
    virtual double monthlyPay() const = 0;     // must override
    std::string payslip() const {               // shared logic
        return name_ + ": " + std::to_string(monthlyPay());
    }
    virtual ~Employee() = default;
};

class Salaried : public Employee {
    double annual_;
public:
    Salaried(std::string n, double a) : Employee(std::move(n)), annual_(a) {}
    double monthlyPay() const override { return annual_ / 12; }
};
```

Abstract classes still have constructors; they run when a derived object is built.

## Pure virtual with a body

Surprisingly, a pure virtual function can have a definition. Derived classes must still override it but may call `Base::f()`. The classic use is a pure virtual destructor, which *must* have a body because derived destructors always call it:

```cpp
struct Base { virtual ~Base() = 0; };
Base::~Base() {}   // required, otherwise link error
```

## Abstract class vs interface

| | Abstract class | Interface (convention) |
|---|---|---|
| Data members | allowed | none |
| Implemented methods | allowed | none (pure only) |
| Constructors | yes | trivial |
| Purpose | share code and state in a family | define a capability or contract |
| Multiple per class | risky (diamond) | safe and common |

A class can implement many interfaces: `class Phone : public Camera, public Dialer, public MusicPlayer`. Since interfaces hold no state, multiple inheritance of them avoids most diamond issues.

## Worked example: programming to an interface

```cpp
class OrderService {
    Notifier& notifier_;
public:
    explicit OrderService(Notifier& n) : notifier_(n) {}
    void place(const std::string& user) {
        // ... save order ...
        notifier_.send(user, "Order placed");
    }
};
```

`OrderService` works with `EmailNotifier`, `SmsNotifier`, or a `FakeNotifier` in tests, with no change. This is the seed of the Dependency Inversion Principle.

```diagram
{"type":"flow","title":"Programming to the Notifier interface","gap":[180,100],"nodes":[
 {"id":"os","label":"OrderService","sub":"place(user)","col":0,"row":0},
 {"id":"n","label":"«interface» Notifier","sub":"send(to, msg) = 0","col":1,"row":0,"hl":true},
 {"id":"e","label":"EmailNotifier","sub":"send() via SMTP","col":0,"row":1},
 {"id":"s","label":"SmsNotifier","sub":"send() via SMS API","col":1,"row":1},
 {"id":"f","label":"FakeNotifier","sub":"records calls (tests)","col":2,"row":1}],
 "edges":[{"from":"os","to":"n","label":"uses"},{"from":"e","to":"n","label":"implements","style":"dashed"},{"from":"s","to":"n","label":"implements","style":"dashed"},{"from":"f","to":"n","label":"implements","style":"dashed"}],
 "caption":"Dashed arrows = interface implementation. OrderService depends only on the contract, so any implementation, including a test fake, can be plugged in."}
```

## Pitfalls

> [!PITFALL]
> Forgetting the virtual destructor in an interface; deleting through it is undefined behaviour.

- Calling a pure virtual function from the base constructor: undefined behaviour, typically a "pure virtual function called" crash.
- Adding a new pure virtual function to a widely used interface breaks every implementer. Keep interfaces small (Interface Segregation).
- Adding data to an "interface" quietly turns it into an abstract class and invites diamond problems.

> [!DEEP] NVI, the "pure virtual call" crash, and compile-time interfaces
> - **Non-Virtual Interface (NVI) idiom** (Herb Sutter): make the public functions non-virtual and have them call private/protected virtual hooks: `void send(...) { validate(); doSend(...); log(); }`. The base keeps control of pre/post-conditions while subclasses customise only the step. This is the Template Method pattern applied to interfaces.
> - **How the crash happens**: the compiler fills pure virtual slots of the abstract class's vtable with a runtime stub (`__cxa_pure_virtual` in GCC/Clang, `_purecall` in MSVC) that aborts. During `Base`'s constructor the vptr points at that vtable, so an indirect call to a pure function reaches the stub.
> - **Protected non-virtual destructor**: if objects are never deleted through the interface (say, they are owned by concrete type), declare `protected: ~Notifier() = default;` instead. Deleting via `Notifier*` then fails to compile, and you avoid the virtual destructor. (C++ Core Guidelines C.35: a base destructor should be either public and virtual, or protected and non-virtual.)
> - **Concepts as interfaces**: C++20 `template <class T> concept Notifier = requires(T n, std::string s) { n.send(s, s); };` states a compile-time contract with no vtable and no inheritance, at the cost of not mixing types at runtime.
> - **Stable ABIs**: pure-virtual interfaces are how COM and many plugin systems expose C++ across DLL boundaries, because vtable layout is stable while class data layout is not.

> [!REMEMBER]
> - One `= 0` makes a class abstract; derived classes stay abstract until every pure function is overridden.
> - Interface = only pure virtuals + virtual destructor + no data.
> - Depend on interfaces so implementations (and test fakes) can be swapped.

### Interview angle

"Abstract class vs interface, when to use which?" Answer: interface for a capability many unrelated classes may share (`Comparable`, `Notifier`); abstract class when a family shares real code and state (`Employee`). Follow-up: "Can an abstract class have a constructor?" Yes, for initializing its own members.

### Check yourself
- What makes a C++ class abstract? :: Having at least one pure virtual function (`= 0`), declared or inherited and not overridden.
- How is an interface expressed in C++? :: An abstract class with only pure virtual functions, a virtual destructor and no data members.
- Why must a pure virtual destructor have a body? :: Every derived destructor implicitly calls the base destructor, so it must exist or linking fails.
- When choose an abstract class over an interface? :: When related classes share real state or implementation, not just a contract.

### Flashcards
- Pure virtual syntax :: `virtual void f() = 0;`
- Can you instantiate an abstract class? :: No, but pointers and references to it are fine.
- Can an abstract class have a constructor? :: Yes; it runs when derived objects are created.
- Pure virtual called from base constructor :: Undefined behaviour; usually crashes with "pure virtual function called".
- Why multiple interfaces are safe :: They carry no state, so there is no duplicated data to disagree.
- Program to an interface benefit :: Callers work with any implementation, including test fakes, without change.

# Composition vs inheritance: association, aggregation, composition
<!-- mins: 9 | tags: oop, composition, relationships -->

> [!TLDR]
> Inheritance says "I **am** one of these"; composition says "I **have** one and delegate to it". Relationships range from dependency (temporary use) through association and aggregation (independent lifetimes) to composition (parts die with the whole). Composition usually wins: swappable at runtime, no class explosion, no fragile base class.

> [!DEF] Composition
> The strongest has-a relationship between classes: the whole owns its parts, creates or receives them, and destroys them when it is destroyed, so a part never outlives its whole.
> *Example:* a `House` holding `std::vector<Room>`; the rooms go when the house goes.

> [!DEF] Aggregation
> A has-a relationship in which the whole refers to its parts but does not own them, so the parts have their own independent lifetime and can exist without, or be shared beyond, the whole.
> *Example:* a `Team` holding pointers to `Player` objects that still exist after the team is disbanded.

> [!DEF] Association
> A long-lived "knows about" link between two classes in which neither owns the other; each just keeps a reference to the other so it can call it.
> *Example:* a `Teacher` keeps a list of the `Student`s they mentor, and students keep their teacher.

> [!DEF] Delegation
> A technique in which an object handles a request by forwarding it to another object it holds, instead of inheriting the behaviour from a base class.
> *Example:* `Car::start()` simply calls `engine_->start()`.

## The problem

New engineers reach for inheritance to reuse code. Then requirements change: a `FlyingCar` needs both `Car` and `Plane` behaviour, a `RubberDuck` inherits `fly()` it cannot do, and the hierarchy turns into a tangle. "Favor composition over inheritance" is one of the most quoted design rules for this reason.

## Intuition

> [!ANALOGY]
> Inheritance says "I *am* one of these". Composition says "I *have* one of these and delegate to it". A car does not inherit from Engine; it has an engine. Swapping a petrol engine for an electric one should not require a new car class.

## Relationship vocabulary

> [!DEF] Dependency (class relationship)
> The weakest relationship between two classes: one uses the other only briefly, for example as a function parameter or local variable, and keeps no lasting reference to it.

From weakest to strongest coupling:

| Relationship | Meaning | Lifetime | Example | UML |
|---|---|---|---|---|
| Dependency | uses temporarily | none | `print(const Report&)` | dashed arrow |
| Association | knows about, long-lived link | independent | Teacher and Student | solid line |
| Aggregation | has-a, parts can exist alone | independent | Team has Players | hollow diamond |
| Composition | owns-a, parts die with whole | owned | House has Rooms | filled diamond |
| Inheritance | is-a | n/a | Car is a Vehicle | hollow triangle |

In C++, ownership shows up in types:

```cpp
class Room {};
class Player {};
class Engine { public: virtual void start() = 0; virtual ~Engine() = default; };

class House {                       // composition: owns rooms
    std::vector<Room> rooms_;       // destroyed with the house
};

class Team {                        // aggregation: players outlive the team
    std::vector<Player*> players_;  // non-owning pointers
};

class Car {                         // composition with swappable part
    std::unique_ptr<Engine> engine_;
public:
    explicit Car(std::unique_ptr<Engine> e) : engine_(std::move(e)) {}
    void start() { engine_->start(); }   // delegation
};
```

## Why composition usually wins

```diagram
{"type":"flow","title":"Composition with a swappable part","gap":[180,100],"nodes":[
 {"id":"car","label":"Car","sub":"start() → engine_->start()","col":0,"row":0,"hl":true},
 {"id":"e","label":"«interface» Engine","sub":"start() = 0","col":1,"row":0},
 {"id":"p","label":"PetrolEngine","sub":"start()","col":0,"row":1},
 {"id":"el","label":"ElectricEngine","sub":"start()","col":1,"row":1},
 {"id":"h","label":"HybridEngine","sub":"start()","col":2,"row":1},
 {"id":"d","label":"Driver","sub":"drive(Car&)","col":2,"row":0}],
 "edges":[{"from":"car","to":"e","label":"has-a (unique_ptr)"},{"from":"p","to":"e","label":"implements","style":"dashed"},{"from":"el","to":"e","label":"implements","style":"dashed"},{"from":"h","to":"e","label":"implements","style":"dashed"},{"from":"d","to":"car","label":"uses","style":"dashed","bend":-30}],
 "caption":"Car owns one Engine through an interface. New engine = new class; Car never changes, and the engine can be swapped at runtime."}
```

> [!DEF] Fragile base class problem
> The risk that an innocent-looking change to a base class's internal code breaks its subclasses, because subclasses depend on base-class details (such as which method calls which) rather than only on its public contract.

1. **Runtime flexibility**: you can swap the part (`setEngine`) at runtime. A base class is fixed at compile time.
2. **No combinatorial explosion**: with inheritance, 3 engine types times 3 body types needs 9 classes. With composition, 3 + 3 classes combined freely.
3. **Encapsulation preserved**: a derived class depends on its base's protected internals (the "fragile base class" problem). A composed object only sees the public interface.
4. **Easy testing**: inject a fake part.

## Worked example: the duck problem

```cpp
// Inheritance version: RubberDuck inherits fly() that makes no sense
class Duck { public: virtual void fly() { /* flap */ } virtual ~Duck() = default; };
class RubberDuck : public Duck { void fly() override { /* do nothing?? */ } };

// Composition version
class FlyBehavior { public: virtual void fly() = 0; virtual ~FlyBehavior() = default; };
class FlyWithWings : public FlyBehavior { void fly() override { /* flap */ } };
class NoFly       : public FlyBehavior { void fly() override {} };

class Duck2 {
    std::unique_ptr<FlyBehavior> fly_;
public:
    explicit Duck2(std::unique_ptr<FlyBehavior> f) : fly_(std::move(f)) {}
    void performFly() { fly_->fly(); }
};
```

This is exactly the Strategy pattern. Behaviours become pluggable objects instead of hard-wired overrides.

```diagram
{"type":"compare","title":"The duck problem, two designs","cols":[
 {"title":"Inheritance","points":["Duck::fly() inherited by every subclass","RubberDuck overrides fly() to do nothing","DecoyDuck, RobotDuck... each patches behaviour","Flying x quacking x swimming = class explosion"],"verdict":"Behaviour fixed at compile time"},
 {"title":"Composition (Strategy)","points":["Duck2 has a FlyBehavior","FlyWithWings, NoFly are tiny classes","Combine any fly with any quack behaviour","Swap behaviour at runtime (injured duck → NoFly)"],"verdict":"Behaviour is a pluggable part","hl":true}]}
```

## When inheritance is right

> [!KEY]
> Use inheritance when there is a genuine is-a relation, the subclass honours every promise of the base (Liskov), and you need polymorphism through a common interface. Implementing an interface is the healthiest form of inheritance: it shares a contract, not internals.

## Pitfalls

- Calling everything "composition". In interviews, be precise: aggregation means the part has an independent lifetime.
- Raw owning pointers for composition. Use values or `unique_ptr` for ownership, raw pointers or references only for non-owning links.
- Over-correcting: wrapping everything in delegation layers when a simple subclass is clearer.

> [!DEEP] The fragile base class, forwarding cost and mixins
> - **Fragile base class, concretely** (Bloch, *Effective Java*, 3rd ed., item 18): `InstrumentedSet extends HashSet` overrides `add` and `addAll` to count insertions, but `HashSet::addAll` internally calls `add`, so every element is counted twice. The subclass depended on an undocumented *self-use* detail of the base. A wrapper (composition) that forwards to a contained set has no such coupling.
> - **Forwarding boilerplate** is composition's main cost; languages answer with delegation syntax (Kotlin `by`), and C++ with private inheritance plus `using Base::method;` when you deliberately want to re-export a subset.
> - **Mixins via CRTP** give reusable behaviour without runtime polymorphism: `class Order : public Comparable<Order>` where `Comparable` implements `<=`, `>`, `>=` from the derived `<`. C++20's defaulted `operator<=>` replaced the most common use.
> - **Lifetime in C++ types**: composition = value member or `unique_ptr`; aggregation = raw pointer/reference or `weak_ptr` to something owned elsewhere; shared ownership (`shared_ptr`) is rare in good LLD and should be justified.
> - **Composite reuse principle** (Gang of Four, 1994): "Favor object composition over class inheritance" is stated in the introduction of *Design Patterns*; most structural and behavioural patterns are concrete applications of it.

> [!REMEMBER]
> - Lifetime test: parts die with the whole → composition; survive → aggregation.
> - Composition = runtime swappable, no class explosion, no fragile base class.
> - Inherit for substitutability (is-a + Liskov), especially from interfaces.

### Interview angle

"Aggregation vs composition?" Give the lifetime test: if the whole is destroyed, do the parts die? Rooms die with a house (composition); players survive their team (aggregation). Then map to C++: owned by value or `unique_ptr` vs non-owning pointer. Expect "Why favour composition over inheritance?" and answer with flexibility, class explosion and fragile base classes.

### Check yourself
- Aggregation vs composition? :: Both are has-a; in composition the whole owns the parts and they die with it, in aggregation the parts have independent lifetimes.
- Give three reasons to favour composition over inheritance. :: Runtime swappability, avoiding combinatorial class explosion, avoiding fragile coupling to base internals (also easier testing).
- How does ownership appear in C++ types? :: Owned parts are values or `unique_ptr`; non-owning associations are raw pointers or references.
- When is inheritance the right choice? :: For a true is-a relation that satisfies Liskov substitution, especially implementing an interface for polymorphism.

### Flashcards
- UML filled diamond :: Composition (strong ownership).
- UML hollow diamond :: Aggregation (weak has-a).
- Fragile base class problem :: Changes to a base class's internals silently break subclasses that depend on them.
- Delegation :: An object forwards work to a contained object instead of inheriting behaviour.
- Composition + interface for swappable behaviour is which pattern? :: Strategy.
- Dependency relationship :: Temporary use, like a function parameter; weakest link; dashed arrow in UML.

# SOLID: Single Responsibility Principle
<!-- mins: 7 | tags: solid, srp, design -->

> [!TLDR]
> **Single Responsibility**: a class should have only **one reason to change**, meaning it answers to one actor (finance, design, ops...). Split classes along lines of change, not along line counts: an `Invoice` should not also compute tax, render PDFs, write SQL and send email.

> [!DEF] SOLID
> An acronym for five object-oriented design principles collected by Robert C. Martin: Single responsibility, Open/closed, Liskov substitution, Interface segregation and Dependency inversion. Together they aim to keep code easy to change, test and extend.

> [!DEF] Single Responsibility Principle (SRP)
> The SOLID principle that a class or module should have only one reason to change, meaning it should serve a single actor: one group of people whose requests can change it.
> *Example:* tax rules live in `TaxCalculator` (finance asks for changes) and PDF layout in `InvoicePdfRenderer` (design asks for changes), not both in `Invoice`.

## The problem

A class that does many things changes for many reasons. When the tax rule changes, you edit `Invoice`. When the PDF layout changes, you edit `Invoice`. When the database moves, you edit `Invoice`. Every edit risks breaking the unrelated parts, and three teams fight over one file.

## Intuition

> [!ANALOGY]
> A chef cooks, a cashier bills, a cleaner cleans. If one person did all three, a change in billing software would interrupt the cooking. Separate roles isolate change.

## Precise statement

> [!KEY]
> **A class should have only one reason to change.** Robert Martin later refined it: a module should be responsible to one *actor* (one group of stakeholders). "Reason to change" is the test, not "does one thing"; a class may have several methods that all serve the same responsibility.

## Bad example

```cpp
class Invoice {
    std::vector<std::pair<std::string, double>> items_;
public:
    void add(const std::string& name, double price) { items_.push_back({name, price}); }
    double total() const {                         // business rule
        double t = 0;
        for (auto& [n, p] : items_) t += p;
        return t * 1.18;                           // GST hard-coded
    }
    std::string toPdf() const { /* layout code */ return ""; }    // presentation
    void saveToDb() const { /* SQL code */ }                      // persistence
    void emailTo(const std::string& addr) const { /* SMTP */ }    // delivery
};
```

Four actors (finance, design, DBA, ops) can each force a change to this class.

## Good example

```cpp
class Invoice {                        // data + core rules only
    std::vector<std::pair<std::string, double>> items_;
public:
    void add(const std::string& n, double p) { items_.push_back({n, p}); }
    const auto& items() const { return items_; }
};

class TaxCalculator {                  // finance changes land here
public:
    double total(const Invoice& inv) const {
        double t = 0;
        for (auto& [n, p] : inv.items()) t += p;
        return t * 1.18;
    }
};

class InvoicePdfRenderer { public: std::string render(const Invoice&) const { return ""; } };
class InvoiceRepository  { public: void save(const Invoice&) { /* SQL */ } };
class InvoiceMailer      { public: void send(const Invoice&, const std::string&) {} };
```

Now a change to PDF layout touches only `InvoicePdfRenderer`. Each class is small, testable in isolation, and owned by one actor.

> [!DEF] God class
> A class that has accumulated too many unrelated responsibilities, knowing and doing so much that most changes to the program touch it; the classic sign that SRP has been ignored.

```diagram
{"type":"compare","title":"Invoice: before and after SRP","cols":[
 {"title":"Before: one god class","points":["Invoice::total() — finance edits it","Invoice::toPdf() — design edits it","Invoice::saveToDb() — DBA edits it","Invoice::emailTo() — ops edits it","Testing total() drags in SQL and SMTP"],"verdict":"4 reasons to change"},
 {"title":"After: one class per actor","points":["Invoice — items only","TaxCalculator — finance","InvoicePdfRenderer — design","InvoiceRepository — DBA","InvoiceMailer — ops"],"verdict":"1 reason to change each","hl":true}]}
```

```diagram
{"type":"flow","title":"Who can force each class to change","gap":[180,80],"nodes":[
 {"id":"fin","label":"Finance","kind":"actor","col":0,"row":0},
 {"id":"des","label":"Design","kind":"actor","col":0,"row":1},
 {"id":"dba","label":"DBA","kind":"actor","col":0,"row":2},
 {"id":"ops","label":"Ops","kind":"actor","col":0,"row":3},
 {"id":"tax","label":"TaxCalculator","sub":"total(inv)","col":1,"row":0},
 {"id":"pdf","label":"InvoicePdfRenderer","sub":"render(inv)","col":1,"row":1},
 {"id":"repo","label":"InvoiceRepository","sub":"save(inv)","col":1,"row":2},
 {"id":"mail","label":"InvoiceMailer","sub":"send(inv, addr)","col":1,"row":3},
 {"id":"inv","label":"Invoice","sub":"add()  items()","col":2,"row":1.5,"hl":true}],
 "edges":[{"from":"fin","to":"tax"},{"from":"des","to":"pdf"},{"from":"dba","to":"repo"},{"from":"ops","to":"mail"},
 {"from":"tax","to":"inv","label":"uses"},{"from":"pdf","to":"inv","label":"uses"},{"from":"repo","to":"inv","label":"uses"},{"from":"mail","to":"inv","label":"uses"}],
 "caption":"Each actor's changes land in exactly one class; Invoice itself only changes when the notion of an invoice changes."}
```

## How to spot violations

- The class name needs "And" or "Manager" to describe it: `UserAndEmailManager`.
- Imports span unrelated areas: SQL, HTTP, file IO and business maths in one file.
- Methods form clusters that use disjoint subsets of fields (low cohesion).
- Unit tests need to mock a database just to test a calculation.

## Pitfalls

> [!PITFALL]
> **Over-splitting**: one class per method creates a scattered design where understanding a feature requires opening ten files. SRP is about reasons to change, not line counts.

- Confusing SRP with "a function should do one thing". That is a related but separate guideline for functions.

> [!DEEP] SRP as cohesion, measured
> - SRP is the class-level form of **high cohesion**. A practical metric is **LCOM** (lack of cohesion of methods): build a graph where methods are linked if they touch a common field; more than one connected component suggests the class holds several responsibilities. In the god `Invoice`, `toPdf`, `saveToDb` and `emailTo` share only `items_`; the layout, SQL and SMTP code otherwise touch nothing in common.
> - **Actors, not tasks**: Martin's example (*Clean Architecture*, 2017) is an `Employee` with `calculatePay()` (CFO), `reportHours()` (COO) and `save()` (CTO). If pay and hours share a helper `regularHours()`, a change requested by the CFO silently changes the COO's report. Splitting by actor prevents that cross-talk.
> - **Facade to keep callers simple**: after splitting, an `InvoiceService` facade can offer `finalize(inv)` that calls the calculator, renderer, repository and mailer, so callers do not need to know about five classes.
> - **The same principle at larger scale** is the Common Closure Principle for packages and the motivation for service boundaries in microservices: group things that change together.

> [!REMEMBER]
> - One reason to change = one actor whose requests can change the class.
> - Smells: "And/Manager" names, mixed SQL + HTTP + business maths, disjoint method clusters.
> - Split along change, then add a facade if callers need one entry point.

### Interview angle

In machine-coding rounds, SRP shows up as separating entities (`Ticket`, `Spot`) from services (`ParkingService`) from strategies (`PricingStrategy`) from storage (`Repository`). Interviewers notice a single god class immediately. When asked "what does SRP mean?", give the "one reason to change / one actor" wording and an example like the invoice.

### Check yourself
- State SRP precisely. :: A class should have only one reason to change, meaning it serves one actor or group of stakeholders.
- Name two signals of an SRP violation. :: A name needing "And"/"Manager", mixed concerns like SQL plus business logic plus formatting, or method clusters using disjoint fields.
- What is the risk of over-applying SRP? :: Fragmentation into many tiny classes, making features hard to follow.

### Flashcards
- SRP one-liner :: One class, one reason to change.
- Martin's refined SRP :: A module should be responsible to one actor.
- Invoice SRP split :: Invoice data, TaxCalculator, PdfRenderer, Repository, Mailer.
- God class :: A class that knows and does too much; the classic SRP violation.

# SOLID: Open/Closed Principle
<!-- mins: 7 | tags: solid, ocp, design -->

> [!TLDR]
> **Open/Closed**: add new behaviour by adding new code, not by editing working code. Put an interface at the point of variation (pricing, payment type, vehicle type), let new variants implement it, and keep the one remaining "which variant?" decision in a single factory or config map.

> [!DEF] Open/Closed Principle (OCP)
> The SOLID principle that classes and modules should be open for extension but closed for modification: new behaviour is added by writing new code, such as a new class implementing an existing interface, rather than by editing code that already works.
> *Example:* adding `StudentDiscount` as a new `DiscountPolicy` class without touching `Checkout`.

> [!DEF] Point of variation
> A place in a design where requirements are expected to differ or grow over time (pricing rule, payment method, vehicle type), and which is therefore hidden behind an interface so variants can be added independently.

## The problem

A discount function with a growing `if/else` chain on customer type must be edited for every new customer type. Each edit risks breaking existing, tested branches, and the function must be re-tested every time.

## Intuition

> [!ANALOGY]
> A power strip is closed for modification (you do not rewire it) but open for extension (plug in a new device). New behaviour arrives as a new plug, not as surgery on the strip.

## Precise statement

> [!KEY]
> **Software entities should be open for extension but closed for modification.** You add new behaviour by adding new code (new classes), not by changing existing, working code. The standard tool is an abstraction (interface) at the point of variation, plus polymorphism.

## Bad example

```cpp
enum class Customer { Regular, Premium, Employee };

double discount(Customer c, double amount) {
    if (c == Customer::Regular)  return 0;
    if (c == Customer::Premium)  return amount * 0.10;
    if (c == Customer::Employee) return amount * 0.30;
    return 0;   // adding Student means editing this function and the enum
}
```

## Good example

```cpp
class DiscountPolicy {
public:
    virtual double discount(double amount) const = 0;
    virtual ~DiscountPolicy() = default;
};
class NoDiscount       : public DiscountPolicy { public: double discount(double)   const override { return 0; } };
class PremiumDiscount  : public DiscountPolicy { public: double discount(double a) const override { return a * 0.10; } };
class EmployeeDiscount : public DiscountPolicy { public: double discount(double a) const override { return a * 0.30; } };

class Checkout {
    const DiscountPolicy& policy_;
public:
    explicit Checkout(const DiscountPolicy& p) : policy_(p) {}
    double pay(double amount) const { return amount - policy_.discount(amount); }
};

// Adding students: write one new class, touch nothing else.
class StudentDiscount : public DiscountPolicy { public: double discount(double a) const override { return a * 0.15; } };
```

`Checkout` is closed: it never changes. The system is open: new policies plug in.

```diagram
{"type":"flow","title":"Adding StudentDiscount touches nothing else","gap":[180,100],"nodes":[
 {"id":"co","label":"Checkout","sub":"pay(amount)","col":0,"row":0},
 {"id":"dp","label":"«interface» DiscountPolicy","sub":"discount(amount) = 0","col":1,"row":0},
 {"id":"nd","label":"NoDiscount","col":0,"row":1},
 {"id":"pd","label":"PremiumDiscount","sub":"10%","col":1,"row":1},
 {"id":"ed","label":"EmployeeDiscount","sub":"30%","col":2,"row":1},
 {"id":"sd","label":"StudentDiscount","sub":"15% (new)","col":2,"row":0,"hl":true}],
 "edges":[{"from":"co","to":"dp","label":"uses"},{"from":"nd","to":"dp","label":"implements","style":"dashed"},{"from":"pd","to":"dp","label":"implements","style":"dashed"},{"from":"ed","to":"dp","label":"implements","style":"dashed"},{"from":"sd","to":"dp","label":"implements","style":"dashed","hl":true}],
 "caption":"Checkout and the existing policies are closed; the system is extended by one new class."}
```

```diagram
{"type":"compare","title":"if/else on type vs polymorphism","cols":[
 {"title":"Before","points":["enum Customer + if/else chain","New type → edit enum and every switch","Re-test all existing branches","Chains get copied to other functions"],"verdict":"Modification"},
 {"title":"After","points":["DiscountPolicy interface","New type → one new class","Existing classes untouched and still tested","Selection lives in one factory"],"verdict":"Extension","hl":true}]}
```

## Where the switch goes

Something still has to choose which policy to create, often a factory or a config map. That single place may change, which is acceptable; the goal is to keep the variation in one spot instead of scattered across the codebase.

## Pitfalls

> [!PITFALL]
> **Predicting every axis of change** leads to abstractions nobody needs (see YAGNI). Introduce the interface when the second or third variant appears, or when the requirement explicitly says "more types will be added".

- OCP does not forbid bug fixes. It is about adding features without destabilizing existing code.

> [!DEEP] Origins, protected variation, and the expression problem
> - **Two historical meanings**: Bertrand Meyer (1988) meant "closed" as *published, don't edit; extend by inheriting the implementation*. Robert Martin's 1990s reformulation is the one interviews mean: depend on abstractions so new implementations plug in. Craig Larman's **Protected Variations** ("identify points of predicted variation and create a stable interface around them") is the most precise phrasing.
> - **Registration instead of a switch**: a factory backed by `std::unordered_map<std::string, std::function<std::unique_ptr<DiscountPolicy>()>>` lets each new policy register itself (`registry["student"] = []{ return std::make_unique<StudentDiscount>(); };`), so even the factory need not be edited.
> - **The expression problem**: OOP makes adding new *types* easy (one new class) but adding new *operations* hard (edit every class). A `std::variant` + `std::visit` design is the opposite: adding an operation is one new visitor; adding a type edits every visitor. Pick the axis that is expected to change. The Visitor pattern is OOP's tool for the "new operations" axis.
> - **Closure is strategic**: no design is closed against every change. Choose which changes to protect against using actual requirements and change history.

> [!REMEMBER]
> - Extend with new classes; don't edit working ones.
> - Interface at the variation point + polymorphism; selection in one factory/map.
> - Introduce the abstraction when the second variant (or an explicit requirement) appears.

### Interview angle

LLD prompts often include "design so that new vehicle types / payment methods / pricing strategies can be added easily". That sentence is an OCP test. Answer by naming the interface, showing a new implementation, and pointing out that existing classes are untouched.

### Check yourself
- State OCP. :: Classes should be open for extension and closed for modification: add behaviour via new code, not edits to working code.
- What is the usual mechanism for OCP? :: An interface at the variation point plus polymorphism (often with Strategy or Factory).
- Where does the type-selection logic go in an OCP design? :: Into one place such as a factory or configuration map, not scattered through the code.

### Flashcards
- OCP smell :: A growing if/else or switch on type that must be edited for each new variant.
- OCP analogy :: A power strip: add devices without rewiring.
- Does OCP forbid bug fixes? :: No; it targets feature additions.
- When to introduce the OCP abstraction :: When a real second variant or an explicit extensibility requirement appears.

# SOLID: Liskov Substitution Principle
<!-- mins: 8 | tags: solid, lsp, design -->

> [!TLDR]
> **Liskov Substitution**: a subtype must be usable anywhere its base is expected **without surprising the caller**. It is about behaviour, not signatures: overrides may not demand more (stronger preconditions), promise less (weaker postconditions) or break invariants. Rectangle/Square and Bird/Penguin are the classic violations.

> [!DEF] Liskov Substitution Principle (LSP)
> The SOLID principle that an object of a derived type must be usable anywhere its base type is expected without the program behaving incorrectly; the subtype must keep every behavioural promise of the base, not just match its method signatures.
> *Example:* a mutable `Square` that also changes height when you set its width breaks code written for `Rectangle`.

> [!DEF] Precondition
> A condition that must be true before a function is called, which the caller is responsible for ensuring.
> *Example:* "amount is positive" for `withdraw(amount)`.

> [!DEF] Postcondition
> A condition that a function guarantees will be true after it returns, provided its preconditions were met.
> *Example:* after `setWidth(5)`, width is 5 and height is unchanged.

## The problem

Inheritance lets you pass a `Derived` wherever a `Base` is expected. That only works if the derived class actually behaves like a base. If it surprises callers, every caller must special-case it, and polymorphism collapses.

## Intuition

> [!ANALOGY]
> If a recipe says "add any kind of milk", soy milk works. A carton labelled "milk" that contains glue technically has the right type but breaks the recipe. Subtypes must keep the promises of their base type, not just its method names.

## Precise statement

> [!KEY]
> **If S is a subtype of T, objects of type T may be replaced with objects of type S without breaking the correctness of the program.**

In contract terms, a subclass:

- must not **strengthen preconditions** (cannot demand more from callers),
- must not **weaken postconditions** (cannot promise less),
- must **preserve invariants** of the base,
- must not throw new kinds of exceptions callers are not prepared for.

## Bad example: the Rectangle/Square trap

```cpp
class Rectangle {
protected:
    int w_ = 0, h_ = 0;
public:
    virtual void setWidth(int w)  { w_ = w; }
    virtual void setHeight(int h) { h_ = h; }
    int area() const { return w_ * h_; }
    virtual ~Rectangle() = default;
};

class Square : public Rectangle {
public:
    void setWidth(int w)  override { w_ = h_ = w; }
    void setHeight(int h) override { w_ = h_ = h; }
};

void resize(Rectangle& r) {
    r.setWidth(5);
    r.setHeight(4);
    assert(r.area() == 20);   // fails for Square: area is 16
}
```

Mathematically a square is a rectangle, but a *mutable* `Square` breaks the postcondition "setting width does not change height". The is-a test in English is not enough; the behavioural contract decides.

```diagram
{"type":"sequence","title":"resize(r) called with a Square","actors":["resize()","Rectangle& r","Square state"],"gap":170,"reveal":true,"messages":[
 {"from":"resize()","to":"Rectangle& r","label":"setWidth(5)","why":"The caller relies on Rectangle's contract: width changes, height does not."},
 {"from":"Rectangle& r","to":"Square state","label":"w = h = 5","why":"Square's override keeps its own invariant (sides equal) by changing height too."},
 {"from":"resize()","to":"Rectangle& r","label":"setHeight(4)","why":"The caller now sets height, expecting width to stay 5."},
 {"from":"Rectangle& r","to":"Square state","label":"w = h = 4","why":"Square again changes both sides."},
 {"from":"resize()","to":"Rectangle& r","label":"area() == 20 ?","hl":true,"why":"area() is 16, so the assertion fails. Square compiled fine but broke the base's postcondition: an LSP violation."}]}
```

## Good example

```cpp
class Shape {
public:
    virtual int area() const = 0;
    virtual ~Shape() = default;
};
class Rectangle : public Shape {
    int w_, h_;
public:
    Rectangle(int w, int h) : w_(w), h_(h) {}
    int area() const override { return w_ * h_; }
};
class Square : public Shape {
    int s_;
public:
    explicit Square(int s) : s_(s) {}
    int area() const override { return s_ * s_; }
};
```

Neither promises independent width and height setters, so nothing is violated. Immutable objects also dodge the problem.

## Another classic: birds

`Bird::fly()` with `Penguin : Bird` whose `fly()` throws. Every caller of `fly()` must now catch or check for penguins. Fix: split the hierarchy into `Bird` and `FlyingBird`, or make flying a composed capability.

```diagram
{"type":"flow","title":"Fixing Bird/Penguin by splitting the contract","gap":[180,100],"nodes":[
 {"id":"b","label":"Bird","sub":"eat()  layEggs()","col":1,"row":0},
 {"id":"fb","label":"FlyingBird","sub":"fly()","col":0,"row":1,"hl":true},
 {"id":"p","label":"Penguin","sub":"swim()","col":2,"row":1},
 {"id":"s","label":"Sparrow","col":0,"row":2},
 {"id":"m","label":"migrate(FlyingBird&)","sub":"only accepts fliers","kind":"note","col":1,"row":2}],
 "edges":[{"from":"fb","to":"b","label":"inherits"},{"from":"p","to":"b","label":"inherits"},{"from":"s","to":"fb","label":"inherits"},{"from":"m","to":"fb","label":"uses","style":"dashed"}],
 "caption":"Penguin never promises fly(), so no override has to throw, and code that needs flight asks for FlyingBird in its type."}
```

## Detecting LSP violations

- Overrides that throw `NotSupported` or do nothing.
- Callers using `dynamic_cast` or type checks to treat one subclass specially.
- Overrides that require extra setup before use (stronger precondition).
- Overrides that return out-of-range values (weaker postcondition).

## Pitfalls

> [!PITFALL]
> Thinking LSP is about signatures. The compiler already checks signatures; LSP is about *behaviour*.

- Using inheritance for code reuse between things that only look similar.

> [!DEEP] Behavioural subtyping, variance and the history rule
> - **Source**: Barbara Liskov's 1987 keynote "Data Abstraction and Hierarchy", formalised by Liskov and Jeannette Wing (1994, "A Behavioral Notion of Subtyping"). Their definition adds the **history constraint**: a subtype must not allow state changes the base type forbids. A mutable `Point` subclass of an immutable `Point` violates it, even if every method keeps pre/postconditions.
> - **Variance rules that follow from LSP**: return types may be *covariant* (an override may return a more specific type: C++ allows this for pointers/references), parameter types may be *contravariant* (accept more general input; C++ does not support this for overriding, it creates an overload instead), and exceptions may only be narrower (Java enforces this for checked exceptions).
> - **Design by Contract** (Meyer, Eiffel) makes it mechanical: an override's precondition is OR-ed with the base's (can only weaken) and its postcondition AND-ed (can only strengthen).
> - **Real-world violations**: Java's `Collections.unmodifiableList` returns a `List` whose `add` throws `UnsupportedOperationException`, a documented, deliberate LSP violation. C++'s `std::vector<bool>` is the template analogue: it is not a container of `bool` in the usual sense.
> - **In LLD**: model capabilities as separate small interfaces (`Refuelable`, `Chargeable`) so `ElectricCar` never has to stub out `refuel()`; that is LSP and ISP working together.

> [!REMEMBER]
> - Substitutable means behaviourally, not just by signature.
> - Overrides: no stronger preconditions, no weaker postconditions, invariants preserved.
> - Smells: throwing "not supported", empty overrides, `dynamic_cast` special cases.

### Interview angle

Rectangle/Square and Bird/Penguin are the expected examples. Strong answers mention preconditions and postconditions and show the fix. In LLD rounds, LSP justifies why `ElectricCar` should not inherit a `refuel()` method; you model capabilities as separate interfaces instead.

### Check yourself
- State LSP. :: Objects of a subtype must be usable wherever the base type is expected without breaking program correctness.
- What two contract rules does LSP impose on overrides? :: Do not strengthen preconditions and do not weaken postconditions (and preserve invariants).
- Why does mutable Square break LSP? :: Setting width on a Square also changes height, violating the Rectangle promise that width and height are independent.
- Give two code smells of LSP violations. :: Overrides that throw "not supported" or do nothing, and callers type-checking with `dynamic_cast` to special-case a subclass.

### Flashcards
- LSP is about signatures or behaviour? :: Behaviour; the compiler already checks signatures.
- Penguin fix :: Separate `FlyingBird` from `Bird`, or compose a fly capability.
- Precondition strengthening example :: Override that rejects inputs the base accepted.
- Postcondition weakening example :: Override that may return values the base promised never to return.
- Simple way to avoid Rectangle/Square :: Make shapes immutable or give them a common abstract base without setters.

# SOLID: Interface Segregation Principle
<!-- mins: 6 | tags: solid, isp, design -->

> [!TLDR]
> **Interface Segregation**: clients should not depend on methods they do not use. Split fat interfaces into small role interfaces (`Printer`, `Scanner`, `Fax`), let a class implement several, and make functions accept the narrowest one they need. Throwing "not supported" overrides are the tell-tale smell.

> [!DEF] Interface Segregation Principle (ISP)
> The SOLID principle that no client should be forced to depend on methods it does not use; instead of one large interface, offer several small ones, each shaped around what one kind of client needs.

> [!DEF] Fat interface
> An interface that bundles many loosely related operations, so most implementers must stub out methods they cannot support and most clients see far more than they call.
> *Example:* a `Machine` interface with `print()`, `scan()` and `fax()` that a basic printer must implement.

> [!DEF] Role interface
> A small interface defined by one role a client needs from an object, such as `Printer` with just `print()`; a single class may implement several role interfaces.

## The problem

A fat interface forces every implementer to write methods it does not need. A basic printer must implement `fax()` and `scan()` by throwing exceptions, which also breaks Liskov. Clients that only print still recompile when the fax method changes.

## Intuition

> [!ANALOGY]
> A restaurant menu split into breakfast, lunch and drinks lets you read only the part you need. A single 40-page menu makes everyone wade through everything. Interfaces should be shaped by what each client uses.

## Precise statement

> [!KEY]
> **Clients should not be forced to depend on methods they do not use.** Prefer several small, role-specific interfaces over one large general-purpose interface.

## Bad example

```cpp
class Machine {
public:
    virtual void print(const std::string& doc) = 0;
    virtual void scan(const std::string& doc) = 0;
    virtual void fax(const std::string& doc) = 0;
    virtual ~Machine() = default;
};

class BasicPrinter : public Machine {
public:
    void print(const std::string&) override { /* ok */ }
    void scan(const std::string&) override { throw std::logic_error("no scan"); }
    void fax(const std::string&)  override { throw std::logic_error("no fax"); }
};
```

## Good example

```cpp
class Printer { public: virtual void print(const std::string&) = 0; virtual ~Printer() = default; };
class Scanner { public: virtual void scan(const std::string&)  = 0; virtual ~Scanner() = default; };
class Fax     { public: virtual void fax(const std::string&)   = 0; virtual ~Fax() = default; };

class BasicPrinter : public Printer {
public:
    void print(const std::string&) override {}
};

class OfficeMachine : public Printer, public Scanner, public Fax {
public:
    void print(const std::string&) override {}
    void scan(const std::string&)  override {}
    void fax(const std::string&)   override {}
};

void printReport(Printer& p) { p.print("report"); }   // depends only on what it uses
```

`printReport` accepts both machines and is unaffected by any change to `Fax`.

```diagram
{"type":"compare","title":"One fat Machine vs role interfaces","cols":[
 {"title":"Before: Machine","points":["print(), scan(), fax() in one interface","BasicPrinter throws in scan() and fax()","printReport() recompiles when fax() changes","Also breaks LSP: callers can't trust scan()"],"verdict":"Clients see what they don't use"},
 {"title":"After: Printer, Scanner, Fax","points":["Each interface is one role","BasicPrinter implements only Printer","OfficeMachine implements all three","printReport(Printer&) sees only print()"],"verdict":"Clients see only their slice","hl":true}]}
```

```diagram
{"type":"flow","title":"Role interfaces and their clients","gap":[180,100],"nodes":[
 {"id":"p","label":"«interface» Printer","sub":"print()","col":0,"row":0,"hl":true},
 {"id":"s","label":"«interface» Scanner","sub":"scan()","col":1,"row":0},
 {"id":"f","label":"«interface» Fax","sub":"fax()","col":2,"row":0},
 {"id":"bp","label":"BasicPrinter","col":0,"row":1},
 {"id":"om","label":"OfficeMachine","col":1,"row":1},
 {"id":"r","label":"printReport()","kind":"note","col":2,"row":1}],
 "edges":[{"from":"bp","to":"p","label":"implements","style":"dashed"},{"from":"om","to":"p","style":"dashed"},{"from":"om","to":"s","label":"implements","style":"dashed"},{"from":"om","to":"f","style":"dashed"},{"from":"r","to":"p","label":"uses","bend":30}],
 "caption":"printReport depends on Printer alone, so it works with both machines and never notices changes to Scanner or Fax."}
```

## ISP vs SRP

SRP is about why a *class* changes. ISP is about what a *client* sees. A class can have one responsibility yet still expose a fat interface to clients that use only a slice; ISP says split the interface view.

## Pitfalls

> [!PITFALL]
> Going to one-method interfaces for everything. Group methods that are always used together.

- Splitting interfaces but then passing the concrete `OfficeMachine` everywhere, which reintroduces the dependency. Parameters should take the narrowest interface needed.

> [!DEEP] Where ISP came from, and what it costs in C++
> - **Origin**: Robert Martin consulting for Xerox in the 1990s: a single `Job` class used by every printer task meant a tiny change to stapling recompiled and redeployed everything, taking around an hour per build. Splitting it into role interfaces cut the dependency graph. In C++, ISP is partly about **build times**: a header that every client includes is a recompilation hub.
> - **Object size**: a class implementing three polymorphic interfaces under the Itanium ABI carries a vptr per base sub-object that cannot share the primary one, so `OfficeMachine` holds three vptrs (24 bytes) and casts to `Scanner&` adjust `this`. Rarely matters, but it is the honest answer to "is ISP free?".
> - **Role interfaces vs header interfaces** (Martin Fowler): a *header interface* mirrors every public method of a class; a *role interface* is defined by what one client needs. ISP asks for role interfaces, ideally declared next to the client that uses them (which also satisfies DIP).
> - **Static alternative**: with templates or C++20 concepts, `printReport` can require only `p.print(doc)` to be valid; there is no interface to segregate because the constraint is exactly the client's usage.

> [!REMEMBER]
> - Clients depend only on what they call.
> - Smell: implementers with empty or throwing methods.
> - Parameters take the narrowest interface; classes may implement many.

### Interview angle

In LLD, ISP appears as capability interfaces: `Payable`, `Refundable`, `Cancellable`. In a vehicle system, `Chargeable` for electric cars and `Refuelable` for petrol cars rather than one `Vehicle` with both. Mention that empty or throwing overrides are the signature smell.

### Check yourself
- State ISP. :: Clients should not be forced to depend on methods they do not use; prefer small role-specific interfaces.
- What is the typical code smell of an ISP violation? :: Implementers with empty or throwing "not supported" methods.
- How does ISP differ from SRP? :: SRP concerns a class's reasons to change; ISP concerns the interface surface each client depends on.

### Flashcards
- ISP one-liner :: Many small client-specific interfaces beat one fat interface.
- ISP and LSP connection :: Fat interfaces force throwing overrides, which also violate LSP.
- Parameter rule from ISP :: Accept the narrowest interface the function actually needs.
- ISP example in vehicles :: Separate `Chargeable` and `Refuelable` instead of both on `Vehicle`.

# SOLID: Dependency Inversion Principle
<!-- mins: 8 | tags: solid, dip, dependency-injection -->

> [!TLDR]
> **Dependency Inversion**: business logic should depend on an **interface it owns** (`OrderRepository`), and the low-level detail (`MySqlOrderRepository`) implements it. Dependencies are passed in from outside (**dependency injection**, preferably via the constructor). The result: swap MySQL for Postgres or an in-memory fake without touching `OrderService`.

> [!DEF] Dependency Inversion Principle (DIP)
> The SOLID principle that high-level business code and low-level technical code should both depend on an abstraction (an interface) rather than on each other, and that the interface should be shaped by and owned by the high-level side.
> *Example:* `OrderService` depends on its own `OrderRepository` interface; `MySqlOrderRepository` implements it.

> [!DEF] High-level module
> Code that expresses the business rules and policy of an application (what should happen), as opposed to a low-level module, which handles technical details such as databases, network calls or file formats (how it happens).

> [!DEF] Dependency injection (DI)
> A technique in which an object receives the objects it needs (its dependencies) from outside, through its constructor, a setter or a method parameter, instead of creating them itself.
> *Example:* `OrderService svc(repo);` hands the repository in, so a test can pass an in-memory fake.

> [!DEF] Inversion of control (IoC)
> A design idea in which a class no longer decides which concrete objects it works with or when it is called; an outside party, such as a framework or the program's start-up code, makes those decisions and wires the objects together.

## The problem

A `NotificationService` that creates `SmtpEmailSender` inside itself is welded to SMTP. Switching to SMS, or testing without sending real emails, requires editing the service. High-level business logic is held hostage by a low-level detail.

## Intuition

> [!ANALOGY]
> A lamp does not solder itself to the power plant; it uses a standard socket. The socket (abstraction) is defined for the lamp's needs, and any power source that fits the socket works. Both sides depend on the socket, not on each other.

## Precise statement

> [!KEY]
> 1. **High-level modules should not depend on low-level modules. Both should depend on abstractions.**
> 2. **Abstractions should not depend on details. Details should depend on abstractions.**

"Inversion" refers to the direction of the source-code dependency. Normally high-level code calls and imports low-level code. With DIP, the low-level class imports and implements an interface owned by the high-level side.

> [!DEF] Composition root
> The single place in a program, usually in or near `main()` or a test's setup, where concrete classes are created and connected to each other; all other code just receives its dependencies.

```diagram
{"type":"flow","title":"The dependency arrow flips","gap":[185,100],"nodes":[
 {"id":"os","label":"OrderService","sub":"business logic","col":0,"row":0},
 {"id":"db","label":"MySqlDatabase","sub":"insert(row)","kind":"store","col":1,"row":0}],
 "edges":[{"from":"os","to":"db","label":"creates and calls","hl":true}],
 "steps":[
  {"note":"Before: the high-level service depends on a concrete low-level class. Changing the database or testing without one means editing OrderService."},
  {"nodes":[
   {"id":"os","label":"OrderService","sub":"place(order)","col":0,"row":0},
   {"id":"repo","label":"«interface» OrderRepository","sub":"save(order) = 0","col":1,"row":0,"hl":true},
   {"id":"my","label":"MySqlOrderRepository","sub":"save() via SQL","kind":"store","col":0.5,"row":1},
   {"id":"mem","label":"InMemoryOrderRepository","sub":"save() into a vector","col":1.5,"row":1},
   {"id":"main","label":"main() / composition root","sub":"builds and injects","kind":"note","col":2,"row":0}],
   "edges":[{"from":"os","to":"repo","label":"depends on"},{"from":"my","to":"repo","label":"implements","style":"dashed","hl":true},{"from":"mem","to":"repo","label":"implements","style":"dashed","hl":true},{"from":"main","to":"os","label":"injects repo","bend":-40}],
   "note":"After: both sides depend on the interface owned by the business layer. The detail's arrow now points up: that is the inversion."}]}
```

## Bad example

```cpp
class MySqlDatabase {
public:
    void insert(const std::string& row) { /* real SQL */ }
};

class OrderService {
    MySqlDatabase db_;                    // concrete, created internally
public:
    void place(const std::string& order) { db_.insert(order); }
};
```

## Good example with dependency injection

```cpp
class OrderRepository {                   // owned by the business layer
public:
    virtual void save(const std::string& order) = 0;
    virtual ~OrderRepository() = default;
};

class MySqlOrderRepository : public OrderRepository {
public:
    void save(const std::string& order) override { /* SQL */ }
};

class InMemoryOrderRepository : public OrderRepository {
public:
    std::vector<std::string> saved;
    void save(const std::string& order) override { saved.push_back(order); }
};

class OrderService {
    std::shared_ptr<OrderRepository> repo_;
public:
    explicit OrderService(std::shared_ptr<OrderRepository> r) : repo_(std::move(r)) {}
    void place(const std::string& order) { repo_->save(order); }
};

int main() {
    auto repo = std::make_shared<InMemoryOrderRepository>();
    OrderService svc(repo);               // injected
    svc.place("order-1");                 // repo->saved has 1 entry; no DB needed
}
```

## DIP, DI and IoC

- **DIP** is the principle: depend on abstractions.
- **Dependency Injection (DI)** is a technique: pass dependencies in (constructor, setter or method parameter) instead of creating them inside.
- **Inversion of Control (IoC)** is the broader idea that a framework or composition root, not the class, decides which objects get wired together.

Constructor injection is preferred: dependencies are explicit, required, and the object is valid immediately after construction.

## Static alternative in C++

Templates can inject at compile time with no virtual call cost:

```cpp
template <class Repo>
class OrderServiceT {
    Repo& repo_;
public:
    explicit OrderServiceT(Repo& r) : repo_(r) {}
    void place(const std::string& o) { repo_.save(o); }
};
```

Trade-off: no runtime swapping and longer compile times, but faster calls.

## Pitfalls

- Creating an interface for every class, even stable ones like `std::string` utilities. Abstract where change or testing actually demands it.
- Injecting a service locator (global registry) instead of the real dependencies; it hides what a class needs.
- Interfaces shaped like the low-level detail (`executeSql`) instead of the high-level need (`save`) defeat the purpose.

```diagram
{"type":"compare","title":"OrderService before and after DIP","cols":[
 {"title":"Before","points":["MySqlDatabase db_ member, created inside","Business code imports SQL code","Tests need a real database","Postgres = edit OrderService"],"verdict":"Policy depends on detail"},
 {"title":"After","points":["OrderRepository interface owned by business layer","Repository injected via constructor","Tests inject InMemoryOrderRepository","Postgres = one new class + wiring change"],"verdict":"Detail depends on policy","hl":true}]}
```

> [!DEEP] Composition roots, ports and adapters, and ownership of injected dependencies
> - **Composition root**: wire the whole object graph in one place near `main()` (or a test fixture). Everything else just receives its dependencies. This keeps `new`/`make_unique` of concrete classes out of business code and makes the wiring readable in one screen.
> - **Who owns the interface matters**: DIP says the abstraction belongs to the *high-level* package. If `OrderRepository` lives in the database library, the business layer still depends on that library and nothing was inverted. Hexagonal architecture (Alistair Cockburn, "ports and adapters") generalises this: the domain defines ports (interfaces); adapters for HTTP, SQL, Kafka implement them.
> - **Ownership of injected objects in C++**: take `OrderRepository&` (or a raw pointer) when the caller guarantees the repository outlives the service; take `std::unique_ptr<OrderRepository>` when the service should own it; use `shared_ptr` only when lifetime is genuinely shared. The example above uses `shared_ptr` for simplicity, but `unique_ptr` is usually the better default.
> - **Seams**: besides virtual interfaces (object seams) and templates (compile-time seams), C++ offers *link seams*: link a fake implementation of the same functions in tests. Useful for legacy code that cannot be restructured.
> - **DI containers** (Spring, Guice, .NET) automate wiring via reflection; C++ projects usually wire by hand, or use Boost.DI / Google's Fruit for compile-time containers.

> [!REMEMBER]
> - Business logic depends on interfaces it owns; details implement them.
> - DIP is the principle, DI the technique, IoC the broader idea; prefer constructor injection.
> - Shape interfaces by the high-level need (`save`), never by the detail (`executeSql`).

### Interview angle

Expect "Explain DIP vs DI". Then use DIP in every LLD: services take repositories, notifiers, payment gateways and strategies through constructors. It makes the design testable and lets you say "to support Postgres we add one class".

### Check yourself
- State the two parts of DIP. :: High-level modules should not depend on low-level modules, both should depend on abstractions; abstractions should not depend on details, details depend on abstractions.
- What is inverted in DIP? :: The source-code dependency direction: the low-level module depends on an interface owned by the high-level module.
- Difference between DIP and DI? :: DIP is the principle of depending on abstractions; DI is the technique of passing dependencies in from outside.
- Why is constructor injection preferred? :: Dependencies are explicit and mandatory, and the object is fully valid right after construction.

### Flashcards
- DIP analogy :: A lamp and a power plant both depend on the standard socket.
- Three forms of DI :: Constructor, setter, method-parameter injection.
- IoC :: An outside composition root decides wiring, not the class itself.
- Compile-time DI in C++ :: Template parameter for the dependency; no virtual cost, no runtime swapping.
- DIP smell :: `new ConcreteThing()` or a concrete member inside high-level business logic.
- Interface design under DIP :: Shape it by the high-level need (`save`), not the low-level detail (`executeSql`).

# DRY, KISS, YAGNI, coupling and cohesion
<!-- mins: 7 | tags: design, principles, coupling, cohesion -->

> [!TLDR]
> **DRY** keeps each piece of *knowledge* in one place, **KISS** picks the simplest design that works, and **YAGNI** refuses abstractions nobody needs yet. Underneath them all are two dials: **low coupling** (modules know little about each other) and **high cohesion** (each module does one focused job).

> [!DEF] Don't Repeat Yourself (DRY)
> A design principle that every piece of knowledge, such as a business rule, constant or algorithm, should have exactly one authoritative place in the code, so changing it means editing one spot. It is about duplicated knowledge, not merely similar-looking text.
> *Example:* the GST rate lives in one `kGstRate` constant rather than as `1.18` in five files.

> [!DEF] You Aren't Gonna Need It (YAGNI)
> A design principle that you should not build features, options or abstractions until a real, current requirement needs them, because speculative generality costs time and clarity now for a benefit that may never come.

> [!DEF] Coupling
> The degree to which one module depends on the internal details of another; with low coupling, one module can change without forcing changes in the other.

> [!DEF] Cohesion
> The degree to which everything inside one module (its methods and data) serves a single, focused purpose; high cohesion means the parts clearly belong together.
> *Example:* a `Matrix` class whose every method works on its rows and columns is highly cohesive; a `Utils` class with `sqrt` and `sendEmail` is not.

## The problem

SOLID tells you how to structure classes. These smaller principles keep you from two opposite failures: duplicated, tangled code on one side and over-engineered, abstract-everything code on the other. Interviewers want to see balance.

> [!ANALOGY]
> A well-designed codebase is like a kitchen with labelled drawers. Cohesion: all knives live in the knife drawer. Coupling: the chef reaches into one drawer, not into the dishwasher's internals. DRY: there is one recipe card for the sauce, not five slightly different copies.

## DRY: Don't Repeat Yourself

**Every piece of knowledge should have a single, authoritative representation.** If the GST rate appears in five files, changing it means finding all five; missing one is a bug.

```cpp
// Repeated knowledge
double priceA(double x) { return x * 1.18; }
double priceB(double x) { return x + x * 0.18; }

// Single source of truth
constexpr double kGstRate = 0.18;
double withGst(double x) { return x * (1 + kGstRate); }
```

DRY is about *knowledge*, not text. Two functions that look alike today but represent different business rules (say, a shipping fee and a tax that happen to both be 18) should stay separate; merging them couples rules that will diverge. This is "accidental duplication".

> [!KEY]
> Ask "if this rule changes, how many places must I edit?" The answer should be one. If two snippets would change for *different* reasons, they are not duplicates, however alike they look.

## KISS: Keep It Simple

> [!DEF] Keep It Simple (KISS)
> A design principle that, among designs that meet the requirements, you should pick the simplest one to read and reason about, avoiding cleverness and machinery the problem does not demand.

**Prefer the simplest design that meets the requirements.** A `std::unordered_map` beats a custom hash table; a function beats a class hierarchy when there is one behaviour. Simple code is easier to read under interview time pressure, and easier to extend correctly.

## YAGNI: You Aren't Gonna Need It

**Do not build features or abstractions until there is a real need.** Plugin systems, generic event buses and five-level factories for a two-type problem cost time and clarity now for a benefit that may never come.

Tension with OCP: OCP says make change easy; YAGNI says do not guess at change. Resolution: add the abstraction where the requirements state variation ("multiple payment methods") or when the second real variant arrives.

## Coupling

**Coupling** is how much one module depends on another's details. Low coupling means you can change one without touching the other.

Coupling from worst to best (roughly):

| Kind | Example |
|---|---|
| Content | Module reads another's private fields via hacks |
| Common/global | Both mutate a global variable |
| Control | Passing a flag telling the callee what to do (`process(data, true)`) |
| Stamp | Passing a whole object when only one field is used |
| Data | Passing only the needed primitive values |
| Message | Calling through an interface with no shared state |

Tools to reduce coupling: interfaces, dependency injection, passing minimal data, events/observers.

## Cohesion

**Cohesion** is how strongly the contents of one module belong together. High cohesion means every method and field serves the same purpose.

A `MathUtils` class with `sqrt`, `sendEmail` and `parseDate` has coincidental (worst) cohesion. A `Matrix` class whose every method works on its rows and columns has functional (best) cohesion.

## The goal: low coupling, high cohesion

```text
Bad:  [ A: x y z ] <====> [ B: p q r ]   many cross links, mixed duties
Good: [ A: x x x ] ----> [ B: y y y ]    one narrow link, focused parts
```

SRP raises cohesion. DIP and ISP lower coupling. Most of design is pushing these two dials.

```diagram
{"type":"compare","title":"The two dials","cols":[
 {"title":"High coupling, low cohesion","points":["OrderManager prices, emails, logs and saves","Reads Customer's fields directly","Global config mutated from 4 places","One change ripples through many files"],"verdict":"Change is scary"},
 {"title":"Low coupling, high cohesion","points":["PriceCalculator, Notifier, OrderRepository each do one job","Talk through narrow interfaces","Config injected, read-only","A pricing change touches one class"],"verdict":"Change is local","hl":true}]}
```

## Law of Demeter (bonus)

> [!DEF] Law of Demeter
> A design guideline that a method should call only its own object, its parameters, objects it creates and objects it directly holds, and should not reach through them into their internals with chains like `a.getB().getC().doX()`.

"Talk only to your immediate friends." Avoid chains like `order.getCustomer().getAddress().getCity()`; the caller now depends on three classes' structure. Prefer `order.shippingCity()`.

```diagram
{"type":"flow","title":"Law of Demeter: who the caller knows","gap":[170,90],"nodes":[
 {"id":"c","label":"Checkout","sub":"caller","col":0,"row":0},
 {"id":"o","label":"Order","sub":"shippingCity()","col":1,"row":0,"hl":true},
 {"id":"cu","label":"Customer","sub":"address()","col":2,"row":0},
 {"id":"a","label":"Address","sub":"city()","col":2,"row":1}],
 "edges":[{"from":"c","to":"o","label":"uses"},{"from":"o","to":"cu","label":"has-a"},{"from":"cu","to":"a","label":"has-a"},
 {"from":"c","to":"a","label":"chain reaches here","style":"dashed","bend":40}],
 "caption":"With the chain, Checkout depends on three classes; with order.shippingCity() it depends only on Order."}
```

## Pitfalls

- Applying DRY to coincidentally similar code and creating a shared helper full of flags.
- Citing YAGNI to skip an abstraction the prompt explicitly asks for.
- Thinking zero coupling is the goal. Modules must collaborate; aim for narrow, explicit coupling.

> [!PITFALL] The flag-parameter helper
> Merging two similar functions into `doThing(x, bool isTax, bool roundUp)` is DRY applied to text, not knowledge. Every new caller adds a flag, and the helper becomes control-coupled to all of them. Two small honest functions beat one clever one.

> [!DEEP] Rule of three, connascence and measuring coupling
> - **Rule of three** (Don Roberts, popularised in Fowler's *Refactoring*): tolerate the second copy; extract on the third. Two examples are rarely enough to see the true shared abstraction, and a wrong abstraction costs more than duplication (Sandi Metz: "duplication is far cheaper than the wrong abstraction").
> - **Connascence** (Meilir Page-Jones) is a finer-grained vocabulary for coupling: two parts are connascent if changing one forces a change in the other. Static forms, weakest to strongest: *name, type, meaning* (magic values), *position* (argument order), *algorithm* (both sides must hash the same way). Dynamic forms: *execution order, timing, value, identity*. Refactor toward weaker forms (e.g. replace positional args with a named struct) and keep strong connascence inside one class.
> - **Robert Martin's package metrics**: afferent coupling \( C_a \) (who depends on me), efferent coupling \( C_e \) (whom I depend on), instability \( I = C_e / (C_a + C_e) \). Stable packages (\( I \approx 0 \)) should be abstract; volatile ones (\( I \approx 1 \)) concrete. This is DIP measured.
> - **Cohesion scale** (Stevens, Myers, Constantine, 1974), worst to best: coincidental, logical, temporal, procedural, communicational, sequential, functional. The coupling table above comes from the same structured-design work.
> - **Tell, don't ask** is the behavioural cousin of Demeter: instead of pulling data out and deciding, ask the owner to do it (`account.withdraw(x)` instead of `if (account.balance() >= x) account.setBalance(...)`).

> [!REMEMBER]
> - DRY is about knowledge: one rule, one place. Similar-looking code with different reasons to change stays separate.
> - KISS and YAGNI: build the simplest thing for stated requirements; abstract when the second real variant arrives.
> - Aim for low coupling and high cohesion; SRP raises cohesion, DIP and ISP lower coupling.

### Interview angle

Asked directly ("What is coupling vs cohesion?") or indirectly when reviewing your design: "What happens if the pricing rule changes?" A good answer shows one place changes (DRY, high cohesion) and nothing else notices (low coupling).

> [!INTERVIEW]
> When the interviewer pushes "what if X changes?", name the single class that changes and the interfaces that shield everyone else. That one sentence demonstrates DRY, cohesion and low coupling at once.

### Check yourself
- What does DRY really protect? :: A single authoritative representation of each piece of knowledge, not just avoiding repeated text.
- What is accidental duplication? :: Code that looks the same but represents different rules; merging it wrongly couples rules that will diverge.
- How do you reconcile YAGNI with OCP? :: Add extension points where requirements state variation or when a real second variant appears, not speculatively.
- Define coupling and cohesion. :: Coupling: degree of dependence between modules. Cohesion: how strongly the parts of one module belong together.

### Flashcards
- Design target :: Low coupling, high cohesion.
- Control coupling :: Passing a flag that tells the callee which behaviour to run.
- Worst cohesion type :: Coincidental: unrelated functions grouped arbitrarily.
- Law of Demeter :: Talk only to immediate collaborators; avoid `a.getB().getC().do()` chains.
- KISS in interviews :: Use standard containers and simple structures before custom machinery.
- Which SOLID principles lower coupling? :: DIP and ISP (also OCP through interfaces).

# Creational patterns: Singleton, Factory, Builder, Prototype
<!-- mins: 12 | tags: patterns, creational, singleton, factory, builder -->

> [!TLDR]
> Creational patterns take `new Concrete(...)` out of business code. **Singleton**: one instance (Meyers static, thread-safe since C++11). **Factory**: pick a subtype at runtime. **Abstract Factory**: a matching family of products. **Builder**: readable, validated construction with many optional parts. **Prototype**: copy through a base pointer with virtual `clone()`.

> [!DEF] Design pattern
> A named, reusable template for solving a design problem that keeps recurring, describing which classes or objects take part, how they relate, and the trade-offs, rather than being finished code you can paste.
> *Example:* Strategy, Observer and Factory, catalogued in the 1994 "Gang of Four" book *Design Patterns*.

> [!DEF] Creational pattern
> A design pattern that controls how objects are created, moving the decision of which concrete class to build, and how to build it, out of the code that uses the object.

> [!DEF] Singleton pattern
> A creational pattern that guarantees a class has exactly one instance and gives the whole program a single access point to it.
> *Example:* `Logger::instance()` always returns the same `Logger`.

> [!DEF] Factory pattern
> A creational pattern in which a dedicated function or class creates objects and returns them through a common interface, so callers ask for "a vehicle of type car" without naming the concrete class. The Factory Method variant makes that creation function virtual so subclasses decide what to create.

## Why creational patterns exist

`new ConcreteClass(...)` hard-codes a type at the call site. Creational patterns move *what* gets created and *how* into dedicated places, so callers depend on abstractions and construction logic is not duplicated.

> [!ANALOGY]
> You order "a large latte" at the counter; you do not walk into the kitchen and assemble the machine. The counter is a factory (you name *what*, it decides *how*), the barista following your "extra shot, oat milk, no foam" list is a builder, and the one espresso machine everyone shares is a singleton.

```diagram
{"type":"mindmap","center":"Creational","width":540,"branches":[
 {"label":"Singleton","items":["one instance","Meyers static","prefer DI"]},
 {"label":"Factory","items":["subtype from input","registry map","OCP-friendly"],"hl":true},
 {"label":"Abstract Factory","items":["product families","no mixing"]},
 {"label":"Builder","items":["optional params","chaining","validate in build()"]},
 {"label":"Prototype","items":["virtual clone()","copy via base ptr"]}]}
```

## Singleton

**Problem**: exactly one instance must exist, with global access: a config registry, a logger, a connection pool.

**Thread-safe Meyers singleton (C++11 and later)**:

```cpp
class Logger {
public:
    static Logger& instance() {
        static Logger inst;          // initialized once, thread-safe since C++11
        return inst;
    }
    void log(const std::string& m) {
        std::lock_guard<std::mutex> g(mu_);
        std::cout << m << '\n';
    }
    Logger(const Logger&) = delete;
    Logger& operator=(const Logger&) = delete;
private:
    Logger() = default;
    std::mutex mu_;
};
// Logger::instance().log("started");
```

C++11 guarantees that a function-local static is initialized exactly once even if several threads call `instance()` concurrently ("magic statics"). It is also lazy: created on first use. Deleting copy operations and making the constructor private prevents other instances.

Note the two separate concerns: creation is thread-safe automatically, but `log` still needs its own mutex because the shared object's *methods* can race.

```diagram
{"type":"sequence","title":"Two threads race to the first instance() call","gap":170,"actors":["Thread A","Logger::instance","Thread B"],"reveal":true,"messages":[
 {"from":"Thread A","to":"Logger::instance","label":"instance()","why":"First call: the static is not yet initialized, so A starts constructing it."},
 {"from":"Thread B","to":"Logger::instance","label":"instance()","why":"B arrives during construction. The compiler-generated guard makes B wait."},
 {"from":"Logger::instance","to":"Logger::instance","label":"construct inst once","hl":true,"why":"Exactly one construction, guaranteed by C++11 [stmt.dcl]/4 (magic statics)."},
 {"from":"Logger::instance","to":"Thread A","label":"Logger&","why":"A gets the reference."},
 {"from":"Logger::instance","to":"Thread B","label":"same Logger&","why":"B wakes and gets the very same object; later calls skip the guard via a fast flag check."},
 {"note":"log() calls can still race: they need the mutex","over":["Thread A","Thread B"],"why":"Thread-safe creation says nothing about thread-safe methods."}]}
```

> [!PITFALL] Thread-safe creation is not thread-safe use
> Magic statics protect only the constructor. Every method that touches shared state (`log`, `get`, `set`) needs its own synchronization, exactly as for any shared object.

**Older alternative**: double-checked locking with a `std::atomic<Logger*>` and a mutex. It is easy to get wrong; the Meyers version is preferred.

**Criticisms**: hidden global state, hard to mock in tests, hides dependencies, lifetime issues at program exit. Many designs prefer creating one instance in `main` and injecting it.

## Factory (simple factory and factory method)

**Problem**: callers need an object of some subtype chosen at runtime, without knowing concrete classes.

```cpp
class Vehicle { public: virtual int wheels() const = 0; virtual ~Vehicle() = default; };
class Car  : public Vehicle { public: int wheels() const override { return 4; } };
class Bike : public Vehicle { public: int wheels() const override { return 2; } };

class VehicleFactory {
public:
    static std::unique_ptr<Vehicle> create(const std::string& type) {
        if (type == "car")  return std::make_unique<Car>();
        if (type == "bike") return std::make_unique<Bike>();
        throw std::invalid_argument("unknown vehicle: " + type);
    }
};
```

The **Factory Method** pattern proper makes creation a virtual method that subclasses override: `class Dialog { virtual std::unique_ptr<Button> createButton() = 0; }`, with `WindowsDialog` and `WebDialog` returning their own buttons. A registry map from string to creator lambda removes the `if` chain entirely and satisfies OCP.

```diagram
{"type":"flow","title":"Factory: the client never names a concrete class","gap":[200,92],"nodes":[
 {"id":"cl","label":"Client","sub":"create(\"car\")","kind":"actor","col":0,"row":0},
 {"id":"f","label":"VehicleFactory","sub":"create(type)","col":1,"row":0,"hl":true},
 {"id":"v","label":"«interface» Vehicle","sub":"wheels() = 0","col":1,"row":1},
 {"id":"car","label":"Car","sub":"wheels() → 4","col":0.5,"row":2},
 {"id":"bike","label":"Bike","sub":"wheels() → 2","col":1.5,"row":2}],
 "edges":[{"from":"cl","to":"f","label":"uses"},{"from":"f","to":"v","label":"returns unique_ptr<Vehicle>"},
 {"from":"car","to":"v","label":"implements","style":"dashed"},{"from":"bike","to":"v","label":"implements","style":"dashed"}],
 "caption":"Only the factory names Car and Bike; the client sees a Vehicle. Adding Truck touches the factory (or its registry), never the client."}
```

> [!KEY]
> A factory centralises the one place that is *allowed* to know concrete types. Everything else holds `std::unique_ptr<Vehicle>`. With a registry map, even the factory stops changing: new types register themselves.

```cpp
// Registry factory: open for extension, closed for modification
using Creator = std::function<std::unique_ptr<Vehicle>()>;
std::unordered_map<std::string, Creator>& registry() {
    static std::unordered_map<std::string, Creator> r;   // Meyers static avoids init-order bugs
    return r;
}
std::unique_ptr<Vehicle> make(const std::string& type) {
    auto it = registry().find(type);
    if (it == registry().end()) throw std::invalid_argument("unknown: " + type);
    return it->second();
}
// registry()["car"] = [] { return std::make_unique<Car>(); };
```

## Abstract Factory

> [!DEF] Abstract Factory pattern
> A creational pattern that provides one interface for creating a whole family of related objects, with one concrete factory per family, so a client that is handed one factory can never mix products from different families.

**Problem**: create *families* of related objects that must match, like light-theme or dark-theme widgets.

```cpp
class Button   { public: virtual void draw() = 0; virtual ~Button() = default; };
class Checkbox { public: virtual void draw() = 0; virtual ~Checkbox() = default; };

class UIFactory {
public:
    virtual std::unique_ptr<Button>   button() = 0;
    virtual std::unique_ptr<Checkbox> checkbox() = 0;
    virtual ~UIFactory() = default;
};
// DarkFactory returns DarkButton + DarkCheckbox; LightFactory returns light ones.
```

The client receives one `UIFactory&` and cannot accidentally mix a dark button with a light checkbox. Factory: one product. Abstract Factory: a consistent family of products.

```diagram
{"type":"flow","title":"Abstract Factory: one choice fixes the whole family","gap":[180,96],"nodes":[
 {"id":"app","label":"Application","sub":"holds UIFactory&","kind":"actor","col":0,"row":0},
 {"id":"uf","label":"«interface» UIFactory","sub":"button(), checkbox()","col":1,"row":0,"hl":true},
 {"id":"dk","label":"DarkFactory","sub":"→ DarkButton, DarkCheckbox","col":0.5,"row":1},
 {"id":"lt","label":"LightFactory","sub":"→ LightButton, LightCheckbox","col":1.5,"row":1},
 {"id":"main","label":"main()","sub":"picks theme once","kind":"note","col":2,"row":0}],
 "edges":[{"from":"app","to":"uf","label":"uses"},{"from":"dk","to":"uf","label":"implements","style":"dashed"},{"from":"lt","to":"uf","label":"implements","style":"dashed"},{"from":"main","to":"app","label":"injects DarkFactory","bend":-45}],
 "caption":"Swapping the theme is one line in main(); a dark button can never meet a light checkbox."}
```

## Builder

> [!DEF] Builder pattern
> A creational pattern that constructs a complex object step by step through a separate builder object with readable named setters, and produces the finished object only at the end, after checking that the combination of settings is valid.
> *Example:* `RequestBuilder(url).method("POST").body("{}").build()`.

**Problem**: an object has many optional parameters. Constructors with 8 arguments are unreadable (`Pizza(true, false, 2, "", true...)`) and "telescoping constructors" multiply.

```cpp
class HttpRequest {
public:
    std::string url, method = "GET", body;
    std::map<std::string, std::string> headers;
    int timeoutMs = 5000;
};

class RequestBuilder {
    HttpRequest r_;
public:
    explicit RequestBuilder(std::string url) { r_.url = std::move(url); }
    RequestBuilder& method(std::string m) { r_.method = std::move(m); return *this; }
    RequestBuilder& header(std::string k, std::string v) { r_.headers[k] = std::move(v); return *this; }
    RequestBuilder& body(std::string b) { r_.body = std::move(b); return *this; }
    RequestBuilder& timeout(int ms) { r_.timeoutMs = ms; return *this; }
    HttpRequest build() {
        if (r_.method == "GET" && !r_.body.empty()) throw std::logic_error("GET with body");
        return r_;
    }
};

// auto req = RequestBuilder("https://api.x/pay").method("POST")
//                .header("Auth", "t").body("{}").timeout(2000).build();
```

Returning `*this` enables chaining. `build()` is the place to validate the combination before the object exists.

```diagram
{"type":"sequence","title":"Builder in use","gap":170,"actors":["Client","RequestBuilder","HttpRequest"],"reveal":true,"messages":[
 {"from":"Client","to":"RequestBuilder","label":"RequestBuilder(url)","why":"The mandatory part goes in the constructor."},
 {"from":"Client","to":"RequestBuilder","label":".method(\"POST\").header(...).body(\"{}\")","why":"Each setter mutates the draft and returns *this, so calls chain and read like named arguments."},
 {"from":"Client","to":"RequestBuilder","label":".build()","hl":true,"why":"Validation runs once, on the whole combination (e.g. GET with a body is rejected)."},
 {"from":"RequestBuilder","to":"HttpRequest","label":"return validated copy","why":"Only a valid object ever exists; the client never sees a half-built request."}]}
```

## Prototype

> [!DEF] Prototype pattern
> A creational pattern that makes new objects by copying an existing, already configured object through a virtual `clone()` method, so you can duplicate it even when you only hold a base-class pointer and do not know its concrete type.

**Problem**: create new objects by copying an existing configured one, especially when you only have a base pointer and do not know the concrete type.

```cpp
class Shape {
public:
    virtual std::unique_ptr<Shape> clone() const = 0;
    virtual ~Shape() = default;
};
class Circle : public Shape {
    double r_;
public:
    explicit Circle(double r) : r_(r) {}
    std::unique_ptr<Shape> clone() const override { return std::make_unique<Circle>(*this); }
};
```

A copy constructor cannot be virtual, so a virtual `clone()` is the C++ way to copy polymorphically. Watch deep vs shallow copy of owned members.

## When to use which

| Pattern | Use when |
|---|---|
| Singleton | truly one instance needed (prefer DI if possible) |
| Factory | choose a subtype at runtime from input |
| Abstract Factory | choose a consistent family of related objects |
| Builder | many optional parameters or step-by-step validated construction |
| Prototype | copy objects via base pointer, or cloning is cheaper than building |

> [!PITFALL] Shallow clone
> `std::make_unique<Circle>(*this)` uses the copy constructor. If the class owns raw pointers, both copies now share and later double-delete them. Own members through values or `unique_ptr` (whose copy is deleted, forcing you to write a deep copy), and test that a clone is independent.

> [!DEEP] Init-order fiasco, double-checked locking, CRTP clone and self-registering factories
> - **Static initialization order fiasco**: globals in different translation units initialize in unspecified order. A global `Logger g;` used by another TU's global constructor may be used before it exists. A function-local static (Meyers) is initialized on first use, which sidesteps the problem. The mirror problem exists at shutdown: a singleton destroyed before another static's destructor logs through it (*dead reference*). Fixes: leak on purpose (`static Logger* p = new Logger;`) or the Schwarz/nifty counter used by `std::cout`.
> - **Double-checked locking** done right needs acquire/release ordering: load the `std::atomic<T*>` with `memory_order_acquire`; if null, lock, re-check, construct, store with `memory_order_release`. Without the release/acquire pair, another thread could see a non-null pointer to an object whose fields are not yet visible (Meyers and Alexandrescu, 2004, showed this was unfixable in pre-C++11 C++). `std::call_once` is the library version. Magic statics compile to essentially this pattern (Itanium ABI `__cxa_guard_acquire`).
> - **Covariant returns vs smart pointers**: a raw-pointer `clone()` may return `Circle*` in the override (covariant return type), but `std::unique_ptr<Circle>` is not covariant with `std::unique_ptr<Shape>`. The CRTP fix: `template<class D, class B> struct Cloneable : B { std::unique_ptr<B> clone() const override { return std::make_unique<D>(static_cast<const D&>(*this)); } };`, so every subclass gets `clone()` without writing it.
> - **Self-registering factories**: `static bool reg = (registry()["car"] = makeCar, true);` in `car.cpp` registers at load time. Pitfall: if the object file is in a static library and nothing references it, the linker drops it and the type silently vanishes (use `--whole-archive` / `/WHOLEARCHIVE` or explicit registration in main).
> - **Builder in modern C++**: designated initializers (C++20) `HttpRequest{.url = u, .timeoutMs = 2000}` cover many simple cases. For a builder over a move-only product, give `build() &&` an rvalue ref-qualifier and `return std::move(r_)` so the draft is not copied.

> [!REMEMBER]
> - Meyers singleton: function-local static, thread-safe init since C++11; methods still need locks; prefer injecting one instance.
> - Factory picks one product subtype; Abstract Factory picks a consistent family; a registry map makes the factory OCP-compliant.
> - Builder = chaining setters returning `*this` plus validation in `build()`; Prototype = virtual `clone()` because constructors cannot be virtual.

### Interview angle

"Write a thread-safe singleton in C++" is very common: write the Meyers version, explain magic statics, delete copy operations, and mention the testability downside. "Factory vs Abstract Factory" and "Why Builder?" are frequent follow-ups.

> [!INTERVIEW]
> After writing the singleton, volunteer the downside: "In production I would create one Logger in main and inject it, so tests can pass a fake." That turns a rote answer into a design judgement.

### Check yourself
- Why is the Meyers singleton thread-safe? :: C++11 guarantees a function-local static is initialized exactly once even under concurrent first calls.
- Is a Meyers singleton's method automatically thread-safe? :: No; only initialization is. Methods touching shared state still need synchronization.
- Factory vs Abstract Factory? :: Factory creates one product type chosen at runtime; Abstract Factory creates a family of related products that must be consistent.
- What problem does Builder solve? :: Constructing objects with many optional parameters readably, with validation before the object is produced.
- Why does C++ need a `clone()` method for Prototype? :: Constructors cannot be virtual, so copying through a base pointer needs a virtual clone.

### Flashcards
- Magic statics :: C++11 guarantee that function-local statics are initialized once, thread-safely.
- Singleton must delete :: Copy constructor and copy assignment; constructor is private.
- Singleton downsides :: Global state, hidden dependencies, hard to mock, destruction-order issues.
- Factory registry :: Map from key to creator function; new types register without editing the factory.
- Builder chaining trick :: Setters return `*this` by reference.
- Telescoping constructors :: Many overloaded constructors with growing parameter lists; Builder fixes it.
- Prototype key method :: `virtual std::unique_ptr<Base> clone() const`.

# Structural patterns: Adapter, Decorator, Facade, Proxy, Composite
<!-- mins: 12 | tags: patterns, structural -->

> [!TLDR]
> Structural patterns wrap and combine objects. **Adapter** converts an interface, **Decorator** adds behaviour behind the same interface (stackable), **Proxy** controls access behind the same interface, **Facade** puts one simple front on a subsystem, and **Composite** lets a group be used exactly like a single item. Same shapes, different *intent*: name them by intent.

> [!DEF] Structural pattern
> A design pattern about how classes and objects are wrapped and combined into larger structures, typically one object holding another and forwarding calls to it for a specific purpose.

> [!DEF] Adapter pattern
> A structural pattern in which a wrapper class implements the interface your code expects and translates each call into the different interface of an existing class you cannot or should not change.
> *Example:* `StripeAdapter::pay(user, paise)` calls the vendor's `makeCharge(rupees, id)`.

> [!DEF] Decorator pattern
> A structural pattern that adds behaviour to an object at runtime by wrapping it in another object with the same interface, which does its extra work and forwards to the wrapped one; wrappers can be stacked in any order.
> *Example:* `Caramel(Milk(Espresso))` costs 100 + 20 + 30.

> [!DEF] Facade pattern
> A structural pattern that puts one simple class in front of a group of subsystem classes, offering a few high-level operations so clients do not have to coordinate the subsystem themselves.

## Why structural patterns exist

They are about how objects are *wrapped and combined* to form larger structures. Several look similar in code (an object holding another object of a related type); the difference is *intent*. Learn the intent and you will name them correctly.

> [!KEY]
> Ask two questions about any wrapper: (1) Does it expose the *same* interface as what it wraps? (2) Why does it exist: to convert, to enhance, to guard, or to simplify? The answers name the pattern.

## Adapter

**Intent**: make an existing class fit an interface it does not implement. Like a travel plug adapter.

```cpp
class PaymentGateway {                              // what our code expects
public:
    virtual bool pay(const std::string& user, long long paise) = 0;
    virtual ~PaymentGateway() = default;
};

class LegacyStripeClient {                          // third-party, cannot change
public:
    int makeCharge(double rupees, const char* customerId) { return 200; }
};

class StripeAdapter : public PaymentGateway {
    LegacyStripeClient client_;
public:
    bool pay(const std::string& user, long long paise) override {
        return client_.makeCharge(paise / 100.0, user.c_str()) == 200;
    }
};
```

The adapter translates names, units and return types. It changes the *interface*, not the behaviour.

```diagram
{"type":"flow","title":"Adapter: our interface on their class","gap":[230,92],"nodes":[
 {"id":"cs","label":"CheckoutService","sub":"gateway.pay(user, paise)","kind":"actor","col":0,"row":0},
 {"id":"pg","label":"«interface» PaymentGateway","sub":"pay(user, paise) = 0","col":1,"row":0},
 {"id":"ad","label":"StripeAdapter","sub":"paise → rupees, 200 → true","col":1,"row":1,"hl":true},
 {"id":"lg","label":"LegacyStripeClient","sub":"makeCharge(rupees, id)","kind":"external","col":1,"row":2}],
 "edges":[{"from":"cs","to":"pg","label":"uses"},{"from":"ad","to":"pg","label":"implements","style":"dashed"},{"from":"ad","to":"lg","label":"has-a, translates"}],
 "caption":"Checkout never sees Stripe's names or units; the adapter is the only class that knows both worlds."}
```

> [!ANALOGY]
> A travel plug adapter: the laptop charger (client) and the wall socket (third-party) both stay exactly as they are. The adapter changes the *shape*, never the electricity.

## Decorator

**Intent**: add responsibilities to an object dynamically by wrapping it in an object with the *same* interface. Wrappers stack.

```cpp
class Coffee {
public:
    virtual double cost() const = 0;
    virtual std::string desc() const = 0;
    virtual ~Coffee() = default;
};
class Espresso : public Coffee {
public:
    double cost() const override { return 100; }
    std::string desc() const override { return "Espresso"; }
};
class AddOn : public Coffee {                       // base decorator
protected:
    std::unique_ptr<Coffee> inner_;
public:
    explicit AddOn(std::unique_ptr<Coffee> c) : inner_(std::move(c)) {}
};
class Milk : public AddOn {
public:
    using AddOn::AddOn;
    double cost() const override { return inner_->cost() + 20; }
    std::string desc() const override { return inner_->desc() + " + milk"; }
};
class Caramel : public AddOn {
public:
    using AddOn::AddOn;
    double cost() const override { return inner_->cost() + 30; }
    std::string desc() const override { return inner_->desc() + " + caramel"; }
};

// auto c = std::make_unique<Caramel>(std::make_unique<Milk>(std::make_unique<Espresso>()));
// c->cost() == 150, c->desc() == "Espresso + milk + caramel"
```

Without Decorator, every combination would need a subclass (`EspressoWithMilkAndCaramel`). Real uses: buffered or compressed streams, logging or retry wrappers around a service.

```diagram
{"type":"sequence","title":"Decorator: cost() travels through the wrappers","gap":170,"actors":["Caramel","Milk","Espresso"],"reveal":true,"messages":[
 {"from":"Caramel","to":"Milk","label":"inner_->cost()","why":"The outermost wrapper cannot answer alone; it asks what it wraps."},
 {"from":"Milk","to":"Espresso","label":"inner_->cost()","why":"Milk does the same. Each layer only knows 'a Coffee', not what is inside it."},
 {"from":"Espresso","to":"Milk","label":"100","why":"The real component answers."},
 {"from":"Milk","to":"Caramel","label":"100 + 20 = 120","why":"On the way back, each wrapper adds its own behaviour."},
 {"note":"Caramel returns 120 + 30 = 150","over":["Caramel","Milk"],"hl":true,"why":"Stacking order is a runtime choice; no EspressoWithMilkAndCaramel class needed."}]}
```

## Facade

**Intent**: give a simple, unified entry point to a complex subsystem.

```cpp
class Inventory { public: bool reserve(int) { return true; } };
class Payment   { public: bool charge(int)  { return true; } };
class Shipping  { public: void schedule(int) {} };

class OrderFacade {
    Inventory inv_; Payment pay_; Shipping ship_;
public:
    bool placeOrder(int orderId) {
        if (!inv_.reserve(orderId)) return false;
        if (!pay_.charge(orderId))  return false;
        ship_.schedule(orderId);
        return true;
    }
};
```

The subsystem classes still exist for advanced users. Facade reduces coupling between clients and many internals.

```diagram
{"type":"flow","title":"Facade: one door into the subsystem","gap":[175,90],"nodes":[
 {"id":"cl","label":"Client","sub":"placeOrder(42)","kind":"actor","col":0,"row":1},
 {"id":"f","label":"OrderFacade","sub":"placeOrder(id)","col":1,"row":1,"hl":true},
 {"id":"i","label":"Inventory","sub":"reserve(id)","col":2,"row":0},
 {"id":"p","label":"Payment","sub":"charge(id)","col":2,"row":1},
 {"id":"s","label":"Shipping","sub":"schedule(id)","col":2,"row":2}],
 "edges":[{"from":"cl","to":"f","label":"uses"},{"from":"f","to":"i","label":"1"},{"from":"f","to":"p","label":"2"},{"from":"f","to":"s","label":"3"}],
 "groups":[{"label":"Subsystem","nodes":["i","p","s"]}],
 "caption":"The client knows one class; the order of the three calls lives in exactly one place."}
```

## Proxy

> [!DEF] Proxy pattern
> A structural pattern in which a stand-in object with the same interface as a real object sits in front of it and controls access to it, for example by creating it lazily, checking permissions, caching results or hiding a network call.

**Intent**: a stand-in with the *same* interface that *controls access* to the real object.

- **Virtual proxy**: lazy-load an expensive object on first use.
- **Protection proxy**: check permissions before forwarding.
- **Remote proxy**: hide a network call behind a local-looking object (RPC stubs).
- **Caching proxy**: return cached results.

```cpp
class Image { public: virtual void show() = 0; virtual ~Image() = default; };
class RealImage : public Image {
public:
    explicit RealImage(const std::string& f) { /* expensive disk load */ }
    void show() override {}
};
class LazyImage : public Image {
    std::string file_;
    std::unique_ptr<RealImage> real_;
public:
    explicit LazyImage(std::string f) : file_(std::move(f)) {}
    void show() override {
        if (!real_) real_ = std::make_unique<RealImage>(file_);
        real_->show();
    }
};
```

`std::shared_ptr` is itself a kind of smart proxy for a raw pointer.

**Decorator vs Proxy**: same shape. Decorator *adds behaviour* and is usually composed by the client, often stacked. Proxy *controls access* to one subject and often manages its lifecycle.

```diagram
{"type":"sequence","title":"Virtual proxy: pay for loading only once","gap":170,"actors":["Client","LazyImage","RealImage"],"reveal":true,"messages":[
 {"from":"Client","to":"LazyImage","label":"LazyImage(\"cat.png\")","why":"Construction is cheap: only the file name is stored."},
 {"from":"Client","to":"LazyImage","label":"show()  (first)","why":"The first real use arrives."},
 {"from":"LazyImage","to":"RealImage","label":"make_unique<RealImage>(file)","hl":true,"why":"Only now is the expensive disk load paid."},
 {"from":"LazyImage","to":"RealImage","label":"show()","why":"Then the call is forwarded."},
 {"from":"Client","to":"LazyImage","label":"show()  (again)","why":"real_ is already set, so no reload."},
 {"from":"LazyImage","to":"RealImage","label":"show()","why":"Pure forwarding. The client never knew a proxy was involved."}]}
```

> [!PITFALL] Thread-unsafe lazy proxy
> `if (!real_) real_ = ...` races if two threads call `show()` first at the same time: both load, one leaks or is destroyed mid-use. Guard it with `std::call_once` or a mutex when the proxy is shared.

## Composite

> [!DEF] Composite pattern
> A structural pattern that arranges objects into a tree where single items (leaves) and groups of items (composites) share one interface, so client code can treat one item and a whole group in exactly the same way.
> *Example:* calling `size()` on a `File` or on a `Folder`, which sums its children.

**Intent**: treat individual objects and groups of objects uniformly through a tree.

```cpp
class FsNode {
public:
    virtual long long size() const = 0;
    virtual ~FsNode() = default;
};
class File : public FsNode {
    long long bytes_;
public:
    explicit File(long long b) : bytes_(b) {}
    long long size() const override { return bytes_; }
};
class Folder : public FsNode {
    std::vector<std::unique_ptr<FsNode>> kids_;
public:
    void add(std::unique_ptr<FsNode> n) { kids_.push_back(std::move(n)); }
    long long size() const override {
        long long s = 0;
        for (auto& k : kids_) s += k->size();   // recursion through the tree
        return s;
    }
};
```

Client code calls `size()` without caring whether it holds a file or a folder. Uses: file systems, UI widget trees, org charts, expression trees.

```diagram
{"type":"tree","title":"Composite: size() of the root folder","root":{"id":"root","label":"/ (Folder)","children":[
  {"id":"docs","label":"docs (Folder)","children":[{"id":"a","label":"a.pdf 300"},{"id":"b","label":"b.txt 20"}]},
  {"id":"img","label":"img.png 500"}]},
 "steps":[
  {"hl":["root"],"note":"Client calls root->size(). It does not know or care that root is a Folder."},
  {"hl":["docs","a","b"],"labels":{"docs":"docs = 320"},"note":"Folder::size() recurses: docs sums its children 300 + 20."},
  {"hl":["img"],"labels":{"docs":"docs = 320"},"note":"A File answers directly: 500."},
  {"ok":["root"],"labels":{"docs":"docs = 320","root":"/ = 820"},"note":"Root sums 320 + 500 = 820. Same call, any depth of tree."}]}
```

## Cheat sheet

| Pattern | Same interface as wrapped? | Purpose |
|---|---|---|
| Adapter | No (converts) | make incompatible interface fit |
| Decorator | Yes | add behaviour, stackable |
| Proxy | Yes | control access, lazy, remote, cache |
| Facade | New simpler one | simplify a subsystem |
| Composite | Yes (leaf and group) | part-whole trees |

> [!DEEP] Class adapters, static decorators, proxy objects in the standard library, Composite trade-offs
> - **Object vs class adapter**: the adapter above *holds* the adaptee (object adapter). A class adapter inherits privately from the adaptee and publicly from the target interface (`class StripeAdapter : public PaymentGateway, private LegacyStripeClient`). It can override the adaptee's virtuals and avoids an extra object, but binds to one concrete adaptee type. Object adapters are the default.
> - **Static decorators**: when the stack is known at compile time, mixins avoid virtual hops and heap nodes: `template<class Base> struct Logged : Base { auto send(auto&&... a) { log(); return Base::send(a...); } };` then `using Client = Retrying<Logged<HttpClient>>;`. Each layer inlines; you lose runtime reconfiguration.
> - **Cost of deep wrappers**: each dynamic decorator adds one indirect call and one heap allocation; for I/O wrappers this is noise, in a tight inner loop it blocks inlining (the compiler cannot see through `inner_->cost()` unless it can devirtualise, e.g. with `final` classes and LTO).
> - **Proxies in the standard library**: `std::vector<bool>::reference` is a proxy for one bit (which is why `auto x = v[0];` gives a proxy, not a `bool&`, a famous gotcha). `std::shared_ptr` and `std::unique_ptr` are smart-reference proxies; `std::function` is an adapter that makes any callable fit one call signature (type erasure, typically with small-buffer optimisation for small callables).
> - **Composite: transparency vs safety** (GoF discussion): putting `add()/remove()` on the base `FsNode` lets clients treat everything uniformly but makes `File::add` a runtime error (an LSP smell). Putting them only on `Folder` is type-safe but forces a downcast when building trees. Modern C++ usually picks safety, or models the tree as `std::variant<File, Folder>` and visits it.
> - **Facade vs Mediator**: a Facade is one-way (clients call into the subsystem, subsystem classes do not know it). A Mediator is two-way: colleagues talk *through* it and it coordinates them.

> [!REMEMBER]
> - Adapter converts, Decorator enhances, Proxy guards, Facade simplifies, Composite unifies one and many.
> - Decorator and Proxy share a shape (same interface, holds an inner object); only intent differs.
> - Decorators beat subclass explosions because wrappers compose at runtime in any order.

### Interview angle

The most common trap is "Decorator vs Proxy vs Adapter". Answer with intent: adapter converts, decorator enhances, proxy guards. Coffee add-ons and stream wrappers are the classic decorator examples; file system is the classic composite.

> [!INTERVIEW]
> In an LLD round, reach for these by name: "Payment providers go behind an Adapter per vendor; retries and metrics are Decorators on the gateway; the checkout controller talks to an OrderFacade." Three patterns, one sentence, and each is justified by a concrete need.

### Check yourself
- Adapter vs Decorator? :: Adapter converts one interface into another; Decorator keeps the same interface and adds behaviour.
- Decorator vs Proxy? :: Same structure, different intent: Decorator adds responsibilities and stacks; Proxy controls access (lazy, protection, remote, caching).
- What problem does Composite solve? :: Treating single objects and groups uniformly in a part-whole tree, like files and folders.
- What does a Facade do? :: Provides one simple interface over a complex subsystem, reducing client coupling to internals.

### Flashcards
- Adapter analogy :: Travel plug adapter.
- Decorator classic example :: Coffee with stacked add-ons, or wrapped I/O streams.
- Four proxy kinds :: Virtual (lazy), protection, remote, caching.
- Composite examples :: File system, UI trees, org charts, expression trees.
- Why Decorator beats subclassing for add-ons :: Avoids a subclass for every combination; wrappers compose at runtime.
- Facade vs Adapter :: Facade simplifies many classes into one new interface; Adapter makes one class match an existing interface.

# Behavioral patterns I: Strategy, Observer, Command
<!-- mins: 12 | tags: patterns, behavioral, strategy, observer, command -->

> [!TLDR]
> Behavioral patterns turn behaviour into objects. **Strategy**: swap an algorithm behind one interface. **Observer**: a subject notifies many subscribers without knowing them. **Command**: a request becomes an object you can queue, log, retry or undo. Together they cover "which algorithm?", "who needs to know?" and "how do I undo?" in almost every LLD round.

> [!DEF] Behavioral pattern
> A design pattern about how objects share responsibilities and communicate, usually by turning a piece of behaviour (an algorithm, a notification, a request) into its own object so it can be swapped, queued or extended.

> [!DEF] Strategy pattern
> A behavioral pattern that puts each of several interchangeable algorithms in its own class behind one common interface, so the object that uses an algorithm can be given or switched to any of them at runtime.
> *Example:* a parking fee calculator holding a `PricingStrategy` that may be `HourlyPricing` or `WeekendPricing`.

> [!DEF] Observer pattern
> A behavioral pattern in which a subject keeps a list of subscribed observer objects and automatically calls each of them when its state changes, without knowing what the observers do. Also called in-process publish-subscribe.
> *Example:* a stock ticker notifying an alert service and a dashboard on every price change.

> [!DEF] Command pattern
> A behavioral pattern that packages a request (what to do, on which object, with which arguments) into an object with an `execute()` method, so requests can be queued, logged, retried or undone.

## Why behavioral patterns exist

They are about *how objects distribute responsibility and communicate*. Each one turns some piece of behaviour (an algorithm, a notification, a request) into an object so it can be swapped, queued or extended without editing the caller.

## Strategy

**Intent**: define a family of interchangeable algorithms behind one interface and choose one at runtime.

Analogy: getting to the airport by cab, metro or bike. The goal is the same; the route strategy differs.

```cpp
class PricingStrategy {
public:
    virtual double price(double hours) const = 0;
    virtual ~PricingStrategy() = default;
};
class HourlyPricing : public PricingStrategy {
public:
    double price(double h) const override { return 40 * h; }
};
class WeekendPricing : public PricingStrategy {
public:
    double price(double h) const override { return 60 * h; }
};

class ParkingFeeCalculator {
    std::unique_ptr<PricingStrategy> strategy_;
public:
    explicit ParkingFeeCalculator(std::unique_ptr<PricingStrategy> s) : strategy_(std::move(s)) {}
    void setStrategy(std::unique_ptr<PricingStrategy> s) { strategy_ = std::move(s); }
    double fee(double hours) const { return strategy_->price(hours); }
};
```

Lightweight C++ alternative: store a `std::function<double(double)>`. Use a full interface when a strategy has several methods or its own state.

```diagram
{"type":"flow","title":"Strategy: the calculator holds an algorithm, not an if/else","gap":[210,90],"nodes":[
 {"id":"c","label":"ParkingFeeCalculator","sub":"fee(hours), setStrategy()","col":0,"row":0},
 {"id":"m","label":"main() / config","sub":"chooses one","kind":"note","col":1,"row":0},
 {"id":"s","label":"«interface» PricingStrategy","sub":"price(hours) = 0","col":0.5,"row":1,"hl":true},
 {"id":"h","label":"HourlyPricing","sub":"40 × h","col":0,"row":2},
 {"id":"w","label":"WeekendPricing","sub":"60 × h","col":1,"row":2}],
 "edges":[{"from":"c","to":"s","label":"has-a"},{"from":"h","to":"s","label":"implements","style":"dashed"},{"from":"w","to":"s","label":"implements","style":"dashed"},{"from":"m","to":"c","label":"injects"}],
 "caption":"A new pricing rule is a new class; ParkingFeeCalculator never changes (OCP via composition)."}
```

> [!KEY]
> Strategy is the pattern you will use most in LLD interviews. Whenever you hear "different ways to compute X" (pricing, spot allocation, split rules, scheduling), put X behind an interface and inject it.

**Use when**: pricing, sorting, routing, payment methods, matching algorithms, elevator scheduling. Any `if/else` on "which algorithm" is a candidate.

## Observer

**Intent**: one-to-many dependency; when the subject changes, all registered observers are notified automatically. Also called publish-subscribe (in-process).

Analogy: a YouTube channel and its subscribers. The channel does not know what each subscriber does with the notification.

```cpp
class StockObserver {
public:
    virtual void onPrice(const std::string& sym, double p) = 0;
    virtual ~StockObserver() = default;
};

class StockTicker {
    std::vector<StockObserver*> obs_;              // non-owning
public:
    void subscribe(StockObserver* o) { obs_.push_back(o); }
    void unsubscribe(StockObserver* o) {
        obs_.erase(std::remove(obs_.begin(), obs_.end(), o), obs_.end());
    }
    void setPrice(const std::string& sym, double p) {
        auto snapshot = obs_;                      // safe if a callback unsubscribes
        for (auto* o : snapshot) o->onPrice(sym, p);
    }
};

class AlertService : public StockObserver {
public:
    void onPrice(const std::string& s, double p) override {
        if (p > 1000) std::cout << s << " crossed 1000\n";
    }
};
```

**Pitfalls**: dangling observers (an observer destroyed without unsubscribing). Use `weak_ptr` or RAII subscription tokens. Notification order is not guaranteed by design. A slow observer blocks the subject unless notifications are queued. Modifying the observer list during iteration is a classic bug, hence the snapshot.

```diagram
{"type":"sequence","title":"Observer: one setPrice, many reactions","gap":170,"actors":["StockTicker","AlertService","Dashboard"],"reveal":true,"messages":[
 {"from":"AlertService","to":"StockTicker","label":"subscribe(this)","why":"Observers register themselves; the ticker stores only StockObserver pointers."},
 {"from":"Dashboard","to":"StockTicker","label":"subscribe(this)","why":"A second, unrelated observer. The ticker does not know either concrete type."},
 {"from":"StockTicker","to":"StockTicker","label":"setPrice(\"INFY\", 1020): snapshot = obs_","hl":true,"why":"Copy the list first, so a callback that unsubscribes cannot invalidate the loop."},
 {"from":"StockTicker","to":"AlertService","label":"onPrice(\"INFY\", 1020)","why":"Alert crosses its 1000 threshold and prints."},
 {"from":"StockTicker","to":"Dashboard","label":"onPrice(\"INFY\", 1020)","why":"Dashboard redraws. Both ran synchronously on the ticker's thread: a slow observer delays everyone."}]}
```

> [!PITFALL] The dangling observer
> `obs_` holds raw pointers. If `Dashboard` is destroyed without calling `unsubscribe`, the next `setPrice` calls a method on freed memory. Return an RAII subscription token whose destructor unsubscribes, or store `std::weak_ptr` and skip expired ones.

**Use when**: UI events, notification fan-out (booking confirmed: email, SMS, analytics), cache invalidation, elevator display panels.

## Command

**Intent**: wrap a request as an object, so you can queue it, log it, retry it, or undo it.

Analogy: a restaurant order slip. The waiter does not cook; the slip carries everything the kitchen needs, and slips can be queued or cancelled.

```cpp
class Command {
public:
    virtual void execute() = 0;
    virtual void undo() = 0;
    virtual ~Command() = default;
};

class TextEditor {
public:
    std::string text;
};

class InsertCommand : public Command {
    TextEditor& ed_;
    std::string s_;
public:
    InsertCommand(TextEditor& e, std::string s) : ed_(e), s_(std::move(s)) {}
    void execute() override { ed_.text += s_; }
    void undo() override { ed_.text.erase(ed_.text.size() - s_.size()); }
};

class History {
    std::vector<std::unique_ptr<Command>> done_;
public:
    void run(std::unique_ptr<Command> c) { c->execute(); done_.push_back(std::move(c)); }
    void undo() {
        if (done_.empty()) return;
        done_.back()->undo();
        done_.pop_back();
    }
};
```

Redo is a second stack: popped commands move there and are re-executed on redo; any new command clears it.

```diagram
{"type":"array","title":"Undo and redo stacks (text starts empty)","rows":[{"label":"done","cells":["","","",""]},{"label":"redo","cells":["","","",""]},{"label":"text","cells":["\"\""],"indices":false}],
 "note":"Empty editor, both stacks empty.",
 "steps":[
  {"rows":[{"label":"done","cells":["Ins Hi","","",""],"hl":[0]},{"label":"redo","cells":["","","",""]},{"label":"text","cells":["\"Hi\""],"indices":false}],"note":"run(Insert \"Hi\"): execute, push onto done."},
  {"rows":[{"label":"done","cells":["Ins Hi","Ins !","",""],"hl":[1]},{"label":"redo","cells":["","","",""]},{"label":"text","cells":["\"Hi!\""],"indices":false}],"note":"run(Insert \"!\"): text is now \"Hi!\"."},
  {"rows":[{"label":"done","cells":["Ins Hi","","",""]},{"label":"redo","cells":["Ins !","","",""],"hl":[0]},{"label":"text","cells":["\"Hi\""],"indices":false}],"note":"undo(): pop \"!\", call its undo(), push it onto redo."},
  {"rows":[{"label":"done","cells":["Ins Hi","Ins !","",""],"hl":[1]},{"label":"redo","cells":["","","",""]},{"label":"text","cells":["\"Hi!\""],"indices":false}],"note":"redo(): pop from redo, execute() again, push back onto done."},
  {"rows":[{"label":"done","cells":["Ins Hi","Ins !","Ins ?",""],"hl":[2]},{"label":"redo","cells":["","","",""],"bad":[0]},{"label":"text","cells":["\"Hi!?\""],"indices":false}],"note":"A brand-new command always clears redo: the old future no longer applies."}]}
```

> [!ANALOGY]
> Ctrl+Z is a stack of order slips. Undo takes the top slip, reverses it, and puts it on a second pile; redo takes it back. Writing a new slip throws away the second pile.

**Use when**: undo/redo, job queues, transactional operations, macro recording, remote controls with configurable buttons.

## Choosing between them

| Situation | Pattern |
|---|---|
| Swap the algorithm | Strategy |
| Many parties react to one event | Observer |
| Treat an action as data (queue, log, undo) | Command |

> [!DEEP] std::function strategies, thread-safe observers, and commands as the basis of event sourcing
> - **Strategy cost models**: a virtual interface costs one indirect call; `std::function` costs an indirect call plus possible heap allocation for large captures (libstdc++ and libc++ store small callables inline, roughly 16 bytes, via small-buffer optimisation). A template parameter (`template<class Pricing>`) inlines completely but fixes the choice at compile time: the "policy-based design" of Alexandrescu's *Modern C++ Design* (2001).
> - **Thread-safe Observer**: protect `obs_` with a mutex, but never hold the lock while calling observers (a callback that subscribes would self-deadlock, and a slow one blocks publishers). Copy the list under the lock, release, then notify. For lifetime, store `weak_ptr<StockObserver>` and `lock()` each before calling; an observer being destroyed concurrently then simply drops out. Libraries such as Boost.Signals2 implement exactly this, including disconnect-on-destruction tokens.
> - **Synchronous vs asynchronous**: in-process Observer is synchronous by default. Put a queue between subject and observers and you have an event bus; across processes it becomes Kafka/SNS pub-sub, with the new problems of ordering, at-least-once delivery and idempotent handlers.
> - **Undo strategies**: a Command can store the inverse operation (compact, but every command must be invertible) or a *memento* snapshot of prior state (simple, memory-heavy). Editors combine them and coalesce small commands (typing a word is one undo step).
> - **Commands as data** are the core of *event sourcing* and write-ahead logs: persist the command/event stream and rebuild state by replaying it. Making `execute()` idempotent and serialisable is what lets job queues retry safely.

> [!REMEMBER]
> - Strategy: algorithm behind an interface, injected and swappable; replaces if/else on "which algorithm".
> - Observer: subject keeps a list of interfaces and notifies on change; watch lifetimes, iterate a snapshot, beware slow observers.
> - Command: request as object with execute/undo; undo stack plus redo stack, and any new command clears redo.

### Interview angle

Strategy appears in nearly every LLD (pricing, payment, spot allocation). Observer appears whenever the prompt says "notify". Command is the go-to answer for "how would you implement undo?". Expect follow-ups on observer lifetime and thread safety.

> [!INTERVIEW]
> Listen for trigger words: "different ways to..." means Strategy, "notify / when X happens" means Observer, "undo / queue / retry / audit" means Command. Saying the pattern name the moment you hear the trigger shows fluency.

### Check yourself
- What is the intent of Strategy? :: Encapsulate interchangeable algorithms behind one interface and select one at runtime.
- What is the intent of Observer? :: Let many observers subscribe to a subject and be notified automatically when it changes.
- How would you implement undo/redo? :: Command objects with execute and undo, an undo stack of executed commands and a redo stack cleared on new commands.
- Name two Observer pitfalls. :: Dangling observers after destruction, and modifying the observer list during notification (also slow observers blocking).

### Flashcards
- Strategy lightweight C++ form :: A `std::function` member.
- Observer other name :: Publish-subscribe (in-process).
- Command analogy :: A restaurant order slip.
- Command enables :: Queueing, logging, retry, undo/redo.
- Safe observer iteration :: Iterate over a snapshot copy of the observer list.
- Strategy smell it replaces :: if/else choosing between algorithms.

# Behavioral patterns II: State, Chain of Responsibility, Template Method, Iterator
<!-- mins: 12 | tags: patterns, behavioral, state, chain, template-method, iterator -->

> [!TLDR]
> **State**: an object delegates to a state object, and states trigger their own transitions, so `switch(state)` disappears. **Chain of Responsibility**: a request walks a chain of handlers until one takes it (middleware, approvals). **Template Method**: the base fixes the algorithm's order, subclasses fill in steps (NVI). **Iterator**: traverse without exposing internals; STL iterators are the pattern.

> [!DEF] State pattern
> A behavioral pattern in which an object delegates its behaviour to a separate state object, one class per state, and the state objects themselves switch the owner to the next state; this replaces `switch(state)` blocks in every method.
> *Example:* a vending machine whose `insertCoin()` does different things in `Idle`, `HasCoin` and `SoldOut`.

> [!DEF] Chain of Responsibility pattern
> A behavioral pattern that passes a request along a linked sequence of handler objects; each handler either deals with the request or forwards it to the next, so the sender does not need to know which handler will act.
> *Example:* an expense claim going team lead, then manager, then director until someone has authority to approve it.

> [!DEF] Template Method pattern
> A behavioral pattern in which a base class defines the fixed order of an algorithm's steps in one non-virtual method, and subclasses override only the individual steps, never the order.

> [!DEF] Iterator pattern
> A behavioral pattern that provides a separate object for visiting the elements of a collection one by one, so callers can traverse it without knowing how it is stored. C++ STL iterators are this pattern.

## State

**Intent**: let an object change its behaviour when its internal state changes, by delegating to a state object. It looks as if the object changed class.

Analogy: a vending machine's "insert coin" button does different things when idle, when it has a coin, and when sold out.

Without the pattern, every method has a `switch(state)`. With it, each state is a class handling its own transitions.

```diagram
{"type":"graph","title":"Vending machine states","nodes":[{"id":"Idle","x":0,"y":1},{"id":"HasCoin","x":2.5,"y":1},{"id":"SoldOut","x":1.25,"y":2.6}],
 "edges":[{"from":"Idle","to":"HasCoin","w":"insertCoin","directed":true,"bend":30},{"from":"HasCoin","to":"Idle","w":"pressButton, stock > 0","directed":true,"bend":30},{"from":"HasCoin","to":"SoldOut","w":"press, stock = 0","directed":true},{"from":"SoldOut","to":"Idle","w":"refill","directed":true}],
 "steps":[
  {"hl":["Idle"],"note":"Idle: pressButton just prints \"Insert coin first\"; insertCoin moves to HasCoin."},
  {"hl":["HasCoin"],"hlEdges":[["Idle","HasCoin"]],"note":"HasCoin: the same insertCoin button now prints \"Already has coin\". Same call, different behaviour."},
  {"hl":["Idle"],"hlEdges":[["HasCoin","Idle"]],"note":"pressButton dispenses, decrements stock, and the state object itself calls setState(Idle)."},
  {"hl":["SoldOut"],"hlEdges":[["HasCoin","SoldOut"]],"note":"Adding SoldOut is a new class plus one transition, not a new case in every switch."}]}
```

> [!KEY]
> Draw the state graph first (states as nodes, method calls as edges), then make each node a class whose methods implement its outgoing edges. Illegal calls become a one-line "not allowed here" in that state.

```cpp
class VendingMachine;

class State {
public:
    virtual void insertCoin(VendingMachine& m) = 0;
    virtual void pressButton(VendingMachine& m) = 0;
    virtual ~State() = default;
};

class VendingMachine {
    std::unique_ptr<State> state_;
public:
    int stock = 2;
    explicit VendingMachine(std::unique_ptr<State> s) : state_(std::move(s)) {}
    void setState(std::unique_ptr<State> s) { state_ = std::move(s); }
    void insertCoin()  { state_->insertCoin(*this); }
    void pressButton() { state_->pressButton(*this); }
};

class Idle : public State {
public:
    void insertCoin(VendingMachine& m) override;
    void pressButton(VendingMachine&) override { std::cout << "Insert coin first\n"; }
};
class HasCoin : public State {
public:
    void insertCoin(VendingMachine&) override { std::cout << "Already has coin\n"; }
    void pressButton(VendingMachine& m) override {
        --m.stock;
        std::cout << "Dispensed\n";
        m.setState(std::make_unique<Idle>());   // transition
    }
};
void Idle::insertCoin(VendingMachine& m) { m.setState(std::make_unique<HasCoin>()); }
```

Caution: `setState` destroys the current state object while its method is still running. That is safe only if the method does not touch its own members afterwards. A common alternative is to keep all states alive as members and switch a raw pointer.

> [!PITFALL] Deleting `this` mid-call
> In `HasCoin::pressButton`, after `m.setState(...)` the `HasCoin` object is gone. Any later read of a member (or a virtual call on `this`) is use-after-free. Make the transition the last statement, or keep states as long-lived members and switch a pointer.

**State vs Strategy**: identical structure. Strategy is chosen by the client and rarely changes itself; State objects trigger transitions to other states.

**Use when**: elevators (idle, moving up, moving down, maintenance), orders (created, paid, shipped, cancelled), traffic lights, document workflows.

## Chain of Responsibility

**Intent**: pass a request along a chain of handlers; each either handles it or forwards it to the next.

Analogy: a support ticket escalates from bot to agent to manager.

```cpp
class Handler {
    std::unique_ptr<Handler> next_;
public:
    Handler* setNext(std::unique_ptr<Handler> n) { next_ = std::move(n); return next_.get(); }
    virtual bool handle(int amount) {
        return next_ ? next_->handle(amount) : false;
    }
    virtual ~Handler() = default;
};

class TeamLead : public Handler {
public:
    bool handle(int amt) override {
        if (amt <= 1000) { std::cout << "Lead approves\n"; return true; }
        return Handler::handle(amt);
    }
};
class Manager : public Handler {
public:
    bool handle(int amt) override {
        if (amt <= 10000) { std::cout << "Manager approves\n"; return true; }
        return Handler::handle(amt);
    }
};
// auto lead = std::make_unique<TeamLead>(); lead->setNext(std::make_unique<Manager>());
```

```diagram
{"type":"sequence","title":"Chain of Responsibility: a 5000 expense claim","gap":170,"actors":["Client","TeamLead","Manager"],"reveal":true,"messages":[
 {"from":"Client","to":"TeamLead","label":"handle(5000)","why":"The client only knows the head of the chain."},
 {"from":"TeamLead","to":"TeamLead","label":"5000 > 1000: cannot approve","why":"Each handler checks whether the request is within its authority."},
 {"from":"TeamLead","to":"Manager","label":"Handler::handle(5000)","why":"The base class forwards to next_."},
 {"from":"Manager","to":"Manager","label":"5000 ≤ 10000: approve","hl":true,"why":"First suitable handler wins and stops the walk."},
 {"from":"Manager","to":"Client","label":"true","why":"Had nobody approved, the last handler's next_ is null and the base returns false: define that default explicitly."}]}
```

**Use when**: approval workflows, HTTP middleware (auth, then rate limit, then logging), logging levels, ATM cash dispensing by denominations, validation pipelines. Pitfall: a request may fall off the end unhandled; define a default.

## Template Method

**Intent**: a base class defines the skeleton of an algorithm in a non-virtual method; subclasses override specific steps.

```cpp
class DataExporter {
public:
    void exportData() {                  // the template method: fixed order
        auto rows = fetch();
        auto out = format(rows);
        write(out);
    }
    virtual ~DataExporter() = default;
protected:
    virtual std::vector<std::string> fetch() = 0;
    virtual std::string format(const std::vector<std::string>& rows) = 0;
    virtual void write(const std::string& out) { std::cout << out; }   // hook with default
};
class CsvExporter : public DataExporter {
protected:
    std::vector<std::string> fetch() override { return {"a", "b"}; }
    std::string format(const std::vector<std::string>& r) override {
        std::string s;
        for (auto& x : r) s += x + ",";
        return s;
    }
};
```

> [!DEF] Non-Virtual Interface idiom (NVI)
> A C++ idiom in which a class's public functions are non-virtual and call private or protected virtual functions for the customisable steps, so the base class always controls the order, checks and logging around every override.

This is the Non-Virtual Interface (NVI) idiom: public non-virtual entry point, private or protected virtual steps. The base controls order and invariants.

```diagram
{"type":"stack","title":"Template Method: exportData() fixes the order","layers":[
 {"label":"exportData()","sub":"public, non-virtual, in base","tag":"call","hl":true},
 {"label":"1. fetch()","sub":"pure virtual: subclass must"},
 {"label":"2. format(rows)","sub":"pure virtual: subclass must"},
 {"label":"3. write(out)","sub":"hook: default prints"}],
 "side":[{"label":"CsvExporter fills","from":1,"to":3}]}
```

**Template Method vs Strategy**: Template Method varies steps via inheritance (fixed at compile time); Strategy varies the whole algorithm via composition (swappable at runtime).

## Iterator

**Intent**: access the elements of a collection sequentially without exposing its internal structure.

STL iterators *are* this pattern. To make your own collection work with range-for, provide `begin()` and `end()` returning objects that support `*`, prefix `++` and `!=`.

```cpp
class Range {
    int lo_, hi_;
public:
    Range(int lo, int hi) : lo_(lo), hi_(hi) {}
    struct It {
        int v;
        int operator*() const { return v; }
        It& operator++() { ++v; return *this; }
        bool operator!=(const It& o) const { return v != o.v; }
    };
    It begin() const { return {lo_}; }
    It end() const { return {hi_}; }
};
// for (int x : Range(0, 5)) prints 0 1 2 3 4
```

**Use when**: custom trees or graphs that need in-order or BFS traversal, paginated API results, playlists.

## Choosing quickly

| Situation | Pattern |
|---|---|
| Behaviour depends on a lifecycle state with transitions | State |
| Several handlers, first suitable one wins, or a pipeline | Chain of Responsibility |
| Fixed algorithm order, variable steps | Template Method |
| Traverse a structure without exposing it | Iterator |

> [!DEEP] Table-driven and variant state machines, middleware chains, CRTP template methods, iterator invalidation
> - **Alternatives to the State pattern**: for many states with few behaviours, a transition table `std::map<std::pair<State, Event>, State>` is shorter and easier to verify. In modern C++, `std::variant<Idle, HasCoin, SoldOut>` plus `std::visit` gives closed, allocation-free states where the compiler checks every (state, event) pair is handled. Libraries: Boost.MSM, Boost.SML. Use the class-based State pattern when each state carries significant behaviour or data.
> - **Middleware chains** in web frameworks (Express, ASP.NET Core, gRPC interceptors) are Chain of Responsibility where every handler typically *also* calls `next()` and can act before and after it, making it a pipeline rather than first-wins. Order matters: authentication must run before rate-limiting per user.
> - **Static Template Method via CRTP**: `template<class D> struct Exporter { void exportData() { auto r = self().fetch(); self().write(self().format(r)); } D& self() { return static_cast<D&>(*this); } };` gives the same fixed skeleton with zero virtual dispatch; the steps inline. This is how many high-performance libraries get "virtual-like" customisation for free.
> - **NVI rationale** (Herb Sutter, "Virtuality", 2001): keep public functions non-virtual and virtuals private, so the base can add pre/post-conditions, locking or logging around every override in one place.
> - **Iterator categories and invalidation**: input, forward, bidirectional, random access, contiguous (C++20). Algorithms pick faster code paths by category (`std::distance` is O(1) for random access). Mutating a container can invalidate iterators: `vector::push_back` may reallocate and invalidate all; `unordered_map` insert can rehash and invalidate iterators (but not references to elements); `list` and `map` keep other iterators valid. C++20 ranges add sentinels, letting `end()` be a different type from `begin()`.

> [!REMEMBER]
> - State: delegate to a state object; states own their transitions; same shape as Strategy, different intent.
> - Chain of Responsibility: handlers either handle or forward; always define what happens at the end of the chain.
> - Template Method = NVI: base fixes the order, subclasses override steps; Strategy swaps the whole algorithm by composition.

### Interview angle

State is central in Elevator, Vending Machine and ATM designs. Chain of Responsibility answers "design an ATM dispenser" and "design middleware". Expect "State vs Strategy?" and "Template Method vs Strategy?".

> [!INTERVIEW]
> For any device-like prompt (vending machine, ATM, elevator, traffic light), sketch the state graph in the first five minutes. It exposes illegal operations ("press button with no coin") that interviewers love to ask about, and it maps one-to-one onto State classes.

### Check yourself
- State vs Strategy? :: Same structure; Strategy is chosen externally and swapped by the client, State objects drive their own transitions as internal state changes.
- What is the intent of Chain of Responsibility? :: Pass a request along a chain of handlers until one handles it, decoupling sender from receiver.
- What is the Template Method pattern? :: A base class fixes an algorithm's skeleton in a non-virtual method and lets subclasses override individual steps.
- What does a type need for range-for in C++? :: `begin()` and `end()` returning iterators supporting `*`, prefix `++` and `!=`.

### Flashcards
- State pattern examples :: Vending machine, elevator, order lifecycle, traffic light.
- Chain of Responsibility examples :: Approval workflows, HTTP middleware, ATM denomination dispenser.
- NVI idiom :: Public non-virtual function calling protected or private virtual steps.
- Template Method vs Strategy :: Inheritance and fixed skeleton vs composition and swappable whole algorithm.
- Chain pitfall :: Request falling off the end unhandled; add a default handler.
- State transition danger in C++ :: Replacing the current state object while its method runs; do not touch members afterwards.

# UML class diagram basics
<!-- mins: 7 | tags: uml, lld, diagrams -->

> [!TLDR]
> A UML class diagram shows which classes exist and how they relate, using about ten symbols: boxes with `+`/`-`/`#` members, a hollow triangle for inheritance (dashed for implementing an interface), diamonds on the *whole* for aggregation (hollow) and composition (filled), and multiplicities like `1..*`. In interviews, clarity beats notation purity.

> [!DEF] Unified Modeling Language (UML)
> A standard visual notation for describing software designs, with separate diagram types for structure (such as class diagrams) and behaviour (such as sequence and state diagrams).

> [!DEF] Class diagram
> A UML diagram that shows a design's classes and interfaces as boxes listing their attributes and operations, connected by lines whose ends (triangles, diamonds, arrows) say how the classes relate.

> [!DEF] Realization
> The UML relationship between a class and an interface it implements, drawn as a dashed line ending in a hollow triangle at the interface.

> [!DEF] Multiplicity
> A number or range written at the end of a relationship line in UML that says how many objects on that side can be linked to one object on the other side.
> *Example:* `1..*` means "one or more"; `0..1` means "none or one".

## Why it matters

In an LLD interview you have minutes to communicate a design. A class diagram is the shared language for "which classes exist and how they relate". You do not need full UML; you need about ten symbols drawn consistently.

> [!DEF] Sequence diagram
> A UML diagram that shows one scenario as messages passed between objects over time, with each object as a vertical lifeline and time flowing downward.

> [!ANALOGY]
> A class diagram is a city map, not a street-view video. It shows which buildings exist and which roads connect them; it says nothing about the traffic at 9 a.m. (that is what sequence diagrams are for).

## A class box

```text
+----------------------------+
|        ParkingLot          |   name (italic or <<interface>> if abstract)
+----------------------------+
| - floors: List<Floor>      |   attributes
| - name: string             |
+----------------------------+
| + park(v: Vehicle): Ticket |   operations
| + unpark(t: Ticket): double|
| # recompute(): void        |
+----------------------------+
```

Visibility markers: `+` public, `-` private, `#` protected, `~` package. Static members are underlined; abstract names are italic or tagged `<<abstract>>`. Interfaces are tagged `<<interface>>`.

## Relationship arrows

```text
Inheritance      Car ------|>  Vehicle           solid line, hollow triangle
Realization      Card - - -|>  <<PaymentMethod>> dashed line, hollow triangle
Association      Driver ------> Car              solid line, optional arrow
Aggregation      Team <>------ Player            hollow diamond at the whole
Composition      House <#>---- Room              filled diamond at the whole
Dependency       Report - - -> Printer           dashed arrow, temporary use
```

The diamond always sits on the side of the *whole* (the container). The triangle always points to the *parent* or interface.

> [!KEY]
> Two rules fix most mistakes: **triangles point up to the more general thing** (parent or interface), and **diamonds sit on the owner**. Solid line = "is" or "has"; dashed line = "implements" or "uses for a moment".

## Multiplicity

Written at line ends: `1`, `0..1`, `*` (many), `1..*` (at least one).

```text
ParkingLot 1 <#>------ 1..* Floor 1 <#>------ * Spot
```

Read: a parking lot is composed of one or more floors; each floor has many spots; spots die with their floor.

```diagram
{"type":"flow","title":"Multiplicity read left to right","gap":[240,90],"nodes":[
 {"id":"l","label":"ParkingLot","sub":"park(), unpark()","col":0,"row":0},
 {"id":"f","label":"Floor","sub":"findSpot(size)","col":1,"row":0},
 {"id":"s","label":"Spot","sub":"isFree(), assign()","col":1,"row":1,"hl":true}],
 "edges":[{"from":"l","to":"f","label":"has-a  1 → 1..*"},{"from":"f","to":"s","label":"has-a  1 → *"}],
 "caption":"Composition both times: destroying a floor destroys its spots."}
```

## Worked example: library system

```text
          <<interface>>
          Searchable
              ^
              : (realization)
+-----------+ :           +-----------+
|  Library  |<#>-------- *|   Book    |
+-----------+             +-----------+
      1                         1
      |                         |
      * Member  1 ------- 0..5  Loan
```

Library owns books (composition). A member has zero to five loans. Each loan references one book (association). Library realizes `Searchable`.

```diagram
{"type":"flow","title":"Library system as a class diagram","gap":[250,100],"nodes":[
 {"id":"sr","label":"«interface» Searchable","sub":"search(q) = 0","col":0,"row":0},
 {"id":"lib","label":"Library","sub":"addBook(), search(q)","col":0,"row":1,"hl":true},
 {"id":"bk","label":"Book","sub":"isbn, title","col":1,"row":1},
 {"id":"mb","label":"Member","sub":"borrow(b), giveBack(b)","col":0,"row":2},
 {"id":"ln","label":"Loan","sub":"dueDate, isOverdue()","col":1,"row":2}],
 "edges":[{"from":"lib","to":"sr","label":"implements","style":"dashed"},{"from":"lib","to":"bk","label":"has-a (owns) 1 → *"},
 {"from":"mb","to":"ln","label":"has-a 1 → 0..5"},{"from":"ln","to":"bk","label":"uses 1"}],
 "caption":"Dashed = implements an interface; 'owns' marks composition; Loan only refers to a Book it does not own."}
```

## Other diagrams worth knowing by name

- **Sequence diagram**: time flows downward; shows message order between objects for one use case (for example, booking a seat). Useful for explaining a flow.
- **State diagram**: states and transitions, great for elevator or order lifecycles.
- **Use case diagram**: actors and features; useful for listing requirements.

## Pitfalls

- Putting the diamond on the part side. It belongs on the whole.
- Drawing inheritance where a has-a relation is meant.
- Spending ten minutes on perfect notation. Interviewers want clarity, not UML pedantry; label lines in words if unsure.

> [!PITFALL] Inheritance where has-a is meant
> `class Library : public std::vector<Book>` reads as "a library *is a* list of books" and exposes every vector method. Drawn in UML the triangle looks wrong immediately: a library *has* books. Use the diagram as a sanity check on your C++.

> [!DEEP] Mapping UML to C++ and what interviewers actually check
> - **Composition** maps to a value member or `std::unique_ptr` member (lifetime tied to the owner). **Aggregation** maps to a non-owning pointer/reference or `std::weak_ptr` (the part outlives the whole). **Association** is any stored reference; **dependency** is a parameter or local variable used inside one method. Choosing the right C++ ownership type *is* the UML decision.
> - **Navigability**: an arrowhead on an association says which side can reach the other. Bidirectional associations (each side holds the other) are a source of `shared_ptr` cycles; make one direction a `weak_ptr` or a raw observer pointer.
> - **Qualified associations**: `Library [isbn] → 0..1 Book` says the library looks books up by ISBN: in code, `std::unordered_map<Isbn, Book>`. This tiny annotation tells the interviewer your lookup complexity.
> - **UML versions**: UML 2.5.1 (OMG, 2017) is current. In practice, teams use C4 model diagrams for architecture and keep UML class diagrams for local design; tools like PlantUML and Mermaid generate them from text.

> [!REMEMBER]
> - Triangle points to the parent; solid for inheritance, dashed for implementing an interface.
> - Diamond on the whole: hollow = aggregation (parts survive), filled = composition (parts die with the whole).
> - Multiplicities (`1`, `0..1`, `*`, `1..*`) at line ends turn a sketch into a specification.

### Interview angle

You are rarely asked to "draw UML" explicitly, but drawing a quick class diagram after listing entities organizes your thinking and lets the interviewer correct you early. Expect "difference between aggregation and composition in UML?"

> [!INTERVIEW]
> Draw the class diagram *before* coding and talk while you draw: "ParkingLot owns Floors, Floors own Spots, Ticket just refers to a Spot." The interviewer can correct a wrong relationship in ten seconds instead of after twenty minutes of code.

### Check yourself
- Which UML symbol means inheritance? :: Solid line with a hollow triangle pointing to the parent.
- How is realization (implementing an interface) drawn? :: Dashed line with a hollow triangle pointing to the interface.
- Where does the aggregation or composition diamond go? :: On the side of the whole (container), hollow for aggregation, filled for composition.
- What do `+`, `-` and `#` mean? :: Public, private and protected.

### Flashcards
- Multiplicity `1..*` :: One or more.
- Dashed arrow (no triangle) :: Dependency: temporary use.
- Sequence diagram :: Shows message order between objects over time for one scenario.
- State diagram use in LLD :: Elevator, order or vending machine lifecycles.
- Static member in UML :: Underlined.

# How to approach an LLD or machine-coding interview
<!-- mins: 10 | tags: lld, interview, framework -->

> [!TLDR]
> Pass LLD rounds with a fixed seven-step process: **requirements → entities → relationships → classes/interfaces → patterns → code → extensibility review**. Clarify and scope first, put interfaces only at stated variation points, get a runnable happy path early, and finish by showing that new requirements mean *adding* a class, not editing five.

> [!DEF] Functional requirement
> A statement of something the system must do, an observable behaviour or feature.
> *Example:* "a driver can park a car and receive a ticket".

> [!DEF] Non-functional requirement
> A statement of a quality the system must have rather than a feature it offers, such as speed, thread safety, scalability or extensibility.
> *Example:* "two gates must never assign the same spot".

> [!DEF] Entity (domain model)
> A class that represents a real thing or record in the problem domain, holds its data and enforces its rules, as opposed to a service class that coordinates work across several entities.
> *Example:* `Spot`, `Ticket` and `Vehicle` in a parking lot.

> [!DEF] Happy path
> The main, error-free flow through a use case, in which every input is valid and every step succeeds.
> *Example:* a car arrives, a spot is free, the car parks, later leaves and pays.

## The problem

Candidates fail LLD rounds less from lack of knowledge than from lack of process: jumping into code, building a god class, or running out of time with nothing runnable. A fixed framework keeps you calm and visibly structured.

> [!ANALOGY]
> An architect does not pour concrete while the client is still describing the house. Brief, floor plan, structural drawings, then construction, then a walkthrough of "what if we add a floor?". LLD rounds reward the same order.

## The framework

```text
1. Requirements      (5 min)   clarify scope, list functional + non-functional
2. Entities          (5 min)   nouns -> candidate classes
3. Relationships     (3 min)   is-a, has-a, multiplicities
4. Classes/interfaces(7 min)   responsibilities, key methods, variation points
5. Patterns          (2 min)   name where Strategy/Factory/Observer/State fit
6. Code              (30+ min) core flow first, runnable main()
7. Extensibility     (5 min)   walk through 2-3 change scenarios, concurrency
```

```diagram
{"type":"bars","title":"A 60-minute machine-coding round","unit":"min","width":250,"items":[
 {"label":"1. Requirements","value":5},
 {"label":"2. Entities","value":5},
 {"label":"3. Relationships","value":3},
 {"label":"4. Classes","value":7},
 {"label":"5. Patterns","value":2},
 {"label":"6. Code","value":30,"note":"happy path first","hl":true},
 {"label":"7. Extensibility","value":5}],
 "caption":"Twenty-two minutes of design talk make the thirty minutes of code short; aim for a runnable demo by about minute 45."}
```

> [!KEY]
> The marker that matters is "runnable demo by roughly two thirds of the time". Everything before it should make that code short; everything after it should show that the design absorbs change.

## Step 1: requirements

Ask, do not assume. For a parking lot:

- What vehicle types? Spot sizes? Can a bike use a car spot?
- Multiple floors, multiple entry gates?
- Pricing: hourly, flat, by vehicle type?
- Payment modes needed, or just compute the fee?
- Concurrency: can two gates assign spots at once?

Write the agreed list as bullets. Explicitly mark what is *out of scope* (for example, "no reservations"). This protects you from scope creep and shows judgement.

## Step 2: entities

Underline nouns in the requirements: ParkingLot, Floor, Spot, Vehicle, Ticket, Gate, Payment. Discard nouns that are just attributes (colour of car). Verbs become methods: park, unpark, pay.

## Step 3: relationships

Decide is-a vs has-a. Car is-a Vehicle. Floor has Spots (composition). Ticket references a Spot and a Vehicle (association). Note multiplicities. A quick UML sketch helps.

## Step 4: classes and interfaces

For each class, one line of responsibility. Separate:

- **Entities/models**: hold data and invariants (`Spot`, `Ticket`).
- **Services/managers**: orchestrate use cases (`ParkingService`).
- **Strategies**: interchangeable rules (`PricingStrategy`, `SpotAllocationStrategy`).
- **Repositories**: storage (in-memory maps are fine in interviews).

> [!DEF] Repository (data access)
> A class, usually behind an interface, whose only job is to store and fetch one kind of entity, hiding whether the data lives in a database, a file or an in-memory map.
> *Example:* `TicketRepository` with `save(ticket)` and `findById(id)`.

Identify **variation points**: anything the interviewer said "may change" or "more types". Put an interface there.

```diagram
{"type":"flow","title":"The four kinds of classes and who depends on whom","gap":[180,96],"nodes":[
 {"id":"m","label":"main() / Controller","sub":"wires and demos","kind":"actor","col":1,"row":0},
 {"id":"s","label":"ParkingService","sub":"park(), unpark()","col":1,"row":1,"hl":true},
 {"id":"st","label":"«interface» PricingStrategy","sub":"variation point","col":0,"row":2},
 {"id":"r","label":"«interface» TicketRepository","sub":"in-memory map","col":2,"row":2},
 {"id":"e","label":"Entities","sub":"Spot, Ticket, Vehicle","col":1,"row":2}],
 "edges":[{"from":"m","to":"s","label":"uses"},{"from":"s","to":"st","label":"has-a"},{"from":"s","to":"r","label":"has-a"},{"from":"s","to":"e","label":"uses"}],
 "caption":"Services orchestrate; strategies and repositories are injected interfaces; entities hold data and invariants."}
```

## Step 5: patterns

Name them only where they earn their place: Strategy for pricing, Factory for vehicles, Observer for notifications, State for lifecycles, Singleton (carefully) for the lot itself. Pattern-stuffing is penalized as much as no structure.

## Step 6: code

- Start with enums and models, then interfaces, then services, then `main()` demo.
- Get the **happy path running end to end** before handling edge cases.
- Use in-memory storage (`unordered_map`) and simple IDs.
- Keep methods short and names domain-specific.
- Handle errors with return values or exceptions consistently.
- For shared mutable state (seats, spots), add a mutex and say why.

## Step 7: extensibility and review

Walk through scenarios: "Add electric vehicle charging spots", "Add weekend pricing", "Add a second entry gate". Show which single class changes or is added. Mention testing: strategies and repositories are injectable, so unit tests use fakes.

## Worked mini example: what to say in the first two minutes

"Let me confirm requirements. We support bikes, cars and trucks; spots are small, medium and large; a vehicle can park in a spot of its size or larger. Multiple floors and gates. Fee is hourly and depends on vehicle type, and pricing should be extensible. I will keep payment out of scope unless you want it. Concurrency matters because gates operate in parallel. Sound right?"

That one paragraph demonstrates clarification, scoping, extensibility awareness and concurrency awareness.

## Common mistakes

- Coding before agreeing on requirements.
- One giant `ParkingLot` class with all logic.
- Type switches instead of polymorphism (`if (vehicle.type == "car")` scattered everywhere).
- No runnable demo at the end.
- Ignoring concurrency in booking-type problems.
- Using inheritance for roles that change (a `User` who becomes `Admin`); model roles as data or composition.

> [!PITFALL] The god class
> If one class has `park`, `unpark`, `calculateFee`, `printReceipt`, `sendSms` and a 200-line `switch`, you have rebuilt the problem SOLID exists to prevent. Split by responsibility the moment a class needs a second reason to change.

> [!DEEP] What strong candidates do differently
> - **They state invariants**: "a spot holds at most one vehicle", "a seat is sold at most once", "balances across all users sum to zero". Invariants decide where locks go and which class owns which check, and saying them aloud signals senior thinking.
> - **They separate concurrency from logic**: the domain classes stay single-threaded and testable; a thin service layer takes the lock (or uses per-entity locks/atomics) around the critical section. They can name the critical section precisely ("find free spot + mark occupied must be atomic").
> - **They design for testability without frameworks**: clocks, random number generators and ID generators are injected (`Clock& now`), so fees and expiries are deterministic in tests. Time is the most commonly forgotten hidden dependency.
> - **They make errors explicit**: `std::optional<Ticket>` for "no spot", `std::expected<T, Error>` (C++23) or exceptions for real failures, chosen consistently, with enums for error kinds rather than strings.
> - **They budget code**: models and interfaces are written tersely (structs, aggregate init), and effort goes into the one or two algorithms that matter (allocation, booking, settlement).
> - **They close the loop**: at the end they replay the original requirement list and tick each one off against classes, and name two things they would add with more time (persistence, metrics, idempotency keys).

> [!REMEMBER]
> - Seven steps: requirements, entities, relationships, classes/interfaces, patterns, code, extensibility review.
> - Interfaces only at stated variation points; separate entities, services, strategies and repositories.
> - Happy path running end to end with a `main()` demo before edge cases; mention concurrency for shared resources.

### Interview angle

Interviewers often add a requirement mid-way ("now support monthly passes"). This is deliberate: they test whether your design absorbs change. If it requires editing five classes, explain what you would refactor; if it requires adding one strategy, say so explicitly.

> [!INTERVIEW]
> When a new requirement lands, answer in this shape: "That is a new `MonthlyPassPricing` implementing `PricingStrategy`, registered in the factory; `ParkingService` does not change." Name the added class, the interface it implements, and the classes that stay untouched.

### Check yourself
- List the seven steps of the LLD framework. :: Requirements, entities, relationships, classes/interfaces, patterns, code, extensibility review.
- How do you find candidate classes and methods? :: Nouns in requirements become classes (unless mere attributes); verbs become methods.
- What four kinds of classes should you separate? :: Entities/models, services/managers, strategies, repositories.
- What should be running before handling edge cases? :: The happy path end to end with a demo `main()`.

### Flashcards
- First thing in an LLD round :: Clarify requirements and state what is out of scope.
- Variation point :: A place the requirements say may change; put an interface there.
- Pattern stuffing :: Using patterns without need; penalized like no structure.
- Storage in machine coding :: In-memory maps behind a repository interface.
- Mid-round new requirement purpose :: Tests whether the design absorbs change by adding, not editing, classes.
- Roles that change over time :: Model as data or composition, not inheritance.

# Case study: Parking Lot
<!-- mins: 14 | tags: lld, case-study, parking-lot -->

> [!TLDR]
> A parking lot is the canonical LLD warm-up: a `Vehicle` hierarchy, `Floor`s owning `Spot`s, `Ticket`s, and a `ParkingService` that injects a **spot-allocation strategy** and a **pricing strategy**. The one concurrency fact to nail: *find a free spot* and *mark it occupied* must happen in one critical section, or two gates can grab the same spot.

> [!DEF] Race condition
> A bug in which a program's result depends on the unpredictable timing of two or more threads that access the same data, at least one of them writing, without proper coordination.
> *Example:* two gates both see spot M1 free and both assign it.

> [!DEF] Mutex
> Short for "mutual exclusion": a lock object that at most one thread can hold at a time; other threads that try to take it wait until it is released.
> *Example:* `std::lock_guard<std::mutex> g(mu_);` holds `mu_` until the end of the scope.

> [!DEF] Critical section
> A stretch of code that touches shared data and must run as one indivisible step, with no other thread able to run it (or interfere with that data) at the same time; usually guarded by a mutex.

> [!DEF] Check-then-act race
> A race condition in which a thread checks a condition ("is the spot free?") and later acts on it ("mark it occupied"), but another thread changes the data in between, so the action is based on a stale check.

> [!ANALOGY]
> Think of the attendant at a real garage: one clipboard of free spots, one rule card for where to send each vehicle, one price chart at the exit. The clipboard is `ParkingService`'s state, the rule card is the allocation strategy, the price chart is the pricing strategy, and only one attendant may write on the clipboard at a time (the mutex).

## Requirements (agreed)

- Multiple floors; each floor has spots of size Small, Medium, Large.
- Vehicles: Bike (needs Small+), Car (Medium+), Truck (Large).
- Park: assign a free compatible spot, issue a ticket. Unpark: free the spot, compute the fee.
- Fee depends on duration and vehicle type; pricing must be extensible.
- Spot-allocation rule should be swappable (nearest first, fill lowest floor first).
- Multiple gates may park concurrently: never assign one spot twice.
- Out of scope: reservations, payment gateways, sensors.

## Entities and relationships

```text
ParkingLot 1 <#>-- 1..* Floor 1 <#>-- * Spot
Vehicle <|-- Bike, Car, Truck
Ticket --> Vehicle, Spot (association), entry time
ParkingService uses SpotAllocationStrategy, PricingStrategy
```

| Class | Responsibility |
|---|---|
| `Vehicle` (+ subclasses) | plate, required spot size |
| `Spot` | id, size, occupied flag |
| `Floor` | owns spots |
| `Ticket` | ticket id, vehicle, spot, entry time |
| `SpotAllocationStrategy` | choose a free spot |
| `PricingStrategy` | compute fee |
| `ParkingService` | orchestrates park/unpark, owns active tickets, thread safety |

```diagram
{"type":"flow","title":"Parking lot class diagram","gap":[180,92],"nodes":[
 {"id":"svc","label":"ParkingService","sub":"park(v), unpark(id)","col":1,"row":0,"hl":true},
 {"id":"al","label":"«interface» SpotAllocation","sub":"find(floors, v) = 0","col":0,"row":1},
 {"id":"pr","label":"«interface» PricingStrategy","sub":"fee(v, hours) = 0","col":2,"row":1},
 {"id":"fl","label":"Floor","sub":"number, spots","col":1,"row":1},
 {"id":"lf","label":"LowestFloorFirst","sub":"tightest fit","col":0,"row":2},
 {"id":"sp","label":"Spot","sub":"fits(v), occupied","col":1,"row":2},
 {"id":"hp","label":"HourlyPricing","sub":"rate × ceil(h)","col":2,"row":2},
 {"id":"tk","label":"Ticket","sub":"id, vehicle, spot, entry","col":0,"row":3},
 {"id":"vh","label":"«abstract» Vehicle","sub":"needs(), type()","col":1,"row":3},
 {"id":"bct","label":"Bike, Car, Truck","sub":"needs(): S, M, L","col":2,"row":3}],
 "edges":[{"from":"svc","to":"al","label":"has-a"},{"from":"svc","to":"pr","label":"has-a"},{"from":"svc","to":"fl","label":"has-a 1..*"},
 {"from":"lf","to":"al","label":"implements","style":"dashed"},{"from":"hp","to":"pr","label":"implements","style":"dashed"},{"from":"fl","to":"sp","label":"has-a *"},
 {"from":"tk","to":"sp","label":"uses"},{"from":"tk","to":"vh","label":"uses"},{"from":"bct","to":"vh","label":"inherits"}],
 "caption":"Two dashed arrows are the two variation points; everything else is plain data owned by the service."}
```

## Key design decisions

- **Size compatibility as ordering**: enum values Small < Medium < Large; a vehicle fits if `spot.size >= vehicle.size`. Adding an `ElectricCar` needs only a subclass.
- **Strategy** for allocation and pricing (OCP).
- **One mutex** in `ParkingService` around find-and-occupy so two gates cannot grab the same spot. Per-floor locks are an optimization to mention.

```diagram
{"type":"sequence","title":"Two gates, one free Medium spot","gap":170,"actors":["Gate A","ParkingService","Gate B"],"reveal":true,"messages":[
 {"from":"Gate A","to":"ParkingService","label":"park(Car KA01)","why":"Gate A arrives first and takes mu_."},
 {"from":"Gate B","to":"ParkingService","label":"park(Car KA03)","why":"Gate B arrives a microsecond later and blocks on the same mutex."},
 {"from":"ParkingService","to":"ParkingService","label":"find → 0-M1; occupied = true","hl":true,"why":"Find and occupy happen inside one lock_guard scope: nobody can observe 0-M1 as free in between."},
 {"from":"ParkingService","to":"Gate A","label":"ticket 1","why":"Lock released when park() returns."},
 {"from":"ParkingService","to":"ParkingService","label":"B: find → no Medium+ spot free","why":"B now sees the updated state; 0-M1 is taken."},
 {"from":"ParkingService","to":"Gate B","label":"nullopt (full)","why":"Without the single critical section, both gates could have been handed 0-M1."}]}
```

> [!KEY]
> The bug to name is **check-then-act**: `if (spot.fits(v))` followed later by `spot.occupied = true`. The check is stale the moment another thread can run in between. Any "find then claim" must be atomic.

## Code

```cpp
#include <bits/stdc++.h>
using namespace std;

enum class Size { Small = 0, Medium = 1, Large = 2 };

class Vehicle {
    string plate_;
public:
    explicit Vehicle(string p) : plate_(move(p)) {}
    virtual Size needs() const = 0;
    virtual string type() const = 0;
    const string& plate() const { return plate_; }
    virtual ~Vehicle() = default;
};
class Bike  : public Vehicle { public: using Vehicle::Vehicle; Size needs() const override { return Size::Small; }  string type() const override { return "bike"; } };
class Car   : public Vehicle { public: using Vehicle::Vehicle; Size needs() const override { return Size::Medium; } string type() const override { return "car"; } };
class Truck : public Vehicle { public: using Vehicle::Vehicle; Size needs() const override { return Size::Large; }  string type() const override { return "truck"; } };

struct Spot {
    string id;
    Size size;
    bool occupied = false;
    bool fits(const Vehicle& v) const { return !occupied && size >= v.needs(); }
};

struct Floor {
    int number;
    vector<Spot> spots;
};

struct Ticket {
    int id;
    shared_ptr<Vehicle> vehicle;
    Spot* spot;
    chrono::system_clock::time_point entry;
};

class SpotAllocationStrategy {
public:
    virtual Spot* find(vector<Floor>& floors, const Vehicle& v) = 0;
    virtual ~SpotAllocationStrategy() = default;
};
class LowestFloorFirst : public SpotAllocationStrategy {
public:
    Spot* find(vector<Floor>& floors, const Vehicle& v) override {
        // Prefer the tightest fit on the lowest floor to save big spots.
        for (auto& f : floors) {
            Spot* best = nullptr;
            for (auto& s : f.spots)
                if (s.fits(v) && (!best || s.size < best->size)) best = &s;
            if (best) return best;
        }
        return nullptr;
    }
};

class PricingStrategy {
public:
    virtual double fee(const Vehicle& v, double hours) const = 0;
    virtual ~PricingStrategy() = default;
};
class HourlyPricing : public PricingStrategy {
    unordered_map<string, double> rate_{{"bike", 10}, {"car", 40}, {"truck", 100}};
public:
    double fee(const Vehicle& v, double hours) const override {
        return rate_.at(v.type()) * max(1.0, ceil(hours));   // min one hour
    }
};

class ParkingService {
    vector<Floor> floors_;
    unique_ptr<SpotAllocationStrategy> alloc_;
    unique_ptr<PricingStrategy> pricing_;
    unordered_map<int, Ticket> active_;
    int nextId_ = 1;
    mutex mu_;
public:
    ParkingService(vector<Floor> f, unique_ptr<SpotAllocationStrategy> a,
                   unique_ptr<PricingStrategy> p)
        : floors_(move(f)), alloc_(move(a)), pricing_(move(p)) {}

    optional<int> park(shared_ptr<Vehicle> v) {
        lock_guard<mutex> g(mu_);                 // find + occupy must be atomic
        Spot* s = alloc_->find(floors_, *v);
        if (!s) return nullopt;
        s->occupied = true;
        int id = nextId_++;
        active_[id] = Ticket{id, move(v), s, chrono::system_clock::now()};
        return id;
    }

    optional<double> unpark(int ticketId) {
        lock_guard<mutex> g(mu_);
        auto it = active_.find(ticketId);
        if (it == active_.end()) return nullopt;
        Ticket& t = it->second;
        double hours = chrono::duration<double>(chrono::system_clock::now() - t.entry).count() / 3600.0;
        double fee = pricing_->fee(*t.vehicle, hours);
        t.spot->occupied = false;
        active_.erase(it);
        return fee;
    }
};

int main() {
    vector<Floor> floors = {{0, {{"0-S1", Size::Small}, {"0-M1", Size::Medium}}},
                            {1, {{"1-L1", Size::Large}}}};
    ParkingService svc(move(floors), make_unique<LowestFloorFirst>(), make_unique<HourlyPricing>());
    auto t1 = svc.park(make_shared<Car>("KA01"));
    auto t2 = svc.park(make_shared<Truck>("KA02"));
    auto t3 = svc.park(make_shared<Car>("KA03"));          // nullopt: only S1 left
    cout << (t1 ? "ok " : "full ") << (t2 ? "ok " : "full ") << (t3 ? "ok" : "full") << "\n";
    if (t1) cout << *svc.unpark(*t1) << "\n";               // 40
}
```

`Spot*` pointers stay valid because `floors_` and each `spots` vector never resize after construction. If spots could be added at runtime, store them in `unique_ptr` or a stable container.

```diagram
{"type":"array","title":"Tracing main(): spots after each call","rows":[{"label":"spots","cells":["0-S1 free","0-M1 free","1-L1 free"],"indices":false}],
 "note":"Floor 0 has a Small and a Medium spot; floor 1 has a Large spot.",
 "steps":[
  {"rows":[{"label":"spots","cells":["0-S1 free","0-M1 Car","1-L1 free"],"indices":false,"hl":[1]}],"note":"park(Car KA01): S1 is too small; tightest fit on floor 0 is M1. Ticket 1."},
  {"rows":[{"label":"spots","cells":["0-S1 free","0-M1 Car","1-L1 Truck"],"indices":false,"hl":[2]}],"note":"park(Truck KA02): nothing Large on floor 0, so floor 1's L1. Ticket 2."},
  {"rows":[{"label":"spots","cells":["0-S1 free","0-M1 Car","1-L1 Truck"],"indices":false,"bad":[0]}],"note":"park(Car KA03): only S1 is free and a Car needs Medium+, so nullopt. Output: ok ok full."},
  {"rows":[{"label":"spots","cells":["0-S1 free","0-M1 free","1-L1 Truck"],"indices":false,"ok":[1]}],"note":"unpark(1): under an hour rounds up to 1 hour, 40 × 1 = 40. M1 is free again."}]}
```

## Extensibility walkthrough

- **Electric vehicles with charging spots**: add `ElectricCar`, add a `charging` flag on `Spot`, and an allocation strategy that prefers charging spots. Service unchanged.
- **Weekend pricing**: new `PricingStrategy`, injected at construction or swapped by a scheduler.
- **Display boards showing free counts**: `ParkingService` publishes park/unpark events to observers (Observer).
- **Scale**: per-floor locks or a free-spot set per size (`set<Spot*>` per size) for O(log n) allocation instead of a linear scan.

## Pitfalls

- Putting price logic inside `Vehicle` subclasses: couples vehicle modelling with business rules that change independently.
- Checking `fits` and setting `occupied` in separate critical sections: two gates can both see the spot free (check-then-act race).
- A `switch` on vehicle type inside the service.

> [!DEF] Compare-and-swap (CAS)
> An atomic CPU operation that changes a memory location to a new value only if it still holds an expected value, and reports whether it succeeded; it lets threads claim something without a lock. In C++ it is `std::atomic::compare_exchange_strong`.

> [!PITFALL] Locking only half the operation
> A `std::atomic<bool> occupied` on each spot does not fix the race by itself: two threads can both read `false` and both write `true`. Either hold the mutex across find-and-occupy, or claim with `compare_exchange_strong(expected=false, true)` and move on to the next candidate if it fails.

> [!DEEP] Scaling allocation, lock-free claiming, and money and time correctness
> - **O(log n) allocation**: keep `std::set<SpotKey>` of free spots per size, ordered by (floor, distance). Parking pops the first element of the smallest compatible size set; unparking inserts back. Each operation is O(log n) instead of a linear scan of all floors.
> - **Finer-grained locking**: one mutex serialises every gate. Per-floor (or per-size-class) mutexes allow parallel parking on different floors, but a request that must fall through to another floor needs a consistent lock order (always ascending floor number) to avoid deadlock. Measure first: at human arrival rates a single mutex is rarely the bottleneck.
> - **Optimistic claiming**: scan without a lock, then `spot.occupied.compare_exchange_strong(f, true)`; on failure, continue scanning. This is lock-free for the claim and scales with many gates, at the cost of possible retries under contention.
> - **Distributed version**: with several machines, the lock moves into the database: `UPDATE spots SET occupied = 1 WHERE id = ? AND occupied = 0` and check that one row changed (a conditional write), or `SELECT ... FOR UPDATE SKIP LOCKED` in Postgres so concurrent gates skip rows others are claiming.
> - **Money**: represent fees as integer paise, never `double`; floating error accumulates in totals and breaks equality in tests. **Time**: use `std::chrono::steady_clock` for durations (wall clocks can jump with NTP or DST) and inject a clock interface so tests can advance time deterministically.

> [!REMEMBER]
> - Classes: Vehicle hierarchy, Floor owns Spots, Ticket refers to vehicle and spot, ParkingService injects allocation and pricing strategies.
> - Compatibility as an ordered enum: a vehicle fits if the spot is free and `spot.size >= vehicle.needs()`.
> - Find-and-occupy is one critical section; name the check-then-act race explicitly.

### Interview angle

The interviewer usually extends one axis: new vehicle type, new pricing or multiple gates. Point to the strategy or subclass that absorbs it. Be ready to explain the check-then-act race and how the mutex prevents double allocation.

> [!INTERVIEW]
> When asked "what about multiple gates?", answer in three layers: single mutex (correct and simple), per-floor locks with ordered acquisition (faster), and a conditional database update (distributed). Showing the ladder is more impressive than jumping to the most complex rung.

### Check yourself
- Which two strategies make the parking lot extensible? :: A spot-allocation strategy and a pricing strategy.
- How is vehicle-to-spot compatibility modelled? :: Ordered size enum; a vehicle fits if the spot is free and its size is at least the vehicle's required size.
- What race must the service prevent? :: Check-then-act: two gates both finding the same free spot before either marks it occupied; find and occupy must be one critical section.
- How would you add live free-spot display boards? :: Observer: the service publishes park and unpark events to display observers.

### Flashcards
- Parking lot core classes :: Vehicle hierarchy, Spot, Floor, Ticket, ParkingService, allocation and pricing strategies.
- Why prefer tightest-fit spot :: Saves larger spots for vehicles that need them.
- Faster allocation at scale :: Per-size free-spot sets for O(log n) lookup, per-floor locks.
- Why `Spot*` is safe in the demo :: The spot vectors never reallocate after construction.
- Pricing location anti-pattern :: Fee logic inside Vehicle subclasses couples models to changing business rules.

# Case study: LRU Cache
<!-- mins: 12 | tags: lld, case-study, lru, cache -->

> [!TLDR]
> An LRU cache evicts the entry used longest ago, with **O(1)** `get` and `put`. The trick is two structures working together: a **hash map** from key to a node, and a **doubly linked list** kept in recency order. In C++, `std::list::splice` moves a node to the front in O(1); in an LLD round, add an eviction-policy Strategy, a mutex (or shards), and TTL.

> [!DEF] Cache
> A small, fast store that keeps copies of recently or frequently used data so later requests can be answered without redoing an expensive computation or a slow fetch.

> [!DEF] Eviction policy
> The rule a full cache uses to decide which existing entry to remove to make room for a new one.
> *Example:* LRU, LFU (least frequently used) or FIFO (oldest inserted).

> [!DEF] Least recently used (LRU)
> An eviction policy that removes the entry whose last access (read or write) is furthest in the past, on the bet that data used recently will be used again soon.

## The problem

A cache holds a limited number of entries. When full, which entry do we evict? **Least Recently Used (LRU)** evicts the entry that was accessed longest ago, betting that recent use predicts future use. The interview requirement: `get` and `put` in **O(1)** time.

## Intuition

Picture a stack of books on your desk. Whenever you read a book, you put it on top. When the desk is full, you remove the book at the bottom. The bottom is always the least recently used.

> [!ANALOGY]
> The desk stack gives you order but not speed: finding one book means scanning the pile. So you also keep an index card for every title saying exactly where it sits in the pile. The index card is the hash map; the pile is the linked list.

## Why two data structures

- A **hash map** gives O(1) lookup by key, but no ordering.
- A **doubly linked list** keeps recency order and allows O(1) removal of a known node and O(1) insertion at the front, but lookup is O(n).
- Combine them: the map stores key to *list node position*. Lookup via map, reorder via list.

```text
map:  key -> iterator into list

list (most recent at front):
front [ (3,c) ] <-> [ (1,a) ] <-> [ (2,b) ] back   <- evict from back
```

```diagram
{"type":"flow","title":"Map points into the list","gap":[175,100],"nodes":[
 {"id":"m","label":"pos_ : unordered_map","sub":"key → list iterator","kind":"cache","col":1,"row":0,"hl":true},
 {"id":"n3","label":"(3, c)","sub":"front: most recent","col":0,"row":1},
 {"id":"n1","label":"(1, a)","col":1,"row":1},
 {"id":"n2","label":"(2, b)","sub":"back: evict next","col":2,"row":1}],
 "edges":[{"from":"n3","to":"n1","dir":"both"},{"from":"n1","to":"n2","dir":"both"},
 {"from":"m","to":"n3","label":"3","style":"dashed"},{"from":"m","to":"n1","label":"1","style":"dashed"},{"from":"m","to":"n2","label":"2","style":"dashed"}],
 "caption":"The map answers 'where is key k?' in O(1); the list answers 'who is oldest?' in O(1). Each node stores its key so eviction can erase the map entry."}
```

> [!KEY]
> Neither structure alone is enough. The map has no order; the list has no fast lookup. Storing *iterators* (node handles) in the map is what lets you jump straight to a node and relink it in constant time.

## Operations

- `get(k)`: if absent return miss. Else move its node to the front and return the value.
- `put(k, v)`: if present, update value and move to front. Else, if full, evict the back node (erase from both list and map), then insert at the front and record in the map.

## C++ implementation

`std::list::splice` moves a node within the same list in O(1) without invalidating iterators. That is the key trick.

```cpp
#include <list>
#include <unordered_map>
#include <optional>
#include <mutex>

template <class K, class V>
class LRUCache {
    size_t cap_;
    std::list<std::pair<K, V>> items_;                       // front = most recent
    std::unordered_map<K, typename std::list<std::pair<K, V>>::iterator> pos_;
public:
    explicit LRUCache(size_t cap) : cap_(cap) {}

    std::optional<V> get(const K& k) {
        auto it = pos_.find(k);
        if (it == pos_.end()) return std::nullopt;
        items_.splice(items_.begin(), items_, it->second);    // move to front, O(1)
        return it->second->second;
    }

    void put(const K& k, V v) {
        if (cap_ == 0) return;
        auto it = pos_.find(k);
        if (it != pos_.end()) {
            it->second->second = std::move(v);
            items_.splice(items_.begin(), items_, it->second);
            return;
        }
        if (items_.size() == cap_) {
            pos_.erase(items_.back().first);                  // evict LRU
            items_.pop_back();
        }
        items_.emplace_front(k, std::move(v));
        pos_[k] = items_.begin();
    }
};
```

## Worked trace (capacity 2)

```text
put(1,a)  list: (1,a)
put(2,b)  list: (2,b) (1,a)
get(1)    list: (1,a) (2,b)        returns a
put(3,c)  full -> evict back (2,b); list: (3,c) (1,a)
get(2)    miss
put(1,z)  update, move to front; list: (1,z) (3,c)
```

```diagram
{"type":"array","title":"LRU stepper, capacity 2 (front = most recent)","rows":[{"label":"list","cells":["",""]},{"label":"map","cells":["{}"],"indices":false}],
 "note":"Empty cache.",
 "steps":[
  {"rows":[{"label":"list","cells":["(1,a)",""],"hl":[0]},{"label":"map","cells":["{1}"],"indices":false}],"note":"put(1,a): not present, not full. Insert at front, record 1 → node."},
  {"rows":[{"label":"list","cells":["(2,b)","(1,a)"],"hl":[0]},{"label":"map","cells":["{1, 2}"],"indices":false}],"note":"put(2,b): insert at front. The cache is now full."},
  {"rows":[{"label":"list","cells":["(1,a)","(2,b)"],"ok":[0]},{"label":"map","cells":["{1, 2}"],"indices":false}],"note":"get(1): hit, returns a. splice moves (1,a) to the front; 2 becomes least recent."},
  {"rows":[{"label":"list","cells":["(1,a)","(2,b)"],"bad":[1]},{"label":"map","cells":["{1, 2}"],"indices":false}],"note":"put(3,c): 3 is new and the cache is full, so the back node (2,b) must go."},
  {"rows":[{"label":"list","cells":["(3,c)","(1,a)"],"hl":[0]},{"label":"map","cells":["{1, 3}"],"indices":false}],"note":"Erase key 2 from the map (using the key stored in the node), pop_back, then insert (3,c) at the front."},
  {"rows":[{"label":"list","cells":["(3,c)","(1,a)"]},{"label":"map","cells":["{1, 3}"],"indices":false,"bad":[0]}],"note":"get(2): not in the map, so a miss. Nothing moves."},
  {"rows":[{"label":"list","cells":["(1,z)","(3,c)"],"ok":[0]},{"label":"map","cells":["{1, 3}"],"indices":false}],"note":"put(1,z): present, so update the value in place and splice to the front. No eviction."}]}
```

## Making it an LLD answer

> [!DEF] Time to live (TTL)
> A lifetime attached to a stored entry, after which the entry counts as expired and is treated as missing even if it has not been evicted yet.
> *Example:* a session token cached with a TTL of 15 minutes.

> [!DEF] Reader-writer lock
> A lock that lets many threads hold it at once for reading, but only one thread at a time for writing, and never readers and a writer together. C++ offers it as `std::shared_mutex`.

> [!DEF] Sharding
> Splitting one data structure or dataset into N independent pieces (shards), each holding the keys whose hash maps to it, so operations on different shards do not contend for the same lock or machine.

Interviewers often want this as a design, not just a LeetCode function:

- **Eviction policy as Strategy**: `EvictionPolicy` interface with `keyAccessed(k)`, `keyAdded(k)`, `evict()`. LRU, LFU and FIFO become implementations; `Cache` holds a `Storage` and a policy (DIP).
- **Thread safety**: even `get` mutates recency order, so a reader-writer lock does not help; use a `std::mutex` around both operations. For high concurrency, shard the cache into N independent LRUs by `hash(key) % N`, each with its own lock.
- **TTL**: store an expiry timestamp per entry and treat expired entries as misses on access.

```cpp
template <class K, class V>
class ThreadSafeLRU {
    LRUCache<K, V> inner_;
    std::mutex mu_;
public:
    explicit ThreadSafeLRU(size_t cap) : inner_(cap) {}
    std::optional<V> get(const K& k) { std::lock_guard<std::mutex> g(mu_); return inner_.get(k); }
    void put(const K& k, V v) { std::lock_guard<std::mutex> g(mu_); inner_.put(k, std::move(v)); }
};
```

This wrapper is itself a Proxy/Decorator adding synchronization.

```diagram
{"type":"flow","title":"LRU as an LLD answer","gap":[230,88],"nodes":[
 {"id":"ts","label":"ThreadSafeCache","sub":"get/put under mutex","col":0,"row":0},
 {"id":"c","label":"Cache<K,V>","sub":"get(k), put(k, v)","col":0,"row":1,"hl":true},
 {"id":"st","label":"Storage","sub":"unordered_map<K, Entry>","kind":"store","col":1,"row":1},
 {"id":"ep","label":"«interface» EvictionPolicy","sub":"keyAccessed, keyAdded, evict","col":0,"row":2},
 {"id":"lru","label":"LRUPolicy","sub":"list + map, splice","col":0,"row":3},
 {"id":"lfu","label":"LFUPolicy","sub":"freq → list, minFreq","col":1,"row":3}],
 "edges":[{"from":"ts","to":"c","label":"has-a (decorates)"},{"from":"c","to":"st","label":"has-a"},{"from":"c","to":"ep","label":"has-a"},
 {"from":"lru","to":"ep","label":"implements","style":"dashed"},{"from":"lfu","to":"ep","label":"implements","style":"dashed"}],
 "caption":"Storage and policy are separate: switching LRU to LFU changes one injected object, not the cache."}
```

## Pitfalls

- Using `std::list::remove` or `std::find`: O(n). Always hold iterators.
- Forgetting to erase the evicted key from the map, leaving a dangling iterator.
- Storing only values in the list; on eviction you need the key to erase it from the map, so store `(key, value)` pairs.
- Capacity 0 edge case.
- Saying "shared_mutex for reads": LRU `get` is a write to the order.

> [!PITFALL] Returning a reference out of the lock
> If `get` returned `const V&` from `ThreadSafeLRU`, the caller would read it after the mutex is released, while another thread's `put` could evict and destroy that entry. Return by value (or `shared_ptr<const V>`) from a locked cache.

> [!DEEP] What production caches do instead of a textbook LRU
> - **Cache-friendliness**: `std::list` allocates one node per entry and `unordered_map` one per bucket node, so every access chases pointers across the heap. High-performance caches store entries in a contiguous array and link them by 32-bit indices (an intrusive list), cutting allocation and improving locality.
> - **Approximate LRU**: Redis samples a few random keys (`maxmemory-samples`, default 5) and evicts the oldest of the sample, avoiding a global list. The Linux page cache and many databases use **CLOCK** (second chance): a circular buffer with a reference bit set on access; the hand clears bits and evicts the first entry whose bit is already clear. No reordering on reads means no write lock on reads.
> - **Better hit rates**: LRU is fooled by one-off scans (a big sequential read flushes hot entries). **SLRU**/**2Q** keep a probation and a protected segment; **ARC** (Megiddo and Modha, IBM, 2003) adapts between recency and frequency; **W-TinyLFU** (Einziger, Friedman, Manes, 2017; used by Java's Caffeine) admits a new item only if a compact frequency sketch says it is more popular than the eviction victim.
> - **Concurrency without a global lock**: sharding by hash (as above) is the simple answer. Caffeine records reads into lossy ring buffers and replays them under a try-lock in batches, so readers almost never block.
> - **LFU in O(1)** (Shah, Mitra, Matani, 2010): map key → (value, freq, iterator), map freq → list of keys in LRU order, and track `minFreq`. On access move the key from list `f` to list `f+1` (updating `minFreq` if list `f` emptied); on insert set `minFreq = 1`; evict the back of list `minFreq`.

> [!REMEMBER]
> - Hash map (key → list iterator) for lookup plus doubly linked list in recency order: O(1) get and put.
> - `splice` to the front on every hit or update; on a full insert evict the back and erase its key from the map (so nodes store keys).
> - `get` mutates order, so use a plain mutex (or shards), not a reader-writer lock; policy can be a Strategy.

### Interview angle

Asked both in DSA rounds (LeetCode 146) and LLD rounds. In LLD, add the eviction-policy interface, thread safety and TTL. Follow-up: "Design LFU in O(1)": map key to (value, freq), map freq to a list of keys in LRU order, and track the minimum frequency.

> [!INTERVIEW]
> Write the 30-line LRU first and trace it on capacity 2 out loud. Then, unprompted, say: "In LLD I would put eviction behind an `EvictionPolicy` interface and wrap it with a mutex or N shards." That earns both the DSA and the design marks.

### Check yourself
- Which two structures give O(1) LRU and what does each contribute? :: Hash map for O(1) key lookup to a node, doubly linked list for O(1) recency reordering and eviction.
- What does `std::list::splice` do here? :: Moves an existing node to the front in O(1) without invalidating iterators.
- Why store the key inside the list node? :: On eviction from the list back, you need the key to erase it from the map.
- Why doesn't a reader-writer lock help an LRU cache? :: `get` also mutates the recency order, so every operation is a write.

### Flashcards
- LRU eviction target :: The entry accessed longest ago (back of the list).
- LRU complexity :: O(1) get and put, O(capacity) space.
- Scaling a locked LRU :: Shard into N caches by key hash, each with its own lock.
- LFU O(1) structure :: key to (value, freq), freq to LRU list of keys, track min frequency.
- Eviction policy as a pattern :: Strategy: LRU, LFU, FIFO behind one interface.
- LeetCode number for LRU Cache :: 146.

# Case study: Rate Limiter with a token bucket
<!-- mins: 12 | tags: lld, case-study, rate-limiter, token-bucket, concurrency -->

> [!TLDR]
> A token bucket allows bursts up to **capacity** while capping the long-run rate at the **refill rate**. Refill lazily on each request (`tokens = min(cap, tokens + elapsed × rate)`), so no timer thread is needed. The LLD wraps it in a `RateLimiter` interface, keeps one bucket per client, and uses a short map lock plus a per-bucket lock so clients never contend with each other.

> [!DEF] Rate limiter
> A component that counts each client's requests over time and rejects (or delays) requests beyond an agreed limit, protecting a service from abuse and overload. Web APIs usually answer a rejected request with HTTP 429 Too Many Requests.

> [!DEF] Token bucket
> A rate-limiting algorithm in which each client has a bucket holding up to a fixed capacity of tokens that refill at a steady rate; each request spends a token and is rejected when the bucket is empty, so short bursts up to the capacity are allowed but the long-run rate cannot exceed the refill rate.
> *Example:* capacity 5, refill 1 per second: 5 requests at once succeed, then about one per second.

> [!DEF] Leaky bucket
> A rate-limiting algorithm that puts incoming requests in a queue and lets them out at a fixed rate, like water dripping from a hole, smoothing traffic completely but allowing no bursts and adding waiting time.

> [!DEF] Fixed window counter
> A rate-limiting algorithm that counts a client's requests in fixed clock intervals (for example each whole second) and rejects requests once the count hits the limit, resetting at each interval boundary.

## The problem

An API must protect itself from abuse and overload: "each user may make at most 10 requests per second, with short bursts allowed". A rate limiter decides, per request, allow or reject (HTTP 429).

## Algorithms at a glance

> [!DEF] Sliding window rate limiting
> A family of rate-limiting algorithms that count requests in the last T seconds measured back from now, rather than in fixed clock intervals: the log version stores every request timestamp (exact), the counter version estimates from the current and previous window counts (approximate, cheap).

| Algorithm | Idea | Pros | Cons |
|---|---|---|---|
| Fixed window counter | count per clock window | tiny memory | 2x burst at window edges |
| Sliding window log | store timestamps, count last T | exact | memory O(requests) |
| Sliding window counter | weighted mix of current and previous window | cheap, smooth | approximate |
| Token bucket | tokens refill at rate r, cap b | allows bursts, O(1) | two parameters to tune |
| Leaky bucket | queue drained at fixed rate | smooth output | adds latency, no bursts |

## Token bucket intuition

A bucket holds at most `capacity` tokens. Tokens drip in at `refillRate` per second. Each request takes one token; if none are left, reject. A quiet user accumulates tokens up to the cap, so a short burst is allowed, but the long-run average cannot exceed the refill rate.

> [!ANALOGY]
> An arcade card that gains one credit per minute, up to five stored. Skip the arcade for an hour and you can still play only five games in a row; play constantly and you get one game a minute.

> [!KEY]
> Over any window of length \( T \) seconds, a token bucket admits at most \( b + rT \) requests, where \( b \) is the capacity (burst) and \( r \) the refill rate in tokens per second. Capacity sets the burst; rate sets the average.

## Lazy refill: no background thread

You do not need a timer adding tokens. On each request, compute how many tokens *would* have dripped in since the last refill:

```text
tokens = min(capacity, tokens + elapsedSeconds * refillRate)
lastRefill = now
if tokens >= 1: tokens -= 1, allow
else: reject
```

## Worked example

Capacity 5, refill 1 token/sec, starts full.

```text
t=0.0   5 requests -> all allowed, tokens 0
t=0.1   request    -> tokens 0.1, rejected
t=2.0   request    -> tokens 0.1 + 1.9 = 2.0 -> allowed, tokens 1.0
t=10.0  request    -> min(5, 1 + 8) = 5 -> allowed, tokens 4
```

```diagram
{"type":"plot","title":"Tokens over time (capacity 5, refill 1/s)","x":[0,11],"y":[0,5.5],"xlabel":"seconds","ylabel":"tokens","series":[
 {"label":"tokens","kind":"line","points":[[0,5],[0.02,0],[0.1,0.1],[2,2],[2.02,1],[6,5],[10,5],[10.02,4],[11,5]]}],
 "marks":[{"at":[0.1,0.1],"label":"rejected"},{"at":[2,1],"label":"allowed"},{"at":[6,5],"label":"capped at 5"},{"y":5}],
 "caption":"The burst drains the bucket instantly; refill is a steady slope; idle time cannot push tokens above the cap."}
```

## Class design

```text
<<interface>> RateLimiter
    + allow(clientId): bool
        ^
        |
TokenBucketLimiter --- owns map clientId -> TokenBucket
TokenBucket: capacity, refillRate, tokens, lastRefill, mutex
Clock (interface) injected for testability
```

```diagram
{"type":"flow","title":"Rate limiter class diagram","gap":[170,96],"nodes":[
 {"id":"api","label":"ApiHandler","sub":"429 if !allow(id)","kind":"actor","col":0,"row":0},
 {"id":"rl","label":"«interface» RateLimiter","sub":"allow(clientId) = 0","col":1,"row":0},
 {"id":"tbl","label":"TokenBucketLimiter","sub":"map id → bucket, mapMu_","col":1,"row":1,"hl":true},
 {"id":"sw","label":"SlidingWindowLimiter","sub":"alternative","col":2,"row":1},
 {"id":"tb","label":"TokenBucket","sub":"tryConsume(), refill(), mu_","col":0,"row":2},
 {"id":"ck","label":"«interface» Clock","sub":"now()","col":2,"row":2}],
 "edges":[{"from":"api","to":"rl","label":"uses"},{"from":"tbl","to":"rl","label":"implements","style":"dashed"},{"from":"sw","to":"rl","label":"implements","style":"dashed"},
 {"from":"tbl","to":"tb","label":"has-a  1 → *"},{"from":"tbl","to":"ck","label":"uses"}],
 "caption":"One bucket per client, each with its own lock; the clock is injected so tests control time."}
```

## Code

```cpp
#include <bits/stdc++.h>
using namespace std;
using Clock = chrono::steady_clock;

class TokenBucket {
    const double capacity_;
    const double refillPerSec_;
    double tokens_;
    Clock::time_point last_;
    mutex mu_;

    void refill(Clock::time_point now) {
        double elapsed = chrono::duration<double>(now - last_).count();
        tokens_ = min(capacity_, tokens_ + elapsed * refillPerSec_);
        last_ = now;
    }
public:
    TokenBucket(double capacity, double refillPerSec)
        : capacity_(capacity), refillPerSec_(refillPerSec),
          tokens_(capacity), last_(Clock::now()) {}

    bool tryConsume(double cost = 1.0, Clock::time_point now = Clock::now()) {
        lock_guard<mutex> g(mu_);
        refill(now);
        if (tokens_ < cost) return false;
        tokens_ -= cost;
        return true;
    }
};

class RateLimiter {
public:
    virtual bool allow(const string& clientId) = 0;
    virtual ~RateLimiter() = default;
};

class TokenBucketLimiter : public RateLimiter {
    double cap_, rate_;
    unordered_map<string, unique_ptr<TokenBucket>> buckets_;
    mutex mapMu_;                                   // guards the map only
public:
    TokenBucketLimiter(double cap, double rate) : cap_(cap), rate_(rate) {}
    bool allow(const string& id) override {
        TokenBucket* b;
        {
            lock_guard<mutex> g(mapMu_);
            auto& slot = buckets_[id];
            if (!slot) slot = make_unique<TokenBucket>(cap_, rate_);
            b = slot.get();
        }
        return b->tryConsume();                    // per-client lock, not global
    }
};

int main() {
    TokenBucketLimiter rl(3, 1);
    for (int i = 0; i < 5; ++i) cout << rl.allow("u1");   // 11100
    cout << "\n";
}
```

The raw `TokenBucket*` stays valid after releasing `mapMu_` because buckets are heap-allocated via `unique_ptr` and never erased in this version. If you add eviction of idle clients, use `shared_ptr` so an in-flight request keeps its bucket alive.

```diagram
{"type":"sequence","title":"allow(\"u1\"): two short locks, never one long one","gap":170,"actors":["Request","TokenBucketLimiter","TokenBucket u1"],"reveal":true,"messages":[
 {"from":"Request","to":"TokenBucketLimiter","label":"allow(\"u1\")","why":"Every request from every client enters here."},
 {"from":"TokenBucketLimiter","to":"TokenBucketLimiter","label":"lock mapMu_: find or create bucket","why":"The map lock is held only for a hash lookup, a few hundred nanoseconds."},
 {"from":"TokenBucketLimiter","to":"TokenBucket u1","label":"tryConsume()","why":"mapMu_ is already released; other clients' requests proceed in parallel."},
 {"from":"TokenBucket u1","to":"TokenBucket u1","label":"lock mu_: refill(now); tokens ≥ 1 ?","hl":true,"why":"Refill and consume are one critical section, or two requests could spend the same token."},
 {"from":"TokenBucket u1","to":"Request","label":"true / false → 200 or 429","why":"Only requests from the same client ever wait on this lock."}]}
```

## Design notes

> [!DEF] Monotonic clock
> A clock that only ever moves forward at a steady pace and is never adjusted to match wall-clock time, which makes it the right choice for measuring elapsed durations. C++ provides it as `std::chrono::steady_clock`.

- **Two-level locking**: one short lock on the map, then a per-bucket lock. Users do not contend with each other.
- **Steady clock**: `steady_clock` never jumps backwards, unlike `system_clock` when the wall clock is adjusted.
- **Testability**: in a full design, inject a `Clock` interface so tests advance time deterministically. Here `tryConsume` accepts `now` for the same reason.
- **Strategy**: `RateLimiter` interface lets you swap in sliding-window or leaky-bucket implementations; per-endpoint configuration picks one.
- **Memory**: idle client buckets accumulate; evict entries unused for a while.
- **Distributed**: with many API servers, keep the bucket in Redis and update atomically with a Lua script, or accept approximate per-node limits.

## Pitfalls

- Refilling with integer seconds: a request every 0.9 s never earns a token. Use fractional tokens or millisecond precision.
- Holding the global map lock while consuming: serializes all clients.
- Forgetting the `min(capacity, ...)` cap: a client idle for a day gets unlimited burst.
- Using `system_clock`: time jumps break refill maths.

> [!PITFALL] Fixed window boundary burst
> With a limit of 10 per second, a client can send 10 requests at 0.99 s and 10 more at 1.01 s: 20 requests in 20 ms, all allowed. Token bucket and sliding windows avoid this; fixed windows cannot.

> [!DEEP] GCRA, distributed limiting and the maths of burst
> - **GCRA** (Generic Cell Rate Algorithm, from ATM networks): store one timestamp per client, the *theoretical arrival time* TAT. A request at time \( t \) is allowed if \( t \ge \text{TAT} - \tau \), where \( \tau \) is the burst tolerance; then \( \text{TAT} = \max(\text{TAT}, t) + 1/r \). It is mathematically equivalent to a token bucket but needs one number instead of two, which is why Redis-based limiters (e.g. `redis-cell`) and Stripe-style limiters favour it.
> - **Lock-free bucket**: pack tokens and timestamp into one 64-bit word (e.g. tokens in milli-units in the high bits, milliseconds in the low bits) and update with a `compare_exchange_weak` loop. Under contention on one hot client, retries replace blocking.
> - **Distributed**: N API servers each enforcing \( r/N \) is cheap but wrong when load is skewed. Centralising in Redis with a Lua script (atomic read-refill-consume-write, one round trip) is exact; at very high rates, nodes take tokens from Redis in batches (local leases) and trade a little accuracy for far fewer round trips. Envoy's global rate-limit service and Cloudflare's sliding-window counter are well-documented examples.
> - **Sliding window counter** estimate: \( \text{count} = c_{\text{curr}} + c_{\text{prev}} \cdot \frac{W - \text{elapsed}}{W} \). Cloudflare reported (2017) that this approximation was off by only about 0.003% of requests versus exact counting on their traffic.
> - **Response hygiene**: return 429 with `Retry-After`, and the IETF draft `RateLimit-Limit` / `RateLimit-Remaining` / `RateLimit-Reset` headers so well-behaved clients back off instead of hammering.

> [!REMEMBER]
> - Capacity bounds the burst, refill rate bounds the average: at most \( b + rT \) requests in any \( T \) seconds.
> - Lazy refill on each request with `steady_clock` and fractional tokens, capped at capacity; refill and consume under one lock.
> - Short map lock to find the client's bucket, then a per-bucket lock; Redis plus Lua for the distributed version.

### Interview angle

Expect to compare algorithms (fixed window boundary burst is the classic follow-up), implement token bucket in code with lazy refill, and discuss concurrency and the distributed version. Mention returning 429 with a `Retry-After` header.

> [!INTERVIEW]
> Start by asking what "limit" means: per user, per IP or per API key; per second or per minute; hard reject or queue. Those answers choose between token bucket (bursty APIs) and leaky bucket (smooth downstream load) before you write a line.

### Check yourself
- How does a token bucket refill without a background thread? :: Lazily: on each request add `elapsed * rate` tokens, capped at capacity, then update the last refill time.
- What does capacity control versus refill rate? :: Capacity bounds the burst size; refill rate bounds the long-run average throughput.
- What is the flaw of a fixed window counter? :: Requests clustered at the end of one window and start of the next can reach twice the limit in a short span.
- Why use `steady_clock`? :: It is monotonic and does not jump when the system wall clock is adjusted.
- How do you avoid all clients contending on one lock? :: Short lock only for the client map lookup, then a separate per-bucket lock.

### Flashcards
- Token bucket in one line :: Tokens refill at rate r up to cap b; each request spends one; empty means reject.
- Leaky bucket vs token bucket :: Leaky bucket smooths output at a fixed rate with no bursts; token bucket permits bursts up to capacity.
- Sliding window log cost :: Exact but stores a timestamp per request.
- HTTP status for rate limited :: 429 Too Many Requests, often with Retry-After.
- Distributed rate limiting :: Shared store like Redis with atomic Lua script updates.
- Idle bucket problem :: Map grows forever; evict buckets unused for a while.

# Case study: Elevator System
<!-- mins: 14 | tags: lld, case-study, elevator, state, strategy -->

> [!TLDR]
> An elevator system is three patterns working together: **State** for each car's lifecycle (Idle, MovingUp, MovingDown, Maintenance), **Strategy** for dispatching hall calls (a cost of distance, direction and load), and **Observer** for displays. Each car serves stops with the **LOOK** algorithm, using two ordered sets (stops above, stops below) so it never zig-zags.

> [!DEF] Hall call
> An elevator request made from a landing by pressing Up or Down; it says where someone is waiting and which way they want to go, and the system must decide which car answers it.

> [!DEF] Car call
> An elevator request made inside a specific car by pressing a destination floor; it is already tied to that car and needs no dispatching.

> [!DEF] SCAN algorithm
> A scheduling rule, first used for disk heads, in which the mover travels in one direction serving every request on the way until it reaches the very end, then reverses and does the same in the other direction.

> [!DEF] LOOK algorithm
> A variant of SCAN that reverses as soon as there are no more requests ahead in the current direction, instead of travelling all the way to the end.
> *Example:* a car at floor 2 going up with stops at 5 and 1 serves 5, then turns and serves 1, never visiting the top floor.

## Requirements (agreed)

- A building with N floors and M elevators.
- **Hall calls**: a person on a floor presses Up or Down.
- **Car calls**: a person inside presses a destination floor.
- A dispatcher assigns each hall call to one elevator; the assignment rule must be swappable.
- Each elevator serves stops efficiently: keep going in the current direction while there are stops ahead, then reverse (the LOOK algorithm).
- Elevators can be put in maintenance. Out of scope: weight sensors, door hardware, emergency modes.

## Intuition: the LOOK algorithm

> [!DEF] Starvation
> A scheduling failure in which some request waits indefinitely, or far longer than others, because the scheduler keeps choosing other requests ahead of it.

Like a disk head or a bus on a line: an elevator going up serves every requested floor above it in order, then turns around and serves the floors below. It does not zig-zag to chase each new request; zig-zagging would starve people far from the car and waste travel. SCAN goes all the way to the end before reversing; LOOK reverses at the last requested stop.

> [!KEY]
> Separate the two decisions. *Which car?* is a building-wide choice made once per hall call (dispatch Strategy). *Which floor next?* is a per-car choice made every tick (LOOK over two sorted sets). Mixing them produces the god class interviewers look for.

## Entities

| Class | Responsibility |
|---|---|
| `Elevator` | current floor, direction/state, pending stops, moves one floor per tick |
| `Request` | floor and direction (hall) or destination (car) |
| `DispatchStrategy` | choose the elevator for a hall call |
| `ElevatorController` | receives requests, uses strategy, ticks all elevators |
| `Display` (observer) | shows floor and direction on each landing |

```diagram
{"type":"flow","title":"Elevator class diagram","gap":[174,96],"nodes":[
 {"id":"ctl","label":"ElevatorController","sub":"hallCall(), carCall(), tick()","col":1,"row":0,"hl":true},
 {"id":"ds","label":"«interface» DispatchStrategy","sub":"choose(es, floor, up) = 0","col":0,"row":1},
 {"id":"el","label":"Elevator","sub":"addStop(f), step(), up_, down_","col":1,"row":1},
 {"id":"obs","label":"«interface» ElevatorObserver","sub":"onFloor(id, floor, dir)","col":2,"row":1},
 {"id":"ns","label":"NearestSuitable","sub":"distance + direction + load","col":0,"row":2},
 {"id":"st","label":"State (enum)","sub":"Idle, Up, Down, Maint.","col":1,"row":2},
 {"id":"dp","label":"LandingDisplay","sub":"shows floor and arrow","col":2,"row":2}],
 "edges":[{"from":"ctl","to":"ds","label":"has-a"},{"from":"ctl","to":"el","label":"has-a 1..*"},{"from":"el","to":"obs","label":"notifies *"},
 {"from":"ns","to":"ds","label":"implements","style":"dashed"},{"from":"el","to":"st","label":"has-a"},{"from":"dp","to":"obs","label":"implements","style":"dashed"}],
 "caption":"Strategy chooses the car, State governs each car, Observer feeds the displays."}
```

> [!DEF] Finite state machine (FSM)
> A model of something that is always in exactly one of a fixed set of states, and moves between states only along defined transitions triggered by events.
> *Example:* an elevator moving Idle → MovingUp when a stop above is requested.

State is modelled as `Idle`, `MovingUp`, `MovingDown`, `Maintenance`. For a small system an enum with clear transitions is fine; with richer behaviour per state (doors, overload), use the State pattern.

```text
Idle --(stop above)--> MovingUp --(no stops above, some below)--> MovingDown
  ^                         |                                         |
  +----(no stops left)------+--------------(no stops left)-----------+
Any --(maintenance)--> Maintenance --(resume)--> Idle
```

```diagram
{"type":"graph","title":"Elevator state machine","nodes":[{"id":"Idle","x":1.5,"y":0},{"id":"MovingUp","x":0,"y":2},{"id":"MovingDown","x":3,"y":2},{"id":"Maintenance","x":3.6,"y":0}],
 "edges":[{"from":"Idle","to":"MovingUp","w":"stop above","directed":true,"bend":-20},{"from":"Idle","to":"MovingDown","w":"stop below","directed":true,"bend":20},
 {"from":"MovingUp","to":"MovingDown","w":"only below left","directed":true,"bend":-30},{"from":"MovingDown","to":"MovingUp","w":"only above left","directed":true,"bend":-30},
 {"from":"MovingUp","to":"Idle","w":"no stops","directed":true,"bend":-20},{"from":"MovingDown","to":"Idle","w":"no stops","directed":true,"bend":20},
 {"from":"Maintenance","to":"Idle","w":"resume","directed":true,"style":"dashed"}],
 "caption":"Any state can go to Maintenance (not drawn); it clears all stops, and dispatch skips it."}
```

## Pending stops: two ordered sets

Keep `up_` (stops above current floor) and `down_` (stops below). Moving up, the next stop is `*up_.begin()`; moving down, it is `*down_.rbegin()`. A `std::set` gives ordered, duplicate-free stops with O(log n) insert and erase.

## Code

```cpp
#include <bits/stdc++.h>
using namespace std;

enum class State { Idle, MovingUp, MovingDown, Maintenance };

class Elevator {
    int id_, floor_ = 0;
    State state_ = State::Idle;
    set<int> up_, down_;             // pending stops above / below
public:
    explicit Elevator(int id) : id_(id) {}
    int id() const { return id_; }
    int floor() const { return floor_; }
    State state() const { return state_; }
    size_t pending() const { return up_.size() + down_.size(); }

    void addStop(int f) {
        if (state_ == State::Maintenance) return;
        if (f > floor_) up_.insert(f);
        else if (f < floor_) down_.insert(f);
        else { cout << "E" << id_ << " doors open at " << f << "\n"; return; }
        if (state_ == State::Idle) state_ = f > floor_ ? State::MovingUp : State::MovingDown;
    }

    void step() {                    // one tick: move one floor
        if (state_ == State::MovingUp) {
            ++floor_;
            if (up_.erase(floor_)) cout << "E" << id_ << " stops at " << floor_ << "\n";
            if (up_.empty()) state_ = down_.empty() ? State::Idle : State::MovingDown;
        } else if (state_ == State::MovingDown) {
            --floor_;
            if (down_.erase(floor_)) cout << "E" << id_ << " stops at " << floor_ << "\n";
            if (down_.empty()) state_ = up_.empty() ? State::Idle : State::MovingUp;
        }
    }
    void setMaintenance() { up_.clear(); down_.clear(); state_ = State::Maintenance; }
};

class DispatchStrategy {
public:
    virtual Elevator* choose(vector<Elevator>& es, int floor, bool goingUp) = 0;
    virtual ~DispatchStrategy() = default;
};

// Cost = distance, plus a penalty if the elevator is moving away from the caller.
class NearestSuitable : public DispatchStrategy {
public:
    Elevator* choose(vector<Elevator>& es, int floor, bool goingUp) override {
        Elevator* best = nullptr;
        int bestCost = INT_MAX;
        for (auto& e : es) {
            if (e.state() == State::Maintenance) continue;
            int cost = abs(e.floor() - floor);
            bool towards =
                (e.state() == State::MovingUp && e.floor() <= floor && goingUp) ||
                (e.state() == State::MovingDown && e.floor() >= floor && !goingUp);
            if (e.state() != State::Idle && !towards) cost += 100;   // will come later
            cost += static_cast<int>(e.pending());                   // mild load balancing
            if (cost < bestCost) { bestCost = cost; best = &e; }
        }
        return best;
    }
};

class ElevatorController {
    vector<Elevator> elevators_;
    unique_ptr<DispatchStrategy> strategy_;
    mutex mu_;
public:
    ElevatorController(int count, unique_ptr<DispatchStrategy> s) : strategy_(move(s)) {
        for (int i = 0; i < count; ++i) elevators_.emplace_back(i);
    }
    void hallCall(int floor, bool goingUp) {
        lock_guard<mutex> g(mu_);
        if (Elevator* e = strategy_->choose(elevators_, floor, goingUp)) e->addStop(floor);
    }
    void carCall(int elevatorId, int dest) {
        lock_guard<mutex> g(mu_);
        elevators_.at(elevatorId).addStop(dest);
    }
    void tick() {
        lock_guard<mutex> g(mu_);
        for (auto& e : elevators_) e.step();
    }
};

int main() {
    ElevatorController c(2, make_unique<NearestSuitable>());
    c.hallCall(5, false);            // someone on 5 wants to go down
    c.carCall(1, 3);                 // passenger in elevator 1 presses 3
    for (int t = 0; t < 6; ++t) c.tick();
}
```

## Worked trace

Both elevators start idle at floor 0. The hall call at 5 costs 5 for each, so elevator 0 wins (first found). Elevator 1 gets car call 3. Ticks: E0 goes 1, 2, 3, 4, 5 and stops at 5; E1 goes 1, 2, 3 and stops at 3, then becomes idle.

```diagram
{"type":"sequence","title":"Hall call on floor 5, then six ticks","gap":170,"actors":["Controller","NearestSuitable","Elevator 0"],"reveal":true,"messages":[
 {"from":"Controller","to":"NearestSuitable","label":"choose(es, 5, down)","why":"hallCall takes mu_ and asks the strategy; it does not know the cost rule."},
 {"from":"NearestSuitable","to":"NearestSuitable","label":"E0: 5 + 0, E1: 5 + 0","why":"Both idle at floor 0: same distance, no direction penalty, no load. Strict < keeps the first, E0."},
 {"from":"NearestSuitable","to":"Controller","label":"&E0","hl":true,"why":"The choice is returned, not executed: the strategy has no side effects."},
 {"from":"Controller","to":"Elevator 0","label":"addStop(5)","why":"5 > 0, so it goes into up_ and the car switches Idle → MovingUp."},
 {"from":"Controller","to":"Elevator 0","label":"tick() × 5: floors 1..5","why":"Each step moves one floor; at 5 the stop is erased, up_ and down_ are empty, so Idle."}]}
```

```diagram
{"type":"timeline","title":"Worked trace, one span per tick","lanes":["E0","E1"],"unit":"tick","max":6,"tick":1,"spans":[
 {"lane":"E0","start":0,"end":1,"label":"→1"},{"lane":"E0","start":1,"end":2,"label":"→2"},{"lane":"E0","start":2,"end":3,"label":"→3"},
 {"lane":"E0","start":3,"end":4,"label":"→4"},{"lane":"E0","start":4,"end":5,"label":"stop 5","hl":true},{"lane":"E0","start":5,"end":6,"label":"idle","kind":"idle"},
 {"lane":"E1","start":0,"end":1,"label":"→1"},{"lane":"E1","start":1,"end":2,"label":"→2"},{"lane":"E1","start":2,"end":3,"label":"stop 3","hl":true},
 {"lane":"E1","start":3,"end":6,"label":"idle","kind":"idle"}]}
```

## Design notes

- **Strategy for dispatch**: nearest-car, zone-based (elevator A serves floors 1-10), or load-balanced, chosen per building.
- **Observer**: elevators publish floor-change events to landing displays and a monitoring service.
- **Concurrency**: buttons are pressed from many threads; the controller serializes mutations with a mutex. A production system would push requests into a thread-safe queue consumed by a scheduling loop.
- **Direction-aware hall calls**: a stricter design stores hall calls with direction and only stops for a down-call when moving down. The simplified version treats hall calls as plain stops.

## Pitfalls

- Serving requests in FIFO order: causes zig-zagging and huge waits.
- Assigning a hall call to an elevator moving away just because it is physically closest.
- A single god `Elevator` class that also dispatches across elevators.
- Forgetting maintenance mode in dispatch.

> [!PITFALL] "Closest car" is not "best car"
> A car one floor below you but heading down to the basement with eight stops is a worse choice than an idle car six floors away. Distance alone ignores direction and load; the `+100` penalty and `+pending()` term in `NearestSuitable` are there for exactly this.

> [!DEEP] Real dispatch: destination control, cost functions and the simulation loop
> - **Destination dispatch** (Schindler PORT, Otis CompassPlus, KONE): passengers enter their destination in the lobby instead of pressing Up. Knowing destinations up front lets the system group people going to nearby floors into the same car, cutting stops per trip; vendors report double-digit percentage improvements in handling capacity in up-peak traffic.
> - **Cost functions in practice** estimate *time to serve* rather than distance: travel time (acceleration-limited, not constant per floor), door dwell per intermediate stop, and passengers already committed. Many systems minimise the sum of estimated waiting time across all assigned calls, re-evaluating assignments as new calls arrive (dynamic reassignment), which is why a lit hall button can occasionally be answered by a different car.
> - **Up-peak and zoning**: in morning up-peak, sending idle cars back to the lobby (parking policy) matters more than the dispatch rule. Tall buildings split into zones and sky lobbies; that is the "zone-based strategy" generalised.
> - **Simulation design**: separate a *discrete-time* `tick()` (simple, deterministic, ideal in interviews) from an *event-driven* simulation (priority queue of next events ordered by time), which scales to thousands of cars and gives exact timings. Either way, inject the clock so tests are deterministic.
> - **Direction-correct hall calls**: store hall calls as `(floor, Direction)`. While moving up, stop for an up-call or a car call at that floor, but skip a down-call there and serve it on the way back. This is exactly LOOK applied per direction and fixes the simplification noted above.
> - **Concurrency at scale**: rather than one mutex around everything, each car runs its own loop consuming from a thread-safe queue; the dispatcher only enqueues. This is the actor model, and it removes shared mutable state between cars.

> [!REMEMBER]
> - LOOK: keep going while stops remain ahead, reverse at the last stop; two `std::set`s give the next stop in O(log n).
> - Dispatch is a Strategy with a cost of distance, direction and load; maintenance cars are skipped.
> - State for each car's lifecycle, Observer for displays, a mutex (or per-car queues) for concurrent button presses.

### Interview angle

Interviewers probe the scheduling rule (FIFO vs SCAN/LOOK), the dispatch cost function, and how state transitions work. Draw the state diagram. If asked about starvation, note that LOOK bounds waiting to roughly one full sweep.

> [!INTERVIEW]
> Open with the two-decision split ("dispatch picks the car, LOOK picks the floor"), draw the four-state graph, then code `Elevator::step()` first. A correct, tiny `step()` with the transitions is worth more than a half-finished controller.

### Check yourself
- What is the LOOK algorithm? :: Keep moving in the current direction serving all stops ahead, reverse at the last requested stop, then serve the other direction.
- Why use two ordered sets for stops? :: They keep stops above and below sorted and unique, giving the next stop in each direction in O(log n).
- What does the dispatch strategy decide? :: Which elevator serves a hall call, typically by a cost combining distance, direction and load.
- Hall call vs car call? :: Hall call is pressed on a floor with a direction and needs dispatching; car call is a destination pressed inside a specific elevator.

### Flashcards
- Elevator states :: Idle, MovingUp, MovingDown, Maintenance.
- SCAN vs LOOK :: SCAN travels to the end before reversing; LOOK reverses at the last requested stop.
- Patterns in elevator design :: State (lifecycle), Strategy (dispatch), Observer (displays), Singleton-ish controller.
- Why not FIFO scheduling :: Zig-zag travel and long waits.
- Dispatch cost ingredients :: Distance, whether moving towards the caller, current load.
- Starvation bound in LOOK :: About one full sweep in each direction.

# Case study: Movie Ticket Booking (BookMyShow)
<!-- mins: 15 | tags: lld, case-study, bookmyshow, concurrency, locking -->

> [!TLDR]
> Movie booking is a concurrency problem dressed as LLD. Never hold a mutex across payment; instead take a **temporary seat hold with a TTL**, acquired **all-or-nothing** for every requested seat, then **confirm** only if the hold is still yours. Hide the hold behind a `SeatLockProvider` interface (in-memory now, Redis or database row locks in production), and back it with a unique constraint so double booking is impossible.

> [!DEF] Seat hold
> A temporary, time-limited reservation of specific seats for one user, recorded as data with an expiry time rather than as a held lock, so the seats are blocked for everyone else while that user pays and are released automatically if they do not finish in time.

> [!DEF] Atomic operation
> An operation that happens entirely or not at all, and that no other thread can observe half-done; for a multi-seat hold, either every requested seat is held or none is.

> [!DEF] Unique constraint
> A database rule that no two rows in a table may have the same value in a given column or combination of columns; the database rejects any insert that would break it, regardless of what the application code does.
> *Example:* a unique constraint on `(show_id, seat_id)` in the bookings table.

> [!ANALOGY]
> A shop assistant puts the jacket you like behind the counter with your name and "back in 10 minutes" on a tag. Nobody else can buy it while the tag is valid; if you do not return in time, it goes back on the rack. The tag is the TTL hold; the till is `confirm`.

## Requirements (agreed)

- Cities have theatres; theatres have screens; screens have seats (Regular, Premium).
- A show is a movie on a screen at a time. Users browse shows, view the seat map, select seats, pay, get a booking.
- **Core constraint**: two users must never book the same seat for the same show.
- A user who selects seats gets them held for a few minutes while paying; if payment does not finish, the hold expires.
- Out of scope: search ranking, offers, cancellations (mention as extension).

## The concurrency problem

Payment takes minutes. If we mark seats as booked only after payment, two users can both pay for the same seat. If we lock seats with a mutex for the whole payment, the lock is held across user think time and crashes.

The industry answer is a **temporary seat hold with a TTL**:

```text
select seats -> HOLD (locked for user, expires in 10 min)
             -> pay -> CONFIRM (validate hold still mine, mark BOOKED)
             -> timeout -> hold expires, seats free again
```

The hold itself must be acquired atomically for *all* requested seats: all or nothing.

```diagram
{"type":"graph","title":"One seat for one show","nodes":[{"id":"FREE","x":0,"y":0},{"id":"HELD","x":2,"y":0},{"id":"BOOKED","x":4,"y":0}],
 "edges":[{"from":"FREE","to":"HELD","w":"hold (all-or-nothing)","directed":true,"bend":-30},{"from":"HELD","to":"FREE","w":"TTL expires / release","directed":true,"bend":-30,"style":"dashed"},
 {"from":"HELD","to":"BOOKED","w":"confirm: still mine?","directed":true}],
 "steps":[
  {"hl":["FREE"],"note":"Every seat of every show starts FREE."},
  {"hl":["HELD"],"hlEdges":[["FREE","HELD"]],"note":"Asha holds A1 and A2 together: both FREE → HELD in one critical section, with expiry = now + 10 min."},
  {"hl":["FREE"],"hlEdges":[["HELD","FREE"]],"note":"If she abandons payment, the hold simply expires. No thread was blocked and no cleanup job is required for correctness."},
  {"done":["BOOKED"],"hlEdges":[["HELD","BOOKED"]],"note":"If she pays in time, confirm re-checks the hold is still hers and unexpired, then marks BOOKED. BOOKED never goes back (cancellation is a separate flow)."}]}
```

> [!KEY]
> Two different "locks" are in play. The **mutex** protects the in-memory maps for microseconds. The **hold** is a business-level lease that lasts minutes. Confusing them (holding the mutex for minutes) is the classic failure.

## Entities

| Class | Responsibility |
|---|---|
| `Movie`, `Theatre`, `Screen`, `Seat` | catalogue data |
| `Show` | movie + screen + start time; set of booked seat ids |
| `SeatLockProvider` (interface) | hold, validate and release seat holds with TTL |
| `BookingService` | orchestrates hold, confirm, release |
| `PaymentService` (interface) | charge; injected |
| `Booking` | id, user, show, seats, status (Pending, Confirmed, Expired) |

The lock provider is an interface because the in-memory version suits one server, while a real deployment uses Redis (`SET key user NX PX 600000`) or database row locks.

```diagram
{"type":"flow","title":"Booking class diagram","gap":[178,96],"nodes":[
 {"id":"bs","label":"BookingService","sub":"hold(), confirm()","col":1,"row":0,"hl":true},
 {"id":"slp","label":"«interface» SeatLockProvider","sub":"lock, isHeldBy, unlock","col":0,"row":1},
 {"id":"ps","label":"«interface» PaymentService","sub":"charge(user, amount)","col":2,"row":1},
 {"id":"bk","label":"Booking","sub":"id, seats, status","col":1,"row":1},
 {"id":"mem","label":"InMemorySeatLock","sub":"show → seat → Hold","col":0,"row":2},
 {"id":"rd","label":"RedisSeatLock","sub":"SET NX PX + Lua","kind":"cache","col":1,"row":2},
 {"id":"sh","label":"Show","sub":"movie, screen, time","col":2,"row":2}],
 "edges":[{"from":"bs","to":"slp","label":"has-a"},{"from":"bs","to":"ps","label":"has-a"},{"from":"bs","to":"bk","label":"has-a *"},
 {"from":"mem","to":"slp","label":"implements","style":"dashed"},{"from":"rd","to":"slp","label":"implements","style":"dashed","bend":25},{"from":"bk","to":"sh","label":"uses"}],
 "caption":"The lock provider is the variation point: same BookingService on one box or a fleet."}
```

## Code

```cpp
#include <bits/stdc++.h>
using namespace std;
using Clock = chrono::steady_clock;

class SeatLockProvider {
public:
    virtual bool lock(const string& show, const vector<string>& seats, const string& user) = 0;
    virtual bool isHeldBy(const string& show, const string& seat, const string& user) = 0;
    virtual void unlock(const string& show, const vector<string>& seats, const string& user) = 0;
    virtual ~SeatLockProvider() = default;
};

class InMemorySeatLockProvider : public SeatLockProvider {
    struct Hold { string user; Clock::time_point expiry; };
    chrono::seconds ttl_;
    unordered_map<string, unordered_map<string, Hold>> holds_;   // show -> seat -> hold
    mutex mu_;
    static bool heldByOther(const Hold& h, const string& user, Clock::time_point now) {
        return h.expiry > now && h.user != user;
    }
public:
    explicit InMemorySeatLockProvider(chrono::seconds ttl) : ttl_(ttl) {}

    bool lock(const string& show, const vector<string>& seats, const string& user) override {
        lock_guard<mutex> g(mu_);
        auto now = Clock::now();
        auto& m = holds_[show];
        for (auto& s : seats) {                        // phase 1: check all
            auto it = m.find(s);
            if (it != m.end() && heldByOther(it->second, user, now)) return false;
        }
        for (auto& s : seats) m[s] = Hold{user, now + ttl_};   // phase 2: take all
        return true;
    }
    bool isHeldBy(const string& show, const string& seat, const string& user) override {
        lock_guard<mutex> g(mu_);
        auto& m = holds_[show];
        auto it = m.find(seat);
        return it != m.end() && it->second.user == user && it->second.expiry > Clock::now();
    }
    void unlock(const string& show, const vector<string>& seats, const string& user) override {
        lock_guard<mutex> g(mu_);
        auto& m = holds_[show];
        for (auto& s : seats) {
            auto it = m.find(s);
            if (it != m.end() && it->second.user == user) m.erase(it);
        }
    }
};

enum class Status { Pending, Confirmed, Expired };
struct Booking { int id; string user, show; vector<string> seats; Status status; };

class BookingService {
    shared_ptr<SeatLockProvider> locks_;
    unordered_map<string, unordered_set<string>> booked_;   // show -> booked seats
    unordered_map<int, Booking> bookings_;
    int nextId_ = 1;
    mutex mu_;
public:
    explicit BookingService(shared_ptr<SeatLockProvider> l) : locks_(move(l)) {}

    optional<int> hold(const string& user, const string& show, const vector<string>& seats) {
        lock_guard<mutex> g(mu_);
        for (auto& s : seats) if (booked_[show].count(s)) return nullopt;
        if (!locks_->lock(show, seats, user)) return nullopt;
        int id = nextId_++;
        bookings_[id] = Booking{id, user, show, seats, Status::Pending};
        return id;
    }

    // Called after payment succeeds. Fails if the hold expired meanwhile.
    bool confirm(int bookingId) {
        lock_guard<mutex> g(mu_);
        auto it = bookings_.find(bookingId);
        if (it == bookings_.end() || it->second.status != Status::Pending) return false;
        Booking& b = it->second;
        for (auto& s : b.seats)
            if (!locks_->isHeldBy(b.show, s, b.user)) { b.status = Status::Expired; return false; }
        for (auto& s : b.seats) booked_[b.show].insert(s);
        b.status = Status::Confirmed;
        locks_->unlock(b.show, b.seats, b.user);
        return true;
    }
};

int main() {
    auto locks = make_shared<InMemorySeatLockProvider>(chrono::seconds(600));
    BookingService svc(locks);
    auto a = svc.hold("asha", "show1", {"A1", "A2"});
    auto b = svc.hold("ravi", "show1", {"A2", "A3"});   // fails: A2 held by asha
    cout << bool(a) << bool(b) << "\n";                    // 10
    cout << svc.confirm(*a) << "\n";                       // 1
}
```

## Why this is correct

- **Atomic multi-seat hold**: the check phase and take phase run under one mutex, so no other thread can slip in between. Partial holds never happen.
- **Booked check and hold under the service mutex**: a seat cannot be confirmed by one user while another user's hold succeeds.
- **Expiry validated at confirm**: if payment took too long and someone else grabbed the seats after expiry, the confirm fails and the payment is refunded.

```diagram
{"type":"sequence","title":"Seat-lock race: Asha {A1, A2} vs Ravi {A2, A3}","gap":170,"actors":["Asha","BookingService","Ravi"],"reveal":true,"messages":[
 {"from":"Asha","to":"BookingService","label":"hold(show1, {A1, A2})","why":"Asha's request takes the service mutex first."},
 {"from":"Ravi","to":"BookingService","label":"hold(show1, {A2, A3})","why":"Ravi's arrives concurrently and waits on the mutex."},
 {"from":"BookingService","to":"BookingService","label":"check A1, A2 free → take both","hl":true,"why":"Phase 1 checks every seat, phase 2 takes every seat, both under one lock: no partial holds."},
 {"from":"BookingService","to":"Asha","label":"booking 1 (Pending, expires +10 min)","why":"Mutex released. Asha now goes to the payment page; no lock is held while she types."},
 {"from":"BookingService","to":"BookingService","label":"Ravi: A2 held by asha → reject all","why":"All-or-nothing: A3 is free but Ravi does not get it alone, because he asked for the pair."},
 {"from":"BookingService","to":"Ravi","label":"nullopt: pick other seats","why":"Ravi learns immediately instead of after paying."},
 {"from":"Asha","to":"BookingService","label":"confirm(1) after payment","why":"confirm re-validates: every seat still held by asha and unexpired, then marks BOOKED and releases holds."}]}
```

## In a real database

> [!DEF] Pessimistic locking
> A concurrency strategy that assumes conflicts are likely, so it locks the data before reading and changing it and makes every other writer wait until the lock is released.

> [!DEF] Optimistic locking
> A concurrency strategy that assumes conflicts are rare, so it does not lock while working; instead the final write succeeds only if the data is unchanged since it was read (checked with a version number or status), and the loser retries or gives up.

- **Pessimistic**: `SELECT ... FROM show_seats WHERE show_id=? AND seat_id IN (...) FOR UPDATE`, check status, update to HELD with expiry, commit.
- **Optimistic**: `UPDATE show_seats SET status='HELD', user=?, version=version+1 WHERE show_id=? AND seat_id=? AND status='FREE'`; if affected rows is less than requested, roll back.
- **Safety net**: a unique constraint on `(show_id, seat_id)` in the confirmed bookings table makes double booking impossible even if application logic has a bug.

## Pitfalls

- Locking seats one by one without all-or-nothing: user A holds A1, user B holds A2, both wanting A1 and A2; each gets half.
- Holding a mutex across the payment call.
- Trusting the client's view of seat availability.
- Using one global mutex at scale: mention per-show locks (a `map<showId, mutex>`) or sharding by show.

> [!DEF] Deadlock
> A state in which two or more threads each hold a lock the other needs and wait for each other forever, so none can make progress.
> *Example:* thread 1 holds seat A1's lock and waits for A2, while thread 2 holds A2 and waits for A1.

> [!PITFALL] Locking seats one at a time
> If `hold` locks A1, then A2, a concurrent request locking A2 then A1 can interleave so each user gets one seat of the pair (and with real per-seat mutexes, the opposite orders deadlock). Check-all-then-take-all under one lock, or acquire per-seat locks in sorted seat order.

> [!DEEP] Distributed holds, fencing tokens, idempotent payments
> - **Redis holds for many seats**: `SET k v NX PX ttl` is atomic for one key only. For a multi-seat hold, run a Lua script that checks every key and sets them all (scripts execute atomically on a single Redis node), and put all seats of a show on the same slot with a hash tag like `{show1}:A1` so Redis Cluster accepts the multi-key script.
> - **Release safely**: delete a hold only if its value is still your user or token (`if redis.call('get', k) == token then return redis.call('del', k) end`); a blind `DEL` after your TTL expired would release someone else's new hold.
> - **Fencing tokens** (Martin Kleppmann, "How to do distributed locking", 2016): a process can pause (GC, network) past its lease and act as if it still holds it. Attach a monotonically increasing token to each hold and have the final write (the bookings table) reject any token older than the latest seen. The database unique constraint on `(show_id, seat_id)` is the ultimate fence.
> - **Payment idempotency**: send an idempotency key (the booking id) to the payment gateway, so a retried charge after a timeout is not double-billed. If payment succeeds but confirm fails (hold expired), the saga's compensation step is a refund.
> - **Hot shows**: for a blockbuster opening, millions hit one show. Mitigations: a virtual waiting room (queue admission tokens), per-show sharding so one show's contention does not slow others, and seat-map reads served from a cache that is allowed to be slightly stale because the hold step re-checks authoritatively.

> [!REMEMBER]
> - Hold with TTL, then confirm: never keep a mutex (or DB transaction) open across payment.
> - Multi-seat holds are all-or-nothing: check every seat, then take every seat, in one critical section.
> - Confirm re-validates the hold; back it with a unique constraint on (show_id, seat_id) as the final safety net.

### Interview angle

This problem exists to test concurrency. Lead with the hold-with-TTL idea, show atomic all-or-nothing locking, then discuss DB-level options (row locks, optimistic version checks, unique constraints) and Redis TTL keys. Patterns: Strategy for pricing and payment, Observer for notifications after confirmation, Factory for seat types.

> [!INTERVIEW]
> Say the invariant first: "a seat for a show is sold at most once". Then show the three layers that protect it: the in-process critical section, the TTL hold, and the database unique constraint. Interviewers listen for that defence in depth.

### Check yourself
- Why hold seats with a TTL instead of booking immediately or holding a mutex during payment? :: Payment takes minutes; a TTL hold reserves seats without blocking threads and auto-releases if the user abandons.
- Why must a multi-seat hold be all-or-nothing? :: Otherwise two users can each grab part of overlapping selections, leaving both with unusable partial holds.
- What does confirm check before marking seats booked? :: That every seat is still held by this user and the hold has not expired.
- Name a database-level safeguard against double booking. :: A unique constraint on (show_id, seat_id) for confirmed bookings, or SELECT FOR UPDATE row locks, or optimistic version checks.

### Flashcards
- Booking flow :: Select, hold with TTL, pay, confirm (validate hold), or expire.
- Redis seat hold :: `SET seat_key user NX PX ttl` per seat, ideally atomic for all seats via a Lua script.
- Pessimistic DB locking :: `SELECT ... FOR UPDATE` on the seat rows inside a transaction.
- Optimistic DB locking :: Conditional update on status or version; zero affected rows means someone else won.
- Scaling the in-memory lock :: Per-show mutexes or sharding by show id.
- Payment after hold expired :: Confirm fails, refund the payment.

# Case study: Splitwise
<!-- mins: 13 | tags: lld, case-study, splitwise, strategy -->

> [!TLDR]
> Splitwise reduces to three ideas: **integer money** (paise, with remainders assigned deterministically), **split types as Strategies** chosen by a Factory (Equal, Exact, Percent, and anything new is one class), and **net balances** that always sum to zero. "Simplify debts" greedily matches the largest debtor with the largest creditor: at most \( n - 1 \) payments, while the true minimum is NP-hard.

> [!DEF] Minor currency unit
> The smallest unit of a currency, such as the paisa (1/100 rupee) or the cent; storing money as a whole number of minor units in an integer avoids the rounding errors of floating-point types like `double`.
> *Example:* ₹30.00 is stored as `3000` paise.

> [!DEF] Net balance
> One signed number per user equal to everything they paid for the group minus everything they consumed: positive means the group owes them, negative means they owe the group. Across a group, net balances always sum to zero.

> [!DEF] Debt simplification
> Turning a group's net balances into a short list of payments that settles everyone, possibly having people pay someone they never shared an expense with.
> *Example:* P owes Q 500 and Q owes R 500 becomes a single payment, P pays R 500.

> [!DEF] NP-hard
> A label for problems at least as hard as a large family of famous problems (such as subset-sum or the travelling salesman problem) for which nobody knows an algorithm that always finds the exact answer in polynomial time (time like \( n^2 \) or \( n^3 \)); known exact methods take exponential time, so large instances are solved with heuristics.

## Requirements (agreed)

- Users and groups. Any user can add an expense: who paid, amount, participants, split type.
- Split types: **Equal**, **Exact** amounts, **Percent**. New types should be easy to add.
- Show each user's balances: who owes whom how much.
- "Simplify debts": settle the group with few transactions.
- Out of scope: currencies, receipts, notifications (mention Observer).

## Modelling money

Never use `double` for money: 0.1 + 0.2 is not exactly 0.3 in binary floating point. Store amounts as integers in the smallest unit (paise). Splitting 100 paise three ways gives 34, 33, 33; decide deterministically who absorbs the remainder.

> [!PITFALL] Shares that do not add up
> `3000 / 7` per person times 7 is 2996, not 3000: four paise vanish. Every split strategy must guarantee `sum(shares) == amount`, distributing the remainder by a fixed rule (first participants, or the payer). Assert it in tests.

## Entities

| Class | Responsibility |
|---|---|
| `User` | id, name |
| `Expense` | payer, amount, participants, split type, computed shares |
| `SplitStrategy` (interface) | compute each participant's share, validate inputs |
| `EqualSplit`, `ExactSplit`, `PercentSplit` | concrete strategies |
| `SplitFactory` | map split type to strategy |
| `BalanceSheet` | net balance per user (positive: is owed, negative: owes) |
| `ExpenseService` | add expense, query balances, simplify |

```diagram
{"type":"flow","title":"Splitwise class diagram","gap":[178,96],"nodes":[
 {"id":"es","label":"ExpenseService","sub":"addExpense(), simplify()","col":1,"row":0,"hl":true},
 {"id":"sf","label":"SplitFactory","sub":"make(SplitType)","col":0,"row":1},
 {"id":"bs","label":"BalanceSheet","sub":"net_: user → paise","kind":"store","col":2,"row":1},
 {"id":"ss","label":"«interface» SplitStrategy","sub":"shares(amt, n, values) = 0","col":1,"row":1},
 {"id":"eq","label":"EqualSplit","sub":"amt / n + remainder","col":0,"row":2},
 {"id":"ex","label":"ExactSplit","sub":"validate sum","col":1,"row":2},
 {"id":"pc","label":"PercentSplit","sub":"validate 100%","col":2,"row":2}],
 "edges":[{"from":"es","to":"sf","label":"uses"},{"from":"es","to":"bs","label":"has-a"},{"from":"sf","to":"ss","label":"creates"},{"from":"es","to":"ss","label":"uses"},
 {"from":"eq","to":"ss","label":"implements","style":"dashed"},{"from":"ex","to":"ss","label":"implements","style":"dashed"},{"from":"pc","to":"ss","label":"implements","style":"dashed"}],
 "caption":"Adding 'split by shares' is one new class and one factory entry; ExpenseService is untouched."}
```

## Net balances

For an expense where P pays amount A and participant i's share is s_i: `net[P] += A` and `net[i] -= s_i` for each participant. The sum of all nets is always zero. A user with net +300 should receive 300 in total; one with net -300 should pay 300.

> [!KEY]
> Store **net balances**, not a ledger of who-owes-whom pairs. One number per user is enough to answer "how much do I owe overall?" and to settle up, and the invariant \( \sum_u \text{net}[u] = 0 \) is a free correctness check after every expense.

```diagram
{"type":"sequence","title":"addExpense(A pays 3000, equal among A, B, C)","gap":170,"actors":["ExpenseService","SplitFactory","EqualSplit"],"reveal":true,"messages":[
 {"from":"ExpenseService","to":"SplitFactory","label":"make(Equal)","why":"The service never switches on split type; it asks the factory."},
 {"from":"SplitFactory","to":"ExpenseService","label":"unique_ptr<SplitStrategy>","why":"Returned as the interface type."},
 {"from":"ExpenseService","to":"EqualSplit","label":"shares(3000, 3, {})","why":"Each strategy validates its own inputs (Exact sums, Percent = 100)."},
 {"from":"EqualSplit","to":"ExpenseService","label":"[1000, 1000, 1000]","why":"3000 % 3 = 0, so no remainder to spread this time."},
 {"from":"ExpenseService","to":"ExpenseService","label":"net[A] += 3000; net[A,B,C] -= 1000","hl":true,"why":"A: +2000, B: -1000, C: -1000. Sum is zero, as always."}]}
```

## Code

```cpp
#include <bits/stdc++.h>
using namespace std;
using Money = long long;   // paise

class SplitStrategy {
public:
    // values: unused for equal, amounts for exact, percents for percent
    virtual vector<Money> shares(Money amount, size_t n, const vector<Money>& values) const = 0;
    virtual ~SplitStrategy() = default;
};

class EqualSplit : public SplitStrategy {
public:
    vector<Money> shares(Money amt, size_t n, const vector<Money>&) const override {
        vector<Money> r(n, amt / (Money)n);
        for (Money i = 0; i < amt % (Money)n; ++i) r[i]++;   // spread remainder
        return r;
    }
};
class ExactSplit : public SplitStrategy {
public:
    vector<Money> shares(Money amt, size_t n, const vector<Money>& v) const override {
        if (v.size() != n || accumulate(v.begin(), v.end(), 0LL) != amt)
            throw invalid_argument("exact amounts must sum to total");
        return v;
    }
};
class PercentSplit : public SplitStrategy {
public:
    vector<Money> shares(Money amt, size_t n, const vector<Money>& p) const override {
        if (p.size() != n || accumulate(p.begin(), p.end(), 0LL) != 100)
            throw invalid_argument("percents must sum to 100");
        vector<Money> r(n);
        Money given = 0;
        for (size_t i = 0; i < n; ++i) { r[i] = amt * p[i] / 100; given += r[i]; }
        r[0] += amt - given;                       // rounding leftover
        return r;
    }
};

enum class SplitType { Equal, Exact, Percent };

class SplitFactory {
public:
    static unique_ptr<SplitStrategy> make(SplitType t) {
        switch (t) {
            case SplitType::Equal:   return make_unique<EqualSplit>();
            case SplitType::Exact:   return make_unique<ExactSplit>();
            case SplitType::Percent: return make_unique<PercentSplit>();
        }
        throw invalid_argument("unknown split");
    }
};

class ExpenseService {
    unordered_map<string, Money> net_;
public:
    void addExpense(const string& payer, Money amt, const vector<string>& users,
                    SplitType type, const vector<Money>& values = {}) {
        auto s = SplitFactory::make(type)->shares(amt, users.size(), values);
        net_[payer] += amt;
        for (size_t i = 0; i < users.size(); ++i) net_[users[i]] -= s[i];
    }

    // Greedy: repeatedly settle the largest debtor with the largest creditor.
    vector<tuple<string, string, Money>> simplify() const {
        priority_queue<pair<Money, string>> cred, debt;   // max-heaps
        for (auto& [u, v] : net_) {
            if (v > 0) cred.push({v, u});
            else if (v < 0) debt.push({-v, u});
        }
        vector<tuple<string, string, Money>> tx;
        while (!cred.empty() && !debt.empty()) {
            auto [c, cu] = cred.top(); cred.pop();
            auto [d, du] = debt.top(); debt.pop();
            Money x = min(c, d);
            tx.emplace_back(du, cu, x);                     // du pays cu x
            if (c > x) cred.push({c - x, cu});
            if (d > x) debt.push({d - x, du});
        }
        return tx;
    }
};

int main() {
    ExpenseService s;
    s.addExpense("A", 3000, {"A", "B", "C"}, SplitType::Equal);   // A paid 30.00
    s.addExpense("B", 1200, {"B", "C"}, SplitType::Exact, {200, 1000});
    for (auto& [from, to, amt] : s.simplify())
        cout << from << " pays " << to << " " << amt << "\n";
}
```

## Worked example

Expense 1: A pays 3000 split equally: each share 1000. Net: A +2000, B -1000, C -1000.
Expense 2: B pays 1200; B's share 200, C's 1000. Net: B -1000 + 1200 - 200 = 0, C -1000 - 1000 = -2000.
Final: A +2000, B 0, C -2000. Simplify gives one transaction: C pays A 2000.

```diagram
{"type":"array","title":"Net balances (paise) after each step","rows":[{"label":"net","cells":[0,0,0],"marks":{"0":"A","1":"B","2":"C"},"indices":false}],
 "note":"Everyone starts at zero.",
 "steps":[
  {"rows":[{"label":"net","cells":[2000,-1000,-1000],"marks":{"0":"A","1":"B","2":"C"},"indices":false,"hl":[0]}],"note":"A pays 3000, equal split: A +3000 − 1000, B −1000, C −1000. Sum 0."},
  {"rows":[{"label":"net","cells":[2000,0,-2000],"marks":{"0":"A","1":"B","2":"C"},"indices":false,"hl":[1,2]}],"note":"B pays 1200, exact {B 200, C 1000}: B −1000 + 1200 − 200 = 0; C −1000 − 1000 = −2000."},
  {"rows":[{"label":"net","cells":[0,0,0],"marks":{"0":"A","1":"B","2":"C"},"indices":false,"ok":[0,2]}],"note":"simplify(): largest creditor A (2000), largest debtor C (2000). C pays A 2000; both cleared in one transaction."}]}
```

## About "simplify debts"

The greedy settles each step by fully clearing at least one person, so it produces **at most n - 1 transactions** for n non-zero users. Finding the true *minimum* number of transactions is NP-hard in general (it relates to partitioning users into zero-sum subgroups), so production apps use a greedy like this. Say this explicitly; it impresses interviewers.

```diagram
{"type":"graph","title":"Why netting first helps: a debt chain","nodes":[{"id":"P","x":0,"y":0},{"id":"Q","x":2,"y":0},{"id":"R","x":1,"y":1.6}],
 "edges":[{"from":"P","to":"Q","w":"500","directed":true},{"from":"Q","to":"R","w":"500","directed":true},{"from":"P","to":"R","w":"300","directed":true,"dim":true}],
 "steps":[
  {"notes":{"P":"owes","Q":"owes","R":"owed"},"note":"Raw debts: P→Q 500, Q→R 500, P→R 300. Three payments if settled pairwise."},
  {"notes":{"P":"−800","Q":"0","R":"+800"},"hl":["Q"],"note":"Net balances: P −800, Q 0, R +800. Q is perfectly balanced and drops out entirely."},
  {"notes":{"P":"0","Q":"0","R":"0"},"hlEdges":[["P","R"]],"done":["P","Q","R"],"note":"Greedy: largest debtor P pays largest creditor R 800. One payment instead of three."}]}
```

## Pitfalls

- `double` for money and equality checks on floats.
- Losing the remainder paise in equal or percent splits, so the shares do not sum to the total.
- Storing only pairwise debts and forgetting they need netting (A owes B 100 and B owes A 60 is really A owes B 40).
- A `switch` on split type spread across the code instead of one factory.

> [!DEEP] Exact minimum settlement, ledgers, and concurrency
> - **Why the optimum is hard**: if the non-zero users can be partitioned into \( k \) groups that each sum to zero, the group can settle in \( n - k \) transactions, and the minimum is \( n - k_{\max} \). Maximising \( k \) generalises subset-sum, hence NP-hard. For small groups (\( n \le 20 \)) an exact answer is feasible with bitmask DP: compute the sum of every subset (\( 2^n \) masks) and let `dp[mask]` be the most zero-sum groups that `mask` splits into; this is LeetCode 465 "Optimal Account Balancing".
> - **Product trade-off**: Splitwise's "simplify debts" may suggest that you pay someone you never shared an expense with (as P pays R above). Some groups dislike that, so it is a per-group setting, which is exactly a Strategy (`PairwiseSettlement` vs `SimplifiedSettlement`).
> - **Ledger, not mutable balances**: production systems store immutable expense and payment events (double-entry style: every expense debits participants and credits the payer by equal totals) and derive balances by folding them. Editing or deleting an expense becomes a reversing entry, which keeps audit history and makes balance recomputation trivially correct.
> - **Rounding rules**: banks and tax systems use explicit rules (round half to even, or the largest remainder method, which gives leftover paise to the participants with the largest fractional parts). The key is that the rule is deterministic and the shares sum to the total.
> - **Concurrency**: two expenses added at once both do read-modify-write on `net_`. Guard with a mutex per group (groups are independent), or in a database apply each expense in one transaction that inserts the expense row and updates balance rows together.

> [!REMEMBER]
> - Money as integer paise; every split's shares must sum exactly to the amount.
> - Split types are Strategies made by a Factory; the service never switches on type.
> - Net balances sum to zero; greedy largest-debtor-to-largest-creditor gives at most n − 1 payments, and the exact minimum is NP-hard.

### Interview angle

Key discussion points: Strategy plus Factory for split types (adding "by shares" is one class), integer money, validation per split type, the net-balance invariant (sum is zero), and the greedy simplify with its n - 1 bound and NP-hardness of the optimum. Concurrency: guard `net_` with a mutex if expenses are added concurrently.

> [!INTERVIEW]
> Bring up integer money before the interviewer does, and state the zero-sum invariant out loud. Both take ten seconds and immediately separate you from candidates who store `double balance` on a `User`.

### Check yourself
- Why store money as integer paise? :: Binary floating point cannot represent most decimal fractions exactly, so sums and equality checks drift.
- How is net balance updated for an expense? :: Payer's net increases by the full amount; each participant's net decreases by their share.
- How does the greedy simplification work? :: Repeatedly match the largest creditor with the largest debtor, settle the minimum of the two, and push back any remainder.
- Is the greedy optimal? :: No; it guarantees at most n - 1 transactions, but the true minimum is NP-hard in general.

### Flashcards
- Splitwise split types as a pattern :: Strategy, selected by a Factory.
- Invariant of net balances :: They always sum to zero.
- Equal split of 100 among 3 :: 34, 33, 33 (remainder assigned deterministically).
- Simplify debts data structure :: Two max-heaps: creditors and debtors.
- Max transactions from greedy :: n - 1 for n users with non-zero balance.
- Pairwise debts need :: Netting in both directions before display.

# Case study: Snake and Ladder and Tic-Tac-Toe
<!-- mins: 13 | tags: lld, case-study, games, snake-ladder, tic-tac-toe -->

> [!TLDR]
> Board-game prompts test pure modelling. **Snake and Ladder**: snakes and ladders are both just jumps, so one `map<int,int>` handles them; turns rotate through a `deque`; the `Dice` is injected so tests are deterministic. **Tic-Tac-Toe**: keep +1/−1 counters per row, column and both diagonals, and a win is any touched counter reaching \( \pm N \): O(1) per move.

> [!DEF] Round-robin
> A turn-taking scheme in which participants are served one after another in a fixed cyclic order, and whoever just had a turn goes to the back of the line.
> *Example:* players asha, ravi, asha, ravi... taken from the front of a `deque` and pushed to its back.

> [!DEF] Pseudo-random number generator (PRNG)
> An algorithm that produces a long sequence of numbers that look random but are completely determined by a starting value called the seed, so the same seed always gives the same sequence. C++'s `std::mt19937` is one.

> [!DEF] Test double
> A stand-in object used in tests in place of a real dependency, implementing the same interface but behaving predictably, so the code under test can be checked deterministically.
> *Example:* a `LoadedDice` that returns a fixed sequence of rolls.

> [!DEF] Anti-diagonal
> The diagonal of a square grid that runs from the top-right corner to the bottom-left; in an \( N \times N \) grid with rows and columns numbered from 0, it is the cells where row + column = \( N - 1 \).

## Why games are asked

Board games are popular machine-coding prompts because rules are familiar, so the interview focuses purely on modelling: board, players, turns, rules, win detection, and extensibility (new dice, bigger boards, more players).

## Snake and Ladder: requirements

- Board of 100 cells; snakes move you down, ladders up. Multiple players take turns.
- A dice roll moves you forward; landing on a snake head or ladder foot jumps you.
- You must land exactly on 100; a roll overshooting 100 is wasted.
- Extensible: multiple dice, different dice types, custom boards.

## Snake and Ladder: design

Key insight: snakes and ladders are the *same thing* for movement: a jump from one cell to another. Store one `unordered_map<int,int> jumps`. Keep separate counts only if the UI needs to draw them differently.

> [!KEY]
> Model by *behaviour*, not by name. A snake and a ladder have different pictures but identical behaviour (move from cell a to cell b), so they are one data entry, not two classes.

| Class | Responsibility |
|---|---|
| `Dice` (interface) | `roll()`; `StandardDice`, `LoadedDice` for tests |
| `Board` | size, jumps; `resolve(cell)` gives the final cell |
| `Player` | name, position |
| `Game` | queue of players, turn loop, winner detection |

```diagram
{"type":"flow","title":"Snake and Ladder class diagram","gap":[180,96],"nodes":[
 {"id":"g","label":"SnakeLadderGame","sub":"play() → winner","col":1,"row":0,"hl":true},
 {"id":"d","label":"«interface» Dice","sub":"roll() = 0","col":0,"row":1},
 {"id":"b","label":"Board","sub":"size, jumps_, resolve(cell)","col":1,"row":1},
 {"id":"p","label":"Player","sub":"name, pos","col":2,"row":1},
 {"id":"sd","label":"StandardDice","sub":"count × uniform(1, 6)","col":0,"row":2},
 {"id":"ld","label":"LoadedDice","sub":"fixed sequence, tests","col":1,"row":2}],
 "edges":[{"from":"g","to":"d","label":"has-a"},{"from":"g","to":"b","label":"has-a"},{"from":"g","to":"p","label":"has-a deque *"},
 {"from":"sd","to":"d","label":"implements","style":"dashed"},{"from":"ld","to":"d","label":"implements","style":"dashed"}],
 "caption":"Randomness lives behind one interface, so the whole game becomes testable."}
```

```cpp
#include <bits/stdc++.h>
using namespace std;

class Dice {
public:
    virtual int roll() = 0;
    virtual ~Dice() = default;
};
class StandardDice : public Dice {
    mt19937 rng_{random_device{}()};
    int count_;
public:
    explicit StandardDice(int count = 1) : count_(count) {}
    int roll() override {
        uniform_int_distribution<int> d(1, 6);
        int s = 0;
        for (int i = 0; i < count_; ++i) s += d(rng_);
        return s;
    }
};

class Board {
    int size_;
    unordered_map<int, int> jumps_;          // snake head -> tail, ladder foot -> top
public:
    explicit Board(int size) : size_(size) {}
    void addJump(int from, int to) {
        if (from == to || from < 1 || from >= size_ || to < 1 || to > size_)
            throw invalid_argument("bad jump");
        jumps_[from] = to;
    }
    int size() const { return size_; }
    int resolve(int cell) const {
        auto it = jumps_.find(cell);
        return it == jumps_.end() ? cell : it->second;
    }
};

struct Player { string name; int pos = 0; };

class SnakeLadderGame {
    Board board_;
    unique_ptr<Dice> dice_;
    deque<Player> turn_;
public:
    SnakeLadderGame(Board b, unique_ptr<Dice> d, const vector<string>& names)
        : board_(move(b)), dice_(move(d)) {
        for (auto& n : names) turn_.push_back(Player{n});
    }
    string play() {
        while (true) {
            Player p = turn_.front(); turn_.pop_front();
            int next = p.pos + dice_->roll();
            if (next <= board_.size()) p.pos = board_.resolve(next);   // exact landing rule
            if (p.pos == board_.size()) return p.name;
            turn_.push_back(p);
        }
    }
};

int main() {
    Board b(100);
    b.addJump(99, 54); b.addJump(70, 55); b.addJump(52, 42);   // snakes
    b.addJump(6, 25);  b.addJump(11, 40); b.addJump(60, 85);   // ladders
    SnakeLadderGame g(move(b), make_unique<StandardDice>(), {"asha", "ravi"});
    cout << g.play() << " wins\n";
}
```

The `deque` rotation implements round-robin turns. Dice is injected (DIP), so a test can pass a `LoadedDice` returning a fixed sequence to verify jumps and the exact-landing rule deterministically. Validation should also reject chains that create cycles if you allow chained jumps.

```diagram
{"type":"sequence","title":"One turn: asha at 5 rolls a 1","gap":170,"actors":["Game","Dice","Board"],"reveal":true,"messages":[
 {"from":"Game","to":"Game","label":"p = turn_.front(); pop_front()","why":"Round-robin: the player at the front of the deque moves."},
 {"from":"Game","to":"Dice","label":"roll()","why":"The game does not know whether the dice is random or loaded."},
 {"from":"Dice","to":"Game","label":"1","why":"next = 5 + 1 = 6, which is ≤ 100, so the move is legal."},
 {"from":"Game","to":"Board","label":"resolve(6)","why":"Board looks 6 up in jumps_."},
 {"from":"Board","to":"Game","label":"25 (ladder 6 → 25)","hl":true,"why":"A ladder and a snake are the same lookup; a cell with no jump returns itself."},
 {"from":"Game","to":"Game","label":"pos = 25 ≠ 100 → push_back(p)","why":"Not a win, so asha goes to the back of the queue and ravi plays next."}]}
```

## Tic-Tac-Toe: requirements

- N x N board, two players (X and O), alternate turns.
- Detect win (full row, column or diagonal) or draw after each move.
- Follow-up: make win detection O(1) per move.

## Tic-Tac-Toe: O(1) win detection

Naive check scans the row, column and diagonals after each move: O(N). Better: keep counters. X adds +1, O adds -1 to `rows[r]`, `cols[c]`, and `diag` if `r == c`, `anti` if `r + c == N - 1`. A player wins when any touched counter reaches `+N` or `-N`.

```diagram
{"type":"matrix","title":"O(1) win detection, N = 3","items":[
 {"label":"board","values":[[".",".","."],[".",".","."],[".",".","."]]},
 {"label":"rows","values":[[0],[0],[0]]},
 {"label":"cols","values":[[0,0,0]]},
 {"label":"diag, anti","values":[[0,0]]}],
 "steps":[
  {"items":[{"label":"board","values":[[".",".","X"],[".",".","."],[".",".","."]],"hl":[[0,2]]},{"label":"rows","values":[[1],[0],[0]],"hl":[[0,0]]},{"label":"cols","values":[[0,0,1]],"hl":[[0,2]]},{"label":"diag, anti","values":[[0,1]],"hl":[[0,1]]}],"note":"X at (0,2): rows[0], cols[2] += 1; r + c = 2 = N − 1, so anti += 1."},
  {"items":[{"label":"board","values":[["○",".","X"],[".",".","."],[".",".","."]],"hl":[[0,0]]},{"label":"rows","values":[[0],[0],[0]],"hl":[[0,0]]},{"label":"cols","values":[[-1,0,1]],"hl":[[0,0]]},{"label":"diag, anti","values":[[-1,1]],"hl":[[0,0]]}],"note":"O at (0,0): −1 to rows[0], cols[0] and diag (r == c). Row 0 is now mixed: 0."},
  {"items":[{"label":"board","values":[["○",".","X"],[".","X","."],[".",".","."]],"hl":[[1,1]]},{"label":"rows","values":[[0],[1],[0]],"hl":[[1,0]]},{"label":"cols","values":[[-1,1,1]],"hl":[[0,1]]},{"label":"diag, anti","values":[[0,2]],"hl":[[0,0],[0,1]]}],"note":"X at the centre touches four counters: rows[1], cols[1], diag and anti. anti = 2."},
  {"items":[{"label":"board","values":[["○",".","X"],["○","X","."],[".",".","."]],"hl":[[1,0]]},{"label":"rows","values":[[0],[0],[0]],"hl":[[1,0]]},{"label":"cols","values":[[-2,1,1]],"hl":[[0,0]]},{"label":"diag, anti","values":[[0,2]]}],"note":"O at (1,0): cols[0] = −2. O threatens column 0."},
  {"items":[{"label":"board","values":[["○",".","X"],["○","X","."],["X",".","."]],"hl":[[0,2],[1,1],[2,0]]},{"label":"rows","values":[[0],[0],[1]],"hl":[[2,0]]},{"label":"cols","values":[[-1,1,1]],"hl":[[0,0]]},{"label":"diag, anti","values":[[0,3]],"hl":[[0,1]]}],"note":"X at (2,0) blocks O and makes anti = 3 = N: X wins, detected by checking four numbers, not scanning the board."}]}
```

```cpp
class TicTacToe {
    int n_, moves_ = 0;
    std::vector<std::vector<char>> grid_;
    std::vector<int> rows_, cols_;
    int diag_ = 0, anti_ = 0;
public:
    explicit TicTacToe(int n) : n_(n), grid_(n, std::vector<char>(n, '.')), rows_(n), cols_(n) {}

    // Returns 'X' or 'O' if that move wins, 'D' for draw, 0 to continue.
    char move(int r, int c, char player) {
        if (r < 0 || r >= n_ || c < 0 || c >= n_ || grid_[r][c] != '.')
            throw std::invalid_argument("illegal move");
        grid_[r][c] = player;
        int v = player == 'X' ? 1 : -1;
        rows_[r] += v; cols_[c] += v;
        if (r == c) diag_ += v;
        if (r + c == n_ - 1) anti_ += v;
        ++moves_;
        if (std::abs(rows_[r]) == n_ || std::abs(cols_[c]) == n_ ||
            std::abs(diag_) == n_ || std::abs(anti_) == n_)
            return player;
        return moves_ == n_ * n_ ? 'D' : 0;
    }
};
```

Each move is O(1) time; memory is O(N) for counters plus O(N^2) for the grid (needed only to reject occupied cells).

## Shared game design ideas

- **Player strategy**: `HumanPlayer` reads input, `BotPlayer` chooses moves; both implement `Player::nextMove(board)` (Strategy).
- **Rules as a component**: a `WinningStrategy` interface lets you add "4 in a row" variants without touching the game loop.
- **Game state**: `InProgress`, `Won`, `Draw` as an enum; reject moves after the game ends.
- **Undo**: Command objects for moves (store row, col, player; undo subtracts from counters).

## Pitfalls

- Separate `Snake` and `Ladder` classes with duplicate logic when a jump map suffices.
- Forgetting the exact-landing rule or an overshoot handling decision.
- Not validating that no jump starts at the final cell, or a snake and a ladder share a start.
- Tic-Tac-Toe: checking the anti-diagonal with `r == n - c` (off by one; correct is `r + c == n - 1`).

> [!PITFALL] Counters need the grid too
> The counters alone cannot tell you a cell is already taken: X then O on the same cell would leave the counters looking legal. Keep the grid (or a bitset) to reject occupied cells; the counters only answer "did that move win?".

> [!DEEP] Bitboards, minimax, and fair randomness
> - **Bitboards**: for 3 × 3, each player's cells fit in a 9-bit mask; a win is `(mask & w) == w` for one of 8 precomputed winning masks. Chess engines use the same idea with 64-bit boards, where one AND/shift tests many squares at once.
> - **An unbeatable bot**: Tic-Tac-Toe has at most 9! move orders (and only 5,478 legal positions), so plain minimax searches the whole tree instantly; perfect play by both sides is a draw. Alpha-beta pruning and memoising positions by bitboard make it trivial. Plug it in as `BotPlayer` behind the `Player` strategy interface.
> - **Snake and Ladder as a Markov chain**: the game has no decisions, so the expected number of turns is computed exactly by solving the absorbing Markov chain (or by DP from cell 100 backwards with the exact-landing rule creating self-loops). Classic boards average roughly 30 to 40 turns for one player.
> - **Randomness done right**: `rand() % 6` is biased and low quality; use `std::mt19937` with `std::uniform_int_distribution`. Seed once (not per roll), and for reproducible tests inject a fixed seed or a `LoadedDice`. `std::random_device` may be deterministic on some older platforms (notably MinGW before GCC 9.2), so do not rely on it alone for security.
> - **Validating boards**: reject a jump starting at the last cell, two jumps from one start, and (if chaining is allowed) cycles. Cycle detection is a DFS over the jump map, since each cell has at most one outgoing jump: follow pointers and detect a revisit.

> [!REMEMBER]
> - Snakes and ladders are one jump map; turns rotate via a deque; dice injected for tests; overshoot means stay put.
> - Tic-Tac-Toe: +1/−1 counters per row, column, diag (`r == c`) and anti (`r + c == n − 1`); win at \( |\text{counter}| = N \).
> - Extensions land in one class each: Dice, Player strategy, WinningStrategy, Command for undo.

### Interview angle

Expect extensions: "support 3 dice", "add a bot", "make win detection O(1)", "board size configurable". Show that each lands in one class: `Dice`, `Player` strategy, counters, `Board` constructor.

> [!INTERVIEW]
> When you write `play()`, immediately add a `LoadedDice` test case in `main()` that hits a ladder, a snake and an overshoot. Demonstrating testability of a random game is a cheap, memorable signal.

### Check yourself
- Why can snakes and ladders share one data structure? :: Both are just jumps from one cell to another, so a single map from start cell to end cell handles both.
- How are turns rotated in Snake and Ladder? :: Pop the front player from a deque, play the turn, push them to the back.
- How do you detect a Tic-Tac-Toe win in O(1) per move? :: Counters per row, column, diagonal and anti-diagonal; X adds +1, O adds -1; a win is when a touched counter's absolute value reaches N.
- Why inject the Dice? :: So tests can use a deterministic loaded dice and new dice types need no game changes.

### Flashcards
- Anti-diagonal condition :: `r + c == n - 1`.
- Snake and Ladder overshoot rule :: If the roll goes beyond the last cell, the player stays put.
- Tic-Tac-Toe draw condition :: All N x N cells filled without a win.
- Patterns in board games :: Strategy (players, winning rules), Command (undo), Factory (pieces), State (game status).
- Testing random games :: Inject a deterministic dice or seeded RNG.

# OOP and LLD rapid-fire
<!-- mins: 10 | tags: oop, lld, revision -->

> [!TLDR]
> Thirty-second answers to the OOP, SOLID, pattern and LLD questions interviewers ask most, plus a pattern-selection map. Answer each aloud before reading it; the expert section adds the C++ follow-ups (slicing, CRTP, devirtualisation, memory model, SBO) that separate a good answer from the best one in the room.

> [!DEF] Four pillars of OOP
> The four ideas usually named as the foundation of object-oriented programming: encapsulation (guard data behind methods), abstraction (expose what, hide how), inheritance (build new classes on existing ones) and polymorphism (one call, behaviour chosen by the object's type).

> [!DEF] Curiously recurring template pattern (CRTP)
> A C++ idiom in which a class derives from a class template instantiated with itself, `struct Derived : Base<Derived>`, so the base can call the derived class's functions through a compile-time cast; it gives polymorphism-like customisation with no vtable and full inlining.

> [!DEF] Devirtualization
> A compiler optimisation that replaces a virtual call with a direct call (which can then be inlined) when the compiler can prove the object's exact runtime type, for example because the class is marked `final`.

> [!DEF] Small buffer optimization (SBO)
> A technique in which a type that would normally allocate heap memory stores small contents directly inside the object instead, avoiding an allocation; used by `std::string`, `std::function` and `std::any`.
> *Example:* a short `std::string` like "hello" needs no heap allocation in mainstream standard libraries.

## How to use this lesson

Short, interview-shaped answers for last-minute revision. Read the question, answer aloud, then check. Each answer is the version you would say in under 30 seconds.

```diagram
{"type":"mindmap","center":"Patterns","width":540,"branches":[
 {"label":"Creating objects","items":["Factory: subtype at runtime","Abstract Factory: family","Builder: many options","Prototype: clone","Singleton: one (prefer DI)"]},
 {"label":"Wrapping objects","items":["Adapter: convert","Decorator: enhance","Proxy: guard / lazy","Facade: simplify","Composite: trees"]},
 {"label":"Varying behaviour","items":["Strategy: swap algorithm","State: lifecycle","Template Method: skeleton"],"hl":true},
 {"label":"Communicating","items":["Observer: notify many","Command: undo / queue","Chain: escalate","Iterator: traverse"]}]}
```

## OOP fundamentals

**Four pillars of OOP?** Encapsulation, abstraction, inheritance, polymorphism.

**Class vs object?** A class is a blueprint (type); an object is an instance with its own state.

**Encapsulation vs abstraction?** Encapsulation hides data behind access control to guard invariants; abstraction hides implementation complexity behind a simple interface.

**Overloading vs overriding?** Overloading: same name, different parameters, resolved at compile time. Overriding: derived class redefines a base virtual function, resolved at runtime.

**How do virtual functions work?** Each polymorphic class has a vtable of function pointers; each object has a vptr to its class's vtable; a virtual call loads vptr, loads the slot, calls indirectly.

**Why a virtual destructor?** Deleting a derived object through a base pointer without one is undefined behaviour; typically the derived destructor never runs.

**Can constructors be virtual?** No. Use a virtual `clone()` or a factory for polymorphic creation.

**Diamond problem fix in C++?** Virtual inheritance; the most-derived class constructs the shared base.

**Object slicing?** Copying a derived object into a base by value loses the derived part; use references or pointers.

**Abstract class vs interface?** Abstract class can hold state and shared code; interface (in C++, all pure virtual, no data) is a pure contract and safe to multiply inherit.

**Aggregation vs composition?** Both has-a; composition owns parts that die with the whole, aggregation parts live independently.

**Why favour composition?** Runtime flexibility, no class explosion, no fragile base class coupling, easier testing.

## Principles

**SOLID in one line each?**

- S: one reason to change.
- O: extend by adding code, not editing it.
- L: subtypes must honour the base contract.
- I: small client-specific interfaces.
- D: depend on abstractions; inject dependencies.

**Classic LSP violation?** Square inheriting a mutable Rectangle; Penguin inheriting `fly()`.

**DIP vs DI?** DIP is the principle; DI is the technique of passing dependencies in.

**Coupling vs cohesion?** Coupling is inter-module dependence (want low); cohesion is intra-module relatedness (want high).

## Patterns

| Question | Answer |
|---|---|
| Thread-safe singleton in C++ | function-local static (Meyers), thread-safe since C++11 |
| Many optional constructor params | Builder |
| Choose subtype at runtime | Factory |
| Consistent family of objects | Abstract Factory |
| Polymorphic copy | Prototype (virtual clone) |
| Fit incompatible interface | Adapter |
| Add behaviour by wrapping, stackable | Decorator |
| Control access, lazy load | Proxy |
| Simplify subsystem | Facade |
| Part-whole tree | Composite |
| Swap algorithm | Strategy |
| Notify many on change | Observer |
| Undo/redo, queue actions | Command |
| Behaviour by lifecycle state | State |
| Pass request along handlers | Chain of Responsibility |
| Fixed skeleton, variable steps | Template Method |
| Traverse without exposing internals | Iterator |

## LLD process and case studies

**LLD framework?** Requirements, entities, relationships, classes/interfaces, patterns, code, extensibility.

**Parking lot key ideas?** Size-ordered spots, allocation and pricing strategies, mutex around find-and-occupy.

**LRU in O(1)?** Hash map of key to list iterator plus doubly linked list; splice to front, evict from back.

**Token bucket?** Lazy refill `min(cap, tokens + elapsed * rate)`, spend one token per request.

**Elevator scheduling?** LOOK: serve stops in the current direction, reverse at the last one; dispatch strategy by cost.

**BookMyShow double booking?** Atomic all-or-nothing seat hold with TTL; validate hold at confirm; DB unique constraint as safety net.

**Splitwise simplify?** Net balances, greedy match largest debtor with largest creditor, at most n - 1 transactions; optimum is NP-hard.

**Tic-Tac-Toe O(1) win?** Row, column, diagonal counters with +1 and -1; win at absolute value N.

## Common traps

- Inheritance where has-a was meant.
- God classes and type switches instead of polymorphism.
- Ignoring concurrency in shared-resource problems.
- Floating point money.
- Pattern stuffing without need.

> [!PITFALL] Reciting definitions without a trade-off
> "Singleton ensures one instance" is a definition. "Singleton ensures one instance, but it hides a global dependency, so I would rather create one in main and inject it" is an answer. Every rapid-fire reply should end with a *when not to*.

> [!DEEP] Expert follow-ups in C++
> - **Object slicing**: `Base b = derived;` copies only the `Base` subobject and sets `b`'s vptr to `Base`'s vtable, so virtual calls on `b` run base versions. It also bites in `catch (Base e)` (catch by `const Base&`) and `std::vector<Base>`. Prevent it by making polymorphic bases non-copyable (`Base(const Base&) = delete`, or protected copy) and storing `unique_ptr<Base>`.
> - **CRTP** (curiously recurring template pattern, `struct Derived : Base<Derived>`): the base calls `static_cast<Derived*>(this)->impl()`, giving compile-time polymorphism with no vptr and full inlining. Used for static interfaces, mixins (`std::enable_shared_from_this<T>`), and counters per type. C++23 "deducing this" (`void f(this auto& self)`) replaces many CRTP uses.
> - **Devirtualisation**: compilers turn a virtual call into a direct (inlinable) call when the dynamic type is provable: object used by value, class or method marked `final`, or whole-program knowledge with LTO (`-fwhole-program-vtables` in Clang, `-fdevirtualize-at-ltrans` in GCC). Speculative devirtualisation guesses the likely target and guards it with a vptr compare. Marking leaf classes `final` is a free hint.
> - **Memory model**: data races on non-atomic objects are undefined behaviour in C++11 and later, not merely "stale reads". A mutex unlock *synchronises-with* the next lock of the same mutex, making all earlier writes visible; atomics give the same with `memory_order_release`/`acquire`. This is why magic statics, double-checked locking and the LLD "check-then-act under one lock" rules work.
> - **Small buffer optimisation (SBO)**: `std::string` (typically 15 chars in libstdc++ and MSVC, 22 in libc++), `std::function` and `std::any` store small payloads inline, avoiding heap allocation. Consequences: moving a short string copies bytes rather than stealing a pointer, and type-erased strategies with small captures are cheaper than they look.
> - **Virtual call cost** in numbers: an indirect call that the branch predictor gets right costs about as much as a direct call; the real price is lost inlining and, for megamorphic call sites, mispredictions (roughly 15 to 20 cycles each on modern x86).

> [!REMEMBER]
> - Pick a pattern by intent: create, wrap, vary behaviour, or communicate.
> - Every answer ends with a trade-off or a "when not to".
> - LLD case studies all reduce to: interfaces at variation points, one critical section around shared claims, integer money, injected time and randomness.

### Check yourself
- Name the four pillars of OOP. :: Encapsulation, abstraction, inheritance, polymorphism.
- Which pattern for undo/redo and which for notifying many listeners? :: Command for undo/redo; Observer for notifying many listeners.
- How does BookMyShow prevent double booking? :: Atomic all-or-nothing seat holds with TTL, validating the hold at confirm, plus a DB unique constraint on show and seat.
- What does each SOLID letter mean in one phrase? :: Single responsibility, open/closed, Liskov substitution, interface segregation, dependency inversion.
- Decorator vs Proxy vs Adapter in three words? :: Decorator enhances, Proxy guards, Adapter converts.

### Flashcards
- Pattern for polymorphic copy :: Prototype with a virtual `clone()`.
- Pattern for fixed algorithm skeleton :: Template Method.
- Pattern for request escalation through handlers :: Chain of Responsibility.
- LRU core trick in C++ :: `list::splice` plus a map of iterators.
- Why not double for money :: Binary floating point cannot represent decimal fractions exactly.
- Check-then-act race :: Two threads both see a resource free before either claims it; fix by making check and claim atomic.
- Two diagrams most useful in LLD interviews :: Class diagram and state diagram (sequence diagram for flows).
