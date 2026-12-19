---
title: Prototypes and classes
summary: Prototypal inheritance and the prototype chain, how it compares with classical inheritance, new and constructor functions, ES2015 classes, and static members.
---

## How does prototypal inheritance work? {basic}

**In one line:** every object has a hidden link (`[[Prototype]]`) to another object; when a property is not found on the object, the engine follows that link, and the next one, until it finds the property or reaches `null`. That series of links is the prototype chain.

**Picture it:** asking a question at a help desk: if the clerk does not know, they ask their manager, who asks theirs, up to the head office. Nobody copies the answer down to the clerk; they just ask upwards every time.

```js
const animal = { eats: true, walk() { return `${this.name} walks`; } };
const dog = Object.create(animal);     // dog → animal → Object.prototype → null
dog.name = 'Rex';

dog.walk();                             // 'Rex walks': found on animal, this is still dog
dog.eats;                               // true (inherited)
Object.getPrototypeOf(dog) === animal;  // true
dog.hasOwnProperty('eats');             // false
```

How it is wired for constructors:

```js
function User(name) { this.name = name; }
User.prototype.hi = function () { return `hi ${this.name}`; };
const u = new User('A');
// u → User.prototype → Object.prototype → null
u.__proto__ === User.prototype;   // true (__proto__ is the old accessor; use Object.getPrototypeOf)
```

**Key facts:**
- Methods live once on the prototype and are shared by every instance, which saves memory.
- Writing a property always writes on the object itself (it **shadows** the prototype's property), never on the prototype.
- Arrays get `map` from `Array.prototype`, and functions get `call` from `Function.prototype`, the same way.

**Traps:**
- Confusing `prototype` (a property of constructor functions: the object that instances will link to) with `[[Prototype]]` (the actual link every object has).
- Long chains make lookups slower, and changing an object's prototype after creation (`Object.setPrototypeOf`) de-optimises it.

## How is classical inheritance different from prototypal inheritance? {basic}

**In one line:** in classical inheritance (Java, C#) a class is a blueprint and instances are built from it; in prototypal inheritance objects inherit directly from other live objects, and "classes" are just a convenient way to set up those links.

| | Classical | Prototypal (JavaScript) |
|---|---|---|
| Inherits from | Classes (blueprints) | Objects |
| Structure | Fixed at compile time | Can change at run time |
| Behaviour | Copied into the instance's type | Looked up through the chain on each access |
| Mixing in | Interfaces, multiple inheritance in some languages | Copy methods onto a prototype, or compose objects |

**Why it matters:** JavaScript's `class` keyword looks classical but still creates prototype links. Adding a method to a prototype later makes it appear on every existing instance at once, which a classical language cannot do.

**Traps:**
- Saying JavaScript "has no inheritance" or that ES2015 introduced a new object model. Classes are syntax over the same prototypes.

## What does the new keyword do? {basic}

**In one line:** `new Fn(args)` creates an empty object, links it to `Fn.prototype`, runs `Fn` with `this` set to that object, and returns it (unless `Fn` returns another object).

```js
function Car(make) {               // constructor function: capitalised by convention
  this.make = make;
}
Car.prototype.drive = function () { return `${this.make} drives`; };

const car = new Car('Tata');
car.drive();                        // 'Tata drives'
car instanceof Car;                 // true

// what new does, written by hand
function myNew(Fn, ...args) {
  const obj = Object.create(Fn.prototype);
  const result = Fn.apply(obj, args);
  return result !== null && typeof result === 'object' ? result : obj;
}
```

**Traps:**
- Calling a constructor without `new` runs it as a plain function (writing to the global object in sloppy mode).
- Arrow functions and methods defined with shorthand syntax cannot be used with `new`.
- `new.target` inside a function tells you whether it was called with `new`.

## How does inheritance work with ES2015 classes? {basic}

**In one line:** `class Child extends Parent` links `Child.prototype` to `Parent.prototype` (for methods) and `Child` to `Parent` (for static members); the child constructor must call `super()` before using `this`.

```js
class Animal {
  constructor(name) { this.name = name; }
  speak() { return `${this.name} makes a sound`; }
}

class Dog extends Animal {
  constructor(name, breed) {
    super(name);                   // runs Animal's constructor; this exists only after this line
    this.breed = breed;
  }
  speak() { return `${super.speak()}, a woof`; }   // override and call the parent
}

new Dog('Rex', 'lab').speak();     // 'Rex makes a sound, a woof'
```

**Traps:**
- Using `this` before `super()` throws a `ReferenceError`.
- Inheritance chains get rigid; prefer composition for sharing behaviour across unrelated classes.
- Built-ins like `Array` and `Error` can be extended with `class`, which was not reliably possible with ES5 constructors.

## What are the differences between ES2015 classes and ES5 constructor functions? {basic}

**In one line:** classes produce the same prototype-based objects, but with stricter, safer rules and cleaner syntax for inheritance, `super`, static and private members.

| | ES5 constructor | ES2015 class |
|---|---|---|
| Call without `new` | Runs (bug) | Throws TypeError |
| Hoisting | Hoisted like a function | In the TDZ until defined |
| Strict mode | Only if you add it | Always |
| Methods | Enumerable when added to the prototype | Non-enumerable |
| Inheritance | `Child.prototype = Object.create(Parent.prototype)` plus `Parent.call(this)` | `extends` and `super` |
| Private state | Closures | `#private` fields |
| Static members | `Fn.helper = ...` | `static helper()` |

```js
// ES5 inheritance by hand
function Dog(name) { Animal.call(this, name); }
Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
```

**Traps:**
- Claiming classes are faster or different under the hood; engines treat both the same way.

## Why would you create static class members? {intermediate}

**In one line:** static members belong to the class itself rather than to instances, which suits helpers, factories, constants and shared state that do not depend on one instance.

```js
class Money {
  static ZERO = new Money(0);                  // constant shared by all
  static #count = 0;                           // private static state
  static fromRupees(r) { return new Money(r * 100); }   // named factory
  static compare(a, b) { return a.paise - b.paise; }    // works on two instances
  constructor(paise) { this.paise = paise; Money.#count++; }
}

Money.fromRupees(5);
[m1, m2].sort(Money.compare);
```

Built-in examples: `Array.from`, `Object.keys`, `Promise.all`, `Number.isInteger`, `Date.now`.

**Traps:**
- Static members are not reachable from an instance (`m.compare` is undefined); use `this.constructor.compare` or the class name.
- Inside a static method, `this` is the class (or the subclass that called it), so subclass factories work with `new this()`.
