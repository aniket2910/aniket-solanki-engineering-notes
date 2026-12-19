import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "heaps",
  title: "Heaps & priority queues",
  why: "All five Heap problems are either \"keep the top k\", \"repeatedly take the max\" or \"merge sorted lists\". JavaScript has no built-in heap, so writing one in two minutes is part of the answer.",
  minutes: 9,
  sections: [
    {
      heading: "What a heap is",
      body: `A **binary heap** is a complete binary tree where every parent is ≤ its children (min-heap) or ≥ them (max-heap). Only the root is guaranteed to be the min (or max); siblings are in no particular order.

Because the tree is complete, it lives in a plain array with no pointers:

| Relation | Index |
| :--- | :--- |
| parent of i | \`(i − 1) >> 1\` |
| left child of i | \`2i + 1\` |
| right child of i | \`2i + 2\` |

| Operation | Cost | How |
| :--- | :--- | :--- |
| peek min | O(1) | \`a[0]\` |
| push | O(log n) | append, **sift up** while smaller than the parent |
| pop min | O(log n) | move the last item to the root, **sift down** toward the smaller child |
| build from n items | O(n) | sift down every non-leaf, from the last one to the root |
| search / delete arbitrary | O(n) | no order beyond parent–child |

A heap is weaker than a sorted array (no binary search) and cheaper to maintain (no O(n) inserts). That trade is exactly right when only the extreme value is ever needed.`,
    },
    {
      heading: "A heap to write from memory",
      body: `A comparator makes one class serve as min-heap, max-heap or a heap of tuples.

\`\`\`ts
class Heap<T> {
  private a: T[] = [];
  constructor(private less: (x: T, y: T) => boolean) {}

  get size() { return this.a.length; }
  peek(): T | undefined { return this.a[0]; }

  push(v: T): void {
    const a = this.a;
    a.push(v);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  pop(): T | undefined {
    const a = this.a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let m = i;
        const l = 2 * i + 1, r = l + 1;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

const minHeap = new Heap<number>((x, y) => x < y);
const maxHeap = new Heap<number>((x, y) => x > y);
const byCount = new Heap<[number, number]>((x, y) => x[0] < y[0]); // [count, value]
\`\`\`

Things that go wrong under pressure: popping when only one element is left (handle \`a.pop()\` emptying the array), sifting down toward the **larger** child in a min-heap, and \`(i − 1) / 2\` without flooring.`,
    },
    {
      heading: "Pattern 1 — Keep the top k (heap of size k)",
      body: `To keep the **k largest**, use a **min-heap** capped at k: its root is the weakest member, the one a newcomer must beat. Push, and pop whenever the size exceeds k.

- **Kth Largest Element in an Array:** after all n values, the root is the answer. O(n log k), O(k).
- **Kth Largest Element in a Stream:** the same heap lives inside a class; each \`add\` is O(log k) and memory stays O(k) however long the stream runs.
- **Top K Frequent Elements:** count first, then a size-k min-heap keyed by **count**.

The direction feels backwards, so say it out loud: **k largest → min-heap, k smallest → max-heap.**

When all data is in memory, two non-heap answers beat it: **quickselect** (O(n) average) for the kth element, and **bucket sort by frequency** (O(n)) for Top K Frequent, since counts are bounded by n.`,
    },
    {
      heading: "Pattern 2 — Repeatedly take the extreme (simulation)",
      body: `When a process says "take the largest (or smallest), do something, put the result back", that's a priority queue by definition.

- **Last Stone Weight:** pop the two heaviest, push the difference if non-zero. O(n log n) instead of re-sorting every round.

The same shape appears in Task Scheduler, Reorganize String, Merge Stones-style greedy problems, Huffman coding, and Dijkstra's shortest paths (pop the closest unvisited node).`,
    },
    {
      heading: "Pattern 3 — k-way merge",
      body: `Several sorted sequences, and you need their merged order (or just the kth item of it). Keep one entry per sequence in a min-heap: its current head. Pop the smallest and push that sequence's next element.

- **Kth Smallest Element in a Sorted Matrix:** each row is a sorted list. Seed with the first column, pop k − 1 times. O(k log n) time, O(n) space.
- Same template: Merge k Sorted Lists, Find K Pairs with Smallest Sums, Smallest Range Covering Elements from K Lists.

Store **[value, listIndex, position]** tuples so a popped item knows where its successor is.

The matrix problem also has a non-heap answer: **binary search on the value** with an O(n) staircase count of entries ≤ mid. It uses the column order too and needs O(1) space.`,
    },
    {
      heading: "Heap vs sort vs other tools",
      body: `| Need | Best tool |
| :--- | :--- |
| The single max/min once | one O(n) scan |
| The kth element, data in memory | quickselect, O(n) average |
| The top k, k ≪ n, or streaming | heap of size k, O(n log k) |
| Everything in order | sort, O(n log n) |
| Repeated extract-min with inserts | heap |
| Running median | two heaps (max-heap low half, min-heap high half) |
| Delete arbitrary items too | balanced BST / ordered set, or a heap with lazy deletion |

Lazy deletion: instead of removing an item from the middle of a heap, record it in a "deleted" map and discard it when it reaches the top (Sliding Window Maximum's heap version, Sliding Window Median).`,
    },
  ],
  keywords: [
    { term: "Complete binary tree in an array", meaning: "Parent (i − 1) >> 1, children 2i + 1 and 2i + 2." },
    { term: "Sift up / sift down", meaning: "Restore heap order after push / pop, O(log n)." },
    { term: "Heapify O(n)", meaning: "Bottom-up build; most nodes are near the leaves and sift only a little." },
    { term: "Min-heap for the k largest", meaning: "The root is the weakest of the top k, the one to evict." },
    { term: "k-way merge", meaning: "Heap of the current heads of k sorted lists." },
    { term: "Lazy deletion", meaning: "Skip stale entries when they surface instead of deleting in the middle." },
  ],
  bonus: [
    "Write the heap with a comparator so one class covers min, max and tuples.",
    "Say why the k-largest heap is a min-heap before being asked.",
    "Mention quickselect or bucket sort when they beat the heap.",
    "Mention bottom-up heapify is O(n), not O(n log n).",
  ],
  questions: [
    { q: "Why is a heap stored in an array?", a: "It's a complete tree, so there are no gaps: index arithmetic finds parents and children, and it's cache-friendly with no pointers." },
    { q: "Why use a min-heap to find the k largest?", a: "The heap holds the current top k; the root is the smallest of them, which is the one a new value must beat and the one to evict. Its root is also the kth largest." },
    { q: "Why is building a heap O(n)?", a: "Sift-down cost is the node's height. Half the nodes are leaves (height 0), a quarter have height 1, and so on; the sum is bounded by 2n." },
    { q: "Heap vs quickselect for the kth largest?", a: "Quickselect: O(n) average, O(1) space, needs all data in memory, worst case O(n²). Heap: O(n log k), O(k) space, works on a stream." },
    { q: "How do you merge k sorted lists with a heap?", a: "Push each list's head; repeatedly pop the smallest, append it, and push its successor. O(N log k) for N total items." },
  ],
  recap: [
    "Array-backed complete tree: push/pop O(log n), peek O(1), heapify O(n).",
    "Top k largest → min-heap capped at k (Kth Largest, Stream, Top K Frequent).",
    "Repeatedly take the max and reinsert → max-heap simulation (Last Stone Weight).",
    "Merge sorted lists → heap of heads (Kth Smallest in a Sorted Matrix).",
    "Know the non-heap alternatives: quickselect, bucket sort, binary search on value.",
  ],
};

export default note;
