# Map of the OOP and LLD track
<!-- mins: 5 | tags: oop, lld, overview -->

## Why this track exists

Product companies test design in two ways. High-level design (HLD) asks how services, databases and caches fit together. Low-level design (LLD) asks how you would structure the *code* inside one service: which classes exist, what they own, how they talk, and how the design survives new requirements.

LLD rounds are often called "machine coding" rounds. You get 60 to 120 minutes to design and write working, extensible code for something like a parking lot or a ticket booking system. The interviewer is judging structure as much as correctness.

Object-oriented programming (OOP) is the vocabulary of LLD. If you cannot explain encapsulation, polymorphism or why composition beats inheritance, you cannot defend a design.

## The mental model

Think of a design as a small company. Classes are employees with clear job descriptions. Interfaces are job contracts: "anyone who can do X may fill this role". Design patterns are proven org charts for recurring situations. SOLID is the HR handbook that keeps the company from becoming a mess as it grows.

## How the track is ordered

```text
1. OOP foundations
   classes/objects -> encapsulation/abstraction -> inheritance
   -> polymorphism (vtables) -> abstract classes/interfaces
   -> composition vs inheritance

2. Design principles
   S, O, L, I, D (one lesson each) -> DRY, KISS, YAGNI,
   coupling and cohesion

3. Design patterns
   creational -> structural -> behavioral (two lessons)

4. Communicating a design
   UML class diagrams -> LLD interview framework

5. Case studies (full class design + C++)
   Parking Lot, LRU Cache, Rate Limiter, Elevator,
   BookMyShow, Splitwise, Snake and Ladder / Tic-Tac-Toe

6. Rapid-fire revision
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

## The problem

Without classes, data and the functions that operate on it drift apart. A `balance` variable can be changed from anywhere, and nothing guarantees it is valid. Classes bundle data with the operations allowed on it, so the rules live next to the data.

## Intuition

A class is a blueprint; an object is a house built from it. The blueprint says "three rooms, one door". Each house has its own furniture (member variable values) but the same layout (member functions).

## Precise mechanism

A `class` declares data members and member functions. In C++, `class` and `struct` are identical except the default access: `class` members are `private` by default, `struct` members are `public`.

Member functions are not stored per object. There is one copy of the code; each call secretly receives a pointer to the object, called `this`. So `acc.deposit(50)` is conceptually `Account::deposit(&acc, 50)`.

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

Destruction order is the reverse of construction. Members are destroyed in reverse declaration order; local objects are destroyed in reverse order of creation. This guarantee is the basis of RAII.

## Worked example: order of events

```cpp
struct A { A(){ puts("A+"); } ~A(){ puts("A-"); } };
struct B { B(){ puts("B+"); } ~B(){ puts("B-"); } };
struct C { A a; B b; C(){ puts("C+"); } ~C(){ puts("C-"); } };
// Creating and destroying a C prints: A+ B+ C+ C- B- A-
```

Members are built first (in declaration order), then the body runs. Destruction runs the body first, then members in reverse.

## Pitfalls

- **Initializer-list order trap**: if `balance_` were declared before `owner_` and you initialized `balance_` from `owner_.size()`, you would read an unconstructed string. Compilers warn with `-Wreorder`.
- **Implicit conversions**: a single-argument constructor allows `Account x = "bob";`-style conversions. Mark such constructors `explicit` unless conversion is intended.
- **Forgetting that writing any constructor removes the implicit default constructor.** Add `T() = default;` if needed.
- **Throwing from a destructor** terminates the program if it happens during stack unwinding. Destructors are implicitly `noexcept`.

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

## The problem

If every part of a program can reach into an object and change its fields, then every part of the program is responsible for keeping that object valid. Bugs spread, and changing a field's representation breaks code everywhere.

## Intuition

**Encapsulation** is a vending machine's locked case: you cannot grab a can directly, you must go through the coin slot and buttons, which enforce the rules. **Abstraction** is the vending machine's front panel: you see "press B4 for cola" and nothing about motors and sensors.

Encapsulation is about *protecting* state. Abstraction is about *hiding complexity* behind a simple model. They work together but are different ideas.

## Precise mechanism

Encapsulation in C++ uses access specifiers:

| Specifier | Accessible from |
|---|---|
| `private` | the class itself and its friends |
| `protected` | the class, its friends, and derived classes |
| `public` | anywhere |

The goal is an **invariant**: a condition that is always true for a valid object, such as "balance is never negative" or "size equals number of stored elements". Private data plus public methods that check rules let the class guarantee its invariant.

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

A class with a private field plus `getX()` and `setX()` for every field is a struct in disguise. Real encapsulation exposes *behaviour* ("withdraw") rather than raw state ("setBalance"). This idea is called "Tell, don't ask": tell the object to do the work instead of pulling its data out and deciding for it.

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

## The problem

Many types share structure and behaviour. A `Car` and a `Bike` both have a registration number and a size. Inheritance lets a derived class reuse and extend a base class, and, more importantly, lets code treat a `Car` *as* a `Vehicle`.

## Intuition

Inheritance models **is-a**. A car is a vehicle. If the sentence "every X is a Y, and can be used anywhere a Y is expected" is false, inheritance is the wrong tool.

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

Private members of the base are never accessible in the derived class, whatever the mode. Only `public` inheritance means is-a; `private` inheritance means "implemented in terms of" and is usually better replaced by composition.

## Types of inheritance

- **Single**: `B : A`.
- **Multilevel**: `C : B`, `B : A`.
- **Hierarchical**: `B : A` and `C : A`.
- **Multiple**: `C : A, B`. Supported in C++, not for classes in Java.
- **Hybrid**: a combination, which can create a diamond.

## The diamond problem

```text
        Device
        /    \
   Printer  Scanner
        \    /
      Copier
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

Key rule: the **most-derived class constructs the virtual base**. The `Device(1)` and `Device(2)` calls inside `Printer` and `Scanner` are ignored when building a `Copier`. If `Copier` does not call `Device(...)` and `Device` has no default constructor, compilation fails.

Cost: virtual bases are located through an extra offset (usually stored in or near the vtable), so access is slightly slower and object layout is more complex.

## Worked example: method ambiguity

If both `Printer` and `Scanner` define `void start()`, calling `copier.start()` is ambiguous even with virtual inheritance. Fix it by overriding `start()` in `Copier` or with `using Printer::start;`.

## Pitfalls

- **Missing virtual destructor**: `Vehicle* v = new Car(...); delete v;` is undefined behaviour unless `~Vehicle` is virtual.
- **Object slicing**: `Vehicle v = car;` copies only the `Vehicle` part; the derived part and its overrides are lost. Pass polymorphic objects by reference or pointer.
- **Inheritance for code reuse only**: if `Stack : public std::vector<int>`, users can call `insert` in the middle and break stack semantics. Use composition.
- **Deep hierarchies** (more than 2-3 levels) become fragile; a change in a base ripples everywhere.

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

## The problem

A payment service must handle cards, UPI and wallets. Without polymorphism you write `if (type == CARD) ... else if (type == UPI) ...` everywhere. Every new type means editing every such branch. Polymorphism lets one call, `method->pay()`, do the right thing for each type.

## Intuition

"Polymorphism" means "many forms". You press the same "play" button on a phone, a TV and a car stereo, and each device plays in its own way. The caller knows the button, not the device internals.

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

Always write `override`. If you misspell the name or the `const`, the compiler errors instead of silently creating a new, unrelated function.

## How vtables and vptr work

The standard does not mandate vtables, but every mainstream compiler uses them.

1. For each class with virtual functions, the compiler builds one **vtable**: a static array of function pointers, one slot per virtual function.
2. Each object of such a class gets a hidden pointer, the **vptr**, usually at offset 0, pointing to its class's vtable.
3. A virtual call `p->area()` compiles to: load `p->vptr`, load the slot for `area`, call through that pointer.

```text
Circle object             Circle vtable
+-----------+            +-------------------+
| vptr  ----+----------> | &Circle::area     |  slot 0
| r_        |            | &Circle::~Circle  |  slot 1 (dtor)
+-----------+            +-------------------+

Rect object               Rect vtable
+-----------+            +-------------------+
| vptr  ----+----------> | &Rect::area       |
| w_, h_    |            | &Rect::~Rect      |
+-----------+            +-------------------+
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

## Static vs dynamic binding

Dispatch happens only when calling through a **pointer or reference**. Calling on an object by value (`Circle c; c.area();`) is resolved statically. A qualified call `p->Shape::area()` also bypasses dispatch.

## Pitfalls

- **Name hiding**: if `Derived` declares `void f(int)`, it hides *all* `Base::f` overloads, such as `f(double)`. Bring them back with `using Base::f;`.
- **Default arguments are static**: a virtual function's default argument comes from the static type of the pointer, not the dynamic type. Avoid default arguments on virtual functions.
- **Slicing** destroys polymorphism: store `unique_ptr<Shape>`, not `Shape` by value.
- **Forgetting `virtual ~Base()`** leaks or corrupts when deleting through a base pointer.
- Use `final` on a class or function to stop further overriding; it also lets the compiler devirtualize calls.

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

## The problem

Sometimes a base class has no sensible default behaviour. What is the `area()` of a generic `Shape`? You want to force every subclass to provide it, and forbid creating a plain `Shape`.

## Intuition

An abstract class is a partially written form: some fields are filled in, some say "subclass must complete". An interface is a blank contract listing only the clauses; it says nothing about how they are fulfilled.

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

## Pitfalls

- Forgetting the virtual destructor in an interface; deleting through it is undefined behaviour.
- Calling a pure virtual function from the base constructor: undefined behaviour, typically a "pure virtual function called" crash.
- Adding a new pure virtual function to a widely used interface breaks every implementer. Keep interfaces small (Interface Segregation).
- Adding data to an "interface" quietly turns it into an abstract class and invites diamond problems.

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

## The problem

New engineers reach for inheritance to reuse code. Then requirements change: a `FlyingCar` needs both `Car` and `Plane` behaviour, a `RubberDuck` inherits `fly()` it cannot do, and the hierarchy turns into a tangle. "Favor composition over inheritance" is one of the most quoted design rules for this reason.

## Intuition

Inheritance says "I *am* one of these". Composition says "I *have* one of these and delegate to it". A car does not inherit from Engine; it has an engine. Swapping a petrol engine for an electric one should not require a new car class.

## Relationship vocabulary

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

## When inheritance is right

Use inheritance when there is a genuine is-a relation, the subclass honours every promise of the base (Liskov), and you need polymorphism through a common interface. Implementing an interface is the healthiest form of inheritance: it shares a contract, not internals.

## Pitfalls

- Calling everything "composition". In interviews, be precise: aggregation means the part has an independent lifetime.
- Raw owning pointers for composition. Use values or `unique_ptr` for ownership, raw pointers or references only for non-owning links.
- Over-correcting: wrapping everything in delegation layers when a simple subclass is clearer.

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

## The problem

A class that does many things changes for many reasons. When the tax rule changes, you edit `Invoice`. When the PDF layout changes, you edit `Invoice`. When the database moves, you edit `Invoice`. Every edit risks breaking the unrelated parts, and three teams fight over one file.

## Intuition

A chef cooks, a cashier bills, a cleaner cleans. If one person did all three, a change in billing software would interrupt the cooking. Separate roles isolate change.

## Precise statement

**A class should have only one reason to change.** Robert Martin later refined it: a module should be responsible to one *actor* (one group of stakeholders). "Reason to change" is the test, not "does one thing"; a class may have several methods that all serve the same responsibility.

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

## How to spot violations

- The class name needs "And" or "Manager" to describe it: `UserAndEmailManager`.
- Imports span unrelated areas: SQL, HTTP, file IO and business maths in one file.
- Methods form clusters that use disjoint subsets of fields (low cohesion).
- Unit tests need to mock a database just to test a calculation.

## Pitfalls

- **Over-splitting**: one class per method creates a scattered design where understanding a feature requires opening ten files. SRP is about reasons to change, not line counts.
- Confusing SRP with "a function should do one thing". That is a related but separate guideline for functions.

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

## The problem

A discount function with a growing `if/else` chain on customer type must be edited for every new customer type. Each edit risks breaking existing, tested branches, and the function must be re-tested every time.

## Intuition

A power strip is closed for modification (you do not rewire it) but open for extension (plug in a new device). New behaviour arrives as a new plug, not as surgery on the strip.

## Precise statement

**Software entities should be open for extension but closed for modification.** You add new behaviour by adding new code (new classes), not by changing existing, working code. The standard tool is an abstraction (interface) at the point of variation, plus polymorphism.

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

## Where the switch goes

Something still has to choose which policy to create, often a factory or a config map. That single place may change, which is acceptable; the goal is to keep the variation in one spot instead of scattered across the codebase.

## Pitfalls

- **Predicting every axis of change** leads to abstractions nobody needs (see YAGNI). Introduce the interface when the second or third variant appears, or when the requirement explicitly says "more types will be added".
- OCP does not forbid bug fixes. It is about adding features without destabilizing existing code.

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

## The problem

Inheritance lets you pass a `Derived` wherever a `Base` is expected. That only works if the derived class actually behaves like a base. If it surprises callers, every caller must special-case it, and polymorphism collapses.

## Intuition

If a recipe says "add any kind of milk", soy milk works. A carton labelled "milk" that contains glue technically has the right type but breaks the recipe. Subtypes must keep the promises of their base type, not just its method names.

## Precise statement

**If S is a subtype of T, objects of type T may be replaced with objects of type S without breaking the correctness of the program.** In contract terms, a subclass:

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

## Detecting LSP violations

- Overrides that throw `NotSupported` or do nothing.
- Callers using `dynamic_cast` or type checks to treat one subclass specially.
- Overrides that require extra setup before use (stronger precondition).
- Overrides that return out-of-range values (weaker postcondition).

## Pitfalls

- Thinking LSP is about signatures. The compiler already checks signatures; LSP is about *behaviour*.
- Using inheritance for code reuse between things that only look similar.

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

## The problem

A fat interface forces every implementer to write methods it does not need. A basic printer must implement `fax()` and `scan()` by throwing exceptions, which also breaks Liskov. Clients that only print still recompile when the fax method changes.

## Intuition

A restaurant menu split into breakfast, lunch and drinks lets you read only the part you need. A single 40-page menu makes everyone wade through everything. Interfaces should be shaped by what each client uses.

## Precise statement

**Clients should not be forced to depend on methods they do not use.** Prefer several small, role-specific interfaces over one large general-purpose interface.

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

## ISP vs SRP

SRP is about why a *class* changes. ISP is about what a *client* sees. A class can have one responsibility yet still expose a fat interface to clients that use only a slice; ISP says split the interface view.

## Pitfalls

- Going to one-method interfaces for everything. Group methods that are always used together.
- Splitting interfaces but then passing the concrete `OfficeMachine` everywhere, which reintroduces the dependency. Parameters should take the narrowest interface needed.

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

## The problem

A `NotificationService` that creates `SmtpEmailSender` inside itself is welded to SMTP. Switching to SMS, or testing without sending real emails, requires editing the service. High-level business logic is held hostage by a low-level detail.

## Intuition

A lamp does not solder itself to the power plant; it uses a standard socket. The socket (abstraction) is defined for the lamp's needs, and any power source that fits the socket works. Both sides depend on the socket, not on each other.

## Precise statement

1. **High-level modules should not depend on low-level modules. Both should depend on abstractions.**
2. **Abstractions should not depend on details. Details should depend on abstractions.**

"Inversion" refers to the direction of the source-code dependency. Normally high-level code calls and imports low-level code. With DIP, the low-level class imports and implements an interface owned by the high-level side.

```text
Before:  OrderService ---> MySqlDatabase

After:   OrderService ---> <<interface>> OrderRepository
                                   ^
                                   |  implements
                          MySqlOrderRepository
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

## The problem

SOLID tells you how to structure classes. These smaller principles keep you from two opposite failures: duplicated, tangled code on one side and over-engineered, abstract-everything code on the other. Interviewers want to see balance.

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

## KISS: Keep It Simple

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

## Law of Demeter (bonus)

"Talk only to your immediate friends." Avoid chains like `order.getCustomer().getAddress().getCity()`; the caller now depends on three classes' structure. Prefer `order.shippingCity()`.

## Pitfalls

- Applying DRY to coincidentally similar code and creating a shared helper full of flags.
- Citing YAGNI to skip an abstraction the prompt explicitly asks for.
- Thinking zero coupling is the goal. Modules must collaborate; aim for narrow, explicit coupling.

### Interview angle

Asked directly ("What is coupling vs cohesion?") or indirectly when reviewing your design: "What happens if the pricing rule changes?" A good answer shows one place changes (DRY, high cohesion) and nothing else notices (low coupling).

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

## Why creational patterns exist

`new ConcreteClass(...)` hard-codes a type at the call site. Creational patterns move *what* gets created and *how* into dedicated places, so callers depend on abstractions and construction logic is not duplicated.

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

## Abstract Factory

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

## Builder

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

## Prototype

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

### Interview angle

"Write a thread-safe singleton in C++" is very common: write the Meyers version, explain magic statics, delete copy operations, and mention the testability downside. "Factory vs Abstract Factory" and "Why Builder?" are frequent follow-ups.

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

## Why structural patterns exist

They are about how objects are *wrapped and combined* to form larger structures. Several look similar in code (an object holding another object of a related type); the difference is *intent*. Learn the intent and you will name them correctly.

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

## Proxy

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

## Composite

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

## Cheat sheet

| Pattern | Same interface as wrapped? | Purpose |
|---|---|---|
| Adapter | No (converts) | make incompatible interface fit |
| Decorator | Yes | add behaviour, stackable |
| Proxy | Yes | control access, lazy, remote, cache |
| Facade | New simpler one | simplify a subsystem |
| Composite | Yes (leaf and group) | part-whole trees |

### Interview angle

The most common trap is "Decorator vs Proxy vs Adapter". Answer with intent: adapter converts, decorator enhances, proxy guards. Coffee add-ons and stream wrappers are the classic decorator examples; file system is the classic composite.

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

**Use when**: undo/redo, job queues, transactional operations, macro recording, remote controls with configurable buttons.

## Choosing between them

| Situation | Pattern |
|---|---|
| Swap the algorithm | Strategy |
| Many parties react to one event | Observer |
| Treat an action as data (queue, log, undo) | Command |

### Interview angle

Strategy appears in nearly every LLD (pricing, payment, spot allocation). Observer appears whenever the prompt says "notify". Command is the go-to answer for "how would you implement undo?". Expect follow-ups on observer lifetime and thread safety.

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

## State

**Intent**: let an object change its behaviour when its internal state changes, by delegating to a state object. It looks as if the object changed class.

Analogy: a vending machine's "insert coin" button does different things when idle, when it has a coin, and when sold out.

Without the pattern, every method has a `switch(state)`. With it, each state is a class handling its own transitions.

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

This is the Non-Virtual Interface (NVI) idiom: public non-virtual entry point, private or protected virtual steps. The base controls order and invariants.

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

### Interview angle

State is central in Elevator, Vending Machine and ATM designs. Chain of Responsibility answers "design an ATM dispenser" and "design middleware". Expect "State vs Strategy?" and "Template Method vs Strategy?".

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

## Why it matters

In an LLD interview you have minutes to communicate a design. A class diagram is the shared language for "which classes exist and how they relate". You do not need full UML; you need about ten symbols drawn consistently.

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

## Multiplicity

Written at line ends: `1`, `0..1`, `*` (many), `1..*` (at least one).

```text
ParkingLot 1 <#>------ 1..* Floor 1 <#>------ * Spot
```

Read: a parking lot is composed of one or more floors; each floor has many spots; spots die with their floor.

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

## Other diagrams worth knowing by name

- **Sequence diagram**: time flows downward; shows message order between objects for one use case (for example, booking a seat). Useful for explaining a flow.
- **State diagram**: states and transitions, great for elevator or order lifecycles.
- **Use case diagram**: actors and features; useful for listing requirements.

## Pitfalls

- Putting the diamond on the part side. It belongs on the whole.
- Drawing inheritance where a has-a relation is meant.
- Spending ten minutes on perfect notation. Interviewers want clarity, not UML pedantry; label lines in words if unsure.

### Interview angle

You are rarely asked to "draw UML" explicitly, but drawing a quick class diagram after listing entities organizes your thinking and lets the interviewer correct you early. Expect "difference between aggregation and composition in UML?"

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

## The problem

Candidates fail LLD rounds less from lack of knowledge than from lack of process: jumping into code, building a god class, or running out of time with nothing runnable. A fixed framework keeps you calm and visibly structured.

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

Identify **variation points**: anything the interviewer said "may change" or "more types". Put an interface there.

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

### Interview angle

Interviewers often add a requirement mid-way ("now support monthly passes"). This is deliberate: they test whether your design absorbs change. If it requires editing five classes, explain what you would refactor; if it requires adding one strategy, say so explicitly.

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

## Key design decisions

- **Size compatibility as ordering**: enum values Small < Medium < Large; a vehicle fits if `spot.size >= vehicle.size`. Adding an `ElectricCar` needs only a subclass.
- **Strategy** for allocation and pricing (OCP).
- **One mutex** in `ParkingService` around find-and-occupy so two gates cannot grab the same spot. Per-floor locks are an optimization to mention.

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

## Extensibility walkthrough

- **Electric vehicles with charging spots**: add `ElectricCar`, add a `charging` flag on `Spot`, and an allocation strategy that prefers charging spots. Service unchanged.
- **Weekend pricing**: new `PricingStrategy`, injected at construction or swapped by a scheduler.
- **Display boards showing free counts**: `ParkingService` publishes park/unpark events to observers (Observer).
- **Scale**: per-floor locks or a free-spot set per size (`set<Spot*>` per size) for O(log n) allocation instead of a linear scan.

## Pitfalls

- Putting price logic inside `Vehicle` subclasses: couples vehicle modelling with business rules that change independently.
- Checking `fits` and setting `occupied` in separate critical sections: two gates can both see the spot free (check-then-act race).
- A `switch` on vehicle type inside the service.

### Interview angle

The interviewer usually extends one axis: new vehicle type, new pricing or multiple gates. Point to the strategy or subclass that absorbs it. Be ready to explain the check-then-act race and how the mutex prevents double allocation.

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

## The problem

A cache holds a limited number of entries. When full, which entry do we evict? **Least Recently Used (LRU)** evicts the entry that was accessed longest ago, betting that recent use predicts future use. The interview requirement: `get` and `put` in **O(1)** time.

## Intuition

Picture a stack of books on your desk. Whenever you read a book, you put it on top. When the desk is full, you remove the book at the bottom. The bottom is always the least recently used.

## Why two data structures

- A **hash map** gives O(1) lookup by key, but no ordering.
- A **doubly linked list** keeps recency order and allows O(1) removal of a known node and O(1) insertion at the front, but lookup is O(n).
- Combine them: the map stores key to *list node position*. Lookup via map, reorder via list.

```text
map:  key -> iterator into list

list (most recent at front):
front [ (3,c) ] <-> [ (1,a) ] <-> [ (2,b) ] back   <- evict from back
```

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

## Making it an LLD answer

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

## Pitfalls

- Using `std::list::remove` or `std::find`: O(n). Always hold iterators.
- Forgetting to erase the evicted key from the map, leaving a dangling iterator.
- Storing only values in the list; on eviction you need the key to erase it from the map, so store `(key, value)` pairs.
- Capacity 0 edge case.
- Saying "shared_mutex for reads": LRU `get` is a write to the order.

### Interview angle

Asked both in DSA rounds (LeetCode 146) and LLD rounds. In LLD, add the eviction-policy interface, thread safety and TTL. Follow-up: "Design LFU in O(1)": map key to (value, freq), map freq to a list of keys in LRU order, and track the minimum frequency.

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

## The problem

An API must protect itself from abuse and overload: "each user may make at most 10 requests per second, with short bursts allowed". A rate limiter decides, per request, allow or reject (HTTP 429).

## Algorithms at a glance

| Algorithm | Idea | Pros | Cons |
|---|---|---|---|
| Fixed window counter | count per clock window | tiny memory | 2x burst at window edges |
| Sliding window log | store timestamps, count last T | exact | memory O(requests) |
| Sliding window counter | weighted mix of current and previous window | cheap, smooth | approximate |
| Token bucket | tokens refill at rate r, cap b | allows bursts, O(1) | two parameters to tune |
| Leaky bucket | queue drained at fixed rate | smooth output | adds latency, no bursts |

## Token bucket intuition

A bucket holds at most `capacity` tokens. Tokens drip in at `refillRate` per second. Each request takes one token; if none are left, reject. A quiet user accumulates tokens up to the cap, so a short burst is allowed, but the long-run average cannot exceed the refill rate.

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

## Design notes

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

### Interview angle

Expect to compare algorithms (fixed window boundary burst is the classic follow-up), implement token bucket in code with lazy refill, and discuss concurrency and the distributed version. Mention returning 429 with a `Retry-After` header.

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

## Requirements (agreed)

- A building with N floors and M elevators.
- **Hall calls**: a person on a floor presses Up or Down.
- **Car calls**: a person inside presses a destination floor.
- A dispatcher assigns each hall call to one elevator; the assignment rule must be swappable.
- Each elevator serves stops efficiently: keep going in the current direction while there are stops ahead, then reverse (the LOOK algorithm).
- Elevators can be put in maintenance. Out of scope: weight sensors, door hardware, emergency modes.

## Intuition: the LOOK algorithm

Like a disk head or a bus on a line: an elevator going up serves every requested floor above it in order, then turns around and serves the floors below. It never zig-zags for each new request, which would starve people and waste travel. SCAN goes all the way to the end before reversing; LOOK reverses at the last requested stop.

## Entities

| Class | Responsibility |
|---|---|
| `Elevator` | current floor, direction/state, pending stops, moves one floor per tick |
| `Request` | floor and direction (hall) or destination (car) |
| `DispatchStrategy` | choose the elevator for a hall call |
| `ElevatorController` | receives requests, uses strategy, ticks all elevators |
| `Display` (observer) | shows floor and direction on each landing |

State is modelled as `Idle`, `MovingUp`, `MovingDown`, `Maintenance`. For a small system an enum with clear transitions is fine; with richer behaviour per state (doors, overload), use the State pattern.

```text
Idle --(stop above)--> MovingUp --(no stops above, some below)--> MovingDown
  ^                         |                                         |
  +----(no stops left)------+--------------(no stops left)-----------+
Any --(maintenance)--> Maintenance --(resume)--> Idle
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

### Interview angle

Interviewers probe the scheduling rule (FIFO vs SCAN/LOOK), the dispatch cost function, and how state transitions work. Draw the state diagram. If asked about starvation, note that LOOK bounds waiting to roughly one full sweep.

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

## In a real database

- **Pessimistic**: `SELECT ... FROM show_seats WHERE show_id=? AND seat_id IN (...) FOR UPDATE`, check status, update to HELD with expiry, commit.
- **Optimistic**: `UPDATE show_seats SET status='HELD', user=?, version=version+1 WHERE show_id=? AND seat_id=? AND status='FREE'`; if affected rows is less than requested, roll back.
- **Safety net**: a unique constraint on `(show_id, seat_id)` in the confirmed bookings table makes double booking impossible even if application logic has a bug.

## Pitfalls

- Locking seats one by one without all-or-nothing: user A holds A1, user B holds A2, both wanting A1 and A2; each gets half.
- Holding a mutex across the payment call.
- Trusting the client's view of seat availability.
- Using one global mutex at scale: mention per-show locks (a `map<showId, mutex>`) or sharding by show.

### Interview angle

This problem exists to test concurrency. Lead with the hold-with-TTL idea, show atomic all-or-nothing locking, then discuss DB-level options (row locks, optimistic version checks, unique constraints) and Redis TTL keys. Patterns: Strategy for pricing and payment, Observer for notifications after confirmation, Factory for seat types.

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

## Requirements (agreed)

- Users and groups. Any user can add an expense: who paid, amount, participants, split type.
- Split types: **Equal**, **Exact** amounts, **Percent**. New types should be easy to add.
- Show each user's balances: who owes whom how much.
- "Simplify debts": settle the group with few transactions.
- Out of scope: currencies, receipts, notifications (mention Observer).

## Modelling money

Never use `double` for money: 0.1 + 0.2 is not exactly 0.3 in binary floating point. Store amounts as integers in the smallest unit (paise). Splitting 100 paise three ways gives 34, 33, 33; decide deterministically who absorbs the remainder.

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

## Net balances

For an expense where P pays amount A and participant i's share is s_i: `net[P] += A` and `net[i] -= s_i` for each participant. The sum of all nets is always zero. A user with net +300 should receive 300 in total; one with net -300 should pay 300.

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

## About "simplify debts"

The greedy settles each step by fully clearing at least one person, so it produces **at most n - 1 transactions** for n non-zero users. Finding the true *minimum* number of transactions is NP-hard in general (it relates to partitioning users into zero-sum subgroups), so production apps use a greedy like this. Say this explicitly; it impresses interviewers.

## Pitfalls

- `double` for money and equality checks on floats.
- Losing the remainder paise in equal or percent splits, so the shares do not sum to the total.
- Storing only pairwise debts and forgetting they need netting (A owes B 100 and B owes A 60 is really A owes B 40).
- A `switch` on split type spread across the code instead of one factory.

### Interview angle

Key discussion points: Strategy plus Factory for split types (adding "by shares" is one class), integer money, validation per split type, the net-balance invariant (sum is zero), and the greedy simplify with its n - 1 bound and NP-hardness of the optimum. Concurrency: guard `net_` with a mutex if expenses are added concurrently.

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

## Why games are asked

Board games are popular machine-coding prompts because rules are familiar, so the interview focuses purely on modelling: board, players, turns, rules, win detection, and extensibility (new dice, bigger boards, more players).

## Snake and Ladder: requirements

- Board of 100 cells; snakes move you down, ladders up. Multiple players take turns.
- A dice roll moves you forward; landing on a snake head or ladder foot jumps you.
- You must land exactly on 100; a roll overshooting 100 is wasted.
- Extensible: multiple dice, different dice types, custom boards.

## Snake and Ladder: design

Key insight: snakes and ladders are the *same thing* for movement: a jump from one cell to another. Store one `unordered_map<int,int> jumps`. Keep separate counts only if the UI needs to draw them differently.

| Class | Responsibility |
|---|---|
| `Dice` (interface) | `roll()`; `StandardDice`, `LoadedDice` for tests |
| `Board` | size, jumps; `resolve(cell)` gives the final cell |
| `Player` | name, position |
| `Game` | queue of players, turn loop, winner detection |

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

## Tic-Tac-Toe: requirements

- N x N board, two players (X and O), alternate turns.
- Detect win (full row, column or diagonal) or draw after each move.
- Follow-up: make win detection O(1) per move.

## Tic-Tac-Toe: O(1) win detection

Naive check scans the row, column and diagonals after each move: O(N). Better: keep counters. X adds +1, O adds -1 to `rows[r]`, `cols[c]`, and `diag` if `r == c`, `anti` if `r + c == N - 1`. A player wins when any touched counter reaches `+N` or `-N`.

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

### Interview angle

Expect extensions: "support 3 dice", "add a bot", "make win detection O(1)", "board size configurable". Show that each lands in one class: `Dice`, `Player` strategy, counters, `Board` constructor.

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

## How to use this lesson

Short, interview-shaped answers for last-minute revision. Read the question, answer aloud, then check. Each answer is the version you would say in under 30 seconds.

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
