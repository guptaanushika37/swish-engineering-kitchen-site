// The kitchen tells the story of how the engineering team ships a feature.
// A customer order is a requirement; the cooks are the engineers who turn it into a shipped dish.
// One order, step by step. `station` is where the order sits; `dish` is replaced by the dish being made.
export const steps = [
  { station: 'prep', stage: 0, say: 'Requirement in: a customer wants {dish}' },
  { station: 'prep', stage: 1, say: 'Tech spec: every ingredient checked and in stock' },
  { station: 'prep', stage: 2, say: 'Frontend: chopping and prepping the ingredients' },
  { station: 'dish', stage: 3, say: 'Backend: {action}' },
  { station: 'packing', stage: 4, say: 'Integration: packing every part together' },
  { station: 'packing', stage: 5, say: 'QA: tasting and testing the order' },
  { station: 'dispatch', stage: 6, say: 'Design sign-off: looks right, approved' },
  { station: 'dispatch', stage: 7, say: 'Shipped to the customer!' },
];
