---
title: OOP foundations
summary: Objects and classes, the four pillars (abstraction, encapsulation, inheritance, polymorphism), relations between objects, and what design patterns are.
---

## What is object-oriented programming? {basic}

**In one line:** in OOP (Object-Oriented Programming), we write a program as a group of objects. Each object keeps its data (fields) and the functions that work on that data (methods) together. A class is the blueprint from which we create objects.

**Picture it:** the class `Cat` is the idea of a cat. Every cat has a name, an age and a weight, and it can breathe, eat and sleep. Your neighbour's cat Oscar and your cat Luna are objects. They are two instances of the same class, but their values are different.

```ts
class Cat {
  constructor(public name: string, private weightKg: number) {}
  eat(grams: number) { this.weightKg += grams / 1000; }
  describe() { return `${this.name}, ${this.weightKg.toFixed(1)} kg`; }
}

const luna = new Cat('Luna', 4.2);   // an object (instance)
luna.eat(100);
```

**Why people started using it:** when programs became big, the data and the functions were global. Any function could change any data, so it was difficult to make changes. With OOP, we keep the data and its functions together and hide the details. So a big system can be divided into parts, and each part can change without breaking the others.

**Words to know:** the fields are the **state** of the object. The methods are its **behaviour**. Together, they are called the **members** of the class.

## What are the four pillars of OOP? {basic}

**In one line:**
- **Abstraction:** keep only the details that matter.
- **Encapsulation:** hide the inside details behind a simple interface.
- **Inheritance:** create a new class from an existing class.
- **Polymorphism:** use different objects through one interface, and each one behaves in its own way.

| Pillar | Meaning | Example |
|---|---|---|
| Abstraction | Show a real thing with only the details that this program needs | In a flight-booking app, `Airplane` has seats and a route, not engine details |
| Encapsulation | Give a simple interface, and hide the data and the code behind it | You call `start()` on a car, and you don't see the wiring |
| Inheritance | A child class uses and extends the code of a parent class | `Dog extends Animal` |
| Polymorphism | The code works with the general type, and each object gives its own behaviour | `animals.forEach((a) => a.makeSound())` |

```ts
interface Shape { area(): number }                        // abstraction

class Circle implements Shape {
  constructor(private r: number) {}                       // encapsulation: r is private
  area() { return Math.PI * this.r ** 2; }
}
class Square implements Shape {
  constructor(private side: number) {}
  area() { return this.side ** 2; }
}

const total = (shapes: Shape[]) => shapes.reduce((s, x) => s + x.area(), 0);   // polymorphism
```

**Traps:**
- Encapsulation is not only "private fields". The real idea is to hide the things that may change later. Then other code depends only on an interface that does not change.
- Inheritance is not the main way to reuse code. Composition is usually more flexible.

## What is polymorphism, and why is it so useful? {intermediate}

**In one line:** with polymorphism, you call the same method on objects of different classes, and each object responds in its own way. The calling code does not need to know the exact class.

**Picture it:** you say "play" to a guitarist, a footballer and a DVD player. Each one does a different thing, but you use the same word for all of them.

```ts
interface PaymentMethod { pay(amount: number): Promise<string> }

class Card implements PaymentMethod { async pay(a: number) { return `charged card ${a}`; } }
class Upi implements PaymentMethod { async pay(a: number) { return `UPI request ${a}`; } }

async function checkout(method: PaymentMethod, total: number) {
  return method.pay(total);          // no if/else on the type
}
```

**Why it matters:** without it, you need type checks like `if (x instanceof Card) … else if …`. With polymorphism, when a new type comes, you add a new class and you don't have to edit every `switch`. Almost every design pattern uses this idea.

**Types of polymorphism:**
- **Subtype:** the example above.
- **Parametric:** generics, like `Array<T>`.
- **Ad-hoc:** overloading, which means the same function name with different parameters.

## What are the relationships between objects? {intermediate}

**In one line:** from the weakest to the strongest, they are: dependency (uses it for a short time), association (knows about it), aggregation (has it, but it can also live alone) and composition (owns it, and it is destroyed with the owner). Between classes, there are also implementation and inheritance.

| Relation | Meaning | Example |
|---|---|---|
| Dependency | A uses B for a short time, for example as a method parameter | `Professor.teach(course)` |
| Association | A keeps a reference to B for a long time | A `Student` knows their `Mentor` |
| Aggregation | A contains Bs, but they can exist without A | A `Department` has `Professors` |
| Composition | A owns its parts, and they do not exist without A | A `House` has `Rooms` |
| Implementation | A class implements an interface | `Circle implements Shape` |
| Inheritance | A class extends another class | `Dog extends Animal` |

```ts
class Engine {}
class Car {
  private engine = new Engine();               // composition: created and owned by Car
  constructor(private driver: Driver) {}        // association or aggregation: given from outside
  refuel(station: FuelStation) { station.fill(this); }   // dependency: used briefly
}
```

**Why it matters:** if the relation is strong, the two classes depend on each other more (this is called tight coupling). A good design uses the weakest relation that can do the job. The advice "favour composition over inheritance" and "depend on abstractions" comes from this idea.

## What is a design pattern, and how are patterns classified? {basic}

**In one line:** a design pattern is a general solution for a problem that comes again and again in software design. It explains the purpose, the problem, the structure of the solution and its trade-offs. It is a blueprint that you change for your case. It is not a library that you import.

**History:** first, an architect called Christopher Alexander described patterns for towns and buildings ("A Pattern Language", 1977). In 1994, Gamma, Helm, Johnson and Vlissides used the same idea for object-oriented software and wrote about 23 patterns. They are known as the "Gang of Four".

**The three groups:**

| Group | What it is about | Patterns |
|---|---|---|
| Creational | How objects are created | Factory Method, Abstract Factory, Builder, Prototype, Singleton |
| Structural | How objects and classes are joined to make bigger structures | Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy |
| Behavioural | How objects talk to each other and share the work | Chain of Responsibility, Command, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor |

**Pattern vs algorithm:** an algorithm is like a recipe. It has exact steps to reach a result. A pattern is like a blueprint. It describes the structure and the purpose, and the code is different each time you use it.

**What people don't like about patterns:** some patterns are needed only because a language is missing a feature. For example, in JavaScript you can pass a function as a value, so Strategy and Command can be one line of code. Also, if you use patterns everywhere, the code becomes complex without a reason. So use a pattern only when you really see the problem that it solves.
