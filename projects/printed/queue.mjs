// The same two lists and decisions as modules/admin/index.py in Printed.
// Only the model, size, budget and payment choice belong in this local demo.
const samples = [
  { thingiverseUrl: '6749943', budget: 25, payment: 'Venmo' },
  { modelDetails: 'Clip for a desk cable', modelSize: '8 mm opening', budget: 12, payment: 'Cash' },
];
const payments = ['Venmo', 'Cash', 'Credit / Debit Card'];
const shortText = (text, max) => typeof text === 'string' && text.trim() && text.length <= max;

export class PrintQueue {
  submissions = [];
  prints = [];

  constructor() {
    for (const sample of samples) this.submit(sample);
  }

  get pending() {
    return this.submissions.filter(s => !s.approved && !s.denied);
  }

  get active() {
    return this.prints.filter(p => p.accepted);
  }

  submit(input) {
    if (!input || !payments.includes(input.payment) || !Number.isSafeInteger(input.budget) ||
        input.budget < 0 || input.budget > 999999) return null;

    const custom = input.modelDetails !== undefined;
    if (custom) {
      if (!shortText(input.modelDetails, 240) || !shortText(input.modelSize, 64)) return null;
    } else if (typeof input.thingiverseUrl !== 'string' || !/^[0-9]{1,12}$/.test(input.thingiverseUrl)) {
      return null;
    }

    const submission = {
      id: 1043 + this.submissions.length,
      custom,
      modelDetails: custom ? input.modelDetails.trim() : null,
      modelSize: custom ? input.modelSize.trim() : null,
      thingiverseUrl: custom ? null : input.thingiverseUrl,
      budget: input.budget,
      payment: input.payment,
      approved: false,
      denied: false,
    };
    this.submissions.push(submission);
    return submission;
  }

  review(id, action) {
    const request = this.pending.find(s => s.id === id);
    if (!request || !['approve', 'deny'].includes(action)) return;
    if (action === 'deny') {
      request.denied = true;
      return;
    }
    request.approved = true;
    this.prints.unshift({
      id: request.id,
      printName: request.custom ? request.modelDetails : request.thingiverseUrl,
      linkTo3DPrint: request.custom ? null : 'https://thingiverse.com/thing:' + request.thingiverseUrl,
      printCost: request.budget,
      payment: request.payment,
      accepted: true,
      printed: false,
      paid: false,
      delivered: false,
    });
  }

  hide(id) {
    const record = this.active.find(p => p.id === id);
    if (record) record.accepted = false;
  }
}
