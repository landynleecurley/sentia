// What the review site behind a response tells us, in the vertical's terms
// (null for our own surveys). Shared by the Feedback list and response pages.
import { checkoutDate, guestCountry, nights, productOf, type Response } from './data';
import { reviewFacts } from './sources';
import type { Vertical } from './verticals';

export function factsOf(r: Response, vertical: Vertical) {
  return reviewFacts(r, vertical, {
    vertical: vertical.id,
    customer: r.customer,
    score: r.score,
    experienced: checkoutDate(r),
    nights: nights(r),
    country: guestCountry(r),
    orderNoun: vertical.labels.orderNoun,
    item: productOf(r, vertical.products, null),
  });
}
